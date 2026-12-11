const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');

const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const Stocks = require('../models/Stocks');
const CustomerOpening = require('../models/CustomerOpening');
const CustomerOpeningItems = require('../models/CustomerOpeningItems');

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool); // Create a transaction
            await transaction.begin(); // Start the transaction
            console.log("stock opening data:", data);
            data.document_no = data.document_no;
            const id = await CustomerOpening.create(data, req, transaction);
            if (id) {
                const result2 = await CustomerOpeningItems.insertMultiple(id, data.items, userId, req, transaction);


                const next_journal = await JournalEntry.getLastItem(req);
                const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

                // Prepare base journal data
                const journalData = {
                    journal_no: next_journal_no,
                    posting_date: data.posting_date,
                    due_date: null,
                    document_date: data.document_date,
                    remarks: `Business Partner Open Balance`,
                    origin: "OB",
                    origin_no: id,
                    trans_no: '',
                    trans_code: '',
                    bp_project_id: data.bp_project_id || null,
                    is_active: 1,
                    ref1: `Journal-Business Partner Open Balance - ${data.document_no}`,
                    ref2: '',
                    ref3: '',
                    total_amount: (data.total_credit),
                    created_by: userId,
                    updated_by: userId,
                    accounting: []
                };

                const groupedAccounts = new Map();
                let itemData = data.items;
                for (let index = 0; index < itemData.length; index++) {
                    const element = itemData[index];

                    if (element.bp_gl_account_id !== '') {
                        const gl_accountId = element.bp_gl_account_id;

                        // Initialize or update the grouped account entry
                        if (!groupedAccounts.has(gl_accountId)) {
                            groupedAccounts.set(gl_accountId, {
                                gl_account_id: gl_accountId,
                                debit: parseFloat(element.debit) || 0,
                                credit: parseFloat(element.credit) || 0,
                                tax_amount: 0,
                                gross_value: 0,
                                bas_amount: 0,
                                remarks: (element.type == 'bp' ? 'vendor' : ''),
                                created_by: userId
                            });
                        }

                        // Accumulate totals
                        // const debit_account = groupedAccounts.get(gl_accountId);
                        // debit_account.debit += parseFloat(element.debit) || 0;
                        // debit_account.debit += parseFloat(element.credit) || 0;
                        // debit_account.tax_amount += element.tax_amount || 0;
                        // debit_account.gross_value += element.total || 0;
                        // debit_account.bas_amount += element.sub_total || 0;


                    }
                }
                console.log("groupedAccounts:", groupedAccounts)
                // Add grouped accounts to journal
                journalData.accounting.push(...Array.from(groupedAccounts.values()));

                const accountingresult = groupByGlAccount(journalData.accounting);
                console.log(accountingresult);
                journalData.accounting = accountingresult;

                const sum_of_credit = journalData.accounting.reduce((sum, item) => {
                    return sum + (Number(item.credit) || 0);
                }, 0);

                const sum_of_debit = journalData.accounting.reduce((sum, item) => {
                    return sum + (Number(item.debit) || 0);
                }, 0);

                // Compare with tolerance for floating-point errors
                const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
                if (!isBalanced) {
                    await transaction.rollback();
                    return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                        status: 'error',
                        message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
                    });
                }

                console.log("journalData:", journalData.accounting);
                const journalId = await JournalEntry.create(journalData, req, transaction);
                if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                    await CustomerOpening.updateJournalId(id, journalId, userId, req, transaction);
                }



            }
            // await transaction.rollback();
            await transaction.commit();
            console.log('Transaction committed successfully.');
            const result1 = await CustomerOpening.getAll(req);
            res.status(201).json({ status: 'success', message: 'Stock Opening created successfully', data: result1 });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const customerOpenings = await CustomerOpening.getAll(req);
            res.status(200).json({ status: 'success', data: customerOpenings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const customerOpening = await CustomerOpening.getById(id, req);


            if (customerOpening) {
                const journalEntry = await JournalEntry.getById(customerOpening.journal_id, req);
                customerOpening.journal_no = journalEntry.journal_no;
                const items = await CustomerOpeningItems.getByParentId(id, req);
                customerOpening.items = items;
                res.status(200).json({ status: 'success', data: customerOpening });
            } else {
                res.status(404).json({ status: 'error', message: 'Stock Opening not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const customerOpening = await CustomerOpening.getLastDocument(req);
            let nextDocumentNo = 1;
            if (customerOpening) {
                nextDocumentNo = parseInt(customerOpening.document_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextDocumentNo });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteP = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await CustomerOpening.delete(id, req);
            await CustomerOpeningItems.deleteByParentId(id, req);
            const result = await CustomerOpening.getAll(req);
            res.status(200).json({ status: 'success', message: 'Stock Opening deleted successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            let userId = req.user.id;
            data.updated_by = userId;
            const result = await CustomerOpening.update(id, data, req);
            const result2 = await CustomerOpeningItems.insertMultiple(id, data.items, userId, req);

            const result1 = await CustomerOpening.getAll(req);
            res.status(201).json({ status: 'success', message: 'Stock Opening updated successfully', data: result1 });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await CustomerOpening.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}



const getAllSearchDetails = async (req, res) => {
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const startDate = now.toISOString().slice(0, 10);

    let dataFilter = {
        search_based_on: '',
        search: '',


        startDate: startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: 'All',
        currentPage: 1,
        totalPage: 1
    };

    const data = await PurchaseInvoice.getAllSearch(dataFilter, req);
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        element.locations = await Location.getById(element.location_id, req);
        const company = await UsersBranch.getByBranchId(element.branch_id, req);
        element.company_name = company?.company_name || ''
    }
    console.log("data:", data);
    return data;
}



const groupByGlAccount = (accountingData) => {
    return Object.values(accountingData.reduce((acc, entry) => {
        const accountId = entry.gl_account_id;

        if (!acc[accountId]) {
            acc[accountId] = {
                gl_account_id: accountId,
                debit: 0,
                credit: 0,
                tax_amount: 0,
                gross_value: 0,
                bas_amount: 0,
                debit_sc: 0,
                credit_sc: 0,
                count: 0,
                remarks: '',
                remarksSet: new Set(),
            };
        }

        const group = acc[accountId];

        // Safe number conversion function
        const safeNumber = (value) => {
            if (value === null || value === undefined || value === '') return 0;
            const num = Number(value);
            return isNaN(num) ? 0 : num;
        };

        group.debit += safeNumber(entry.debit);
        group.credit += safeNumber(entry.credit);
        group.tax_amount += safeNumber(entry.tax_amount);
        group.gross_value += safeNumber(entry.gross_value);
        group.bas_amount += safeNumber(entry.bas_amount);
        group.debit_sc += safeNumber(entry.debit_sc);
        group.credit_sc += safeNumber(entry.credit_sc);
        group.count += 1;

        if (entry.remarks && entry.remarks.trim() !== '') {
            group.remarksSet.add(entry.remarks);
        }

        return acc;
    }, {})).map(group => {
        // Convert Set to string
        group.remarks = Array.from(group.remarksSet).join(', ');
        delete group.remarksSet; // Remove the Set property
        return group;
    });
};

module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteP,
    getNextDocumentNo,
    search,
};