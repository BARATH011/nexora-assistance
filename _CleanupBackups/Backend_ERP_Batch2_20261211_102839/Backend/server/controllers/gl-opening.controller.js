const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const GLOpening = require('../models/GLOpening');
const GLOpeningItems = require('../models/GLOpeningItems');
const JournalEntry = require('../models/JournalEntry');
const ChartAccount = require('../models/ChartAccount');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();
            console.log("G/L opening data:", data);
            data.document_no = data.document_no;
            const id = await GLOpening.create(data, req, transaction);


            if (id) {
                // Create GL Opening items
                const result2 = await GLOpeningItems.insertMultiple(id, data.items, userId, req, transaction);

                // Get next journal number
                const next_journal = await JournalEntry.getLastItem(req);
                const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

                // Prepare journal data
                const journalData = {
                    journal_no: next_journal_no,
                    posting_date: data.posting_date || data.date,
                    due_date: null,
                    document_date: data.document_date || data.date,
                    remarks: `GL Opening Balance`,
                    origin: "GL_OPENING",
                    origin_no: id,
                    trans_no: '',
                    trans_code: '',
                    bp_project_id: null,
                    is_active: 1,
                    ref1: `GL Opening - ${data.document_no}`,
                    ref2: '',
                    ref3: '',
                    total_amount: 0,
                    created_by: userId,
                    updated_by: userId,
                    accounting: []
                };

                // Get the offset account
                const offsetAccount = await ChartAccount.getById(data.opening_balance_account_id, req);

                // Calculate total opening balance
                let totalOpeningBalance = 0;

                for (const item of data.items) {
                    const openingBalance = Number(item.ob_lc) || 0;
                    totalOpeningBalance += openingBalance;
                }

                if (totalOpeningBalance > 0 && offsetAccount) {

                    // Customer: Debit to Accounts Receivable per item, Credit to Offset for total
                    for (const item of data.items) {
                        const openingBalance = Number(item.ob_lc) || 0;
                        if (openingBalance === 0) continue;


                        journalData.accounting.push({
                            gl_account_id: item.gl_account_id,
                            debit: openingBalance,
                            credit: 0,
                            remarks: 'GL Account',
                            control_account_id: item.gl_account_id
                        });

                    }

                    // Credit to offset account for total
                    journalData.accounting.push({
                        gl_account_id: offsetAccount.id,
                        debit: 0,
                        credit: totalOpeningBalance,
                        remarks: 'GL Opening Balance Offset',
                        control_account_id: offsetAccount.id,
                    });


                }
                else if (totalOpeningBalance < 0 && offsetAccount) {

                    // Customer: Debit to Accounts Receivable per item, Credit to Offset for total
                    for (const item of data.items) {
                        let openingBalance = Number(item.ob_lc) || 0;
                        openingBalance = openingBalance * -1;
                        if (openingBalance === 0) continue;
                        

                        journalData.accounting.push({
                            gl_account_id: item.gl_account_id,
                            debit: 0,
                            credit: openingBalance,
                            remarks: 'GL Account',
                            control_account_id: item.gl_account_id
                        });

                    }
                    totalOpeningBalance = totalOpeningBalance * -1;
                    // Credit to offset account for total
                    journalData.accounting.push({
                        gl_account_id: offsetAccount.id,
                        debit: totalOpeningBalance,
                        credit: 0,
                        remarks: 'GL Opening Balance Offset',
                        control_account_id: offsetAccount.id,
                    });


                }

                // Filter out entries with null account IDs
                journalData.accounting = journalData.accounting.filter(entry => entry.gl_account_id);

                console.log("Journal Accounting entries:", JSON.stringify(journalData.accounting));

                // Calculate totals
                const sumOfCredit = journalData.accounting.reduce((sum, item) => sum + (Number(item.credit) || 0), 0);
                const sumOfDebit = journalData.accounting.reduce((sum, item) => sum + (Number(item.debit) || 0), 0);

                console.log(`Total Debit: ${sumOfDebit}, Total Credit: ${sumOfCredit}`);

                // Check if journal is balanced
                const isBalanced = Math.abs(sumOfCredit - sumOfDebit) < 0.01;
                if (!isBalanced) {
                    console.log(`Total Debit: ${sumOfDebit}, Total Credit: ${sumOfCredit}`);
                    await transaction.rollback();
                    return res.status(201).json({
                        status: 'error',
                        message: `Journal entry unbalanced. Credits (${sumOfCredit.toFixed(2)}) ≠ Debits (${sumOfDebit.toFixed(2)}).`
                    });
                }

                journalData.total_amount = sumOfDebit;

                // Create journal entry
                const journalId = await JournalEntry.create(journalData, req, transaction);
                if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                    await GLOpening.updateJournalId(id, journalId, userId, req, transaction);
                }
            }
            //  await transaction.rollback();
            await transaction.commit();
            console.log('Transaction committed successfully.');

            const result1 = await GLOpening.getAll(req);
            res.status(201).json({ status: 'success', message: 'G/L Opening created successfully', data: result1 });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const previewGlOpeningCustomerMismatches = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT je.id AS journal_id, je.ref1, jea.id AS line_id,
                       jea.gl_account_id, jea.debit, jea.credit,
                       bp.code, bp.name, bp.partner_type
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN businesspartners bp ON bp.id = jea.gl_account_id
                WHERE je.origin = 'GL_OPENING'
                  AND CAST(jea.remarks AS NVARCHAR(MAX)) = 'GL Account'
                  AND bp.partner_type = 'Customer'
            `);
            res.status(200).json({
                status: 'success',
                count: result.recordset.length,
                rows: result.recordset
            });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
const previewOldBpOpeningGlAccountRows = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT je.id AS journal_id, je.ref1, jea.id AS line_id,
                       jea.gl_account_id, jea.debit, jea.credit, jea.remarks,
                       bp.code, bp.name, bp.partner_type
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN businesspartners bp ON bp.id = jea.gl_account_id
                WHERE je.origin = 'BP_OPENING'
                  AND CAST(jea.remarks AS NVARCHAR(MAX)) LIKE 'GL Account%'
            `);
            res.status(200).json({
                status: 'success',
                count: result.recordset.length,
                rows: result.recordset
            });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const glOpenings = await GLOpening.getAll(req);
            res.status(200).json({ status: 'success', data: glOpenings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const glOpening = await GLOpening.getById(id, req);
            const items = await GLOpeningItems.getByParentId(id, req);
            glOpening.items = items;

            if (glOpening) {

                const journalData = await JournalEntry.getById(glOpening.journal_id, req);
                console.log(journalData);
                glOpening.journal_no = journalData?.journal_no || '';
                console.log(glOpening)
                res.status(200).json({ status: 'success', data: glOpening });
            } else {
                res.status(404).json({ status: 'error', message: 'G/L Opening not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const glOpening = await GLOpening.getLastDocument(req);
            let nextDocumentNo = 1;
            if (glOpening) {
                // Extract numeric part and increment
                const numericPart = parseInt(glOpening.document_no.replace(/\D/g, '')) || 0;
                nextDocumentNo = numericPart + 1;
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
            await GLOpening.delete(id, req);
            await GLOpeningItems.deleteByParentId(id, req);
            const result = await GLOpening.getAll(req);
            res.status(200).json({ status: 'success', message: 'G/L Opening deleted successfully', data: result });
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
            const result = await GLOpening.update(id, data, req);
            const result2 = await GLOpeningItems.insertMultiple(id, data.items, userId, req);

            const result1 = await GLOpening.getAll(req);
            res.status(201).json({ status: 'success', message: 'G/L Opening updated successfully', data: result1 });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await GLOpening.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteP,
    getNextDocumentNo,
    search,
    previewGlOpeningCustomerMismatches,
    previewOldBpOpeningGlAccountRows,

};