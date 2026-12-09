const ServiceAMC = require('../models/ServiceAMC');
const CustomerDetails = require('../models/CustomerDetails');
const ServiceCoverage = require('../models/ServiceCoverage');
const SpareBilling = require('../models/SpareBilling');
const CommercialPayment = require('../models/CommercialPayment');
const SLAPenalty = require('../models/SLAPenalty');
const InternalControls = require('../models/InternalControls');
const RemarksAttachments = require('../models/RemarksAttachments');
const User = require('../models/User');
const DocumentEditLog = require('../models/DocumentEditLog');
const { compareDocumentChanges, getISTDate } = require('../utils/documentAudit');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const InstallationCompletion = require('../models/InstallationCompletion');
const TaxGroups = require('../models/TaxGroups');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BPContactPerson = require('../models/BPContactPerson');
const Files = require('../models/Files');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ServiceAMCItems = require('../models/ServiceAmcEquipment');
const ServiceAmcInstallments = require('../models/ServiceAmcInstallments');
const Items = require('../models/Items');
const UomGroup = require('../models/UomGroup');
const cron = require('node-cron');

cron.schedule('00 00 * * *', async () => {
    try {
        const db_name = process.env.db_name;
        console.log('db_name', db_name);
        const fakeReq = { headers: { 'x-database': db_name } };
        const count = await ServiceAMC.closeExpiredamc(fakeReq);
        console.log(`[Cron] [${db_name}] Closed ${count || 0} expired service amc record(s).`);
    } catch (err) {
        console.error('[Cron] Failed to close expired amc records:', err.message);
    }
});

cron.schedule('15 00 * * *', async () => {
    try {
        const db_name = process.env.db_name;
        const fakeReq = { headers: { 'x-database': db_name } };
        const result = await ServiceAMC.syncInstallmentPendingStatus(fakeReq);
        console.log(`[Cron] [${db_name}] AMC installment status sync: ${result.amcFlippedToPending} -> Pending, ${result.amcFlippedToOpen} -> Open.`);
    } catch (err) {
        console.error('[Cron] Failed to sync AMC installment pending status:', err.message);
    }
});
function convertToSupplierCurrency(localValue, exchangeRate) {
    if (!exchangeRate || exchangeRate === 0) return null;
    return localValue / exchangeRate;
}
const document_type = "Annual Maintainance Contract (AMC)";
const DOCUMENT_NUMBERING_ID = 8259;

const amcAuditConfig = {
    parentFields: [
        { field: 'amc_no', label: 'AMC No' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'customer_name', label: 'Customer Name' },
        { field: 'branch_location', label: 'Branch Location' },
        { field: 'start_date', label: 'Start Date' },
        { field: 'end_date', label: 'End Date' },
        { field: 'contact_person', label: 'Contact Person' },
        { field: 'mobile_num', label: 'Mobile No' },
        { field: 'email_id', label: 'Email' },
        { field: 'no_of_visits', label: 'No. of Visits', numeric: true },
        { field: 'visits_allowed', label: 'Visits Allowed', numeric: true },
        { field: 'total_contract_amount', label: 'Total Contract Amount', numeric: true },
        { field: 'status', label: 'Status' },
        { field: 'remarks', label: 'Remarks' }
    ],
    itemFields: []
};

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service amc data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.amc_no = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service amc transaction...');

            // Create main service amc record
            const id = await ServiceAMC.create(data, userId, req, transaction);
            console.log(`Inserted service amc with ID: ${id}`);
            // Insert amc items (equipment / line items)
            if (data.equipment_info && data.equipment_info.length > 0) {
                const validItems = data.equipment_info.filter(item => item.item_no && item.item_no !== '');
                if (validItems.length > 0) {
                    const itemIds = await ServiceAMCItems.insertMultiple(id, validItems, userId, req, transaction);
                    for (let index = 0; index < validItems.length; index++) {
                        const item = validItems[index];
                        const itemId = itemIds[index];
                        console.log(`Inserted amc item with ID: ${itemId} for service amc ID: ${id}`);
                    }
                }
            }
            if(id){
                await InstallationCompletion.updateamc(data.installation_completion_id,id,req,transaction)
            }

            // Insert installment schedule
            if (data.installment_details && data.installment_details.length > 0) {
                await ServiceAmcInstallments.insertMultiple(id, data.installment_details, userId, req, transaction);
            }

            // Insert customer details
            // if (data.customer_details) {
            //     await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            // }

            // // Insert service coverage
            // if (data.service_coverage) {
            //     await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            // }

            // // Insert spare billing
            // if (data.spare_billing) {
            //     await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            // }

            // // Insert commercial & payment
            // if (data.commercial_payment) {
            //     await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            // }

            // // Insert SLA & penalty
            // if (data.sla_penalty) {
            //     await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            // }

            // // Insert internal controls
            // if (data.internal_controls) {
            //     await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            // }

            // // Insert remarks & attachments
            // if (data.remarks_attachments) {
            //     await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            // }

            // Handle attachments
            if (id && data.attachments_list && data.attachments_list.length > 0) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_amc', id, attachmentIds, req, transaction);
            }
            // ============================================================
            // JOURNAL ENTRY (skipped when total = 0)
            // ============================================================
            const exchangeRate = parseFloat(data.exchange_rate) || 1;
            const amount = parseFloat(data.commercial_payment?.contract_value) || parseFloat(data.contract_value) || 0;
            const taxAmount = parseFloat(data.tax_amount) || 0;
            const roundOff = parseFloat(data.round_off) || 0;
            // prefer the total sent from the form (it already includes round-off); fall back to computed
            const total = parseFloat(data.total) || +(amount + taxAmount + roundOff).toFixed(2);

            if (total !== 0) {
                const customerBP = await BusinessPartner.getById(data.customer_id, req);
                const customerControlAccount = customerBP?.accounts_receivable_id || null;
                if (!customerControlAccount) {
                    throw new Error('Accounts Receivable account is not set for this customer.');
                }

                const next_journal = await JournalEntry.getLastItem(req);
                const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

                const journalData = {
                    journal_no: next_journal_no,
                    posting_date: data.posting_date,
                    due_date: data.due_date || data.posting_date,
                    document_date: data.posting_date,
                    remarks: `Service AMC - ${data.customer_name || data.name || ''}`,
                    origin: 'AMC',          // define an AMC origin constant (same style as service invoice)
                    origin_no: id,
                    trans_no: '', trans_code: '',
                    bp_project_id: null,
                    is_active: 1,
                    ref1: `Journal-Service AMC - ${data.amc_no}`,
                    ref2: '', ref3: '',
                    total_amount: total,
                    created_by: userId,
                    updated_by: userId,
                    accounting: []
                };

                // ── DEBIT: Customer A/R = total
                journalData.accounting.push({
                    gl_account_id: data.customer_id,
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

                // ── CREDIT: AMC income GL = amount
                if (amount > 0) {
                    const incomeAccountId = 2505; // 2505 as fallback constant
                    if (!incomeAccountId) {
                        throw new Error('AMC G/L Account is required.');
                    }
                    journalData.accounting.push({
                        gl_account_id: incomeAccountId,
                        debit: null,
                        credit: amount,
                        tax_amount: 0,
                        gross_value: amount,
                        bas_amount: amount,
                        remarks: 'amc-revenue',
                        created_by: userId,
                        credit_sc: convertToSupplierCurrency(amount, exchangeRate),
                        control_account_id: incomeAccountId
                    });
                }

                // ── Round-off
                if (roundOff !== 0) {
                    const rr = await pool.request()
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
                    const billingAddresses = await BusinesspartnerAddress.getByBpId(
                        data.customer_id, 'billing_address', req
                    );
                    const billingAddress = billingAddresses?.find(a => a.is_default === 1) || billingAddresses?.[0];
                    const stateId = billingAddress?.state_id;
                    const stateName = billingAddress?.state_name?.toLowerCase();

                    const isTamilNadu = stateId === 33 || stateName === 'tamilnadu' || stateName === 'tamil nadu';
                    const taxCodeId = isTamilNadu ? 3 : 7;   // SGST+CGST vs IGST
                    const taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

                    if (!taxGroupInfo?.length) {
                        journalData.accounting.push({
                            gl_account_id: GST_PAYABLE_ACCOUNT_ID,
                            debit: null,
                            credit: taxAmount,
                            tax_amount: taxAmount,
                            gross_value: taxAmount,
                            bas_amount: taxAmount,
                            remarks: 'output-tax',
                            created_by: userId,
                            credit_sc: convertToSupplierCurrency(taxAmount, exchangeRate),
                            control_account_id: GST_PAYABLE_ACCOUNT_ID
                        });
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
                    throw new Error(`Journal entry unbalanced. Credits (${sumCredit.toFixed(3)}) ≠ Debits (${sumDebit.toFixed(3)}).`);
                }

                const journalId = await JournalEntry.create(journalData, req, transaction);
                if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                    await ServiceAMC.updateJournalId(id, journalId, userId, req, transaction);
                }
            } else {
                console.log(`Skipping journal entry for Service AMC #${id} - total is 0.`);
            }

            // if(id){
            //     await Completion.updateamc(data.installation_completion_id,req,transaction);
            // }

            // Approval workflow
            const menu_id = await MenuSettings.getIdByName(document_type, req);
            const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

            if (approvalDetails) {
                const approvalData = {};
                approvalData.document_type = document_type;
                approvalData.document_id = id;
                approvalData.template_id = approvalDetails.template_id;
                approvalData.authorizer_id = approvalDetails.authorizer_ids;
                const authorizer_ids = approvalDetails.authorizer_ids.split(",");

                const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
                console.log("stage_data:", stage_data);
                approvalData.stage_id = stage_data[0].stage_id;

                const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

                if (approvalInbox) {
                    const document_ids = approvalInbox.id.toString();
                    if (stage_data) {
                        await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);
                        const first_stage = stage_data[0];
                        const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);

                        if (stage_authorizer.length > 0) {
                            const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
                            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, first_stage.stage_id, authorizerIds, userId, req, transaction);

                            for (let index = 0; index < stage_authorizer.length; index++) {
                                const element = stage_authorizer[index];
                                const msgData = {
                                    "from_id": userId,
                                    "to_id": element.authorizer_id,
                                    "subject": "Request for Service amc Approval",
                                    "message": "Request for Service amc Approval in " + document_type,
                                    "sender_type": "User",
                                    "message_type": "Approval",
                                    "document_type": "Approval",
                                    "document_ids": document_ids
                                };
                                await Message.insert(msgData, req, transaction);
                            }
                        }
                    }
                }

                await ServiceAMC.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Service amc transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service amc created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service amc transaction rolled back due to error.');
        }
        console.error('Error creating service amc:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            // Keep status live: don't wait for the nightly cron to reflect an
            // installment that just became overdue, or one that was just paid.
            try {
                await ServiceAMC.syncInstallmentPendingStatus(req);
            } catch (syncErr) {
                console.error('Failed to sync AMC installment pending status before list fetch:', syncErr.message);
            }
            const ServiceAMCList = await ServiceAMC.getAll(req);
            for (let index = 0; index < ServiceAMCList.length; index++) {
                const element = ServiceAMCList[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: ServiceAMCList });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            // Keep status live: don't wait for the nightly cron to reflect an
            // installment that just became overdue, or one that was just paid.
            try {
                await ServiceAMC.syncInstallmentPendingStatus(req);
            } catch (syncErr) {
                console.error('Failed to sync AMC installment pending status before detail fetch:', syncErr.message);
            }
            const Serviceamc = await ServiceAMC.getById(id, req);

            const equipment_info = await ServiceAMCItems.getByParentId(id, req);
            for (let index = 0; index < equipment_info.length; index++) {
                const element = equipment_info[index];
                if (element.item_id) {
                    const itemDetails = await Items.getById(element.item_id, req);
                    element.item_name = itemDetails?.name;
                    element.item_code = itemDetails?.item_code;
                }
                if (element.uom) {
                    const uom = await UomGroup.getById(element.uom, req);
                    element.uom_name = uom?.name;
                }
            }
            Serviceamc.equipment_info = equipment_info;
            Serviceamc.installment_details = await ServiceAmcInstallments.getByParentId(id, req);

            if (Serviceamc) {
                // Get journal entry number (display-only; journal_id itself is the FK)
                if (Serviceamc.journal_id) {
                    const journal_entry = await JournalEntry.getById(Serviceamc.journal_id, req);
                    Serviceamc.journal_no = journal_entry?.ref1 || '';
                }

                // Get owner details
                if (Serviceamc.owner_id) {
                    const owner = await Employee.getById(Serviceamc.owner_id, req);
                    Serviceamc.owner = owner;
                }

                // Get customer details
                if (Serviceamc.customer_id) {
                    const customer = await BusinessPartner.getById(Serviceamc.customer_id, req);
                    Serviceamc.customer = customer;

                    const contactPersons = await BPContactPerson.getByBpId(Serviceamc.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get all related sections
                Serviceamc.customer_details = await CustomerDetails.getByParentId(id, req);
                Serviceamc.service_coverage = await ServiceCoverage.getByParentId(id, req);
                Serviceamc.spare_billing = await SpareBilling.getByParentId(id, req);
                Serviceamc.commercial_payment = await CommercialPayment.getByParentId(id, req);
                Serviceamc.sla_penalty = await SLAPenalty.getByParentId(id, req);

                // Get internal controls with employee details
                const internalControls = await InternalControls.getByParentId(id, req);
                if (internalControls) {
                    if (internalControls.assigned_service_manager_id) {
                        internalControls.assigned_service_manager = await Employee.getById(internalControls.assigned_service_manager_id, req);
                    }
                    if (internalControls.assigned_service_technician_id) {
                        internalControls.assigned_service_technician = await Employee.getById(internalControls.assigned_service_technician_id, req);
                    }
                }
                Serviceamc.internal_controls = internalControls;

                Serviceamc.remarks_attachments = await RemarksAttachments.getByParentId(id, req);

                // Get attachments
                const attachments_list = await Files.getByParentId('service_amc', id, req);
                Serviceamc.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: Serviceamc });
            } else {
                res.status(404).json({ status: 'error', message: 'Service amc not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByCustomerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const ServiceAMCList = await ServiceAMC.getByCustomerId(id, req);

            if (ServiceAMCList.length > 0) {
                for (let index = 0; index < ServiceAMCList.length; index++) {
                    const element = ServiceAMCList[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: ServiceAMCList });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByamcNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { amc_no } = req.params;
            const ServiceAMC = await ServiceAMC.getByamcNo(amc_no, req);

            if (ServiceAMC) {
                if (ServiceAMC.customer_id) {
                    const customer = await BusinessPartner.getById(ServiceAMC.customer_id, req);
                    ServiceAMC.customer = customer;
                }
            }

            res.status(200).json({ status: 'success', data: ServiceAMC });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const amcIds = req.body;
            console.log("Service amc IDs:", amcIds);

            const parent_id = amcIds[0];
            const parentData = await ServiceAMC.getById(parent_id, req);
            const items = await ServiceAMCItems.getBySelectedId(amcIds, req);

            res.status(200).json({
                status: 'success',
                parentData: parentData,
                items: items
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastItem = await ServiceAMC.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.amc_no) {
                const match = lastItem.amc_no.match(/\d+$/);
                if (match) {
                    nextItem = parseInt(match[0]) + 1;
                }
            }
            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getDropdownData = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const service_manager_list = await Employee.getServiceManagersDropDown(req);
            const service_technician_list = await Employee.getServiceTechniciansDropDown(req);
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Approved', name: 'Approved' },
                { id: 'Active', name: 'Active' },
                { id: 'Expired', name: 'Expired' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];

            const data = {
                customer_list,
                service_manager_list,
                service_technician_list,
                status_list
            };

            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

const update = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            let userId = req.user.id;
            data.updated_by = userId;

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // Get old data for logging
            const oldParent = await ServiceAMC.getById(id, req);
            const oldItems = await ServiceAMCItems.getByParentId(id, req);

            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting service amc items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await ServiceAMCItems.delete(itemId, req, transaction);
                }
            }

            // Handle section deletions if needed
            if (data.customer_details_to_delete) {
                await CustomerDetails.delete(data.customer_details_to_delete, req, transaction);
            }
            if (data.service_coverage_to_delete) {
                await ServiceCoverage.delete(data.service_coverage_to_delete, req, transaction);
            }
            if (data.spare_billing_to_delete) {
                await SpareBilling.delete(data.spare_billing_to_delete, req, transaction);
            }
            if (data.commercial_payment_to_delete) {
                await CommercialPayment.delete(data.commercial_payment_to_delete, req, transaction);
            }
            if (data.sla_penalty_to_delete) {
                await SLAPenalty.delete(data.sla_penalty_to_delete, req, transaction);
            }
            if (data.internal_controls_to_delete) {
                await InternalControls.delete(data.internal_controls_to_delete, req, transaction);
            }
            if (data.remarks_attachments_to_delete) {
                await RemarksAttachments.delete(data.remarks_attachments_to_delete, req, transaction);
            }

            // Update parent record
            await ServiceAMC.update(id, data, userId, req, transaction);

            // Insert/Update amc items
            if (data.equipment_info && data.equipment_info.length > 0) {
                const activeItems = data.equipment_info.filter(item =>
                    (!item.is_deleted || item.is_deleted === false) &&
                    item.item_no && item.item_no !== ''
                );
                if (activeItems.length > 0) {
                    await ServiceAMCItems.insertMultiple(id, activeItems, userId, req, transaction);
                }
            }

            // Insert/Update installment schedule
            if (data.installment_details && data.installment_details.length > 0) {
                await ServiceAmcInstallments.insertMultiple(id, data.installment_details, userId, req, transaction);
            }

            // Insert/update all sections
            // NOTE: these all write into service_contract_* child tables (FK'd to
            // service_contract(id), not service_amc(id)) — leftover from copying the
            // Service Contract controller. Their tabs are commented out in the AMC
            // form itself; calling them here with the AMC's id throws a FK violation
            // whenever that id doesn't coincidentally also exist in service_contract.
            // Disabled to match create(), where these same calls are already commented out.
            // if (data.customer_details) {
            //     await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            // }
            // if (data.service_coverage) {
            //     await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            // }
            // if (data.spare_billing) {
            //     await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            // }
            // if (data.commercial_payment) {
            //     await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            // }
            // if (data.sla_penalty) {
            //     await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            // }
            // if (data.internal_controls) {
            //     await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            // }
            // if (data.remarks_attachments) {
            //     await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            // }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_amc', id, attachmentIds, req, transaction);
            }

            const changes = await compareDocumentChanges(oldParent, [], data, [], {
                ...amcAuditConfig,
                deletedItemIds: []
            });

            if (changes.length > 0) {
                const updatedAt = getISTDate();
                const u = await User.getById(userId, req);
                await transaction.request()
                    .input('document_type', sql.NVarChar(100), document_type)
                    .input('document_no', sql.NVarChar(100), oldParent.amc_no)
                    .input('updated_date', sql.Date, updatedAt)
                    .input('updated_time', sql.Time, updatedAt)
                    .input('updated_by', sql.NVarChar(150), u?.name || '')
                    .input('user_id', sql.Int, userId)
                    .input('change_message', sql.NVarChar(sql.MAX), changes.join('; '))
                    .query(`
                        INSERT INTO document_edit_log
                          (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
                        VALUES
                          (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
                    `);
            }

            await transaction.commit();
            console.log('Service amc update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service amc updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service amc update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteamc = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service amc:', id);

            await ServiceAMC.delete(id, req);
            await ServiceAMCItems.deleteByParentId(id, req);
            await CustomerDetails.deleteByParentId(id, req);
            await ServiceCoverage.deleteByParentId(id, req);
            await SpareBilling.deleteByParentId(id, req);
            await CommercialPayment.deleteByParentId(id, req);
            await SLAPenalty.deleteByParentId(id, req);
            await InternalControls.deleteByParentId(id, req);
            await RemarksAttachments.deleteByParentId(id, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service amc deleted successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await ServiceAMC.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer_name = customer?.name || '';
                }

                const equipment_info = await ServiceAMCItems.getByParentId(element.id, req);
                for (let j = 0; j < equipment_info.length; j++) {
                    const item = equipment_info[j];
                    if (item.item_id) {
                        const itemDetails = await Items.getById(item.item_id, req);
                        item.item_name = itemDetails?.name;
                        item.item_code = itemDetails?.item_code;
                    }
                }
                element.equipment_info = equipment_info;
            }

            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const ServiceAMC = await ServiceAMC.getSearchDocumentNo(document_no, req);

            if (ServiceAMC) {
                if (ServiceAMC.owner_id) {
                    const owner = await Employee.getById(ServiceAMC.owner_id, req);
                    ServiceAMC.owner = owner;
                }

                if (ServiceAMC.customer_id) {
                    const customer = await BusinessPartner.getById(ServiceAMC.customer_id, req);
                    ServiceAMC.customer = customer;
                }

                ServiceAMC.customer_details = await CustomerDetails.getByParentId(ServiceAMC.id, req);
                ServiceAMC.service_coverage = await ServiceCoverage.getByParentId(ServiceAMC.id, req);
                ServiceAMC.spare_billing = await SpareBilling.getByParentId(ServiceAMC.id, req);
                ServiceAMC.commercial_payment = await CommercialPayment.getByParentId(ServiceAMC.id, req);
                ServiceAMC.sla_penalty = await SLAPenalty.getByParentId(ServiceAMC.id, req);
                ServiceAMC.internal_controls = await InternalControls.getByParentId(ServiceAMC.id, req);
                ServiceAMC.remarks_attachments = await RemarksAttachments.getByParentId(ServiceAMC.id, req);

                const attachments_list = await Files.getByParentId('service_amc', ServiceAMC.id, req);
                ServiceAMC.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: ServiceAMC });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceAMC.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const cancelEntry = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const cancelReason = (req.body?.comment || '').trim();
            if (!cancelReason) {
                return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            const journalId = await ServiceAMC.getJournalId(id, req, transaction);
            if (journalId) {
                const accounting = await JournalEntryAccounting.getByParentId(journalId, req);

                const flip = (rows, fromField, toDebit) => rows.map(item => ({
                    gl_account_id: item?.gl_account_id,
                    debit: toDebit ? item[fromField] : null,
                    credit: toDebit ? null : item[fromField],
                    tax_amount: item.tax_amount,
                    gross_value: Number(item?.gross_value),
                    bas_amount: Number(item?.bas_amount),
                    control_account_id: item.control_account_id,
                    remarks: item.remarks,
                    created_by: userId
                }));

                const reversalAccounting = [
                    ...flip(accounting.filter(i => i.credit), 'credit', true),
                    ...flip(accounting.filter(i => i.debit), 'debit', false)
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
                await JournalEntryAccounting.insertMultiple(journalId, reversalAccounting, userId, req, transaction);

                const totalResult = await new sql.Request(transaction)
                    .input('journal_id', sql.Int, journalId)
                    .query(`SELECT SUM(debit) AS total_debit FROM journal_entry_accounting WHERE journal_id = @journal_id`);
                const newTotal = totalResult.recordset[0]?.total_debit || 0;

                await new sql.Request(transaction)
                    .input('journal_id', sql.Int, journalId)
                    .input('total_amount', sql.Decimal(18, 3), newTotal)
                    .input('updated_by', sql.Int, userId)
                    .query(`
                        UPDATE journal_entry
                        SET total_amount = @total_amount, updated_by = @updated_by
                        WHERE id = @journal_id
                    `);
            }

            await ServiceAMC.cancelEntry(id, userId, req, transaction);

            await transaction.commit();

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service amc cancelled successfully',
                data: result
            });
        });
    } catch (error) {
        if (transaction) await transaction.rollback();
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const closeEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;

            await ServiceAMC.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service amc closed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getByamcId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { amcId } = req.params;

            if (!amcId) {
                return res.status(400).json({ status: 'error', message: 'amc ID is required' });
            }

            const serviceCalls = await ServiceAMC.getByamcId(amcId, req);

            for (let index = 0; index < serviceCalls.length; index++) {
                const element = serviceCalls[index];
                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer_name = engineer
                        ? `${engineer.first_name || ''} ${engineer.last_name || ''}`.trim()
                        : '';
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const renewamc = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const renewalData = req.body;

            const result = await ServiceAMC.renewamc(id, renewalData, userId, req);

            const result1 = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service amc renewed successfully',
                data: result1
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllSearchDetails = async (req) => {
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
        totalPage: 1,
        perPage: 50
    };

    const data = await ServiceAMC.getAllSearch(dataFilter, req);

    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];

        if (element.customer_id) {
            const customer = await BusinessPartner.getById(element.customer_id, req);
            element.customer_name = customer?.name || '';
        }
    }

    return data;
};

const getLogByParentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await ServiceAMC.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Service AMC not found' });

            const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.amc_no, req);
            res.status(200).json({ status: 'success', data: logs });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getUsedSourcePmsIds = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const ids = await ServiceAMC.getUsedSourcePmsIds(req);
            res.status(200).json({ status: 'success', data: ids });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getByamcNo,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteamc,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    renewamc,
    getByamcId,
    getLogByParentId,
    getUsedSourcePmsIds
};