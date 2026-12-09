const { verifyToken } = require('../middleware/authJwt');
const AdvPayment = require('../models/AdvPayment');
const BankReconciliation = require('../models/BankReconciliation');
const BankReconciliationItems = require('../models/BankReconciliationItems');
const BPContactPerson = require('../models/BPContactPerson');
const BpProject = require('../models/BpProject');
const BusinessPartner = require('../models/BusinessPartner');
const ChartAccount = require('../models/ChartAccount');
const CostCenter = require('../models/CostCenter');
const IncomingPayments = require('../models/IncomingPayments');
const IncomingPaymentsItems = require('../models/IncomingPaymentsItems');
const Items = require('../models/Items');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const OutgoingPayments = require('../models/OutgoingPayments');
const PaymentMeans = require('../models/PaymentMeans');
const PaymentTerm = require('../models/PaymentTerm');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const SalesCredit = require('../models/SalesCredit');
const SalesInvoice = require('../models/SalesInvoice');
const TaxGroups = require('../models/TaxGroups');
const PaymentCheck = require('../models/PaymentCheck');
const UomGroup = require('../models/UomGroup');
const getConnection = require('../server');
const sql = require('mssql');
// Create a new Reconciliation record
const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;
            data.created_at = new Date();
            data.updated_at = new Date();

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool); // Create a transaction
            await transaction.begin(); // Start the transaction

            // const nextItem = await DocumentNumbering.getByDocIdType(4170, null, req);
            // if (nextItem) {
            //   data.incoming_no = nextItem;
            // }

            const nextItem = await BankReconciliation.getLastItem(req);
            if (nextItem) {
                data.reconcile_no = parseInt(nextItem.reconcile_no)+ 1;
            }
            console.log("data:",data);
            // Insert the Reconciliation record
            const reconciliationId = await BankReconciliation.create(data, req, transaction);
            let items_details = data.items?.filter(item => item.match_group) || [];
            if (items_details) {
                    const insertedItems = await BankReconciliationItems.insertOrUpdateMultiple(
                    reconciliationId,
                    items_details,
                    req,
                    transaction
                    );
// ✅ PUT THE CONSOLE LOG RIGHT HERE - before calling updateChequeClearedDates
    console.log("🟡 Items being sent to updateChequeClearedDates:", 
        items_details.map(item => ({
            document_id: item.document_id,
            document_type: item.document_type,
            cleared_date: item.cleared_date
        }))
    );
              await OutgoingPayments.updateChequeClearedDates(insertedItems, req, transaction);   // console.log("✅ Cheque cleared dates updated successfully");
              await PaymentCheck.updateChequeClearedDates(insertedItems, req, transaction);

                await JournalEntryAccounting.updateReconcileStatus(items_details, userId, req, transaction);
                
    //console.log("🟡 Updating cheque cleared dates for items:", items_details);

                // let IP_items_details = items_details?.filter(item => item.document_type == "IP") || [];
                // if (IP_items_details) {
                //     await IncomingPayments.updateReconcileStatus(IP_items_details, req, transaction);
                // }

                // let OP_items_details = items_details?.filter(item => item.document_type == "OP") || [];
                // if (OP_items_details) {
                //     await OutgoingPayments.updateReconcileStatus(OP_items_details, req, transaction);
                // }

                // let JE_items_details = items_details?.filter(item => item.document_type == "JE") || [];
                // if (JE_items_details) {
                //     await JournalEntry.updateReconcileStatus(JE_items_details, req, transaction);
                // }
            
                 


            }


            // if (incomingPaymentId) {
            //     // Get next journal number
            //     const next_journal = await JournalEntry.getLastItem(req);
            //     const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
            //     // Journal entry start
            //     const journalData = {
            //         journal_no: next_journal_no,
            //         posting_date: data.posting_date,
            //         due_date: data.due_date,
            //         document_date: data.document_date,
            //         remarks: `Bank Reconciliations - ${data.name}`,
            //         origin: "IP",
            //         origin_no: incomingPaymentId,
            //         trans_no: '',
            //         trans_code: '',
            //         bp_project_id: data.bp_project_id,
            //         total_amount: data?.total_amount,
            //         is_active: 1,
            //         created_by: userId,
            //         updated_by: userId,
            //         accounting: []
            //     };

            //     let total_amount = data.total_amount;
            //     let payment_on_account = data.payment_on_account;
            //     if (payment_on_account) {
            //         let payment_amount = data.payment_amount;
            //         total_amount = parseFloat(total_amount) + parseFloat(payment_amount);

            //     }


            //     if (data.bp_type != 3) {
            //         // Credit account entry
            //         const creditAccount = {
            //             gl_account_id: data.vendor_id,
            //             debit: null,
            //             credit: total_amount,
            //             tax_amount: null,
            //             gross_value: total_amount,
            //             bas_amount: total_amount,
            //             remarks: 'vendor',
            //             created_by: userId
            //         };
            //         journalData.accounting.push(creditAccount);
            //     }
            //     else {
            //         let items_details = data.items?.filter(item => item.gl_account_id) || [];

            //         let creditAccount = items_details.map(item => ({
            //             gl_account_id: item?.gl_account_id,
            //             debit: null,
            //             credit: Number(item?.total_payment),
            //             tax_amount: null,
            //             gross_value: Number(item?.total_payment),
            //             bas_amount: Number(item?.total_payment),
            //             remarks: 'Account',
            //             created_by: userId
            //         }));

            //         journalData.accounting.push(...creditAccount); // Spread to avoid nested arrays
            //     }

            //     if (payment_on_account) {
            //         let payment_amount = data.payment_amount;


            //         let bank_charges_gl_account_id = data.payment_means.bank_charges_gl_account_id;
            //         let bank_charges_amount = data.payment_means.bank_charges_amount;
            //         //Bank charges 
            //         let bc_debitAccount = {
            //             gl_account_id: bank_charges_gl_account_id,
            //             debit: Number(bank_charges_amount),
            //             credit: null,
            //             tax_amount: null,
            //             gross_value: Number(bank_charges_amount),
            //             bas_amount: Number(bank_charges_amount),
            //             remarks: 'Bank Charges',
            //             created_by: userId
            //         };

            //         journalData.accounting.push(bc_debitAccount); // Spread to avoid nested arrays
            //     }

            //     // Debit account entry
            //     // const debitAccount = {
            //     //   gl_account_id: 1154,
            //     //   debit: data?.total_amount,
            //     //   credit: null,
            //     //   tax_amount: data?.tax,
            //     //   gross_value: data?.total_amount,
            //     //   bas_amount: data?.total_amount,
            //     //   remarks: null,
            //     //   created_by: userId
            //     // };
            //     // journalData.accounting.push(debitAccount);
            //     // Debit account entry ----- cheque details
            //     let debit_gl_account_id = data.payment_means?.check_gl_account_id;
            //     let check_details = data.payment_means?.check_details?.filter(item => item.amount) || [];

            //     console.log("check_details:", check_details);

            //     if (check_details.length > 0) {
            //         let debitAccount = check_details.map(item => ({
            //             gl_account_id: item?.bank_gl_account_id || debit_gl_account_id,
            //             debit: Number(item?.amount),
            //             credit: null,
            //             tax_amount: null,
            //             gross_value: Number(item?.amount),
            //             bas_amount: Number(item?.amount),
            //             remarks: 'Cheque',
            //             created_by: userId
            //         }));

            //         journalData.accounting.push(...debitAccount); // Spread to avoid nested arrays
            //     }
            //     // Debit account entry ----- bank transfer
            //     let bank_transfer_gl_account_id = data.payment_means?.bank_transfer_gl_account_id
            //     let bank_transfer_total = data.payment_means?.bank_transfer_total;
            //     if (bank_transfer_gl_account_id) {
            //         let debitAccount1 = {
            //             gl_account_id: bank_transfer_gl_account_id,
            //             debit: bank_transfer_total,
            //             credit: null,
            //             tax_amount: null,
            //             gross_value: bank_transfer_total,
            //             bas_amount: bank_transfer_total,
            //             remarks: 'Bank Transfer',
            //             created_by: userId

            //         };
            //         journalData.accounting.push(debitAccount1);
            //     }
            //     // Debit account entry ----- Cash
            //     let cash_gl_account_id = data.payment_means?.cash_gl_account_id
            //     let cash_total = data.payment_means?.cash_total;
            //     if (cash_gl_account_id) {
            //         let debitAccount2 = {
            //             gl_account_id: cash_gl_account_id,
            //             debit: cash_total,
            //             credit: null,
            //             tax_amount: null,
            //             gross_value: cash_total,
            //             bas_amount: cash_total,
            //             remarks: 'Cash',
            //             created_by: userId

            //         };
            //         journalData.accounting.push(debitAccount2);
            //     }

            //     console.log("journalData.accounting:", journalData.accounting)

            //     const sum_of_credit = journalData.accounting.reduce((sum, item) => {
            //         return sum + (Number(item.credit) || 0);
            //     }, 0);

            //     const sum_of_debit = journalData.accounting.reduce((sum, item) => {
            //         return sum + (Number(item.debit) || 0);
            //     }, 0);
            //     console.log("journalData.sum_of_credit:", sum_of_credit)
            //     console.log("journalData.sum_of_debit:", sum_of_debit)
            //     // Compare with tolerance for floating-point errors
            //     const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
            //     if (!isBalanced) {
            //         await transaction.rollback();
            //         return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
            //             status: 'error',
            //             message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
            //         });
            //     }

            //     const journalId = await JournalEntry.create(journalData, req, transaction);
            //     await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

            //     await IncomingPayments.updateJournalID(incomingPaymentId, journalId, req, transaction);
            // }
            //   if (id) {
            //   //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
            //   await DocumentNumbering.updateNextNo(4170, null, req, transaction);
            // }
            //  await transaction.rollback();
            await transaction.commit();
            console.log('Transaction committed successfully.');

            //const result = await IncomingPayments.getAll(req);
            const result = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Bank Reconciliation created successfully', data: result });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback(); // Rollback on error
            console.log('Transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};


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

    const data = await BankReconciliation.getAllSearch(dataFilter, req);
    // for (let index = 0; index < data.records.length; index++) {
    //     const element = data.records[index];
    //   //  element.locations = await Location.getById(element.location_id, req);
    //     const company = await UsersBranch.getByBranchId(element.branch_id, req);
    //     element.company_name = company?.company_name || ''
    // }
    //console.log("data:", data);
    return data;
}


// Get all Reconciliations
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const incomingPayments = await BankReconciliation.getAll(req);
            res.status(200).json({ status: 'success', data: incomingPayments });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Reconciliation by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const incomingPayment = await BankReconciliation.getById(id, req);

            if (!incomingPayment) {
                return res.status(404).json({ status: 'error', message: 'Bank Reconciliation not found' });
            }

            // if (incomingPayment.vendor_id) {
            //     const vendor = await BusinessPartner.getById(incomingPayment.vendor_id, req);

            //     const contactPersons = await BPContactPerson.getByBpId(incomingPayment.vendor_id, req);
            //     vendor.contactPersons = contactPersons;

            //     incomingPayment.vendor = vendor;
            // }
            // const bp_project = await BpProject.getById(incomingPayment.bp_project_id, req);

            // incomingPayment.bp_project = bp_project;
            incomingPayment.gl_accounts = await ChartAccount.getById(incomingPayment.gl_account_id, req);
            // Fetch related Reconciliation items
            const items = await BankReconciliationItems.getByParentId(id, req);
            // if (incomingPayment.bp_type == 3) {
            //     for (let index = 0; index < items.length; index++) {
            //         const element = items[index];
            //         element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
            //     }
            // }
            incomingPayment.items = items;

            const payment_means = await PaymentMeans.getByBaseId("incoming_payments", id, req);
            if (payment_means) {
                payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
                payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
                payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
                payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
                payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
            }
            incomingPayment.payment_means = payment_means;

            res.status(200).json({ status: 'success', data: incomingPayment });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const purchaseRequest = await BankReconciliation.getLastItem(req);
            let nextItem = 1;
            if (purchaseRequest) {
                nextItem = parseInt(purchaseRequest.incoming_no) + 1;
            }


            res.status(200).json({ status: 'success', data: nextItem });

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update an Reconciliation record
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const userId = req.user.id;
            data.updated_by = userId;
            data.updated_at = new Date();

            await BankReconciliation.update(id, data, req);

            // Update Reconciliation items
            if (data.items && data.items.length > 0) {
                // Delete existing items
                await BankReconciliationItems.deleteByPaymentId(id, req);

                // Insert new items
                for (const item of data.items) {
                    item.incoming_payment_id = id;
                    item.created_by = userId;
                    item.created_at = new Date();
                    await BankReconciliationItems.create(item, req);
                }
            }

            if (data.payment_means) {
                await PaymentMeans.insertOrUpdate("incoming_payments", id, data.payment_means, userId, req);
            }
            // Journal entry start
            const journalData = {
                journal_no: 1,
                posting_date: data.posting_date,
                due_date: data.due_date,
                document_date: data.document_date,
                remarks: `Bank Reconciliations - ${data.vendor_id}`,
                origin: "IP",
                origin_no: id,
                trans_no: '',
                trans_code: '',
                bp_project_id: data.bp_project_id,
                total_amount: data?.total_amount,
                is_active: 1,
                created_by: userId,
                updated_by: userId,
                accounting: []
            };

            // Fetch vendor BP → accounts_receivable_id as control_account_id for vendor line
            const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
            const vendorControlAccount = vendorBP?.accounts_receivable_id || null;

            // Debit account — dynamic from payment_means (cheque/bank transfer/cash)
            const br_check_gl = data.payment_means?.check_gl_account_id;
            const br_bank_gl  = data.payment_means?.bank_transfer_gl_account_id;
            const br_cash_gl  = data.payment_means?.cash_gl_account_id;
            const br_debit_gl = br_check_gl || br_bank_gl || br_cash_gl;

            // Credit account entry — vendor
            const creditAccount = {
                gl_account_id: data.vendor_id,
                debit: null,
                credit: data?.total_amount,
                tax_amount: data?.tax,
                gross_value: data?.total,
                bas_amount: data?.total_amount,
                remarks: 'vendor',
                created_by: userId,
                control_account_id: vendorControlAccount  // remarks=vendor → accounts_receivable_id
            };
            journalData.accounting.push(creditAccount);

            // Debit account entry — dynamic
            const debitAccount = {
                gl_account_id: br_debit_gl,
                debit: data?.total_amount,
                credit: null,
                tax_amount: data?.tax,
                gross_value: data?.total_amount,
                bas_amount: data?.total_amount,
                remarks: null,
                created_by: userId,
                control_account_id: br_debit_gl  // not vendor → gl_account_id = control_account_id
            };
            journalData.accounting.push(debitAccount);

            const journalId = await JournalEntry.create(journalData, req);
            await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req);
            const result = await BankReconciliation.getAll(req);
            res.status(200).json({ status: 'success', message: 'Bank Reconciliation updated successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete an Reconciliation record
const deletePayment = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;

            // Delete related items
            await BankReconciliationItems.deleteByPaymentId(id, req);

            // Delete the payment record
            await BankReconciliation.delete(id, req);

            res.status(200).json({ status: 'success', message: 'Bank Reconciliation deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get dropdown data
const getDropdownData = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            // Implement your dropdown data fetching logic here
            // For example:
            const paymentTerms = await PaymentTerm.getAllDropDown(req);
            const costCenters = await CostCenter.getAllDropDown(req);
            const uomGroups = await UomGroup.getAllDropDown(req);
            const items = await Items.getAllDropDown(req);
            const taxGroups = await TaxGroups.getAllDropDown('Output Tax', req);

            const data = {
                paymentTerms,
                costCenters,
                uomGroups,
                items,
                taxGroups
            };

            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Search Reconciliations
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const filter = req.body;
            const results = await BankReconciliation.getAllSearch(filter, req);
            for (let index = 0; index < results.records.length; index++) {
                const element = results.records[index];
                element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
            }
            res.status(200).json({ status: 'success', data: results });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getCreditDebitByAccount = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { account_id, statement_date } = req.body;
            // const IP_results = await IncomingPayments.getCreditDebitByAccount(account_id, statement_date, req);
            // const OP_results = await OutgoingPayments.getCreditDebitByAccount(account_id, statement_date, req);
            const results = await JournalEntry.getCreditDebitByAccount(account_id, statement_date, req);
            //results = IP_results.concat(OP_results).concat(JE_results);
            let last_reconciled = await BankReconciliation.getByAccountId(account_id, req);
            let last_reconciled_balance = last_reconciled?.ending_statement_amount || 0;
            console.log("results:", results)
            res.status(200).json({ status: 'success', data: results, last_reconciled_balance: last_reconciled_balance });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getPurchaseCreditByVendor = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const results = await PurchaseCreditmemo.getPurchaseCreditByVendor(id, req);

            console.log("vendor_id:", id)
            console.log("results:", results)
            res.status(200).json({ status: 'success', data: results });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const incomingPayment = await BankReconciliation.getSearchDocumentNo(document_no, req);
            if (incomingPayment) {
                const vendor = await BusinessPartner.getById(incomingPayment.vendor_id, req);

                const contactPersons = await BPContactPerson.getByBpId(incomingPayment.vendor_id, req);
                vendor.contactPersons = contactPersons;
                const bp_project = await BpProject.getById(incomingPayment.bp_project_id, req);
                incomingPayment.vendor = vendor;
                incomingPayment.bp_project = bp_project;

                // Fetch related Reconciliation items
                const items = await BankReconciliationItems.getByParentId(incomingPayment.id, req);
                incomingPayment.items = items;

                const payment_means = await PaymentMeans.getByBaseId("incoming_payments", incomingPayment.id, req);
                if (payment_means) {
                    payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
                    payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
                    payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
                    payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
                    payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
                }
                incomingPayment.payment_means = payment_means;
            }

            res.status(200).json({ status: 'success', data: incomingPayment });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const salesOrder = await BankReconciliation.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: salesOrder });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getNextItem,
    update,
    deletePayment,
    getDropdownData,
    search,
    getCreditDebitByAccount,
    getPurchaseCreditByVendor,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo
};