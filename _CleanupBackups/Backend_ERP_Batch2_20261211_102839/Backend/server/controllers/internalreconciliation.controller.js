const { verifyToken } = require('../middleware/authJwt');
const InternalReconciliation = require('../models/InternalReconciliation');
const InternalReconciliationItems = require('../models/InternalReconciliationItems');
const JournalEntry = require('../models/JournalEntry');
const AdvPayment = require('../models/AdvPayment');
const BPContactPerson = require('../models/BPContactPerson');
const BpProject = require('../models/BpProject');
const BpOpening = require('../models/BpOpening');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const SalesCredit = require('../models/SalesCredit');
const SalesInvoice = require('../models/SalesInvoice');
const TaxGroups = require('../models/TaxGroups');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const getConnection = require('../server');
const BusinessPartner = require('../models/BusinessPartner');
const sql = require('mssql');

// Recalculates is_reconciled + remaining_reconcile_amount for one Incoming Payment
const refreshIncomingPaymentReconcile = async (transaction, ipId) => {
    const id = parseInt(ipId, 10);
    if (isNaN(id)) return;
    await new sql.Request(transaction)
        .input('ip_id', sql.Int, id)
        .query(`
            UPDATE ip
            SET is_reconciled = CASE WHEN c.reconciled >= ISNULL(ip.total_amount,0) - 0.001 THEN 1 ELSE 0 END,
                remaining_reconcile_amount = CASE WHEN ISNULL(ip.total_amount,0) - c.reconciled > 0.001
                                                  THEN ISNULL(ip.total_amount,0) - c.reconciled ELSE 0 END
            FROM incoming_payments ip
            OUTER APPLY (
                SELECT ISNULL(SUM(ABS(IRI.amount_to_reconcile)), 0) AS rec
                FROM internal_reconciliation_items IRI
                INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
                WHERE IRI.origin = 'IP' AND IRI.origin_no = CAST(ip.id AS NVARCHAR(50))
                  AND ISNULL(IR.status, '') != 'Cancelled'
            ) r
            CROSS APPLY (
                SELECT CASE WHEN ISNULL(ip.payment_on_account, 0) = 1
                            THEN r.rec
                            ELSE ISNULL(ip.applied_amount, 0) + r.rec END AS reconciled
            ) c
            WHERE ip.id = @ip_id
        `);
};

// Recalculates is_reconciled + remaining_reconcile_amount for one Outgoing Payment
const refreshOutgoingPaymentReconcile = async (transaction, opId) => {
    const id = parseInt(opId, 10);
    if (isNaN(id)) return;
    await new sql.Request(transaction)
        .input('op_id', sql.Int, id)
        .query(`
            UPDATE op
            SET is_reconciled = CASE WHEN c.reconciled >= ISNULL(op.total_amount,0) - 0.001 THEN 1 ELSE 0 END,
                remaining_reconcile_amount = CASE WHEN ISNULL(op.total_amount,0) - c.reconciled > 0.001
                                                  THEN ISNULL(op.total_amount,0) - c.reconciled ELSE 0 END
            FROM outgoing_payments op
            OUTER APPLY (
                SELECT ISNULL(SUM(ABS(IRI.amount_to_reconcile)), 0) AS rec
                FROM internal_reconciliation_items IRI
                INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
                WHERE IRI.origin = 'OP' AND IRI.origin_no = CAST(op.id AS NVARCHAR(50))
                  AND ISNULL(IR.status, '') != 'Cancelled'
            ) r
            CROSS APPLY (
                SELECT CASE WHEN ISNULL(op.payment_on_account, 0) = 1
                            THEN r.rec
                            ELSE ISNULL(op.applied_amount, 0) + r.rec END AS reconciled
            ) c
            WHERE op.id = @op_id
        `);
};

const refreshCreditMemoReconcile = async (transaction, creditNo) => {
    if (!creditNo) return;
    await new sql.Request(transaction)
        .input('credit_no', sql.NVarChar, String(creditNo))
        .query(`
            UPDATE scm
            SET is_reconciled = CASE WHEN c.remaining <= 0.001 THEN 1 ELSE 0 END,
                remaining_reconcile_amount = CASE WHEN c.remaining > 0.001 THEN c.remaining ELSE 0 END
            FROM sales_creditmemo scm
            CROSS APPLY (
                SELECT ISNULL(scm.total, 0) - ISNULL(scm.paid_amount, 0) AS remaining
            ) c
            WHERE scm.credit_no = @credit_no
        `);
};

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();
            const dbInfo = await new sql.Request(transaction).query('SELECT @@SERVERNAME AS srv, DB_NAME() AS db');
            console.log('BACKEND CONNECTED TO:', dbInfo.recordset[0]);

            const nextItem = await InternalReconciliation.getLastItem(req);
            if (nextItem) {
                data.reconcile_no = nextItem;
            }

            const reconciliationId = await InternalReconciliation.create(data, req, transaction);

            const itemsDetails = data.items?.filter(item => item.selected) || [];
            if (itemsDetails.length > 0) {
                await InternalReconciliationItems.insertMultiple(
                    reconciliationId,
                    itemsDetails,
                    req,
                    transaction,
                    data.total_reconciled || 0
                );

                // Refresh reconcile flag/remaining amount of each Incoming Payment used
                for (const item of itemsDetails) {
                    if (item.origin === 'IP') {
                        await refreshIncomingPaymentReconcile(transaction, item.origin_no);
                    } else if (item.origin === 'CM' || item.origin === 'SCM') {
                        await refreshCreditMemoReconcile(transaction, item.origin_no);
                    } else if (item.origin === 'OP') {
                        await refreshOutgoingPaymentReconcile(transaction, item.origin_no);
                    }
                }
            }

            await transaction.commit();
            console.log('Transaction committed successfully.');

            res.status(201).json({ status: 'success', message: 'Internal Reconciliation created successfully', data: { id: reconciliationId } });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const result = await InternalReconciliation.getAll(req);
            res.status(200).json({ status: 'success', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const reconciliation = await InternalReconciliation.getById(id, req);

            if (!reconciliation) {
                return res.status(404).json({ status: 'error', message: 'Internal Reconciliation not found' });
            }

            const items = await InternalReconciliationItems.getByParentId(id, req);
            reconciliation.items = items;

            res.status(200).json({ status: 'success', data: reconciliation });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const nextItem = await InternalReconciliation.getLastItem(req);
            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const update = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const userId = req.user.id;
            data.updated_by = userId;

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // 1. Get old items before deleting them to revert their is_internal_reconsilation status
            const oldItems = await InternalReconciliationItems.getByParentId(id, req);
            for (const item of oldItems) {
                if (item.origin === 'SI' || item.origin === 'Sales Invoice') {
                    const revertReq = new sql.Request(transaction);
                    await revertReq
                        .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                        .query('UPDATE sales_invoice SET is_internal_reconsilation = 0 WHERE invoice_no = @invoice_no');
                } else if (item.origin === 'PI' || item.origin === 'Purchase Invoice') {
                    const revertReq = new sql.Request(transaction);
                    await revertReq
                        .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                        .query('UPDATE purchase_invoice SET is_internal_reconsilation = 0 WHERE invoice_no = @invoice_no');
                }
            }

            // Also reset journal_entry_accounting lines associated with this reconciliation parent id
            const resetJeaReq = new sql.Request(transaction);
            await resetJeaReq
                .input('parent_id', sql.Int, id)
                .query('UPDATE journal_entry_accounting SET is_internal_reconsilation = 0, base_id = NULL, base_line_id = NULL WHERE base_id = @parent_id');

            await InternalReconciliation.update(id, data, req, transaction);

            await InternalReconciliationItems.deleteByParentId(id, req, transaction);

            const itemsDetails = data.items?.filter(item => item.selected) || [];
            if (itemsDetails.length > 0) {
                await InternalReconciliationItems.insertMultiple(
                    id,
                    itemsDetails,
                    req,
                    transaction,
                    data.total_reconciled || 0
                );

                // Set is_internal_reconsilation = 1 (true) for newly selected invoices
                for (const item of itemsDetails) {
                    if (item.origin === 'SI' || item.origin === 'Sales Invoice' || item.document_type === 'SI') {
                        const updateReq = new sql.Request(transaction);
                        await updateReq
                            .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                            .query('UPDATE sales_invoice SET is_internal_reconsilation = 1 WHERE invoice_no = @invoice_no');
                    } else if (item.origin === 'PI' || item.origin === 'Purchase Invoice' || item.document_type === 'PI') {
                        const updateReq = new sql.Request(transaction);
                        await updateReq
                            .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                            .query('UPDATE purchase_invoice SET is_internal_reconsilation = 1 WHERE invoice_no = @invoice_no');
                    }
                }
            }

            // Refresh every Incoming Payment touched by the old OR the new items
            const ipIds = new Set([
                ...oldItems.filter(i => i.origin === 'IP').map(i => String(i.origin_no)),
                ...itemsDetails.filter(i => i.origin === 'IP').map(i => String(i.origin_no))
            ]);
            for (const ipId of ipIds) {
                await refreshIncomingPaymentReconcile(transaction, ipId);
            }

            // Refresh every Credit Memo touched by the old OR the new items
            const cmNos = new Set([
                ...oldItems.filter(i => i.origin === 'CM' || i.origin === 'SCM').map(i => String(i.origin_no)),
                ...itemsDetails.filter(i => i.origin === 'CM' || i.origin === 'SCM').map(i => String(i.origin_no))
            ]);
            // Refresh every Outgoing Payment touched by the old OR the new items
            const opIds = new Set([
                ...oldItems.filter(i => i.origin === 'OP').map(i => String(i.origin_no)),
                ...itemsDetails.filter(i => i.origin === 'OP').map(i => String(i.origin_no))
            ]);
            for (const opId of opIds) {
                await refreshOutgoingPaymentReconcile(transaction, opId);
            }

            await transaction.commit();
            res.status(200).json({ status: 'success', message: 'Internal Reconciliation updated successfully' });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const filter = req.body;
            const results = await InternalReconciliation.getAllSearch(filter, req);
            res.status(200).json({ status: 'success', data: results });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


// const getTransactionsByBP = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { bp_type, bp_id } = req.params;
//             let results = [];
//             if (bp_type.toLowerCase() === 'supplier' || bp_type.toLowerCase() === 'supplier_vendor') {
//                 const PurchaseInvoice = require('../models/PurchaseInvoice');
//                 results = await PurchaseInvoice.getInvoiceByVendor(bp_id, req);

//             } else {
//                 const SalesInvoice = require('../models/SalesInvoice');
//                 results = await SalesInvoice.getInvoiceByVendor(bp_id, req);
//             }

//             results = results.filter(
//                 item => !item.is_internal_reconsilation && parseFloat(item.balance_due || item.balance_amount || 0) !== 0
//             );

//             const formatted = results.map((item, idx) => {
//                 const isPI = (item.document_type || '').toUpperCase() === 'PI' || (item.document_type || '').toLowerCase() === 'purchase invoice';
//                 const exchangeRate = parseFloat(item.exchange_rate || 1) || 1;
//                 const balanceDue = parseFloat(item.balance_due || 0) * exchangeRate;
//                 const amount = parseFloat(item.total || 0) * exchangeRate;

//                 return {
//                     id: item.invoice_id || item.id,
//                     s_no: idx + 1,
//                     selected: false,
//                     origin: item.document_type || 'SI',
//                     origin_no: item.document_no || '',
//                     document_id: item.invoice_id || item.id,
//                     document_type: item.document_type || 'SI',
//                     posting_date: item.document_date || '',
//                     due_date: item.document_date || '',
//                     amount: amount,
//                     balance_due: balanceDue,
//                     amount_to_reconcile: balanceDue,
//                     debit: isPI ? 0 : balanceDue,
//                     credit: isPI ? balanceDue : 0,
//                     details: item.remarks || ''
//                 };
//             });

//             const pool = await getConnection(req);
//             const opResult = await pool.request()
//                 .input('bp_id', sql.Int, bp_id)
//                 .input('bp_type', sql.NVarChar, bp_type)
//                 .query(`
//                     SELECT 
//                         B.id,
//                         B.bp_id,
//                         A.document_no,
//                         FORMAT(B.invoice_date, 'yyyy-MM-dd') AS invoice_date,
//                         FORMAT(B.due_date, 'yyyy-MM-dd') AS due_date,
//                         B.opening_balance,
//                        -- B.balance_amount,
//                         A.balance_amount,
//                         B.remarks,
//                         B.invoice_no
//                     FROM bp_opening_items B
//                     INNER JOIN bp_opening A ON A.id = B.bp_opening_id
//                     WHERE B.bp_id = @bp_id
//                       AND LOWER(A.bp_type) = LOWER(@bp_type)
//                       AND A.balance_amount !=0
//                       AND A.is_active = 1
//                       AND ISNULL(B.status, 'Open') = 'Open'
//                     ORDER BY B.id DESC
//                 `);

//             if (opResult.recordset.length > 0) {
//                 opResult.recordset.forEach((opItem) => {
//                     const balanceAmount = parseFloat(opItem.balance_amount || 0);
//                     const openingBalance = parseFloat(opItem.opening_balance || 0);

//                     let debit = 0;
//                     let credit = 0;
//                     console.log("balanceAmount", balanceAmount)
//                     if (balanceAmount < 0) {
//                         debit = 0;
//                         credit = Math.abs(balanceAmount);
//                     } else {
//                         debit = balanceAmount;
//                         credit = 0;
//                     }

//                     const formattedOpItem = {
//                         id: opItem.id,
//                         s_no: formatted.length + 1,
//                         selected: false,
//                         origin: 'OB',
//                         origin_no: opItem.document_no || opItem.invoice_no || '',
//                         document_id: opItem.id,
//                         document_type: 'OB',
//                         posting_date: opItem.invoice_date || '',
//                         due_date: opItem.due_date || opItem.invoice_date || '',
//                         amount: openingBalance,
//                         balance_due: debit !== 0 ? debit : credit,
//                         amount_to_reconcile: balanceAmount,
//                         debit: debit,
//                         credit: credit,
//                         details: opItem.remarks || 'Opening Balance',
//                         bp_type: bp_type
//                     };
//                     formatted.push(formattedOpItem);
//                 });
//             }


//             const jvResult = await pool.request()
//                 .input('bp_id', sql.Int, bp_id)
//                 .query(`
//                     SELECT 
//                         JVA.id AS jva_id,
//                         JV.id AS jv_id,
//                         JV.journal_no,
//                         FORMAT(JV.posting_date, 'yyyy-MM-dd') AS posting_date,
//                         FORMAT(JV.document_date, 'yyyy-MM-dd') AS document_date,
//                         COALESCE(JVA.debit, 0) AS debit,
//                         COALESCE(JVA.credit, 0) AS credit,
//                         JVA.remarks,
//                         ABS(COALESCE(JVA.debit, 0) - COALESCE(JVA.credit, 0) - ISNULL(Recons.total_reconciled, 0)) AS balance_due
//                     FROM journal_voucher_accounting JVA
//                     INNER JOIN journal_voucher JV ON JV.id = JVA.journal_id
//                     LEFT JOIN (
//                         SELECT IRI.origin_no, SUM(IRI.amount_to_reconcile) AS total_reconciled
//                         FROM internal_reconciliation_items IRI
//                         INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
//                         WHERE IRI.origin = 'JV' AND IR.bp_id = @bp_id
//                         GROUP BY IRI.origin_no
//                     ) Recons ON Recons.origin_no = CAST(JV.journal_no AS NVARCHAR(50))
//                     WHERE JVA.gl_account_id = @bp_id
//                       AND ISNULL(JV.is_active, 1) = 1
//                       AND (JV.is_internal_reconsilation = 0 OR JV.is_internal_reconsilation IS NULL)
//                       AND ABS(COALESCE(JVA.debit, 0) - COALESCE(JVA.credit, 0) - ISNULL(Recons.total_reconciled, 0)) > 0.001
//                     ORDER BY JVA.id DESC
//                 `);

//             if (jvResult.recordset.length > 0) {
//                 jvResult.recordset.forEach((jvItem) => {
//                     const balanceDue = parseFloat(jvItem.balance_due || 0);
//                     const debit = parseFloat(jvItem.debit || 0);
//                     const credit = parseFloat(jvItem.credit || 0);

//                     const formattedJvItem = {
//                         id: jvItem.jva_id,
//                         s_no: formatted.length + 1,
//                         selected: false,
//                         origin: 'JV',
//                         origin_no: jvItem.journal_no ? jvItem.journal_no.toString() : '',
//                         document_id: jvItem.jva_id,
//                         document_type: 'JV',
//                         posting_date: jvItem.posting_date || jvItem.document_date || '',
//                         due_date: jvItem.posting_date || jvItem.document_date || '',
//                         amount: debit !== 0 ? debit : credit,
//                         balance_due: balanceDue,
//                         amount_to_reconcile: balanceDue,
//                         debit: debit,
//                         credit: credit,
//                         details: jvItem.remarks || 'Journal Voucher'
//                     };
//                     formatted.push(formattedJvItem);
//                 });
//             }

//             res.status(200).json({ status: 'success', data: formatted });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };




const getTransactionsByBP = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { bp_type, bp_id } = req.params;
            const pool = await getConnection(req);

            // ============================================================
            // ACCOUNT RECONCILIATION (G/L Account)
            // ============================================================
            if (bp_type && bp_type.toLowerCase() === 'account') {
                const accountResult = await pool.request()
                    .input('account_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            jea.id AS jea_id,
                            je.id AS journal_id,
                            je.journal_no,
                            FORMAT(je.posting_date, 'yyyy-MM-dd') AS posting_date,
                            FORMAT(ISNULL(je.document_date, je.posting_date), 'yyyy-MM-dd') AS document_date,
                            FORMAT(je.due_date, 'yyyy-MM-dd') AS due_date,
                            ISNULL(jea.debit, 0) AS debit,
                            ISNULL(jea.credit, 0) AS credit,
                            je.origin,
                            je.origin_no,
                            je.ref1,
                            je.ref2,
                            je.ref3,
                            jea.remarks AS line_remarks,
                            je.remarks AS journal_remarks,
                            (CASE 
                                WHEN ISNULL(jea.debit, 0) > 0 THEN ISNULL(jea.debit, 0) - ISNULL(Recons.total_reconciled, 0)
                                ELSE ISNULL(jea.credit, 0) - ISNULL(Recons.total_reconciled, 0)
                            END) AS remaining_balance
                        FROM journal_entry_accounting jea
                        INNER JOIN journal_entry je ON je.id = jea.journal_id
                        LEFT JOIN (
                            SELECT IRI.origin_no, SUM(ABS(IRI.amount_to_reconcile)) AS total_reconciled
                            FROM internal_reconciliation_items IRI
                            INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
                            WHERE IRI.origin = 'JE' AND ISNULL(IR.status, '') != 'Cancelled'
                            GROUP BY IRI.origin_no
                        ) Recons ON Recons.origin_no = CAST(jea.id AS NVARCHAR(50))
                        WHERE (jea.gl_account_id = @account_id OR jea.control_account_id = @account_id)
                          AND ISNULL(je.is_active, 1) = 1
                          AND ISNULL(jea.is_internal_reconsilation, 0) = 0
                          AND (
                              (ISNULL(jea.debit, 0) > 0 AND (ISNULL(jea.debit, 0) - ISNULL(Recons.total_reconciled, 0)) > 0.001)
                              OR
                              (ISNULL(jea.credit, 0) > 0 AND (ISNULL(jea.credit, 0) - ISNULL(Recons.total_reconciled, 0)) > 0.001)
                          )
                        ORDER BY je.posting_date ASC, je.id ASC, jea.id ASC
                    `);

                const formatted = accountResult.recordset.map((row, index) => {
                    const isDebit = parseFloat(row.debit || 0) > 0;
                    const remBal = parseFloat(row.remaining_balance || 0);
                    const docNo = row.journal_no ? row.journal_no.toString() : (row.ref1 || row.origin_no || '');
                    const displayDocNo = row.ref1 || row.journal_no || row.origin_no || row.jea_id.toString();
                    return {
                        id: row.jea_id,
                        s_no: index + 1,
                        selected: false,
                        origin: 'JE',
                        origin_display: row.origin || 'JE',
                        origin_no: row.jea_id.toString(),
                        document_id: row.jea_id,
                        document_type: row.origin || 'Journal Entry',
                        document_type_code: row.origin || 'JE',
                        document_no: docNo,
                        display_document_no: displayDocNo,
                        document_date: row.document_date || row.posting_date || '',
                        posting_date: row.posting_date || '',
                        due_date: row.due_date || row.posting_date || '',
                        balance_due: isDebit ? remBal : -remBal,
                        amount_to_reconcile: remBal.toFixed(3),
                        debit: isDebit ? remBal : 0,
                        credit: !isDebit ? remBal : 0,
                        journal_entry_accounting_id: row.jea_id,
                        details: row.line_remarks || row.journal_remarks || row.ref1 || 'Journal Entry',
                        bp_type: bp_type,
                        status: 'Open',
                        total: isDebit ? parseFloat(row.debit) : parseFloat(row.credit),
                        amount: isDebit ? parseFloat(row.debit) : parseFloat(row.credit)
                    };
                });

                return res.status(200).json({
                    status: 'success',
                    data: formatted,
                    total: formatted.length
                });
            }

            const isSupplier = bp_type.toLowerCase() === 'supplier' || bp_type.toLowerCase() === 'supplier_vendor';
            const bpData = await BusinessPartner.getById(bp_id, req);
            const gl_account_id = bpData?.accounts_receivable_id || null;

            let results = [];

            // ============================================================
            // 1. SALES INVOICES (for Customers)
            // ============================================================
            if (!isSupplier) {
                const siResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            id,
                            invoice_no AS document_no,
                            FORMAT(invoice_date, 'yyyy-MM-dd') AS document_date,
                            FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
                            total,
                            balance_amount AS balance_due,
                            status,
                            remarks,
                            'SI' AS document_type_code,
                            'Sales Invoice' AS document_type
                        FROM sales_invoice
                        WHERE customer_id = @bp_id 
                          AND status NOT IN ('Cancelled', 'Closed')
                          AND (balance_amount IS NULL OR balance_amount > 0)
                        ORDER BY invoice_date DESC
                    `);

                results = results.concat(siResult.recordset.map(item => ({
                    ...item,
                    origin: 'SI',
                    origin_no: item.document_no,
                    debit: parseFloat(item.balance_due || 0),
                    credit: 0,
                    journal_entry_accounting_id: null,
                    details: item.remarks || ''
                })));
            }

            // ============================================================
            // 2c. PURCHASE CREDIT MEMO (for Suppliers)
            // ============================================================
            if (isSupplier) {
                const pcmResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            id,
                            credit_no AS document_no,
                            FORMAT(credit_date, 'yyyy-MM-dd') AS document_date,
                            FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
                            total * ISNULL(exchange_rate, 1) AS total,
                            balance_amount * ISNULL(exchange_rate, 1) AS balance_due,
                            status,
                            remarks,
                            'PCM' AS document_type_code,
                            'Purchase Credit Memo' AS document_type
                        FROM purchase_creditmemo
                        WHERE vendor_id = @bp_id 
                          AND status NOT IN ('Cancelled', 'Closed')
                          AND (balance_amount IS NULL OR balance_amount > 0)
                          AND is_active = 1
                        ORDER BY credit_date DESC
                    `);

                results = results.concat(pcmResult.recordset.map(item => ({
                    ...item,
                    origin: 'PCM',
                    origin_no: item.document_no,
                    debit: parseFloat(item.balance_due || 0),
                    credit: 0,
                    journal_entry_accounting_id: null,
                    details: item.remarks || ''
                })));
            }

            // ============================================================
            // 2. PURCHASE INVOICES (for Suppliers)
            // ============================================================
            if (isSupplier) {
                const piResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            id,
                            invoice_no AS document_no,
                            FORMAT(invoice_date, 'yyyy-MM-dd') AS document_date,
                            FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
                            total,
                            balance_amount * ISNULL(exchange_rate, 1) AS balance_due,
                            status,
                            remarks,
                            'PI' AS document_type_code,
                            'Purchase Invoice' AS document_type
                        FROM purchase_invoice
                        WHERE vendor_id = @bp_id 
                          AND status NOT IN ('Cancelled', 'Closed')
                          AND (balance_amount IS NULL OR balance_amount > 0)
                        ORDER BY invoice_date DESC
                    `);

                results = results.concat(piResult.recordset.map(item => ({
                    ...item,
                    origin: 'PI',
                    origin_no: item.document_no,
                    debit: 0,
                    credit: parseFloat(item.balance_due || 0),
                    journal_entry_accounting_id: null,
                    details: item.remarks || ''
                })));
            }
            // ============================================================
            // 2b. SALES CREDIT MEMOS (for Customers)
            // ============================================================
            if (!isSupplier) {
                const cmResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            id,
                            credit_no AS document_no,
                            FORMAT(credit_date, 'yyyy-MM-dd') AS document_date,
                            FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
                            total,
                            balance_amount AS balance_due,
                            status,
                            remarks,
                            'CM' AS document_type_code,
                            'Credit Memo' AS document_type
                        FROM sales_creditmemo
                        WHERE customer_id = @bp_id 
                          AND status NOT IN ('Cancelled', 'Closed')
                          AND (balance_amount IS NULL OR balance_amount > 0)
                        ORDER BY credit_date DESC
                    `);

                results = results.concat(cmResult.recordset.map(item => ({
                    ...item,
                    origin: 'CM',
                    origin_no: item.document_no,
                    debit: 0,
                    credit: parseFloat(item.balance_due || 0),
                    journal_entry_accounting_id: null,
                    details: item.remarks || ''
                })));
            }

            // ============================================================
            // 3. INCOMING PAYMENTS (for Customers and Suppliers) - Payment on Account ONLY
            // ============================================================
            if (true) {
                const ipResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                  SELECT 
    jea.journal_id AS id,
    je.origin_no AS document_no,
    ip.incoming_no AS display_document_no,
    FORMAT(je.posting_date, 'yyyy-MM-dd') AS document_date,
    FORMAT(je.due_date, 'yyyy-MM-dd') AS due_date,
    je.total_amount,
    (ABS(jea.credit) - ISNULL(Recons.total_reconciled, 0)) AS balance_due,
    'Open' AS status,
    je.remarks,
    'IP' AS document_type_code,
    'Incoming Payment (On Account)' AS document_type,
    1 AS payment_on_account,
    jea.id AS journal_entry_accounting_id
FROM journal_entry je
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN incoming_payments ip ON ip.id = je.origin_no AND je.origin = 'IP'
LEFT JOIN (
    SELECT IRI.origin_no, SUM(ABS(IRI.amount_to_reconcile)) AS total_reconciled
    FROM internal_reconciliation_items IRI
    INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
    WHERE IRI.origin = 'IP' AND ISNULL(IR.status, '') != 'Cancelled'
    GROUP BY IRI.origin_no
) Recons ON Recons.origin_no = CAST(je.origin_no AS NVARCHAR(50))
        WHERE ip.vendor_id = @bp_id
          AND (ip.payment_on_account = 1 OR ISNULL(ip.applied_amount, 0) < ip.total_amount)
          AND jea.gl_account_id = @bp_id
  AND CAST(jea.remarks AS VARCHAR(MAX)) IN ('vendor', 'customer')
  AND (ABS(jea.credit) - ISNULL(Recons.total_reconciled, 0)) > 0.001
                    `);

                results = results.concat(ipResult.recordset.map(item => ({
                    ...item,
                    origin: 'IP',
                    origin_no: item.document_no,
                    debit: 0,
                    credit: -parseFloat(item.balance_due || 0),
                    journal_entry_accounting_id: item.journal_entry_accounting_id || null,
                    details: item.remarks || 'Payment on Account'
                })));
            }

            // ============================================================
            // 4. OUTGOING PAYMENTS (for Suppliers AND Customers - refunds)
            // ============================================================
            if (true) {
                const opResult = await pool.request()
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
            SELECT 
                op.id,
                op.outgoing_no AS document_no,
                FORMAT(op.document_date, 'yyyy-MM-dd') AS document_date,
                FORMAT(op.due_date, 'yyyy-MM-dd') AS due_date,
                op.total_amount,
                (op.total_amount - ISNULL(Recons.total_reconciled, 0)) AS balance_due,
                op.status,
                op.remarks,
                'OP' AS document_type_code,
                'Outgoing Payment' AS document_type
            FROM outgoing_payments op
            LEFT JOIN (
                SELECT IRI.origin_no, SUM(IRI.amount_to_reconcile) AS total_reconciled
                FROM internal_reconciliation_items IRI
                INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
                WHERE IRI.origin = 'OP' AND ISNULL(IR.status, '') != 'Cancelled'
                GROUP BY IRI.origin_no
            ) Recons ON Recons.origin_no = CAST(op.id AS NVARCHAR(50))
            WHERE op.vendor_id = @bp_id 
            AND (op.payment_on_account = 1 OR ISNULL(op.applied_amount, 0) < op.total_amount)
            AND (op.total_amount - ISNULL(Recons.total_reconciled, 0)) > 0.001
            ORDER BY op.document_date DESC
        `);

                results = results.concat(opResult.recordset.map(item => ({
                    ...item,
                    origin: 'OP',
                    // FIX: origin_no must be the outgoing payment's unique id, not its
                    // document number (outgoing_no) — outgoing_no is not unique across
                    // outgoing_payments rows, so using it as the reconciliation key made
                    // the Recons join above (and downstream aging/history reads) match
                    // the wrong physical payment whenever two payments shared a number.
                    origin_no: item.id,
                    debit: parseFloat(item.balance_due || 0),
                    credit: 0,
                    journal_entry_accounting_id: null,
                    details: item.remarks || ''
                })));
            }

            // ============================================================
            // 4b. JOURNAL ENTRY (direct JE postings)
            // ============================================================
            if (gl_account_id) {
                const jeResult = await pool.request()
                    .input('gl_account_id', sql.Int, gl_account_id)
                    .input('bp_id', sql.Int, bp_id)
                    .query(`
                        SELECT 
                            jea.id AS jea_id,
                            je.journal_no AS document_no,
                            FORMAT(je.posting_date, 'yyyy-MM-dd') AS document_date,
                            FORMAT(je.due_date, 'yyyy-MM-dd') AS due_date,
                            ISNULL(jea.debit, 0) AS debit,
                            ISNULL(jea.credit, 0) AS credit,
                            jea.remarks,
                            (ABS(ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) - ISNULL(Recons.total_reconciled, 0)) AS balance_due
                        FROM journal_entry_accounting jea
                        INNER JOIN journal_entry je ON je.id = jea.journal_id
                        LEFT JOIN (
                            SELECT IRI.origin_no, SUM(IRI.amount_to_reconcile) AS total_reconciled
                            FROM internal_reconciliation_items IRI
                            INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
                            WHERE IRI.origin = 'JE' AND ISNULL(IR.status, '') != 'Cancelled'
                            GROUP BY IRI.origin_no
                        ) Recons ON Recons.origin_no = CAST(jea.id AS NVARCHAR(50))
                         WHERE jea.gl_account_id = @bp_id
                          AND jea.control_account_id = @gl_account_id
                          AND je.origin = 'JE'
                          AND ISNULL(je.is_active, 1) = 1
                          AND ISNULL(jea.is_internal_reconsilation, 0) = 0
                          AND (ABS(ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) - ISNULL(Recons.total_reconciled, 0)) > 0.001
                    `);

                results = results.concat(jeResult.recordset.map(item => ({
                    ...item,
                    origin: 'JE',
                    origin_no: item.jea_id ? item.jea_id.toString() : '',
                    debit: parseFloat(item.debit || 0),
                    credit: parseFloat(item.credit || 0),
                    journal_entry_accounting_id: item.jea_id || null,
                    details: item.remarks || 'Journal Entry'
                })));
            }

            // ============================================================
            // 5. OPENING BALANCE (for both Customer & Supplier)
            // ============================================================
            const obResult = await pool.request()
                .input('bp_id', sql.Int, bp_id)
                .query(`
                    SELECT 
                        bpoi.id,
                        bpo.document_no,
                        FORMAT(bpo.document_date, 'yyyy-MM-dd') AS document_date,
                        bpoi.opening_balance AS balance_due,
                        bpoi.invoice_no,
                        bpoi.remarks,
                        'OB' AS document_type_code,
                        'Opening Balance' AS document_type,
                        'Open' AS status
                        FROM bp_opening bpo
                        INNER JOIN bp_opening_items bpoi ON bpo.id = bpoi.bp_opening_id
                    WHERE bpoi.bp_id = @bp_id 
                      AND bpoi.opening_balance != 0
                    ORDER BY bpo.document_date DESC
                `);

            results = results.concat(obResult.recordset.map(item => {
                const balance = parseFloat(item.balance_due || 0);
                return {
                    ...item,
                    origin: 'OB',
                    origin_no: item.document_no,
                    document_no: item.document_no,
                    balance_due: balance,
                    debit: balance > 0 ? balance : 0,
                    credit: balance < 0 ? Math.abs(balance) : 0,
                    journal_entry_accounting_id: null,
                    details: item.remarks || item.invoice_no || 'Opening Balance'
                };
            }));

            // ============================================================
            // FORMAT FINAL RESPONSE
            // ============================================================
            const formatted = results.map((item, index) => ({
                id: item.id,
                s_no: index + 1,
                selected: false,
                origin: item.origin,
                origin_no: item.origin_no || item.document_no,
                document_id: item.id,
                document_type: item.document_type,
                document_type_code: item.document_type_code,
                document_no: item.document_no,
                display_document_no: item.display_document_no || item.document_no,
                document_date: item.document_date || '',
                posting_date: item.document_date || '',
                due_date: item.due_date || '',
                balance_due: parseFloat(item.balance_due || 0),
                amount_to_reconcile: Math.abs(parseFloat(item.balance_due || 0)).toFixed(3),
                debit: parseFloat(item.debit || 0),
                credit: parseFloat(item.credit || 0),
                journal_entry_accounting_id: item.journal_entry_accounting_id || null,
                details: item.details || '',
                bp_type: bp_type,
                status: item.status || 'Open',
                total: item.total || 0
            }));

            formatted.sort((a, b) => {
                const dateA = new Date(a.document_date);
                const dateB = new Date(b.document_date);
                return dateA - dateB;
            });

            res.status(200).json({
                status: 'success',
                data: formatted,
                total: formatted.length
            });
        });
    } catch (error) {
        console.error('Error in getTransactionsByBP:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
// const getTransactionsByBP = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { bp_type, bp_id } = req.params;
//             const pool = await getConnection(req);
//             const isSupplier = bp_type.toLowerCase() === 'supplier' || bp_type.toLowerCase() === 'supplier_vendor';

//             let results = [];

//             // ============================================================
//             // 1. SALES INVOICES (for Customers)
//             // ============================================================
//             if (!isSupplier) {
//                 const siResult = await pool.request()
//                     .input('bp_id', sql.Int, bp_id)
//                     .query(`
//                         SELECT 
//                             id,
//                             invoice_no AS document_no,
//                             FORMAT(invoice_date, 'yyyy-MM-dd') AS document_date,
//                             FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
//                             total,
//                             balance_amount AS balance_due,
//                             status,
//                             remarks,
//                             'SI' AS document_type_code,
//                             'Sales Invoice' AS document_type
//                         FROM sales_invoice
//                         WHERE customer_id = @bp_id 
//                           AND status NOT IN ('Cancelled', 'Closed')
//                           AND (balance_amount IS NULL OR balance_amount > 0)
//                         ORDER BY invoice_date DESC
//                     `);

//                 results = results.concat(siResult.recordset.map(item => ({
//                     ...item,
//                     origin: 'SI',
//                     origin_no: item.document_no,
//                     debit: parseFloat(item.balance_due || 0),
//                     credit: 0,
//                     journal_entry_accounting_id: null,
//                     details: item.remarks || ''
//                 })));
//             }

//             // ============================================================
//             // 2. PURCHASE INVOICES (for Suppliers)
//             // ============================================================
//             if (isSupplier) {
//                 const piResult = await pool.request()
//                     .input('bp_id', sql.Int, bp_id)
//                     .query(`
//                         SELECT 
//                             id,
//                             invoice_no AS document_no,
//                             FORMAT(invoice_date, 'yyyy-MM-dd') AS document_date,
//                             FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
//                             total,
//                             balance_amount AS balance_due,
//                             status,
//                             remarks,
//                             'PI' AS document_type_code,
//                             'Purchase Invoice' AS document_type
//                         FROM purchase_invoice
//                         WHERE vendor_id = @bp_id 
//                           AND status NOT IN ('Cancelled', 'Closed')
//                           AND (balance_amount IS NULL OR balance_amount > 0)
//                         ORDER BY invoice_date DESC
//                     `);

//                 results = results.concat(piResult.recordset.map(item => ({
//                     ...item,
//                     origin: 'PI',
//                     origin_no: item.document_no,
//                     debit: 0,
//                     credit: parseFloat(item.balance_due || 0),
//                     journal_entry_accounting_id: null,
//                     details: item.remarks || ''
//                 })));
//             }

//             // ============================================================
//             // 3. INCOMING PAYMENTS (for Customers) - Including Payment on Account
//             // ============================================================
//             if (!isSupplier) {
//                 const ipResult = await pool.request()
//                     .input('bp_id', sql.Int, bp_id)
//                     .query(`
//                         -- Regular incoming payments with items
//                         SELECT 
//                             ip.id,
//                             ip.incoming_no AS document_no,
//                             FORMAT(ip.document_date, 'yyyy-MM-dd') AS document_date,
//                             FORMAT(ip.due_date, 'yyyy-MM-dd') AS due_date,
//                             ip.total_amount,
//                             ISNULL(ip.open_balance, ip.total_amount - ISNULL(ip.applied_amount, 0)) AS balance_due,
//                             ip.status,
//                             ip.remarks,
//                             'IP' AS document_type_code,
//                             'Incoming Payment' AS document_type,
//                             ip.payment_on_account,
//                             CAST(NULL AS INT) AS journal_entry_accounting_id
//                         FROM incoming_payments ip
//                         WHERE ip.vendor_id = @bp_id 
//                           AND ip.status NOT IN ('Cancelled', 'Closed')
//                           AND ip.payment_on_account = 0
//                           AND ISNULL(ip.open_balance, ip.total_amount - ISNULL(ip.applied_amount, 0)) > 0

//                         UNION ALL

//                         -- Payment on Account (from journal entries)
//                  -- Payment on Account (from journal entries)
// SELECT 
//     jea.journal_id AS id,
//     je.origin_no AS document_no,
//     FORMAT(je.posting_date, 'yyyy-MM-dd') AS document_date,
//     FORMAT(je.due_date, 'yyyy-MM-dd') AS due_date,
//     je.total_amount,
//     ISNULL(jea.balance_amount, ABS(jea.credit)) AS balance_due,     -- FIXED: fallback to this line's credit, not journal total
//     'Open' AS status,
//     je.remarks,
//     'IP' AS document_type_code,
//     'Incoming Payment (On Account)' AS document_type,
//     1 AS payment_on_account,
//     jea.id AS journal_entry_accounting_id
// FROM journal_entry je
// INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
// WHERE je.origin = 'IP'
//   AND jea.gl_account_id = @bp_id
//   AND CAST(jea.remarks AS VARCHAR(MAX)) = 'vendor'
//   AND ISNULL(jea.is_internal_reconsilation, 0) = 0
//   AND ISNULL(jea.balance_amount, ABS(jea.credit)) > 0
//                     `);

//                 results = results.concat(ipResult.recordset.map(item => ({
//                     ...item,
//                     origin: 'IP',
//                     origin_no: item.document_no,
//                     debit: 0,
//                     credit: -parseFloat(item.balance_due || 0),
//                     journal_entry_accounting_id: item.journal_entry_accounting_id || null,
//                     details: item.remarks || 'Payment on Account'
//                 })));
//             }

//             // ============================================================
//             // 4. OUTGOING PAYMENTS (for Suppliers)
//             // ============================================================
//             if (isSupplier) {
//                 const opResult = await pool.request()
//                     .input('bp_id', sql.Int, bp_id)
//                     .query(`
//                         SELECT 
//                             id,
//                             outgoing_no AS document_no,
//                             FORMAT(document_date, 'yyyy-MM-dd') AS document_date,
//                             FORMAT(due_date, 'yyyy-MM-dd') AS due_date,
//                             total_amount,
//                             open_balance AS balance_due,
//                             status,
//                             remarks,
//                             'OP' AS document_type_code,
//                             'Outgoing Payment' AS document_type
//                         FROM outgoing_payments
//                         WHERE vendor_id = @bp_id 
//                           AND status NOT IN ('Cancelled', 'Closed')
//                           AND (open_balance IS NULL OR open_balance > 0)
//                         ORDER BY document_date DESC
//                     `);

//                 results = results.concat(opResult.recordset.map(item => ({
//                     ...item,
//                     origin: 'OP',
//                     origin_no: item.document_no,
//                     debit: 0,
//                     credit: parseFloat(item.balance_due || 0),
//                     journal_entry_accounting_id: null,
//                     details: item.remarks || ''
//                 })));
//             }

//             // ============================================================
//             // 5. OPENING BALANCE (for both Customer & Supplier)
//             // ============================================================
//             const obResult = await pool.request()
//                 .input('bp_id', sql.Int, bp_id)
//                 .query(`
//                     SELECT 
//                         bpo.id,
//                         bpo.document_no,
//                         FORMAT(bpo.document_date, 'yyyy-MM-dd') AS document_date,
//                         bpoi.opening_balance AS balance_due,
//                         bpoi.invoice_no,
//                         bpoi.remarks,
//                         'OB' AS document_type_code,
//                         'Opening Balance' AS document_type,
//                         'Open' AS status
//                     FROM bp_opening bpo
//                     INNER JOIN bp_opening_items bpoi ON bpo.id = bpoi.bp_opening_id
//                     WHERE bpoi.bp_id = @bp_id 
//                       AND bpoi.opening_balance != 0
//                     ORDER BY bpo.document_date DESC
//                 `);

//             results = results.concat(obResult.recordset.map(item => {
//                 const balance = parseFloat(item.balance_due || 0);
//                 return {
//                     ...item,
//                     origin: 'OB',
//                     origin_no: item.document_no,
//                     document_no: item.document_no,
//                     balance_due: balance,
//                     debit: balance > 0 ? balance : 0,
//                     credit: balance < 0 ? Math.abs(balance) : 0,
//                     journal_entry_accounting_id: null,
//                     details: item.remarks || item.invoice_no || 'Opening Balance'
//                 };
//             }));

//             // ============================================================
//             // FORMAT FINAL RESPONSE
//             // ============================================================
//             const formatted = results.map((item, index) => ({
//                 id: item.id,
//                 s_no: index + 1,
//                 selected: false,
//                 origin: item.origin,
//                 origin_no: item.origin_no || item.document_no,
//                 document_id: item.id,
//                 document_type: item.document_type,
//                 document_type_code: item.document_type_code,
//                 document_no: item.document_no,
//                 posting_date: item.document_date || '',
//                 due_date: item.due_date || '',
//                 balance_due: parseFloat(item.balance_due || 0),
//                 amount_to_reconcile: Math.abs(parseFloat(item.balance_due || 0)).toFixed(3),
//                 debit: parseFloat(item.debit || 0),
//                 credit: parseFloat(item.credit || 0),
//                 journal_entry_accounting_id: item.journal_entry_accounting_id || null,
//                 details: item.details || '',
//                 bp_type: bp_type,
//                 status: item.status || 'Open',
//                 total: item.total || 0
//             }));

//             formatted.sort((a, b) => {
//                 const dateA = new Date(a.posting_date);
//                 const dateB = new Date(b.posting_date);
//                 return dateB - dateA;
//             });

//             res.status(200).json({
//                 status: 'success',
//                 data: formatted,
//                 total: formatted.length
//             });
//         });
//     } catch (error) {
//         console.error('Error in getTransactionsByBP:', error);
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };




const cancelEntry = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const userId = req.user ? req.user.id : null;

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // 1. Fetch reconciliation header
            const reconRes = await new sql.Request(transaction)
                .input('id', sql.Int, id)
                .query('SELECT * FROM internal_reconciliation WHERE id = @id');

            const reconciliation = reconRes.recordset[0];
            if (!reconciliation) {
                await transaction.rollback();
                return res.status(404).json({ status: 'error', message: 'Internal Reconciliation not found.' });
            }

            if (reconciliation.status === 'Cancelled') {
                await transaction.rollback();
                return res.status(400).json({ status: 'error', message: 'This reconciliation is already cancelled.' });
            }

            // 2. Fetch all reconciliation items
            const itemsRes = await new sql.Request(transaction)
                .input('parent_id', sql.Int, id)
                .query('SELECT * FROM internal_reconciliation_items WHERE parent_id = @parent_id');
            const items = itemsRes.recordset;

            // 3. Mark the reconciliation as Cancelled
            await new sql.Request(transaction)
                .input('id', sql.Int, id)
                .input('user_id', sql.Int, userId)
                .query(`
                    UPDATE internal_reconciliation 
                    SET status = 'Cancelled',
                        updated_by = @user_id,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);

            // 4. Rollback each item's impact on its source document
            const touchedIPs = new Set();
            const touchedOPs = new Set();
            const touchedCMs = new Set();

            for (const item of items) {
                const reconciledAmt = Math.abs(parseFloat(item.amount_to_reconcile || 0));
                if (!item.selected || reconciledAmt <= 0) continue;

                const origin = (item.origin || '').toUpperCase().trim();
                const originNo = item.origin_no ? item.origin_no.toString().trim() : '';

                // A) SALES INVOICE
                if (origin === 'SI' || origin === 'SALES INVOICE') {
                    await new sql.Request(transaction)
                        .input('invoice_no', sql.NVarChar, originNo)
                        .input('parent_id', sql.Int, id)
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE sales_invoice
                            SET balance_amount = CASE 
                                    WHEN ISNULL(balance_amount, 0) + @amt > ISNULL(total, ISNULL(balance_amount, 0) + @amt) 
                                    THEN ISNULL(total, ISNULL(balance_amount, 0) + @amt) 
                                    ELSE ISNULL(balance_amount, 0) + @amt 
                                END,
                                paid_amount = CASE 
                                    WHEN ISNULL(paid_amount, 0) - @amt < 0 
                                    THEN 0 
                                    ELSE ISNULL(paid_amount, 0) - @amt 
                                END,
                                status = CASE 
                                    WHEN (ISNULL(balance_amount, 0) + @amt) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END,
                                base_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_id END,
                                base_line_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_line_id END
                            WHERE invoice_no = @invoice_no;

                            UPDATE si
                            SET is_internal_reconsilation = CASE WHEN EXISTS (
                                SELECT 1 
                                FROM internal_reconciliation_items iri
                                INNER JOIN internal_reconciliation ir ON ir.id = iri.parent_id
                                WHERE iri.origin IN ('SI', 'Sales Invoice') 
                                  AND iri.origin_no = @invoice_no
                                  AND ir.id != @parent_id
                                  AND ISNULL(ir.status, '') != 'Cancelled'
                                  AND iri.selected = 1
                            ) THEN 1 ELSE 0 END
                            FROM sales_invoice si
                            WHERE si.invoice_no = @invoice_no;
                        `);
                }

                // B) PURCHASE INVOICE
                else if (origin === 'PI' || origin === 'PURCHASE INVOICE') {
                    await new sql.Request(transaction)
                        .input('invoice_no', sql.NVarChar, originNo)
                        .input('parent_id', sql.Int, id)
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE purchase_invoice
                            SET balance_amount = CASE 
                                    WHEN ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)) > ISNULL(total, ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)))
                                    THEN ISNULL(total, ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)))
                                    ELSE ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1))
                                END,
                                paid_amount = CASE 
                                    WHEN ISNULL(paid_amount, 0) - (@amt / ISNULL(exchange_rate, 1)) < 0 
                                    THEN 0 
                                    ELSE ISNULL(paid_amount, 0) - (@amt / ISNULL(exchange_rate, 1)) 
                                END,
                                status = CASE 
                                    WHEN (ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1))) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END,
                                base_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_id END,
                                base_line_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_line_id END
                            WHERE invoice_no = @invoice_no;

                            UPDATE pi
                            SET is_internal_reconsilation = CASE WHEN EXISTS (
                                SELECT 1 
                                FROM internal_reconciliation_items iri
                                INNER JOIN internal_reconciliation ir ON ir.id = iri.parent_id
                                WHERE iri.origin IN ('PI', 'Purchase Invoice') 
                                  AND iri.origin_no = @invoice_no
                                  AND ir.id != @parent_id
                                  AND ISNULL(ir.status, '') != 'Cancelled'
                                  AND iri.selected = 1
                            ) THEN 1 ELSE 0 END
                            FROM purchase_invoice pi
                            WHERE pi.invoice_no = @invoice_no;
                        `);
                }

                // C) SALES CREDIT MEMO
                else if (origin === 'CM' || origin === 'SCM' || origin === 'SALES CREDIT MEMO' || origin === 'CREDIT MEMO') {
                    touchedCMs.add(originNo);
                    await new sql.Request(transaction)
                        .input('credit_no', sql.NVarChar, originNo)
                        .input('parent_id', sql.Int, id)
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE sales_creditmemo
                            SET balance_amount = CASE 
                                    WHEN ISNULL(balance_amount, 0) + @amt > ISNULL(total, ISNULL(balance_amount, 0) + @amt)
                                    THEN ISNULL(total, ISNULL(balance_amount, 0) + @amt)
                                    ELSE ISNULL(balance_amount, 0) + @amt
                                END,
                                paid_amount = CASE 
                                    WHEN ISNULL(paid_amount, 0) - @amt < 0 
                                    THEN 0 
                                    ELSE ISNULL(paid_amount, 0) - @amt 
                                END,
                                status = CASE 
                                    WHEN (ISNULL(balance_amount, 0) + @amt) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END,
                                base_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_id END,
                                base_line_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_line_id END
                            WHERE credit_no = @credit_no;

                            UPDATE scm
                            SET is_internal_reconsilation = CASE WHEN EXISTS (
                                SELECT 1 
                                FROM internal_reconciliation_items iri
                                INNER JOIN internal_reconciliation ir ON ir.id = iri.parent_id
                                WHERE iri.origin IN ('CM', 'SCM', 'Sales Credit Memo', 'Credit Memo') 
                                  AND iri.origin_no = @credit_no
                                  AND ir.id != @parent_id
                                  AND ISNULL(ir.status, '') != 'Cancelled'
                                  AND iri.selected = 1
                            ) THEN 1 ELSE 0 END
                            FROM sales_creditmemo scm
                            WHERE scm.credit_no = @credit_no;
                        `);
                }

                // D) PURCHASE CREDIT MEMO
                else if (origin === 'PCM' || origin === 'PURCHASE CREDIT MEMO') {
                    await new sql.Request(transaction)
                        .input('credit_no', sql.NVarChar, originNo)
                        .input('parent_id', sql.Int, id)
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE purchase_creditmemo
                            SET balance_amount = CASE 
                                    WHEN ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)) > ISNULL(total, ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)))
                                    THEN ISNULL(total, ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1)))
                                    ELSE ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1))
                                END,
                                paid_amount = CASE 
                                    WHEN ISNULL(paid_amount, 0) - (@amt / ISNULL(exchange_rate, 1)) < 0 
                                    THEN 0 
                                    ELSE ISNULL(paid_amount, 0) - (@amt / ISNULL(exchange_rate, 1)) 
                                END,
                                status = CASE 
                                    WHEN (ISNULL(balance_amount, 0) + (@amt / ISNULL(exchange_rate, 1))) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END,
                                base_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_id END,
                                base_line_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_line_id END
                            WHERE credit_no = @credit_no;

                            UPDATE pcm
                            SET is_internal_reconsilation = CASE WHEN EXISTS (
                                SELECT 1 
                                FROM internal_reconciliation_items iri
                                INNER JOIN internal_reconciliation ir ON ir.id = iri.parent_id
                                WHERE iri.origin IN ('PCM', 'Purchase Credit Memo') 
                                  AND iri.origin_no = @credit_no
                                  AND ir.id != @parent_id
                                  AND ISNULL(ir.status, '') != 'Cancelled'
                                  AND iri.selected = 1
                            ) THEN 1 ELSE 0 END
                            FROM purchase_creditmemo pcm
                            WHERE pcm.credit_no = @credit_no;
                        `);
                }

                // E) INCOMING PAYMENT
                else if (origin === 'IP') {
                    touchedIPs.add(originNo);
                    await new sql.Request(transaction)
                        .input('ip_id', sql.Int, parseInt(originNo, 10))
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE incoming_payments
                            SET open_balance = CASE 
                                    WHEN ISNULL(open_balance, 0) + @amt > ISNULL(total_amount, ISNULL(open_balance, 0) + @amt)
                                    THEN ISNULL(total_amount, ISNULL(open_balance, 0) + @amt)
                                    ELSE ISNULL(open_balance, 0) + @amt
                                END,
                                applied_amount = CASE 
                                    WHEN ISNULL(applied_amount, 0) - @amt < 0 
                                    THEN 0 
                                    ELSE ISNULL(applied_amount, 0) - @amt 
                                END,
                                status = CASE 
                                    WHEN (ISNULL(open_balance, 0) + @amt) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END
                            WHERE id = @ip_id;
                        `);
                }

                // F) OUTGOING PAYMENT
                else if (origin === 'OP') {
                    touchedOPs.add(originNo);
                    await new sql.Request(transaction)
                        .input('op_id', sql.Int, parseInt(originNo, 10))
                        .input('amt', sql.Decimal(18, 3), reconciledAmt)
                        .query(`
                            UPDATE outgoing_payments
                            SET open_balance = CASE 
                                    WHEN ISNULL(open_balance, 0) + @amt > ISNULL(total_amount, ISNULL(open_balance, 0) + @amt)
                                    THEN ISNULL(total_amount, ISNULL(open_balance, 0) + @amt)
                                    ELSE ISNULL(open_balance, 0) + @amt
                                END,
                                status = CASE 
                                    WHEN (ISNULL(open_balance, 0) + @amt) > 0.001 
                                    THEN 'Open' 
                                    ELSE status 
                                END
                            WHERE id = @op_id;
                        `);
                }

                // G) OPENING BALANCE
                else if (origin === 'OB' || origin === 'BP_OPENING') {
                    const balanceDue = parseFloat(item.balance_due || 0);
                    const signMultiplier = balanceDue < 0 ? -1 : 1;
                    await new sql.Request(transaction)
                        .input('document_no', sql.NVarChar, originNo)
                        .input('bp_id', sql.Int, reconciliation.bp_id)
                        .input('details', sql.NVarChar, item.details || '')
                        .input('reconcile_amt', sql.Decimal(18, 3), reconciledAmt * signMultiplier)
                        .query(`
                            UPDATE bpoi
                            SET bpoi.opening_balance = ISNULL(bpoi.opening_balance, 0) + @reconcile_amt
                            FROM bp_opening_items bpoi
                            INNER JOIN bp_opening bpo ON bpo.id = bpoi.bp_opening_id
                            WHERE bpo.document_no = @document_no 
                              AND bpoi.bp_id = @bp_id
                              AND bpoi.id = (
                                  SELECT TOP 1 bpoi2.id 
                                  FROM bp_opening_items bpoi2 
                                  INNER JOIN bp_opening bpo2 ON bpo2.id = bpoi2.bp_opening_id
                                  WHERE bpo2.document_no = @document_no AND bpoi2.bp_id = @bp_id
                                  ORDER BY CASE WHEN bpoi2.remarks = @details OR bpoi2.invoice_no = @details THEN 0 ELSE 1 END, bpoi2.id
                              );
                        `);
                }

                // H) JOURNAL ENTRY (Direct JE Line)
                else if (origin === 'JE') {
                    await new sql.Request(transaction)
                        .input('jea_id', sql.Int, parseInt(originNo, 10))
                        .input('parent_id', sql.Int, id)
                        .query(`
                            UPDATE journal_entry_accounting
                            SET is_internal_reconsilation = 0,
                                base_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_id END,
                                base_line_id = CASE WHEN base_id = @parent_id THEN NULL ELSE base_line_id END,
                                balance_amount = NULL
                            WHERE id = @jea_id;
                        `);
                }
            }

            // Also reset any journal_entry_accounting lines explicitly linked to this reconciliation parent id
            await new sql.Request(transaction)
                .input('parent_id', sql.Int, id)
                .query(`
                    UPDATE journal_entry_accounting 
                    SET is_internal_reconsilation = 0, 
                        base_id = NULL, 
                        base_line_id = NULL, 
                        balance_amount = NULL 
                    WHERE base_id = @parent_id;
                `);

            // If a journal entry was created for this reconciliation, deactivate it
            if (reconciliation.journal_id) {
                await new sql.Request(transaction)
                    .input('journal_id', sql.Int, reconciliation.journal_id)
                    .query('UPDATE journal_entry SET is_active = 0 WHERE id = @journal_id');
            }

            // Refresh reconcile status for all touched Credit Memos
            for (const cmNo of touchedCMs) {
                await refreshCreditMemoReconcile(transaction, cmNo);
            }

            // Refresh reconcile status for all touched IPs
            for (const ipId of touchedIPs) {
                await refreshIncomingPaymentReconcile(transaction, ipId);
            }

            // Refresh reconcile status for all touched OPs
            for (const opId of touchedOPs) {
                await refreshOutgoingPaymentReconcile(transaction, opId);
            }

            await transaction.commit();
            res.status(200).json({ status: 'success', message: 'Internal Reconciliation cancelled and all document values rolled back successfully.' });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        console.error('Error cancelling internal reconciliation:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getNextItem,
    update,
    search,
    getTransactionsByBP,
    cancelEntry
};
