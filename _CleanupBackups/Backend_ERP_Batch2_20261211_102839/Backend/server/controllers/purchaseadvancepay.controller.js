const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseAdvancepayItems = require('../models/PurchaseAdvancepayItems');
const PurchaseAdvancepay = require('../models/PurchaseAdvancepay');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const FreightCharges = require('../models/FreightCharges');
const PaymentMeans = require('../models/PaymentMeans');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const ChartAccount = require('../models/ChartAccount');
const CompanyDetails = require('../models/CompanyDetails');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const UsersBranch = require('../models/UsersBranch');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const DocumentNumbering = require('../models/DocumentNumbering');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Advance Payment - AP";

const purchaseAdvancepayAuditConfig = {
    parentFields: [
        { field: 'invoice_no', label: 'Invoice No' },
        { field: 'transaction_type', label: 'Transaction Type' },
        { field: 'invoice_date', label: 'Invoice Date' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'vendor_id', label: 'Vendor' },
        { field: 'name', label: 'Vendor Name' },
        { field: 'contact_person_id', label: 'Contact Person' },
        { field: 'payment_term_id', label: 'Payment Terms' },
        { field: 'bp_project_id', label: 'Project' },
        { field: 'sales_emp_id', label: 'Sales Employee' },
        { field: 'owner_id', label: 'Owner' },
        { field: 'sub_total', label: 'Subtotal', numeric: true },
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'tax', label: 'Tax', numeric: true },
        { field: 'round_off', label: 'Round Off', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'freight', label: 'Freight', numeric: true },
        { field: 'remarks', label: 'Remarks' },
        { field: 'currency_id', label: 'Currency' },
        { field: 'currency_type', label: 'Currency Type' },
        { field: 'branch_id', label: 'Branch' },
        { field: 'applied_amount', label: 'Applied Amount', numeric: true },
        { field: 'paid_amount', label: 'Paid Amount', numeric: true },
        { field: 'balance_amount', label: 'Balance Amount', numeric: true },
        { field: 'gross_amount', label: 'Gross Amount', numeric: true },
        { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
        { field: 'dbm_percent', label: 'DBM %', numeric: true }
    ],

    itemFields: [
        { field: 'item_id', label: 'Item' },
        { field: 'item_no', label: 'Item No' },
        { field: 'quantity', label: 'Quantity', numeric: true },
        { field: 'unit_price', label: 'Unit Price', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'tax_code', label: 'Tax Code' },
        { field: 'tax_rate', label: 'Tax Rate', numeric: true },
        { field: 'tax_amount', label: 'Tax Amount', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'uom_code', label: 'UOM' },
        { field: 'warehouse_id', label: 'Warehouse' },
        { field: 'cost_center_id', label: 'Cost Center' },
        { field: 'remarks', label: 'Remarks' },
        { field: 'order_id', label: 'Order ID' },
        { field: 'base_type', label: 'Base Type' },
        { field: 'base_id', label: 'Base ID' },
        { field: 'base_line_id', label: 'Base Line ID' }
    ]
};
const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId; // Assuming you have user authentication middleware
            console.log("data:", data);
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool); // Create a transaction
            await transaction.begin(); // Start the transaction

            console.log('Starting transaction...');
            const nextItem = await DocumentNumbering.getByDocIdType(4171, null, req);
            if (nextItem) {
                data.invoice_no = nextItem;
            }
            const id = await PurchaseAdvancepay.create(data, req, transaction);
            if (id && data.items) {
                const result2 = await PurchaseAdvancepayItems.insertMultiple(id, data.items, userId, req, transaction);
            }
            // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
            if (data.freight_charges) {
                await FreightCharges.insertOrUpdateMultiple("purchase_advancepay", id, data.freight_charges, userId, req, transaction);
            }
            if (id && data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                const result4 = await Files.updateParentId('purchase_advancepay', id, attachmentIds, req, transaction);
            }
            if (data.payment_means) {
                await PaymentMeans.insertOrUpdate("purchase_advancepay", id, data.payment_means, userId, req, transaction);
            }
            // if (id && data.attachments_list) {
            //   const attachments = data.attachments_list;
            //   const attachmentIds = attachments.map(attachment => attachment.id);
            //   const result4 = await Files.updateParentId('purchase_advancepay', id, attachmentIds, req, transaction);
            // }
            let itemData = data.items;

            // let stockItemArr = data.items
            //   .filter(item => item.item_id)
            //   .map(item => ({
            //     bp_id: data.vendor_id,
            //     bp_name: data.name,
            //     item_id: item.item_id,
            //     warehouse_id: item.warehouse_id,
            //     bin_id: item.bin_id,
            //     document_date: data.invoice_date,
            //     document_due_date: data.delivery_date,
            //     posting_date: data.invoice_date,
            //     document_type: 'purchase_advancepay',
            //     document_id: id,
            //     document_no: data.invoice_no,
            //     in_qty: item.quantity,
            //     stock_price: item.unit_price,
            //     created_by: userId
            //   }));

            // console.log("stockItemArr:", stockItemArr);
            // await Stocks.insertMultiple(stockItemArr, userId);

            //    let stockItemArr= [];
            //    for (let index = 0; index <  itemData.length; index++) {
            //      const element = itemData[index];
            //      const stockItem = {}
            //      if(element.item_id != '')
            //        {


            //          stockItem.bp_id = data.vendor_id;

            //          stockItem.bp_name = data.name;
            //          stockItem.item_id = element.item_id;
            //          stockItem.warehouse_id = element?.warehouse_id;
            //          stockItem.bin_id = element?.bin_id;
            //          stockItem.document_date = data.invoice_date;
            //          stockItem.document_due_date = data.delivery_date;
            //          stockItem.posting_date = data.invoice_date;
            //          stockItem.document_type = 'purchase_advancepay';
            //          stockItem.document_id = id;
            //          stockItem.document_no = data.invoice_no;
            //          stockItem.in_qty = element.quantity;
            //        // stockItem.out_qty = element.quantity;
            //          stockItem.stock_price = element.unit_price;
            //        //  stockItem.inventory_account = element.inventory_account;
            //        //  stockItem.inventory_offset_account = element.inventory_offset_account;
            //      //   stockItem.stock_total = element.stock_total;
            //        //  stockItem.stock_available = element.stock_available;
            //            stockItem.created_by = userId;
            //           // const result4 = await Stocks.create(stockItem);
            //           stockItemArr.push(stockItem);
            //        }
            //  }
            //  console.log("stockItemArr:",stockItemArr);
            //    const result4 = await Stocks.insertMultiple(stockItemArr,userId);

            // Determine account types based on document type
            const receiptItem = itemData.some(item => item.base_type === 'purchase_receipt');
            const orderItem = itemData.some(item => item.base_type === 'Orders');
            const distinctTaxCodes = [...new Set(itemData.map(item => item.tax_code).filter(Boolean))];
            // Set default accounts (simplified logic)

            const vendor = await BusinessPartner.getById(data.vendor_id, req);

            const debit_account = vendor?.accounts_downpayment_id; // Good received but not invoice
            const credit_account = data.vendor_id;
            const vendorControlAccount = vendor?.accounts_receivable_id || null; // for control_account_id on vendor line
            console.log("distinctTaxCodes", distinctTaxCodes)

            if (!debit_account) {
                await transaction.rollback(); // Rollback on error
                return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                    status: 'error',
                    message: `Please set Business partner - Down Payment Clearing  G/L  Account.`
                });
            }

            // For orders, we always use the same accounts regardless of tax
            let tax_debit_account = null;
            let tax_credit_account = null
            // if(data.tax!=0)
            // {
            const tax_groups = await TaxGroups.getByIds(distinctTaxCodes, req);
            console.log("tax_groups", tax_groups)

            //tax_debit_account = tax_groups?.input_gl_account_id;
            //const tax_credit_account = data.vendor_id;

            //}

            // Get next journal number
            const next_journal = await JournalEntry.getLastItem(req);
            const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
            let dbm_percent = data.dbm_percent;
            let exchangeRate = data.exchange_rate;
            // Prepare base journal data
            const journalData = {
                journal_no: next_journal_no,
                posting_date: data.invoice_date,
                due_date: data.valid_until,
                document_date: data.invoice_date,
                remarks: `Purchase Advance Pay - ${data.name}`,
                origin: "PAP",
                origin_no: id,
                trans_no: '',
                trans_code: '',
                bp_project_id: data.bp_project_id || null,
                is_active: 1,
                ref1: `Journal-Purchase  Advance Pay - ${data.invoice_no}`,
                ref2: '',
                ref3: '',
                total_amount: (data.total - data.round_off),
                created_by: userId,
                updated_by: userId,
                accounting: []
            };
            let credit = (data.total - data.round_off);

            // Add vendor credit entry (common for both types)
            journalData.accounting.push({
                gl_account_id: credit_account,
                debit: null,
                credit: credit,
                tax_amount: data.tax,
                gross_value: credit,
                bas_amount: data.sub_total,
                remarks: "vendor",
                created_by: userId,
                debit_sc: 0,
                credit_sc: convertToSupplierCurrency(credit, exchangeRate),
                control_account_id: vendorControlAccount  // remarks=vendor → accounts_receivable_id
            });


            // journalData.accounting.push({
            //     gl_account_id: debit_account,
            //     debit: data.gross_amount,
            //     credit: null,
            //     tax_amount: data.tax,
            //     gross_value: (data.total - data.round_off),
            //     bas_amount: data.sub_total,
            //     remarks: "accounts_downpayment",
            //     created_by: userId
            // });


            console.log("freightAccount:", data.freight_charges);
            let freightAccount = data.freight_charges || [];;
            const freightgroupedAccounts = new Map();

            // Helper function to initialize or update account entries
            const updateAccount = (accountId, type, amount, element) => {
                if (!freightgroupedAccounts.has(accountId)) {
                    freightgroupedAccounts.set(accountId, {
                        gl_account_id: accountId,
                        debit: null,
                        credit: 0,
                        tax_amount: 0,
                        gross_value: 0,
                        bas_amount: 0,
                        remarks: `freight-${type}`,
                        created_by: userId,
                        control_account_id: accountId  // not vendor → gl_account_id = control_account_id
                    });
                }

                const account = freightgroupedAccounts.get(accountId);
                const netAmount = element.net_amount || 0;
                const taxAmount = element.tax_amount || 0;

                if (type === 'expense') {
                    account.debit += netAmount;
                    account.tax_amount += taxAmount;
                    account.gross_value += element.gross_amount || 0;
                    account.bas_amount += netAmount;
                    account.debit_sc += convertToSupplierCurrency(netAmount, exchangeRate);
                } else if (type === 'tax') {
                    account.debit += taxAmount;
                    account.tax_amount += taxAmount;
                    account.gross_value += taxAmount;
                    account.bas_amount += taxAmount;
                    account.debit_sc += convertToSupplierCurrency(taxAmount, exchangeRate);
                }
            };
            if (freightAccount.length > 0) {
                for (const element of freightAccount) {
                    element.created_by = userId;
                    element.invoice_id = id;

                    if (element.freight_id !== "" && element.net_amount != 0) {

                        if (!element.expense_account_id) {
                            await transaction.rollback(); // Rollback on error
                            return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                                status: 'error',
                                message: `Please set Freight charges Expense G/L account.`
                            });
                        }
                        if (!element.input_gl_account_id) {
                            await transaction.rollback(); // Rollback on error
                            return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                                status: 'error',
                                message: `Please set Freight charges Tax Input G/L  account.`
                            });
                        }
                        // Process revenue account
                        updateAccount(element.expense_account_id, 'expense', element.net_amount, element);

                        // Process tax account
                        updateAccount(element.input_gl_account_id, 'tax', element.tax_amount, element);
                    }
                }

                journalData.accounting.push(...freightgroupedAccounts.values());
            }
            // Group item accounts
            // const groupedAccounts = new Map();
            const groupedAccounts = [];
            const taxGroups = new Map();
            for (const element of data.items) {
                element.created_by = userId;
                element.invoice_id = id;

                if (element.item_no !== "") {
                    //const accountId = receiptItem ? debit_account : element.inventory_account_id;


                    let cost_head_1_type = element.cost_head_1_type;
                    let cost_head_1 = element.cost_head_1;
                    let cost_head_2_type = element.cost_head_2_type;
                    let cost_head_2 = element.cost_head_2;
                    let cost_head_3_type = element.cost_head_3_type;
                    let cost_head_3 = element.cost_head_3;
                    let cost_head_4_type = element.cost_head_4_type;
                    let cost_head_4 = element.cost_head_4;
                    let cost_head_5_type = element.cost_head_5_type;
                    let cost_head_5 = element.cost_head_5;


                    const [
                        cost_head_type_1,
                        cost_head_type_2,
                        cost_head_type_3,
                        cost_head_type_4,
                        cost_head_type_5,
                    ] = await Promise.all([
                        CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
                        CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
                        CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
                        CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
                        CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
                    ]);

                    // Collect heads
                    const heads = [
                        [cost_head_1_type, cost_head_1, cost_head_type_1],
                        [cost_head_2_type, cost_head_2, cost_head_type_2],
                        [cost_head_3_type, cost_head_3, cost_head_type_3],
                        [cost_head_4_type, cost_head_4, cost_head_type_4],
                        [cost_head_5_type, cost_head_5, cost_head_type_5],
                    ];

                    let ledgerCreditAccount = await ChartAccount.getLedgerById(debit_account, req);
                    console.log('ledgerCreditAccount:', ledgerCreditAccount)
                    let ledgerCreditAccountName = ledgerCreditAccount.account_name;

                    // Decide what we need: Cost Center or Profit Center
                    const requiredCreditType =
                        (ledgerCreditAccountName !== "Assets" &&
                            ledgerCreditAccountName !== "Liabilities" &&
                            ledgerCreditAccountName !== "Capital and Reserves")
                            ? "Cost Center"
                            : "Profit Center";


                    // Build debit heads dynamically
                    const creditHeads = heads.map(([type, head, obj]) => {
                        return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
                            ? { type, head }
                            : { type: null, head: null };
                    });


                  const  item_total = ((element.total) * (dbm_percent / 100));


                    groupedAccounts.push({
                        gl_account_id: debit_account,
                        debit: item_total,
                        credit: 0,
                        tax_amount: element.tax_amount || 0,
                        gross_value: element.total || 0,
                        bas_amount: element.sub_total || 0,
                        remarks: 'accounts_downpayment',
                        created_by: userId,
                        cost_head_1_type: creditHeads[0].type,
                        cost_head_1: creditHeads[0].head,
                        cost_head_2_type: creditHeads[1].type,
                        cost_head_2: creditHeads[1].head,
                        cost_head_3_type: creditHeads[2].type,
                        cost_head_3: creditHeads[2].head,
                        cost_head_4_type: creditHeads[3].type,
                        cost_head_4: creditHeads[3].head,
                        cost_head_5_type: creditHeads[4].type,
                        cost_head_5: creditHeads[4].head,
                        debit_sc: convertToSupplierCurrency(item_total, exchangeRate),
                        credit_sc: 0,
                        control_account_id: debit_account  // not vendor → gl_account_id = control_account_id
                    });

                    // if (!groupedAccounts.has(accountId)) {
                    //     groupedAccounts.set(accountId, {
                    //         gl_account_id: accountId,
                    //         debit: 0,
                    //         credit: null,
                    //         tax_amount: 0,
                    //         gross_value: 0,
                    //         bas_amount: 0,
                    //         remarks: 'inventory',
                    //         created_by: userId
                    //     });
                    // }

                    // const account = groupedAccounts.get(accountId);
                    // account.debit += element.total || 0;
                    // account.tax_amount += element.tax_amount || 0;
                    // account.gross_value += element.total || 0;
                    // account.bas_amount += element.sub_total || 0;

                    // NEW: Group by tax_code for tax amounts
                    if (element.tax_code && element.tax_amount) {
                        if (!taxGroups.has(element.tax_code)) {
                            taxGroups.set(element.tax_code, {
                                tax_code: element.tax_code,
                                tax_amount: 0,
                                tax_debit_account: null, // Will be populated later
                                created_by: userId
                            });
                        }
                        let tax_amount = (element.tax_amount * (dbm_percent / 100));
                        const taxGroup = taxGroups.get(element.tax_code);
                        taxGroup.tax_amount += tax_amount || 0;
                    }
                }
            }
            console.log("groupedAccounts:", groupedAccounts)
            // Add grouped accounts to journal
            journalData.accounting.push(...Array.from(groupedAccounts.values()));


            let taxGroupsValue = [];
            taxGroupsValue.push(...Array.from(taxGroups.values()));
            console.log("tax_groups:", tax_groups);
            const taxGroupsMap = new Map(
                tax_groups.map(group => [group.id, group.input_gl_account_id])
            );
            console.log("taxGroupsMap", taxGroupsMap);
            const tax_debit_account1 = taxGroupsMap.get(3);
            console.log("tax_debit_account1", tax_debit_account1);
            console.log("taxGroupsValue-------:", taxGroupsValue);
            if (taxGroupsValue && taxGroupsValue.length) {
                // First get all tax groups in a map for efficient lookup

                for (const ele of taxGroupsValue) {
                    console.log("taxGroup-------:", ele.tax_code);

                    // Get the debit account for this tax code
                    const tax_debit_account = taxGroupsMap.get(parseInt(ele.tax_code));
                    console.log("tax_debit_account2", tax_debit_account);

                    journalData.accounting.push({
                        gl_account_id: tax_debit_account, // Single value, not array
                        debit: ele.tax_amount || 0,  // Ensure number
                        credit: null,
                        tax_amount: null,
                        gross_value: null,
                        bas_amount: null,
                        created_by: userId,
                        remarks: `tax`, // Added for traceability
                        debit_sc: convertToSupplierCurrency(ele.tax_amount, exchangeRate),
                        control_account_id: tax_debit_account  // not vendor → gl_account_id = control_account_id
                    });
                }
            }


            // if (orderItem) {
            //     await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
            // }
            // else if (receiptItem) {
            //     await PurchaseReceiptItems.updateStatus(data.items, userId, req, transaction);
            // }

            const sum_of_credit = journalData.accounting.reduce((sum, item) => {
                return sum + (Number(item.credit) || 0);
            }, 0);

            const sum_of_debit = journalData.accounting.reduce((sum, item) => {
                return sum + (Number(item.debit) || 0);
            }, 0);
            console.table(journalData.accounting);
            // Compare with tolerance for floating-point errors
            const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
            if (!isBalanced) {
                await transaction.rollback();
                return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                    status: 'error',
                    message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
                });
            }


            const journalId = await JournalEntry.create(journalData, req, transaction);
            if (journalId) {
                await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
                await PurchaseAdvancepay.updateJournalId(id, journalId, userId, req, transaction);
            }
            const menu_id = await MenuSettings.getIdByName(document_type, req);
            const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
            if (approvalDetails) {
                const approvalData = {}
                approvalData.document_type = document_type;
                approvalData.document_id = id;
                approvalData.template_id = approvalDetails.template_id;
                //approvalData.stage_id = approvalDetails.stage_id;
                approvalData.authorizer_id = approvalDetails.authorizer_ids;
                const authorizer_ids = approvalDetails.authorizer_ids.split(",");

                const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
                console.log("stage_data:", stage_data);
                approvalData.stage_id = stage_data[0].stage_id;
                const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
                if (approvalInbox) {
                    const document_ids = approvalInbox.id.toString();
                    if (stage_data) {
                        await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
                        const fisrt_stage = stage_data[0];
                        const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
                        console.log("stage_authorizer:", stage_authorizer)
                        if (stage_authorizer.length > 0) {
                            const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
                            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);

                            for (let index = 0; index < stage_authorizer.length; index++) {
                                const element = stage_authorizer[index];
                                const msgData = {
                                    "from_id": userId,
                                    "to_id": element.authorizer_id,
                                    "subject": "Request for Document Approval ",
                                    "message": "Request for Document Approval in " + document_type,
                                    "sender_type": "User",
                                    "message_type": "Approval",
                                    "document_type": "Approval",
                                    "document_ids": document_ids
                                }
                                await Message.insert(msgData, req, transaction);
                            }
                        }
                    }
                }

                await PurchaseAdvancepay.updateParentStatus(id, 'Pending', userId, req, transaction);

            }
            if (id) {
                //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
                await DocumentNumbering.updateNextNo(4171, null, req, transaction);
            }
            // await transaction.rollback();
            await transaction.commit();
            console.log('Transaction committed successfully.');
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Purchase Advance Payment created successfully', data: result1 });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback(); // Rollback on error
            console.log('Transaction rolled back due to error.');
        }
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const purchaseInvoice = await PurchaseAdvancepay.getAll(req);
            res.status(200).json({ status: 'success', data: purchaseInvoice });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log("id:", id)
            const purchaseInvoice = await PurchaseAdvancepay.getById(id, req);
            if (purchaseInvoice) {
                const buyer = await Employee.getById(purchaseInvoice.sales_emp_id, req);
                purchaseInvoice.buyer = buyer;
                const owner = await Employee.getById(purchaseInvoice?.owner_id, req);
                const vendor = await BusinessPartner.getById(purchaseInvoice.vendor_id, req);
                const contactPersons = await BPContactPerson.getByBpId(purchaseInvoice.vendor_id, req);
                vendor.contactPersons = contactPersons;
                const bp_project = await BpProject.getById(purchaseInvoice.bp_project_id, req);
                purchaseInvoice.owner = owner || { last_name: '', first_name: '' };
                purchaseInvoice.vendor = vendor;
                purchaseInvoice.bp_project = bp_project;
                const items = await PurchaseAdvancepayItems.getByInvoiceId(id, req);

                if (items) {
                    for (let index = 0; index < items.length; index++) {
                        const element = items[index];

                        console.log(" element.inventory_account_id:", element.inventory_account_id);
                        const accounts = await ChartAccount.getById(element.inventory_account_id, req);
                        element.accounts = accounts || [];

                        const cost_center = await CostCenter.getById(element.cost_center_id, req);
                        element.cost_center = cost_center;
                        element.cost_center_code = cost_center?.cost_center || '';
                        element.cost_center_name = cost_center?.name || '';
                    }
                }
                purchaseInvoice.items = items;
                const attachments_list = await Files.getByParentId('purchase_advancepay', id, req);
                purchaseInvoice.attachments_list = attachments_list;
                const freight_charges = await FreightCharges.getFreightCharges("purchase_advancepay", id, req);
                purchaseInvoice.freight_charges = freight_charges;
                const payment_means = await PaymentMeans.getByBaseId("purchase_advancepay", id, req);
                if (payment_means) {
                    payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
                    payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
                    payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
                    payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
                    payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
                }
                purchaseInvoice.payment_means = payment_means;
                const company_details = await CompanyDetails.getById(1, req);
                purchaseInvoice.company = company_details;

                const journal_entry = await JournalEntry.getById(purchaseInvoice.journal_id, req);
                purchaseInvoice.journal_entry_no = journal_entry?.ref1 || '';

                res.status(200).json({ status: 'success', data: purchaseInvoice });
            } else {
                res.status(404).json({ status: 'error', message: 'Purchase Invoice not found' });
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
            const purchaseInvoice = await PurchaseAdvancepay.getByCustomerId(id, req);
            if (purchaseInvoice.length > 0) {
                for (let index = 0; index < purchaseInvoice.length; index++) {
                    const element = purchaseInvoice[index];
                    element.locations = await Location.getById(element.location_id, req);
                    element.suppliers = await BusinessPartner.getById(element.vendor_id, req);
                }
            }
            res.status(200).json({ status: 'success', data: purchaseInvoice });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const orderIds = req.body;
            console.log(orderIds);
            const parent_id = orderIds[0];
            const parentData = await PurchaseAdvancepay.getById(parent_id, req);
            const items = await PurchaseAdvancepayItems.getBySelectedId(orderIds, req);

            if (items) {
                res.status(200).json({ status: 'success', data: items, parentData: parentData });
            } else {
                res.status(404).json({ status: 'error', message: 'Purchase Invoice items not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const purchaseInvoice = await PurchaseAdvancepay.getLastItem(req);
            let nextItem = 1;
            if (purchaseInvoice) {
                nextItem = purchaseInvoice.invoice_no + 1;
            }


            res.status(200).json({ status: 'success', data: nextItem });

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// const update = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             const data = req.body;
//             let userId = req.user.id;
//             data.updated_by = userId // Assuming you have user authentication middleware
//             const result = await PurchaseAdvancepay.update(id, data, req);
//             const result2 = await PurchaseAdvancepayItems.insertMultiple(id, data.items, userId, req);
//             //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//             if (data.freight_charges) {
//                 await FreightCharges.insertOrUpdateMultiple("purchase_advancepay", id, data.freight_charges, userId, req);
//             }
//             if (data.payment_means) {
//                 const result4 = await PaymentMeans.insertOrUpdate("purchase_advancepay", id, data.payment_means, userId, req);
//                 console.log("result4:", result4)
//             }

//             let itemData = data.items;

//             // let stockItemArr = [];
//             // for (let index = 0; index < itemData.length; index++) {
//             //   const element = itemData[index];
//             //   const stockItem = {}
//             //   if (element.item_id != '') {


//             //     stockItem.bp_id = data.vendor_id;

//             //     stockItem.bp_name = data.name;
//             //     stockItem.item_id = element.item_id;
//             //     stockItem.warehouse_id = element?.warehouse_id;
//             //     stockItem.bin_id = element?.bin_id;
//             //     stockItem.document_date = data.invoice_date;
//             //     stockItem.document_due_date = data.delivery_date;
//             //     stockItem.posting_date = data.invoice_date;
//             //     stockItem.document_type = 'purchase_advancepay';
//             //     stockItem.document_id = id;
//             //     stockItem.document_no = data.invoice_no;
//             //     stockItem.in_qty = element.quantity;
//             //     // stockItem.out_qty = element.quantity;
//             //     stockItem.stock_price = element.unit_price;
//             //     //  stockItem.inventory_account = element.inventory_account;
//             //     //  stockItem.inventory_offset_account = element.inventory_offset_account;
//             //     //   stockItem.stock_total = element.stock_total;
//             //     //  stockItem.stock_available = element.stock_available;
//             //     stockItem.created_by = userId;
//             //     // const result4 = await Stocks.create(stockItem);
//             //     stockItemArr.push(stockItem);
//             //   }
//             // }
//             // console.log("stockItemArr:", stockItemArr);
//             // const result4 = await Stocks.insertMultiple(stockItemArr, userId);


//             const result1 = await getAllSearchDetails(req);
//             res.status(201).json({ status: 'success', message: 'Purchase Advance Payment updated successfully', data: result1 });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };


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
            const oldParent = await PurchaseAdvancepay.getById(id, req);
            const oldItems = await PurchaseAdvancepayItems.getByInvoiceId(id, req);

            // const oldItems = await PurchaseAdvancepayItems.getByAdvancepayId(id, req);

            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting purchase advancepay items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await PurchaseAdvancepayItems.delete(itemId, req, transaction);
                }
            }

     
            const result = await PurchaseAdvancepay.update(id, data, req, transaction);
            
            
            const activeItems = data.items.filter(item => 
                !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
            );
            const result2 = await PurchaseAdvancepayItems.insertMultiple(id, activeItems, userId, req, transaction);
            const changes = await compareDocumentChanges(
                oldParent,
                oldItems,
                data,
                activeItems,
                {
                    ...purchaseAdvancepayAuditConfig,
                    deletedItemIds: data.items_to_delete || []
                }
            );
      
            if (data.freight_charges) {
                await FreightCharges.insertOrUpdateMultiple("purchase_advancepay", id, data.freight_charges, userId, req, transaction);
            }

           
            if (data.payment_means) {
                const result4 = await PaymentMeans.insertOrUpdate("purchase_advancepay", id, data.payment_means, userId, req, transaction);
                console.log("result4:", result4);
            }

            // Create log entry (if needed)
            // const logData = {
            //     parent_id: id,
            //     action: "Update",
            //     description: `Purchase Advancepay updated with ${activeItems.length} item(s). ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
            //     created_by: userId
            // };
            // await PurchaseAdvancepayLog.create(logData, req);
            if (changes.length > 0) {
                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const request = transaction.request();
                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), document_type);
                request.input('document_no', sql.NVarChar(100), oldParent.invoice_no);
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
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
            console.log('Purchase Advancepay transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Purchase Advance Payment updated successfully', data: result1 });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Purchase Advancepay transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteP = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await PurchaseAdvancepay.delete(id, req);
            await PurchaseAdvancepayItems.delete(id, req);
            const result = await PurchaseAdvancepay.getAll(req);
            res.status(200).json({ status: 'success', message: 'Purchase Invoice deleted successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log(id);
            //await PurchaseEnquiry.delete(id);
            await PurchaseAdvancepayItems.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Purchase invoice items deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const payment_terms_list = await PaymentTerm.getAllDropDown(req);
            const sales_emp_list = await Employee.getAllDropDown(req);
            const cost_center_list = await CostCenter.getAllDropDown(req);
            const uom_group_list = await UomGroup.getAllDropDown(req);
            const item_list = await Items.getAllDropDown(req);
            const location_list = await Location.getAllgetAllDropDown(req);
            const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
            const warehouse_list = await WareHouse.getAllDropDown(req);
            var data = {
                warehouse_list,
                location_list,
                sales_emp_list,
                payment_terms_list,
                cost_center_list,
                uom_group_list,
                item_list,
                tax_group_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await PurchaseAdvancepay.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const company = await UsersBranch.getByBranchId(element.branch_id, req);
                element.company_name = company?.company_name || ''
            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const purchaseInvoice = await PurchaseAdvancepay.getSearchDocumentNo(document_no, req);
            if (purchaseInvoice) {
                const buyer = await Employee.getById(purchaseInvoice.sales_emp_id, req);
                purchaseInvoice.buyer = buyer;
                const owner = await Employee.getById(purchaseInvoice?.owner_id, req);
                const vendor = await BusinessPartner.getById(purchaseInvoice.vendor_id, req);
                const contactPersons = await BPContactPerson.getByBpId(purchaseInvoice.vendor_id, req);
                vendor.contactPersons = contactPersons;
                const bp_project = await BpProject.getById(purchaseInvoice.bp_project_id, req);
                purchaseInvoice.owner = owner;
                purchaseInvoice.vendor = vendor;
                purchaseInvoice.bp_project = bp_project;
                const items = await PurchaseAdvancepayItems.getByInvoiceId(purchaseInvoice.id, req);
                purchaseInvoice.items = items;
                const attachments_list = await Files.getByParentId('purchase_advancepay', purchaseInvoice.id, req);
                purchaseInvoice.attachments_list = attachments_list;
                const freight_charges = await FreightCharges.getFreightCharges("purchase_advancepay", purchaseInvoice.id, req);
                purchaseInvoice.freight_charges = freight_charges;
                const payment_means = await PaymentMeans.getByBaseId("purchase_advancepay", purchaseInvoice.id, req);
                if (payment_means) {
                    payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
                    payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
                    payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
                    payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
                    payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
                }
                purchaseInvoice.payment_means = payment_means;

                const company_details = await CompanyDetails.getById(1, req);
                purchaseInvoice.company = company_details;
            }

            res.status(200).json({ status: 'success', data: purchaseInvoice });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

const cancelEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            await PurchaseAdvancepay.cancelEntry(id, userId, req);

            const result = await PurchaseAdvancepay.getAll(req);
            res.status(200).json({ status: 'success', message: 'Purchase Invoice cancelled successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const salesOrder = await PurchaseAdvancepay.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: salesOrder });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const cancelAdvance = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const id = req.params.id;   // ✅ FIXED

      if (!id) {
        return res.status(400).json({ status: 'error', message: 'Invoice ID is required' });
      }

      const salesOrder = await PurchaseAdvancepay.cancelAdvance(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const closeAdvance = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const id = req.params.id; // get invoice_no from URL

      if (!id) {
        return res.status(400).json({ status: 'error', message: 'Invoice ID is required' });
      }

      const result = await PurchaseAdvancepay.closeAdvance(id, req);

      if (result === 0) {
        return res.status(404).json({ status: 'error', message: 'Advance not found or already closed' });
      }

      res.status(200).json({ status: 'success', message: 'Advance closed successfully' });
    });
  } catch (error) {
    console.error(error);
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

    const data = await PurchaseAdvancepay.getAllSearch(dataFilter, req);
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        element.locations = await Location.getById(element.location_id, req);
        const company = await UsersBranch.getByBranchId(element.branch_id, req);
        element.company_name = company?.company_name || ''
    }
    console.log("data:", data);
    return data;
}

function convertToSupplierCurrency(localValue, exchangeRate) {
    if (!exchangeRate || exchangeRate === 0) {
        return null; // or throw an error, or default value
    }
    return localValue / exchangeRate; // assuming rate = local per 1 supplier
}
module.exports = {
    create,
    getDropdownData,
    getByCustomerId,
    getBySelectedId,
    getAll,
    getById,
    update,
    deleteP,
    deleteItem,
    getNextItem,
    search,
    searchDocumentNo,
    cancelEntry,
    getFirstLastNextPrevDocumentNo,
    cancelAdvance,
  closeAdvance
};