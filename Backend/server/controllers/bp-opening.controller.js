const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const BpOpening = require('../models/BpOpening');
const BpOpeningItems = require('../models/BpOpeningItems');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const BusinessPartner = require('../models/BusinessPartner');
const ChartAccount = require('../models/ChartAccount');
const groupByGlAccount = (accountingData) => {
    const grouped = {};
    
    for (const entry of accountingData) {
        const accountId = entry.gl_account_id;
        
        if (!grouped[accountId]) {
            grouped[accountId] = {
                gl_account_id: accountId,
                debit: Number(entry.debit) || 0,
                credit: Number(entry.credit) || 0,
                remarks: entry.remarks || null,
                control_account_id: entry.control_account_id || null
            };
        } else {
            grouped[accountId].debit += Number(entry.debit) || 0;
            grouped[accountId].credit += Number(entry.credit) || 0;
            
            // Keep the more specific remark
            if (entry.remarks && entry.remarks !== 'Opening Balance Offset') {
                grouped[accountId].remarks = entry.remarks;
            }
            
            // Keep the control_account_id if present
            if (entry.control_account_id && !grouped[accountId].control_account_id) {
                grouped[accountId].control_account_id = entry.control_account_id;
            }
        }
    }
    
    return Object.values(grouped);
};

const getBusinessPartnerAccounts = async (bpId, req) => {
    try {
        console.log("bpId", bpId);
        
        const bpData = await BusinessPartner.getById(bpId, req);

         console.log("bpData", bpData);
        
        if (bpData) {
            let accountsReceivable = null;
            
          
            if (bpData.accounts_receivable_id) {
                accountsReceivable = await ChartAccount.getById(bpData.accounts_receivable_id, req);
            }
            
            return {
                bpData,
                accountsReceivable,
                accountsReceivableId: bpData.accounts_receivable_id
            };
        }
        return null;
    } catch (error) {
        console.error('Error getting business partner accounts:', error);
        return null;
    }
};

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
            
            console.log("BP Opening data:", data);
            
            // Create BP Opening header
            const id = await BpOpening.create(data, req, transaction);
            
            if (id) {
                // Create BP Opening items
                await BpOpeningItems.insertMultiple(id, data.items, userId, req, transaction, data.bp_type);
                
                // Get next journal number
                const next_journal = await JournalEntry.getLastItem(req);
                const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
                
                // Prepare journal data
                const journalData = {
                    journal_no: next_journal_no,
                    posting_date: data.posting_date,
                    due_date: null,
                    document_date: data.document_date,
                    remarks: `BP Opening Balance - ${data.bp_type}`,
                    origin: "BP_OPENING",
                    origin_no: id,
                    trans_no: '',
                    trans_code: '',
                    bp_project_id: null,
                    is_active: 1,
                    ref1: `BP Opening - ${data.document_no}`,
                    ref2: '',
                    ref3: '',
                    total_amount: 0,
                    created_by: userId,
                    updated_by: userId,
                    accounting: []
                };
                
                // Get the offset account
                const offsetAccount = await ChartAccount.getById(data.opening_balance_account_id, req);
                
                // Calculate total positive and negative balances
                let totalPositiveOB = 0;
                let totalNegativeOB = 0;
                
                for (const item of data.items) {
                    const openingBalance = Number(item.opening_balance) || 0;
                    if (openingBalance > 0) {
                        totalPositiveOB += openingBalance;
                    } else if (openingBalance < 0) {
                        totalNegativeOB += Math.abs(openingBalance);
                    }
                }
                
                if (offsetAccount && (totalPositiveOB > 0 || totalNegativeOB > 0)) {
                    if (data.bp_type === 'Customer') {
                        // Customer: Positive = Debit (they owe us), Negative = Credit (we owe them)
                        
                        // Handle positive balances (Credit)
                        for (const item of data.items) {
                            const openingBalance = Number(item.opening_balance) || 0;
                            if (openingBalance <= 0) continue;

                            // const bpAccounts = await getBusinessPartnerAccounts(item.bp_id, req);
                            const bpAccounts = await getBusinessPartnerAccounts(item.bp_id, req);
                            console.log("Looking up bp_id:", item.bp_id, "-> got:", bpAccounts);

                            if (bpAccounts && bpAccounts.accountsReceivable) {
                                journalData.accounting.push({
                                    gl_account_id: item.bp_id,  // Use control account ID
                                    bp_id: item.bp_id,  // Store BP ID for reference
                                    debit: openingBalance,
                                    credit: 0,
                                    remarks: 'Customer',
                                    control_account_id: bpAccounts.accountsReceivable.id
                                });
                            }
                        }

                        // Handle negative balances (Credit)
                        for (const item of data.items) {
                            const openingBalance = Number(item.opening_balance) || 0;
                            if (openingBalance >= 0) continue;

                            const bpAccounts = await getBusinessPartnerAccounts(item.bp_id, req);
                            console.log("bpAccounts:", bpAccounts.accountsReceivable)
                            if (bpAccounts && bpAccounts.accountsReceivable) {
                                const absVal = Math.abs(openingBalance);
                                journalData.accounting.push({
                                    gl_account_id: item.bp_id,  // Use control account ID
                                    bp_id: item.bp_id,  // Store BP ID for reference
                                    debit: 0,
                                    credit: absVal,
                                    remarks: 'Customer',
                                    control_account_id: bpAccounts.accountsReceivable.id
                                });
                            }
                        }

                        // Offset account entries (opposite of BP entries)
                        if (totalPositiveOB > 0) {
                            journalData.accounting.push({
                                gl_account_id: offsetAccount.id,
                                debit: 0,
                                credit: totalPositiveOB,
                                remarks: 'Opening Balance Offset'
                            });
                        }

                        if (totalNegativeOB > 0) {
                            journalData.accounting.push({
                                gl_account_id: offsetAccount.id,
                                debit: totalNegativeOB,
                                credit: 0,
                                remarks: 'Opening Balance Offset'
                            });
                        }

                    } else if (data.bp_type === 'Supplier') {
                        // Supplier: Positive = Credit (we owe them), Negative = Debit (they owe us)
                        
                        // Handle positive balances (Debit)
                        for (const item of data.items) {
                            const openingBalance = Number(item.opening_balance) || 0;
                            if (openingBalance <= 0) continue;

                            const bpAccounts = await getBusinessPartnerAccounts(item.bp_id, req);
                            console.log("bpAccounts for Supplier positive:", bpAccounts);

                            if (bpAccounts && bpAccounts.accountsReceivable) {
                                journalData.accounting.push({
                                    gl_account_id: item.bp_id,  // Use control account ID
                                    bp_id: item.bp_id,  // Store BP ID for reference
                                    debit: openingBalance,
                                    credit: 0,
                                    remarks: 'Supplier',
                                    control_account_id: bpAccounts.accountsReceivable.id
                                });
                            }
                        }

                        // Handle negative balances (Credit)
                        for (const item of data.items) {
                            const openingBalance = Number(item.opening_balance) || 0;
                            if (openingBalance >= 0) continue;

                            const bpAccounts = await getBusinessPartnerAccounts(item.bp_id, req);
                            console.log("bpAccounts for Supplier negative:", bpAccounts);

                            if (bpAccounts && bpAccounts.accountsReceivable) {
                                const absVal = Math.abs(openingBalance);
                                journalData.accounting.push({
                                    gl_account_id: item.bp_id,  // Use control account ID
                                    bp_id: item.bp_id,  // Store BP ID for reference
                                    debit: 0,
                                    credit: absVal,
                                    remarks: 'Supplier',
                                    control_account_id: bpAccounts.accountsReceivable.id
                                });
                            }
                        }

                        // Offset account entries (opposite of BP entries)
                        if (totalPositiveOB > 0) {
                            journalData.accounting.push({
                                gl_account_id: offsetAccount.id,
                                debit: 0,
                                credit: totalPositiveOB,
                                remarks: 'Opening Balance Offset'
                            });
                        }

                        if (totalNegativeOB > 0) {
                            journalData.accounting.push({
                                gl_account_id: offsetAccount.id,
                                debit: totalNegativeOB,
                                credit: 0,
                                remarks: 'Opening Balance Offset'
                            });
                        }
                    }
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
                    return res.status(400).json({
                        status: 'error',
                        message: `Journal entry unbalanced. Credits (${sumOfCredit.toFixed(2)}) ≠ Debits (${sumOfDebit.toFixed(2)}).`
                    });
                }
                
                journalData.total_amount = sumOfDebit;
                
                // Create journal entry
                const journalId = await JournalEntry.create(journalData, req, transaction);
                if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                    await BpOpening.updateJournalId(id, journalId, userId, req, transaction);
                }
            }
            
            await transaction.commit();
            console.log('Transaction committed successfully.');
            
            const result1 = await BpOpening.getAll(req);
            res.status(201).json({ status: 'success', message: 'BP Opening created successfully', data: result1 });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        console.error('Error in BP Opening create:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};;

const fixHistoricalOpeningBalanceSigns = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // Step 1: preview what will change — read-only, safe to run repeatedly
            // Scoped to every line inside Customer-type BP Opening journals — no remarks filter,
            // since legacy journals used different remarks text (e.g. 'GL Account' instead of
            // 'Opening Balance Offset') and excluding them would leave the journal unbalanced.
            const preview = await transaction.request().query(`
                SELECT je.id AS journal_id, je.ref1, jea.id AS line_id,
                       jea.gl_account_id, jea.debit, jea.credit, jea.remarks,
                       bo.bp_type, bo.document_no
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN bp_opening bo ON bo.id = je.origin_no
                WHERE je.origin = 'BP_OPENING'
                AND bo.bp_type = 'Customer'
                ORDER BY je.id
            `);

            // Step 2: swap debit <-> credit for every line in Customer BP Opening journals.
            // NULL-safe: SET debit = credit, credit = debit uses each row's OLD values on the
            // right-hand side, so a NULL debit correctly becomes a NULL credit after the swap.
            await transaction.request().query(`
                UPDATE jea
                SET jea.debit = jea.credit,
                    jea.credit = jea.debit
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN bp_opening bo ON bo.id = je.origin_no
                WHERE je.origin = 'BP_OPENING'
                AND bo.bp_type = 'Customer'
            `);

            await transaction.commit();

            res.status(200).json({
                status: 'success',
                message: `Corrected ${preview.recordset.length} BP Opening lines.`,
                before: preview.recordset
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        console.error('Error fixing historical BP Opening signs:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const bpOpenings = await BpOpening.getAll(req);
            res.status(200).json({ status: 'success', data: bpOpenings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const bpOpening = await BpOpening.getById(id, req);

            if (bpOpening) {
                const items = await BpOpeningItems.getByParentId(id, req);

                // Enrich each item with the BP's current AR / Down Payment Clearing accounts
                for (const item of items) {
                    if (item.bp_id) {
                        const bp = await BusinessPartner.getById(item.bp_id, req);
                        if (bp) {
                            if (bp.accounts_receivable_id) {
                                const ar = await ChartAccount.getById(bp.accounts_receivable_id, req);
                                item.accounts_receivable_no = ar?.account_no || '';
                                item.accounts_receivable_name = ar?.account_name || '';
                            }
                            if (bp.accounts_downpayment_id) {
                                const dpc = await ChartAccount.getById(bp.accounts_downpayment_id, req);
                                item.accounts_downpayment_no = dpc?.account_no || '';
                                item.accounts_downpayment_name = dpc?.account_name || '';
                            }
                        }
                    }
                }

                bpOpening.items = items;
                res.status(200).json({ status: 'success', data: bpOpening });
            } else {
                res.status(404).json({ status: 'error', message: 'BP Opening not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const bpOpening = await BpOpening.getLastDocument(req);
            let nextDocumentNo = 1;
            if (bpOpening) {
                nextDocumentNo = parseInt(bpOpening.document_no) + 1;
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
            await BpOpening.delete(id, req);
            await BpOpeningItems.deleteByParentId(id, req);
            const result = await BpOpening.getAll(req);
            res.status(200).json({ status: 'success', message: 'BP Opening deleted successfully', data: result });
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
            
            await BpOpening.update(id, data, req);
            await BpOpeningItems.insertMultiple(id, data.items, userId, req);
            
            const result = await BpOpening.getAll(req);
            res.status(200).json({ status: 'success', message: 'BP Opening updated successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await BpOpening.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteP,
    getNextDocumentNo,
    search,
    fixHistoricalOpeningBalanceSigns,
};