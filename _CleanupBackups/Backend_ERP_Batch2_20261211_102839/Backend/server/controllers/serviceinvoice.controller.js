const { verifyToken } = require('../middleware/authJwt');
const getConnection = require('../server');
const sql = require('mssql');

const ServiceInvoice = require('../models/ServiceInvoice');
const DocumentEditLog = require('../models/DocumentEditLog');
const BusinessPartner = require('../models/BusinessPartner');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const Employee = require('../models/Employee');
const BPContactPerson = require('../models/BPContactPerson');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const DocumentNumbering = require('../models/DocumentNumbering');
const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const MenuSettings = require('../models/MenuSettings');
const Message = require('../models/Message');
const CompanyDetails = require('../models/CompanyDetails');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const ServiceAMCEquipment = require('../models/ServiceAmcEquipment')

// ─── change these to match your app ──────────────────────────────
const document_type = 'Service Invoice';
const DOC_NUMBERING_ID = 8262;      // ← pick an unused id in document_numbering
const JOURNAL_ORIGIN = 'SVI';
// ─────────────────────────────────────────────────────────────────

const serviceInvoiceAuditConfig = {
    parentFields: [
        { field: 'service_invoice_no', label: 'Service Invoice No' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'customer_name', label: 'Customer Name' },
        { field: 'invoice_date', label: 'Document Date' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'service_start_date', label: 'Service Start' },
        { field: 'service_end_date', label: 'Service End' },
        { field: 'sales_invoice_no', label: 'Sales Invoice No' },
        { field: 'pms_no', label: 'PMS No' },
        { field: 'gl_account_id', label: 'G/L Account' },
        { field: 'description', label: 'Description' },
        { field: 'amount', label: 'Amount', numeric: true },
        { field: 'tax_percentage', label: 'Tax %', numeric: true },
        { field: 'tax_amount', label: 'Tax Amt', numeric: true },
        { field: 'round_off', label: 'Round Off', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'narration', label: 'Narration' },
        { field: 'remarks', label: 'Remarks' }
    ],
    itemFields: []
};

function convertToSupplierCurrency(localValue, exchangeRate) {
    if (!exchangeRate || exchangeRate === 0) return null;
    return localValue / exchangeRate;
}

/* ============================================================
   CREATE  (with journal postings, skipped when total = 0)
   ============================================================ */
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

            // 1) document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOC_NUMBERING_ID, null, req);
            if (nextItem) data.service_invoice_no = nextItem;

            const exchangeRate = parseFloat(data.exchange_rate) || 1;

            // 2) insert header
            const id = await ServiceInvoice.create(data, req, transaction);

            // 3) attachments
            if (id && data.attachments_list?.length) {
                const ids = data.attachments_list.map(a => a.id);
                await Files.updateParentId('service_invoice', id, ids, req, transaction);
            }

            // ============================================================
            // 4) JOURNAL ENTRY  (skipped when total = 0)
            // ============================================================
            const amount = parseFloat(data.amount) || 0;
            const taxAmount = parseFloat(data.tax_amount) || 0;
            const roundOff = parseFloat(data.round_off) || 0;
            const total = parseFloat(data.total) || 0;

            const customerBP = await BusinessPartner.getById(data.customer_id, req);
            const customerControlAccount = customerBP?.accounts_receivable_id || null;

            if (total !== 0) {
                const next_journal = await JournalEntry.getLastItem(req);
                const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

                const journalData = {
                    journal_no: next_journal_no,
                    posting_date: data.posting_date,
                    due_date: data.due_date || data.posting_date,
                    document_date: data.posting_date,
                    remarks: `Service Invoice - ${data.customer_name || data.name}`,
                    origin: JOURNAL_ORIGIN,
                    origin_no: id,
                    trans_no: '', trans_code: '',
                    bp_project_id: null,
                    is_active: 1,
                    ref1: `Journal-Service Invoice - ${data.service_invoice_no}`,
                    ref2: '', ref3: '',
                    total_amount: total,
                    created_by: userId,
                    updated_by: userId,
                    accounting: []
                };

                // ── DEBIT: Customer A/R = total
                journalData.accounting.push({
                    gl_account_id: data.customer_id,       // same pattern as spare invoice
                    debit: total,
                    credit: null,
                    tax_amount: taxAmount,
                    gross_value: total,
                    bas_amount: amount,
                    remarks: 'customer',
                    created_by: userId,
                    debit_sc: convertToSupplierCurrency(total, exchangeRate),
                    control_account_id: customerControlAccount
                });

                // ── CREDIT: Service GL Account = amount
                if (amount > 0) {
                    if (!data.gl_account_id) {
                        await transaction.rollback();
                        return res.status(201).json({
                            status: 'error',
                            message: 'Service G/L Account is required.'
                        });
                    }
                    journalData.accounting.push({
                        gl_account_id: data.gl_account_id,
                        debit: null,
                        credit: amount,
                        tax_amount: 0,
                        gross_value: amount,
                        bas_amount: amount,
                        remarks: 'service-revenue',
                        created_by: userId,
                        credit_sc: convertToSupplierCurrency(amount, exchangeRate),
                        control_account_id: data.gl_account_id
                    });
                }

                // ── Round-off
                if (roundOff !== 0) {
                    const rr = await pool.request()
                        .input('account_name', sql.NVarChar, 'Round Off Expenses')
                        .query(`SELECT id FROM chart_accounts WHERE account_name LIKE '%Round%' AND is_active = 1`);
                    const roundOffAccountId = rr.recordset[0]?.id || 2316;
                    const absRoundOff = Math.abs(roundOff);

                    journalData.accounting.push({
                        gl_account_id: roundOffAccountId,
                        debit: roundOff < 0 ? absRoundOff : null,
                        credit: roundOff > 0 ? absRoundOff : null,
                        tax_amount: 0,
                        gross_value: absRoundOff,
                        bas_amount: absRoundOff,
                        remarks: roundOff > 0 ? 'round-off-credit' : 'round-off-debit',
                        created_by: userId,
                        control_account_id: roundOffAccountId
                    });
                }

                // ── CREDIT: Output Tax (split per tax group)
                if (taxAmount > 0) {
                    let taxGroupInfo = null;
                    let taxCodeId = null;

                    const billingAddresses = await BusinesspartnerAddress.getByBpId(
                        data.customer_id, 'billing_address', req
                    );
                    const billingAddress = billingAddresses?.find(a => a.is_default === 1)
                        || billingAddresses?.[0];
                    const stateId = billingAddress?.state_id;
                    const stateName = billingAddress?.state_name;

                    const isTamilNadu =
                        stateId === 33 ||
                        stateName?.toLowerCase() === 'tamilnadu' ||
                        stateName?.toLowerCase() === 'tamil nadu';

                    taxCodeId = isTamilNadu ? 3 : 7;   // SGST+CGST vs IGST
                    taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

                    if (!taxGroupInfo?.length) {
                        // fallback: no group found — treat the whole tax as one line
                        // journalData.accounting.push({
                        //     gl_account_id: 2318,           // a safe output-tax default; adjust to your CoA
                        //     debit: null,
                        //     credit: taxAmount,
                        //     tax_amount: taxAmount,
                        //     gross_value: taxAmount,
                        //     bas_amount: taxAmount,
                        //     remarks: 'output-tax',
                        //     created_by: userId,
                        //     credit_sc: convertToSupplierCurrency(taxAmount, exchangeRate),
                        //     control_account_id: 2318
                        // });
                    } else {
                        const splitTax = taxAmount / taxGroupInfo.length;
                        for (const tg of taxGroupInfo) {
                            const taxAccountId = tg.sales_tax_account_id;
                            if (!taxAccountId) continue;
                            journalData.accounting.push({
                                gl_account_id: taxAccountId,
                                debit: null,
                                credit: splitTax,
                                tax_amount: splitTax,
                                gross_value: splitTax,
                                bas_amount: splitTax,
                                remarks: `output-tax-${tg.tax_group || 'tax'}`,
                                created_by: userId,
                                credit_sc: convertToSupplierCurrency(splitTax, exchangeRate),
                                control_account_id: taxAccountId
                            });
                        }
                    }
                }

                // ── Balance check
                const sumCredit = journalData.accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
                const sumDebit = journalData.accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
                if (Math.abs(sumCredit - sumDebit) >= 0.01) {
                    await transaction.rollback();
                    return res.status(201).json({
                        status: 'error',
                        message: `Journal entry unbalanced. Credits (${sumCredit.toFixed(3)}) ≠ Debits (${sumDebit.toFixed(3)}).`
                    });
                }

                const journalId = await JournalEntry.create(journalData, req, transaction);
                if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                    await ServiceInvoice.updateJournalId(id, journalId, userId, req, transaction);
                }
            } else {
                console.log(`Skipping journal entry for Service Invoice #${id} - total is 0.`);
            }

            // ============================================================
            // 5) APPROVAL
            // ============================================================
            const menu_id = await MenuSettings.getIdByName(document_type, req);
            const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

            if (approvalDetails) {
                const approvalData = {
                    document_type,
                    document_id: id,
                    template_id: approvalDetails.template_id,
                    authorizer_id: approvalDetails.authorizer_ids,
                    created_by: userId
                };
                const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
                approvalData.stage_id = stage_data[0]?.stage_id;

                const inbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
                if (inbox && stage_data) {
                    const document_ids = inbox.id.toString();
                    await ApprovalInboxStage.insertOrUpdateMultiple(inbox.id, stage_data, userId, req, transaction);

                    const first_stage = stage_data[0];
                    const auths = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);
                    if (auths.length > 0) {
                        const ids = auths.map(a => a.authorizer_id);
                        await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
                            inbox.id, first_stage.stage_id, ids, userId, req, transaction
                        );
                        for (const a of auths) {
                            await Message.insert({
                                from_id: userId,
                                to_id: a.authorizer_id,
                                subject: 'Request for Document Approval',
                                message: 'Request for Document Approval in ' + document_type,
                                sender_type: 'User',
                                message_type: 'Approval',
                                document_type: 'Approval',
                                document_ids
                            }, req, transaction);
                        }
                    }
                }
                await ServiceInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            // 6) bump doc numbering
            if (id) await DocumentNumbering.updateNextNo(DOC_NUMBERING_ID, null, req, transaction);

            await transaction.commit();

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service Invoice created successfully',
                data: result1
            });
        });
    } catch (error) {
        console.error('Error in service invoice create:', error);
        if (transaction) await transaction.rollback();
        return res.status(500).json({ status: 'error', message: error.message || 'Internal Server Error' });
    }
};

/* ============================================================
   READ
   ============================================================ */
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const rows = await ServiceInvoice.getAll(req);
            res.status(200).json({ status: 'success', data: rows });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await ServiceInvoice.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Service Invoice not found' });
            row.equipment_info = await ServiceAMCEquipment.getByParentId(row.amc_id,req);
            row.owner = await Employee.getById(row.owner_id, req);

            const customer = await BusinessPartner.getById(row.customer_id, req);
            if (customer) {
                customer.contactPersons = await BPContactPerson.getByBpId(row.customer_id, req);
            }
            row.customer = customer;

            row.attachments_list = await Files.getByParentId('service_invoice', id, req);
            row.company = await CompanyDetails.getById(1, req);

            const je = await JournalEntry.getById(row.journal_id, req);
            row.journal_no = je?.ref1 || '';

            res.status(200).json({ status: 'success', data: row });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const last = await ServiceInvoice.getLastItem(req);
            const next = last ? Number(last.service_invoice_no) + 1 : 1;
            res.status(200).json({ status: 'success', data: next });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = await ServiceInvoice.getAllSearch(req.body, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_no } = req.body;
            const row = await ServiceInvoice.getSearchDocumentNo(document_no, req);
            if (row) {
                row.equipment_info = await ServiceAMC.get
                row.owner = await Employee.getById(row.owner_id, req);
                const customer = await BusinessPartner.getById(row.customer_id, req);
                if (customer) customer.contactPersons = await BPContactPerson.getByBpId(row.customer_id, req);
                row.customer = customer;
                row.attachments_list = await Files.getByParentId('service_invoice', row.id, req);
                row.company = await CompanyDetails.getById(1, req);
            }
            res.status(200).json({ status: 'success', data: row });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getByCustomerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const rows = await ServiceInvoice.getByCustomerId(id, req);
            res.status(200).json({ status: 'success', data: rows });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const row = await ServiceInvoice.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: row });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getAllSearchDetails = async (req) => {
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const startDate = now.toISOString().slice(0, 10);
    const filter = {
        search: '',
        startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: 'All',
        currentPage: 1,
        perPage: 50
    };
    return await ServiceInvoice.getAllSearch(filter, req);
};

/* ============================================================
   UPDATE
   ============================================================ */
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

            const oldParent = await ServiceInvoice.getById(id, req);

            await ServiceInvoice.update(id, data, req, transaction);

            const changes = await compareDocumentChanges(oldParent, [], data, [], {
                ...serviceInvoiceAuditConfig,
                deletedItemIds: []
            });

            if (changes.length > 0) {
                const { getISTDate } = require('../utils/documentAudit');
                const updatedAt = getISTDate();
                const request = transaction.request();
                const u = await User.getById(userId, req);
                request.input('document_type', sql.NVarChar(100), document_type);
                request.input('document_no', sql.NVarChar(100), oldParent.service_invoice_no);
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), u?.name || '');
                request.input('user_id', sql.Int, userId);
                request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));
                await request.query(`
          INSERT INTO document_edit_log
            (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
          VALUES
            (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
        `);
            }

            await transaction.commit();

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Service Invoice updated successfully', data: result1 });
        });
    } catch (e) {
        if (transaction) await transaction.rollback();
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const getLogByParentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await ServiceInvoice.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Service Invoice not found' });

            const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.service_invoice_no, req);
            res.status(200).json({ status: 'success', data: logs });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteSE = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await ServiceInvoice.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Service Invoice deleted successfully' });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

/* ============================================================
   CANCEL  (reverse journal as a NEW entry, original untouched)
   ============================================================ */
const cancelEntry = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const userId = req.user.id;
            const cancelReason = (req.body?.comment || '').trim();
            if (!cancelReason) {
                return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            const row = await ServiceInvoice.getById(id, req);

            if (row?.journal_id) {
                const accounting = await JournalEntryAccounting.getByParentId(row.journal_id, req);

                const flip = (rows, fromField, toDebit) => rows.map(it => ({
                    gl_account_id: it?.gl_account_id,
                    debit: toDebit ? it[fromField] : null,
                    credit: toDebit ? null : it[fromField],
                    debit_sc: toDebit ? it.credit_sc : null,
                    credit_sc: toDebit ? null : it.debit_sc,
                    tax_amount: it.tax_amount,
                    gross_value: Number(it?.gross_value),
                    bas_amount: Number(it?.bas_amount),
                    lc_currency_id: it.lc_currency_id,
                    sc_currency_id: it.sc_currency_id,
                    fc_currency_id: it.fc_currency_id,
                    control_account_id: it.control_account_id,
                    remarks: it.remarks,
                    created_by: userId
                }));

                const reversalAccounting = [
                    ...flip(accounting.filter(a => a.credit), 'credit', true),
                    ...flip(accounting.filter(a => a.debit), 'debit', false)
                ];

                const sumCredit = reversalAccounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
                const sumDebit = reversalAccounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
                if (Math.abs(sumCredit - sumDebit) >= 0.01) {
                    await transaction.rollback();
                    return res.status(201).json({
                        status: 'error',
                        message: `Reversal journal unbalanced. Credits (${sumCredit.toFixed(2)}) ≠ Debits (${sumDebit.toFixed(2)}).`
                    });
                }

                // Append the reversal lines to the SAME journal — no new journal_entry
                // row — so the journal shows the original lines followed by the reversal.
                await JournalEntryAccounting.insertMultiple(row.journal_id, reversalAccounting, userId, req, transaction);

                const totalResult = await new sql.Request(transaction)
                    .input('journal_id', sql.Int, row.journal_id)
                    .query(`SELECT SUM(debit) AS total_debit FROM journal_entry_accounting WHERE journal_id = @journal_id`);
                const newTotal = totalResult.recordset[0]?.total_debit || 0;

                await new sql.Request(transaction)
                    .input('journal_id', sql.Int, row.journal_id)
                    .input('total_amount', sql.Decimal(18, 3), newTotal)
                    .input('updated_by', sql.Int, userId)
                    .query(`
                        UPDATE journal_entry
                        SET total_amount = @total_amount, updated_by = @updated_by
                        WHERE id = @journal_id
                    `);
            } else {
                console.log(`No journal to reverse for Service Invoice #${id} (0-amount document).`);
            }

            await ServiceInvoice.cancelEntry(id, userId, req, transaction);
            await transaction.commit();

            const result1 = await getAllSearchDetails(req);
            res.status(200).json({ status: 'success', message: 'Service Invoice cancelled successfully', data: result1 });
        });
    } catch (e) {
        if (transaction) await transaction.rollback();
        res.status(500).json({ status: 'error', message: e.message });
    }
};

const closeEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const userId = req.user.id;
            await ServiceInvoice.closeEntry(id, userId, req);
            const result1 = await getAllSearchDetails(req);
            res.status(200).json({ status: 'success', message: 'Service Invoice closed successfully', data: result1 });
        });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getNextItem,
    search,
    searchDocumentNo,
    getByCustomerId,
    getFirstLastNextPrevDocumentNo,
    update,
    deleteSE,
    cancelEntry,
    closeEntry,
    getLogByParentId
};