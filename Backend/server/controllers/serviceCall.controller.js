const ServiceCall = require('../models/ServiceCall');
const ServiceCallEquipment = require('../models/ServiceCallEquipment');
const ServiceCallCsrDays = require('../models/ServiceCallCsrDays');
const InstallCompletion = require('../models/InstallationCompletion');
// REMOVED: const ServiceCallAttachments = require('../models/ServiceCallAttachments');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const User = require('../models/User');
const DocumentEditLog = require('../models/DocumentEditLog');
const { compareDocumentChanges, getISTDate } = require('../utils/documentAudit');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BPContactPerson = require('../models/BPContactPerson');
const Stocks = require('../models/Stocks');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const Items = require('../models/Items');
const UomGroup = require('../models/UomGroup');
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
const ServiceContract = require('../models/ServiceContract');
const SpareItems = require('../models/SpareItems');
const Notification = require('../models/Notification');
const ServiceCoverage = require('../models/ServiceCoverage');
const servicepms = require('../models/ServicePMS');


const document_type = "Service Call";
const DOCUMENT_NUMBERING_ID = 7211;

const serviceCallAuditConfig = {
    parentFields: [
        { field: 'service_call_num', label: 'Service Call No' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'customer_name', label: 'Customer Name' },
        { field: 'branch_location', label: 'Branch Location' },
        { field: 'contact_person', label: 'Contact Person' },
        { field: 'mobile_num', label: 'Mobile No' },
        { field: 'email_id', label: 'Email' },
        { field: 'call_type', label: 'Call Type' },
        { field: 'priority', label: 'Priority' },
        { field: 'call_status', label: 'Call Status' },
        { field: 'assigned_engineer_id', label: 'Assigned Engineer' },
        { field: 'assigned_engineer_name', label: 'Assigned Engineer Name' },
        { field: 'remarks', label: 'Remarks' }
    ],
    itemFields: []
};

const reduceSpareStock = async (validSpareItems, data, serviceCallId, userId, req, transaction) => {
    console.log('Valid spare', validSpareItems);
    const stockItemArr = validSpareItems
        .filter(spare => spare.item_id && spare.warehouse_id)
        .map(spare => ({
            bp_id: data.customer_id || null,
            bp_name: data.customer_name || null,
            item_id: spare.item_id,
            warehouse_id: spare.warehouse_id,
            bin_id: spare.bin_id || null,
            document_date: data.service_call_date || new Date(),
            document_due_date: data.service_call_date || new Date(),
            posting_date: data.posting_date || new Date(),
            document_type: 'service_call_spare',   // distinct doc_type so you can trace it in stocks table
            document_id: serviceCallId,
            document_no: data.service_call_num,
            out_qty: spare.qty || 0,
            stock_price: spare.unit_cost || spare.cost || 0,
            created_by: userId
        }));

    console.log('stock arr', stockItemArr)

    if (stockItemArr.length > 0) {
        console.log('---------Reducing Stock-------------');
        await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
    }
};

// Cancelling a Service Call must add back whatever spare stock was deducted
// for it (reduceSpareStock above). Mirrors the same stock-ledger entries but
// with in_qty instead of out_qty, same price, so the running stock_available
// returns to what it was before the spares were despatched.
const reverseSpareStock = async (dispatchedSpareItems, data, serviceCallId, userId, req, transaction) => {
    const stockItemArr = dispatchedSpareItems
        .filter(spare => spare.item_id && spare.warehouse_id)
        .map(spare => ({
            bp_id: data.customer_id || null,
            bp_name: data.customer_name || null,
            item_id: spare.item_id,
            warehouse_id: spare.warehouse_id,
            bin_id: spare.bin_id || null,
            document_date: data.service_call_date || new Date(),
            document_due_date: data.service_call_date || new Date(),
            posting_date: new Date(),
            document_type: 'service_call_spare',
            document_id: serviceCallId,
            document_no: data.service_call_num,
            in_qty: spare.qty || 0,
            stock_price: spare.unit_cost || spare.cost || 0,
            created_by: userId
        }));

    if (stockItemArr.length > 0) {
        await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
    }
};

const getItemGroupAccountingId = async (item_id, accounting_type_id, req, transaction = null) => {
    try {
        const request = transaction ? new sql.Request(transaction) : new sql.Request();
        request.input("itemId", sql.Int, item_id);
        request.input("accountingTypeId", sql.Int, accounting_type_id);

        const result = await request.query(`
      SELECT TOP 1 iga.ca_account_id
      FROM items i
      INNER JOIN item_groups_accounting iga ON iga.item_group_id = i.item_group_id
      WHERE i.id = @itemId AND iga.account_id = @accountingTypeId
    `);

        return result.recordset[0]?.ca_account_id || null;
    } catch (error) {
        console.error("Error in getItemGroupAccountingId:", error);
        return null;
    }
};

const postSpareJournalEntry = async (validSpareItems, data, serviceCallId, userId, req, transaction) => {
    const groupedAccountsMap = new Map();
    console.log('Journal Posting')
    for (const spare of validSpareItems) {
        const lineTotal = (spare.qty || 0) * (spare.unit_cost || spare.cost || 0);
        if (!lineTotal) continue;

        const itemMaster = await Items.getById(spare.item_id, req);

        const inventory_account_id = await getItemGroupAccountingId(spare.item_id, 4, req, transaction);
        const cogs_account_id = await getItemGroupAccountingId(spare.item_id, 5, req, transaction);

        if (!inventory_account_id || !cogs_account_id) {
            console.log(`Skipping journal line — missing GL accounts for item ${spare.item_no}`);
            continue;
        }

        const creditKey = `credit_${inventory_account_id}`;
        if (!groupedAccountsMap.has(creditKey)) {
            groupedAccountsMap.set(creditKey, {
                gl_account_id: inventory_account_id,
                debit: 0,
                credit: 0,
                tax_amount: 0,
                gross_value: 0,
                bas_amount: 0,
                remarks: 'Spare parts consumption - inventory',
                created_by: userId,
                control_account_id: inventory_account_id
            });
        }
        const creditEntry = groupedAccountsMap.get(creditKey);
        creditEntry.credit += lineTotal;
        creditEntry.gross_value += lineTotal;
        creditEntry.bas_amount += lineTotal;

        const debitKey = `debit_${cogs_account_id}`;
        if (!groupedAccountsMap.has(debitKey)) {
            groupedAccountsMap.set(debitKey, {
                gl_account_id: cogs_account_id,
                debit: 0,
                credit: 0,
                tax_amount: 0,
                gross_value: 0,
                bas_amount: 0,
                remarks: 'Spare parts consumption - cost',
                created_by: userId,
                control_account_id: cogs_account_id
            });
        }
        const debitEntry = groupedAccountsMap.get(debitKey);
        debitEntry.debit += lineTotal;
        debitEntry.gross_value += lineTotal;
        debitEntry.bas_amount += lineTotal;
    }

    const accounting = Array.from(groupedAccountsMap.values());
    if (accounting.length === 0) return null;

    const sum_of_credit = accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
    const sum_of_debit = accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);

    if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
        console.log(`Spare journal unbalanced for SC ${serviceCallId}: credit ${sum_of_credit} vs debit ${sum_of_debit}`);
        return null;
    }

    // ── Reuse the service call's existing journal if one already exists ──
    const existingJournalId = await ServiceCall.getServiceCallJournalId(serviceCallId, req, transaction);

    if (existingJournalId) {
        // Only insert new accounting lines against the SAME journal — no new journal_entry row
        await JournalEntryAccounting.insertMultiple(existingJournalId, accounting, userId, req, transaction);

        // Recompute the journal's total from every accounting line it now has
        const totalReq = new sql.Request(transaction);
        const totalResult = await totalReq
            .input('journal_id', sql.Int, existingJournalId)
            .query(`SELECT SUM(debit) AS total_debit FROM journal_entry_accounting WHERE journal_id = @journal_id`);
        const newTotal = totalResult.recordset[0]?.total_debit || 0;

        const updJournalReq = new sql.Request(transaction);
        await updJournalReq
            .input('journal_id', sql.Int, existingJournalId)
            .input('total_amount', sql.Decimal(18, 3), newTotal)
            .input('updated_by', sql.Int, userId)
            .query(`
                UPDATE journal_entry
                SET total_amount = @total_amount, updated_by = @updated_by
                WHERE id = @journal_id
            `);

        console.log(`Appended spare accounting lines to existing Journal ${existingJournalId} for SC ${serviceCallId}`);
        return existingJournalId;
    }

    // No journal yet for this service call — first dispatch, create it
    const next_journal = await JournalEntry.getLastItem(req);
    const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

    const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date || new Date(),
        due_date: data.call_date || new Date(),
        document_date: data.posting_date || new Date(),
        remarks: `Service Call Spare Consumption - ${data.service_call_num}`,
        origin: 'SC',
        origin_no: serviceCallId,
        trans_no: '',
        trans_code: '',
        is_active: 1,
        ref1: `Journal-Service Call - ${data.service_call_num}`,
        ref2: '',
        ref3: '',
        total_amount: sum_of_debit,
        created_by: userId,
        updated_by: userId,
        accounting
    };

    const journalId = await JournalEntry.create(journalData, req, transaction);
    if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, accounting, userId, req, transaction);
        await ServiceCall.updateJournalId(serviceCallId, journalId, userId, req, transaction);
    }
    return journalId;
};

// const postSpareJournalEntry = async (validSpareItems, data, serviceCallId, userId, req, transaction) => {
//     const groupedAccountsMap = new Map();
//     console.log('Journal Posting')
//     for (const spare of validSpareItems) {
//         const lineTotal = (spare.qty || 0) * (spare.unit_cost || spare.cost || 0);
//         if (!lineTotal) continue;

//         const itemMaster = await Items.getById(spare.item_id, req);


//         // ⬇️ adjust these two field names to match your Items model
//         const inventory_account_id = await getItemGroupAccountingId(spare.item_id, 4, req, transaction);
//         const cogs_account_id = await getItemGroupAccountingId(spare.item_id, 5, req, transaction);

//         if (!inventory_account_id || !cogs_account_id) {
//             console.log(`Skipping journal line — missing GL accounts for item ${spare.item_no}`);
//             continue;
//         }

//         // Credit: Inventory
//         const creditKey = `credit_${inventory_account_id}`;
//         if (!groupedAccountsMap.has(creditKey)) {
//             groupedAccountsMap.set(creditKey, {
//                 gl_account_id: inventory_account_id,
//                 debit: 0,
//                 credit: 0,
//                 tax_amount: 0,
//                 gross_value: 0,
//                 bas_amount: 0,
//                 remarks: 'Spare parts consumption - inventory',
//                 created_by: userId,
//                 control_account_id: inventory_account_id
//             });
//         }
//         const creditEntry = groupedAccountsMap.get(creditKey);
//         creditEntry.credit += lineTotal;
//         creditEntry.gross_value += lineTotal;
//         creditEntry.bas_amount += lineTotal;

//         // Debit: Cost of goods / consumption
//         const debitKey = `debit_${cogs_account_id}`;
//         if (!groupedAccountsMap.has(debitKey)) {
//             groupedAccountsMap.set(debitKey, {
//                 gl_account_id: cogs_account_id,
//                 debit: 0,
//                 credit: 0,
//                 tax_amount: 0,
//                 gross_value: 0,
//                 bas_amount: 0,
//                 remarks: 'Spare parts consumption - cost',
//                 created_by: userId,
//                 control_account_id: cogs_account_id
//             });
//         }
//         const debitEntry = groupedAccountsMap.get(debitKey);
//         debitEntry.debit += lineTotal;
//         debitEntry.gross_value += lineTotal;
//         debitEntry.bas_amount += lineTotal;
//     }

//     const accounting = Array.from(groupedAccountsMap.values());
//     if (accounting.length === 0) return null;

//     const sum_of_credit = accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
//     const sum_of_debit = accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);

//     if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
//         console.log(`Spare journal unbalanced for SC ${serviceCallId}: credit ${sum_of_credit} vs debit ${sum_of_debit}`);
//         return null; // don't block the service call save over this — just skip posting
//     }

//     const next_journal = await JournalEntry.getLastItem(req);
//     const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//     const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.posting_date || new Date(),
//         due_date: data.call_date || new Date(),
//         document_date: data.posting_date || new Date(),
//         remarks: `Service Call Spare Consumption - ${data.service_call_num}`,
//         origin: 'SC',
//         origin_no: serviceCallId,
//         trans_no: '',
//         trans_code: '',
//         is_active: 1,
//         ref1: `Journal-Service Call - ${data.service_call_num}`,
//         ref2: '',
//         ref3: '',
//         total_amount: sum_of_debit,
//         created_by: userId,
//         updated_by: userId,
//         accounting
//     };

//     const journalId = await JournalEntry.create(journalData, req, transaction);
//     if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, accounting, userId, req, transaction);
//         await ServiceCall.updateJournalId(serviceCallId, journalId, userId, req, transaction);
//     }
//     return journalId;
// };

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service Call data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.service_call_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service Call transaction...');

            // Create main service call record
            const id = await ServiceCall.create(data, userId, req, transaction);

            // Insert equipment info
            if (data.equipment_info && data.equipment_info.length > 0) {
                const validEquipment = data.equipment_info.filter(item => item.item_no && item.item_no !== '');
                const warehouseIds = [];
                let spare_result = [];
                if (validEquipment.length > 0) {
                    let equipmentIds = await ServiceCallEquipment.insertMultiple(id, validEquipment, userId, req, transaction);
                    for (let index = 0; index < validEquipment.length; index++) {
                        const equipment = validEquipment[index];
                        const equipmentId = equipmentIds[index]; // You need to return IDs from insertMultiple
                        console.log(`Inserted equipment with ID: ${equipmentId} for service call ID: ${id}`);
                        // Check if this equipment has spare items
                        for (let index = 0; index < validEquipment.length; index++) {
                            const equipment = validEquipment[index];
                            const equipmentId = equipmentIds[index];

                            console.log(`Processing equipment ${index + 1} with ID: ${equipmentId}`);

                            // Check if this equipment has spare items
                            // The spare items are in the 'spare_rows' property from your payload
                            if (equipment.spare_rows && equipment.spare_rows.length > 0) {
                                // Filter out empty spare items
                                const validSpareItems = equipment.spare_rows.filter(item =>
                                    item.item_no && item.item_no !== '' && item.item_id
                                );

                                if (validSpareItems.length > 0) {
                                    console.log(`Inserting ${validSpareItems.length} spare items for equipment ID: ${equipmentId}`);

                                    // Map the spare items to the expected format
                                    const spareItemsToInsert = validSpareItems.map(spare => ({
                                        item_id: spare.item_id,
                                        item_no: spare.item_no,
                                        item_name: spare.item_name,
                                        warehouse_id: spare.warehouse_id,
                                        qty: spare.qty || 0,
                                        cost: spare.cost || 0,
                                        unit_cost: spare.unit_cost || 0,
                                        type: spare.type ?? null,
                                        warranty_type: spare.warranty_type ?? null,
                                        warranty_type_name: spare.warranty_type_name ?? null,
                                        uom: spare.uom ?? null,
                                    }));
                                    console.log('spare', spareItemsToInsert);
                                    spare_result = await SpareItems.insertMultiple(
                                        equipmentId, // service_call_lineid
                                        id, // service_call
                                        spareItemsToInsert, // items
                                        userId,
                                        req,
                                        transaction
                                    );
                                    // await reduceSpareStock(validSpareItems, data, id, userId, req, transaction);
                                    // await postSpareJournalEntry(validSpareItems, data, id, userId, req, transaction);
                                }

                            } else {
                                console.log(`No spare items found for equipment ${index + 1}`);
                            }
                        }
                    }
                }
                if (spare_result.length > 0) {
                    await ServiceCall.updateParentStatus(id, 'Pending', userId, req, transaction);
                    // Notification moved to fire once, unconditionally, after commit below —
                    // it used to only fire when the call carried spare items.
                }
            }
            // Insert CSR Days (multi-day visit rows)
            if (data.csr_days && data.csr_days.length > 0) {
                await ServiceCallCsrDays.insertMultiple(id, data.csr_days, userId, req, transaction);
            }

            //  if (data.installation_completion_id) {
            //     const request = await InstallCompletion.getById(data.installation_completion_id, req);
            //     if (request) {
            //         await InstallCompletion.updateParentStatus(request.id, 'Closed', userId, req, transaction);
            //     }
            // }

            // Handle attachments - ONLY using Files model
            if (data.attachments && data.attachments.attachments_list && data.attachments.attachments_list.length > 0) {
                const attachments = data.attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_call', id, attachmentIds, req, transaction);
            }

            // Update contract status if needed (optional)
            if (data.contract_num) {
                // You can update contract call count or last call date
            }
            console.log('id', id)
            // await servicepms.UpdateCount(data.pms_id, userId, req, transaction)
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
                                    "subject": "Request for Service Call Approval",
                                    "message": "Request for Service Call Approval in " + document_type,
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
                await ServiceCall.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, null, req, transaction);
            }

            await transaction.commit();
            console.log('Service Call transaction committed successfully.');

            // Fires on every save, not just ones carrying spare items
            await sendServiceCallNotification(id, data.service_call_num, data.assigned_engineer_id, data.customer_name, req, null);

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service call created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Call transaction rolled back due to error.');
        }
        console.error('Error creating service call:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const serviceCalls = await ServiceCall.getAll(req);
            for (let index = 0; index < serviceCalls.length; index++) {
                const element = serviceCalls[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer = engineer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceCall = await ServiceCall.getById(id, req);

            if (serviceCall) {
                // Get owner details
                if (serviceCall.owner_id) {
                    const owner = await Employee.getById(serviceCall.owner_id, req);
                    serviceCall.owner = owner;
                }

                // Get customer details
                if (serviceCall.customer_id) {
                    const customer = await BusinessPartner.getById(serviceCall.customer_id, req);
                    serviceCall.customer = customer;

                    const contactPersons = await BPContactPerson.getByBpId(serviceCall.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get assigned engineer details
                if (serviceCall.assigned_engineer_id) {
                    const engineer = await Employee.getById(serviceCall.assigned_engineer_id, req);
                    serviceCall.assigned_engineer = engineer;
                }

                // Get contract details
                if (serviceCall.contract_num) {
                    const contract = await ServiceContract.getByContractNo(serviceCall.contract_num, req);
                    serviceCall.contract = contract;
                }

                // Get equipment info
                const equipment_info = await ServiceCallEquipment.getByParentId(id, req);
                for (let index = 0; index < equipment_info.length; index++) {
                    const element = equipment_info[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                    }
                    if (element.uom) {
                        // const uom = await UomGroup.getById(element.uom, req);
                        const uom = await UomGroup.getById(1, req);
                        element.uom_name = uom?.name;
                    }
                    if (element.motor_Spare_request || element.other_parts_Spare_request) {
                        let spare_rows = await SpareItems.getByLineParentId(element.id, req)
                        equipment_info[index].spare_rows = spare_rows;
                    }
                }
                serviceCall.equipment_info = equipment_info;

                // Get CSR days (multi-day visit rows)
                const csr_days = await ServiceCallCsrDays.getByParentId(id, req);
                serviceCall.csr_days = csr_days;

                const spare = await SpareItems.getByParentId(id, req);
                serviceCall.spare_items = spare

                // Get attachments - ONLY from Files model
                const attachments_list = await Files.getByParentId('service_call', id, req);
                serviceCall.attachments = { attachments_list: attachments_list || [] };

                res.status(200).json({ status: 'success', data: serviceCall });
            } else {
                res.status(404).json({ status: 'error', message: 'Service call not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getByCustomerIdforService = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceCalls = await ServiceCall.getByCustomerIdforService(id, req);

            if (serviceCalls.length > 0) {
                for (let index = 0; index < serviceCalls.length; index++) {
                    const element = serviceCalls[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.assigned_engineer_id) {
                        element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByCustomerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceCalls = await ServiceCall.getByCustomerId(id, req);

            if (serviceCalls.length > 0) {
                for (let index = 0; index < serviceCalls.length; index++) {
                    const element = serviceCalls[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.assigned_engineer_id) {
                        element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByEngineerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceCalls = await ServiceCall.getByEngineerId(id, req);

            if (serviceCalls.length > 0) {
                for (let index = 0; index < serviceCalls.length; index++) {
                    const element = serviceCalls[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByContractNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { contract_no } = req.params;
            const serviceCalls = await ServiceCall.getByContractNo(contract_no, req);

            if (serviceCalls.length > 0) {
                for (let index = 0; index < serviceCalls.length; index++) {
                    const element = serviceCalls[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByStatus = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { status } = req.params;
            const serviceCalls = await ServiceCall.getByStatus(status, req);

            if (serviceCalls.length > 0) {
                for (let index = 0; index < serviceCalls.length; index++) {
                    const element = serviceCalls[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.assigned_engineer_id) {
                        element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const callIds = req.body;
            console.log("Service Call IDs:", callIds);

            const parent_id = callIds[0];
            const parentData = await ServiceCall.getById(parent_id, req);

            const equipment = await ServiceCallEquipment.getBySelectedId(callIds, req);

            if (equipment) {
                res.status(200).json({
                    status: 'success',
                    data: equipment,
                    parentData: parentData
                });
            } else {
                res.status(404).json({
                    status: 'error',
                    message: 'Service call equipment not found'
                });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastItem = await ServiceCall.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.service_call_num) {
                const match = lastItem.service_call_num.match(/\d+$/);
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
            const engineer_list = await Employee.getServiceEngineersDropDown(req);
            const item_list = await Items.getAllDropDown(req);
            const uom_list = await UomGroup.getAllDropDown(req);
            const contract_list = await ServiceContract.getAllActiveDropDown(req);

            const call_type_list = [
                { id: 'Breakdown', name: 'Breakdown' },
                { id: 'Preventive', name: 'Preventive Maintenance' },
                { id: 'Installation', name: 'Installation' },
                { id: 'Commissioning', name: 'Commissioning' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'AMC', name: 'AMC Visit' }
            ];

            const priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Critical', name: 'Critical' },
                { id: 'Emergency', name: 'Emergency' }
            ];

            const call_status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Assigned', name: 'Assigned' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'On Hold', name: 'On Hold' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Closed', name: 'Closed' },
                { id: 'Cancelled', name: 'Cancelled' }
            ];

            const contract_status_list = [
                { id: 'Active', name: 'Active' },
                { id: 'Expired', name: 'Expired' },
                { id: 'Suspended', name: 'Suspended' }
            ];

            const yes_no_list = [
                { id: 'Yes', name: 'Yes' },
                { id: 'No', name: 'No' }
            ];

            const data = {
                customer_list,
                engineer_list,
                item_list,
                uom_list,
                contract_list,
                call_type_list,
                priority_list,
                call_status_list,
                contract_status_list,
                yes_no_list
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
            const oldParent = await ServiceCall.getById(id, req);
            const oldEquipment = await ServiceCallEquipment.getByParentId(id, req);

            // Handle equipment soft deletions
            if (data.equipment_to_delete && data.equipment_to_delete.length > 0) {
                console.log('Soft deleting service call equipment:', data.equipment_to_delete);
                for (const itemId of data.equipment_to_delete) {
                    await ServiceCallEquipment.delete(itemId, req, transaction);
                }
            }

            // Handle CSR day soft deletions
            if (data.csr_days_to_delete && data.csr_days_to_delete.length > 0) {
                for (const dayId of data.csr_days_to_delete) {
                    await ServiceCallCsrDays.delete(dayId, req, transaction);
                }
            }

            // Update parent record
            await ServiceCall.update(id, data, userId, req, transaction);

            // Insert/update equipment info
            // if (data.equipment_info && data.equipment_info.length > 0) {
            //     const activeEquipment = data.equipment_info.filter(item =>
            //         (!item.is_deleted || item.is_deleted === false) &&
            //         item.item_no && item.item_no !== ''
            //     );
            //     if (activeEquipment.length > 0) {
            //         await ServiceCallEquipment.insertMultiple(id, activeEquipment, userId, req, transaction);
            //     }
            // }
            // Insert/update equipment info
            let spare_result;
            let allSpareTransitions = [];
            if (data.equipment_info && data.equipment_info.length > 0) {
                const activeEquipment = data.equipment_info.filter(item =>
                    (!item.is_deleted || item.is_deleted === false) &&
                    item.item_no && item.item_no !== ''
                );
                if (activeEquipment.length > 0) {
                    let equipmentIds = await ServiceCallEquipment.insertMultiple(id, activeEquipment, userId, req, transaction);

                    for (let index = 0; index < activeEquipment.length; index++) {
                        const equipment = activeEquipment[index];
                        const equipmentId = equipmentIds[index];

                        if (equipment.spare_rows && equipment.spare_rows.length > 0) {
                            const validSpareItems = equipment.spare_rows.filter(item =>
                                item.item_no && item.item_no !== '' && item.item_id && !item.id // saved rows are updated by addSpareItem
                            );

                            if (validSpareItems.length > 0) {
                                const spareItemsToInsert = validSpareItems.map(spare => ({
                                    item_id: spare.item_id,
                                    item_no: spare.item_no,
                                    item_name: spare.item_name,
                                    warehouse_id: spare.warehouse_id,
                                    qty: spare.qty || 0,
                                    cost: spare.cost || 0,
                                    unit_cost: spare.unit_cost || 0,
                                    type: spare.type ?? null,
                                    warranty_type: spare.warranty_type ?? null,
                                    warranty_type_name: spare.warranty_type_name ?? null,
                                    uom: spare.uom ?? null,
                                    status: spare.status ?? null,
                                }));

                                spare_result = await SpareItems.insertMultiple(
                                    equipmentId,
                                    id,
                                    spareItemsToInsert,
                                    userId,
                                    req,
                                    transaction
                                );
                                // allSpareTransitions.push(...spare_result); 
                                // console.log('allspare',allSpareTransitions)
                                // await processDispatchedSpareItems(allSpareTransitions, data, id, userId, req, transaction);
                            }
                        }
                    }
                }
            }

            // Insert/update CSR days (multi-day visit rows)
            if (data.csr_days && data.csr_days.length > 0) {
                const activeCsrDays = data.csr_days.filter((d) => !d.is_deleted);
                if (activeCsrDays.length > 0) {
                    await ServiceCallCsrDays.insertMultiple(id, activeCsrDays, userId, req, transaction);
                }
            }

            // Handle attachments - ONLY using Files model
            if (data.attachments && data.attachments.attachments_list) {
                const attachments = data.attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_call', id, attachmentIds, req, transaction);
            }

            const changes = await compareDocumentChanges(oldParent, [], data, [], {
                ...serviceCallAuditConfig,
                deletedItemIds: []
            });

            if (changes.length > 0) {
                const updatedAt = getISTDate();
                const u = await User.getById(userId, req);
                await transaction.request()
                    .input('document_type', sql.NVarChar(100), document_type)
                    .input('document_no', sql.NVarChar(100), oldParent.service_call_num)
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
            console.log('Service Call update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service call updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Call update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteServiceCall = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service call:', id);

            await ServiceCall.delete(id, req);
            await ServiceCallEquipment.deleteByParentId(id, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service call deleted successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Soft deleting service call equipment:', id);

            await ServiceCallEquipment.delete(id, req);

            res.status(200).json({
                status: 'success',
                message: 'Service call equipment deleted successfully'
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
            const data = await ServiceCall.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];

                if (element.branch) {
                    const company = await UsersBranch.getByBranchId(element.branch, req);
                    element.company_name = company?.company_name || '';
                }

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer_name = customer?.name || '';
                }

                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer_name = engineer?.name || '';
                }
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
            const serviceCall = await ServiceCall.getSearchDocumentNo(document_no, req);

            if (serviceCall) {
                // Get owner details
                if (serviceCall.owner_id) {
                    const owner = await Employee.getById(serviceCall.owner_id, req);
                    serviceCall.owner = owner;
                }

                // Get customer details
                if (serviceCall.customer_id) {
                    const customer = await BusinessPartner.getById(serviceCall.customer_id, req);
                    serviceCall.customer = customer;
                }

                // Get engineer details
                if (serviceCall.assigned_engineer_id) {
                    const engineer = await Employee.getById(serviceCall.assigned_engineer_id, req);
                    serviceCall.assigned_engineer = engineer;
                }

                // Get equipment info
                const equipment_info = await ServiceCallEquipment.getByParentId(serviceCall.id, req);
                for (let index = 0; index < equipment_info.length; index++) {
                    const element = equipment_info[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                    }
                }
                serviceCall.equipment_info = equipment_info;

                // Get attachments - ONLY from Files model
                const attachments_list = await Files.getByParentId('service_call', serviceCall.id, req);
                serviceCall.attachments = { attachments_list: attachments_list || [] };
            }

            res.status(200).json({ status: 'success', data: serviceCall });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const processDispatchedSpareItems = async (transitionResults, data, serviceCallId, userId, req, transaction) => {
    if (!transitionResults || transitionResults.length === 0) return;
    console.log('validSpareItems', transitionResults);
    const newlyDispatched = transitionResults.filter(r =>
        r.status === 'Despatched' && r.old_status !== 'Despatched'
    );

    if (newlyDispatched.length === 0) {
        console.log('No spare items transitioned to Despatched — skipping stock/journal posting.');
        return;
    }

    const validSpareItems = newlyDispatched
        .filter(r => r.item_id && r.warehouse_id)
        .map(r => ({
            item_id: r.item_id,
            warehouse_id: r.warehouse_id,
            qty: r.qty || 0,
            cost: r.cost || 0,
            unit_cost: r.unit_cost || r.cost || 0
        }));

    if (validSpareItems.length === 0) return;
    console.log('validSpareItems')
    await reduceSpareStock(validSpareItems, data, serviceCallId, userId, req, transaction);
    await postSpareJournalEntry(validSpareItems, data, serviceCallId, userId, req, transaction);
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceCall.getFirstLastNextPrevDocumentNo(document_id, req);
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

            const serviceCall = await ServiceCall.getById(id, req);
            if (!serviceCall) {
                await transaction.rollback();
                return res.status(404).json({ status: 'error', message: 'Service Call not found' });
            }

            // Reverse stock for every spare item already despatched on this call
            // (same quantity/price, opposite direction) before cancelling it.
            const spareItems = await SpareItems.getByParentId(id, req, transaction);
            const dispatchedSpareItems = (spareItems || []).filter(item => item.status === 'Despatched');
            if (dispatchedSpareItems.length > 0) {
                await reverseSpareStock(dispatchedSpareItems, serviceCall, id, userId, req, transaction);
            }

            // Spare consumption on this call may have posted (and kept appending to) a
            // single journal entry — reverse the whole thing before cancelling the call.
            const journalId = await ServiceCall.getServiceCallJournalId(id, req, transaction);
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

            await ServiceCall.cancelEntry(id, userId, req, transaction);

            await transaction.commit();

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service call cancelled successfully',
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

            await ServiceCall.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service call closed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const completeServiceCall = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const completionData = req.body;

            await ServiceCall.completeServiceCall(id, completionData, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service call completed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const assignEngineer = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const assignData = req.body;

            await ServiceCall.assignEngineer(id, assignData, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Engineer assigned successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getspareforparent = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const assignData = req.body;

            const result = await SpareItems.getByParentId(id, req);


            // const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Spare items retrieved successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// const addSpareItem = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             const pool = await getConnection(req);
//             let transaction = new sql.Transaction(pool);

//             let userId = req.user.id;
//             const assignData = req.body;
//             const data = assignData.spare_rows;
//             console.log("Spare items to add:", data);
//             await transaction.begin();
//             console.log('Starting Service Call transaction...');

//             const result = await SpareItems.insertMultiple_update(data, userId, req, transaction);
//             await transaction.commit();
//             console.log('Service Call transaction committed successfully.');


//             // const result = await getAllSearchDetails(req);
//             res.status(200).json({
//                 status: 'success',
//                 message: 'Spare items retrieved successfully',
//                 data: result
//             });
//         });
//     } catch (error) {
//         await transaction.rollback();
//         console.log('Service Call transaction rolled back due to error.');
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };

const addSpareItem = async (req, res) => {
    let transaction;   // declared here so the catch block below can see it
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);

            let userId = req.user.id;
            const assignData = req.body;

            // rows from the modal don't carry service_call_lineid/service_call — attach them
            const serviceCallId = assignData.service_call_id || id;
            const data = (assignData.spare_rows || []).map(row => ({
                ...row,
                service_call_lineid: row.service_call_lineid || assignData.equipment_id,
                service_call: row.service_call || serviceCallId,
            }));

            console.log("Spare items to add:", data);

            await transaction.begin();
            console.log('Starting Service Call transaction...');

            const result = await SpareItems.insertMultiple_update(data, userId, req, transaction);
            const spare_item = await SpareItems.getByParentId(serviceCallId, req,transaction);

            // detect Despatched transitions and post stock/journal for this save
            const serviceCallData = await ServiceCall.getById(serviceCallId, req);

            // await processDispatchedSpareItems(result, serviceCallData, serviceCallId, userId, req, transaction);
            let parentStatus = 'Open';
            if (spare_item.length > 0) {
                const allDispatched = spare_item.every(item => item.status === 'Despatched');
                parentStatus = allDispatched ? 'Open' : 'Pending';
            }
            console.log('parentStatus', parentStatus)
            await ServiceCall.updateParentStatus(serviceCallId, parentStatus, userId, req, transaction);
            // updateParentStatus only writes the list-grid `status` column — also sync
            // `call_status` (the "Call Status" shown on the service call) so it reflects dispatch
            if (serviceCallData?.service_call_num) {
                await ServiceCall.updateParentStatusByCallNum(serviceCallData.service_call_num, parentStatus, userId, req, transaction);
            }

            await transaction.commit();
            console.log('Service Call transaction committed successfully.');

            res.status(200).json({
                status: 'success',
                message: 'Spare items saved successfully',
                data: result
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Call transaction rolled back due to error.');
        }
        console.error('Error adding spare items:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const reassignEngineer = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const reassignData = req.body;

            await ServiceCall.reassignEngineer(id, reassignData, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Engineer reassigned successfully',
                data: result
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

    const data = await ServiceCall.getAllSearch(dataFilter, req);

    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];

        if (element.branch) {
            const company = await UsersBranch.getByBranchId(element.branch, req);
            element.company_name = company?.company_name || '';
        }

        if (element.customer_id) {
            const customer = await BusinessPartner.getById(element.customer_id, req);
            element.customer_name = customer?.name || '';
        }

        if (element.assigned_engineer_id) {
            const engineer = await Employee.getById(element.assigned_engineer_id, req);
            element.assigned_engineer_name = engineer?.name || '';
        }
    }

    return data;
};

const sendServiceCallNotification = async (serviceCallId, serviceCallNum, assignedEngineerId, customerName, req, transaction) => {
    try {
        const pool = await getConnection(req);
        const recipients = []; // { user_id, emp_name }

        // 1. Assigned service engineer
        if (assignedEngineerId) {
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const engResult = await request.input('emp_id', sql.Int, assignedEngineerId).query(`
                SELECT u.id as user_id, CONCAT(e.first_name, ' ', e.last_name) as emp_name
                FROM employee e
                INNER JOIN users u ON u.emp_id = e.id
                WHERE e.id = @emp_id AND u.is_active = 1
            `);
            if (engResult.recordset.length > 0) {
                recipients.push(engResult.recordset[0]);
            }
        }

        // 2. ALL warehouse employees (not tied to a specific warehouse)
        const whRequest = transaction ? new sql.Request(transaction) : pool.request();
        const whResult = await whRequest.query(`
            SELECT u.id as user_id, CONCAT(e.first_name, ' ', e.last_name) as emp_name
            FROM employee e
            INNER JOIN users u ON u.emp_id = e.id
            WHERE e.department_id = 1022 AND u.is_active = 1 and e.id <> 580
        `);
        recipients.push(...whResult.recordset);

        // De-duplicate (e.g. engineer also happens to be in warehouse dept)
        const uniqueRecipients = Array.from(
            new Map(recipients.map(r => [r.user_id, r])).values()
        );

        if (uniqueRecipients.length === 0) return;

        const document_ids = serviceCallId.toString();

        const customerSuffix = customerName ? ` for ${customerName}` : '';

        for (const recipient of uniqueRecipients) {
            const msgData = {
                from_id: req.user?.id || 1,
                to_id: recipient.user_id,
                subject: 'New Service Call Assignment',
                message: `A Service Call has been created/assigned with Service Call No: ${serviceCallNum}${customerSuffix}`,
                sender_type: 'User',
                message_type: 'Assignment',
                document_type: 'Spare Items',
                document_ids: document_ids
            };
            await Message.insert(msgData, req, transaction);
        }

        const userIds = uniqueRecipients.map(r => r.user_id);
        await Notification.sendMultiNotification(
            userIds,
            {
                title: 'New Service Call Assignment',
                body: `Service Call No: ${serviceCallNum}${customerSuffix} needs your attention.`
            },
            req
        );

        console.log(`Notification sent to ${userIds.length} recipient(s) for service call ${serviceCallNum}`);
    } catch (error) {
        console.error('Error sending service call notification:', error);
        // Don't throw — notification failure shouldn't stop the transaction
    }
};

const getLogByParentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await ServiceCall.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Service Call not found' });

            const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.service_call_num, req);
            res.status(200).json({ status: 'success', data: logs });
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
    getLogByParentId,
    getByEngineerId,
    getByContractNo,
    getByStatus,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteServiceCall,
    deleteItem,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    completeServiceCall,
    assignEngineer,
    reassignEngineer,
    getspareforparent,
    addSpareItem,
    getByCustomerIdforService
};