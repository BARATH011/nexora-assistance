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
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const SalesOrderItems = require('../models/SalesOrderItems');
const SalesInvoiceItems = require('../models/SalesInvoiceItems');
const SalesInvoice = require('../models/SalesInvoice');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const FreightCharges = require('../models/FreightCharges');
const PaymentMeans = require('../models/PaymentMeans');
const ChartAccount = require('../models/ChartAccount');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const CompanyDetails = require('../models/CompanyDetails');
const MenuSettings = require('../models/MenuSettings');
const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const DocumentNumbering = require('../models/DocumentNumbering');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const SalesInvoiceDownpayment = require('../models/SalesInvoiceDownpayment');
const AdvPayment = require('../models/AdvPayment');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');

const document_type = "Sales Invoice";
const salesInvoiceAuditConfig = {
  parentFields: [
    { field: 'invoice_date', label: 'Invoice Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'sales_type', label: 'Sales Type' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'customer_order_no', label: 'Customer Order No' },
    { field: 'branch_showroom_id', label: 'Branch Showroom' },
    { field: 'motor_warranty', label: 'Motor Warranty' },
    { field: 'other_parts_warranty', label: 'Other Parts Warranty' },
    { field: 'consumable_warranty', label: 'Consumable Warranty' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' }
  ],
  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'mrp_unit_price', label: 'MRP', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'sold_price', label: 'Sold Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'item_cost', label: 'Item Cost', numeric: true },
    { field: 'motor_warranty', label: 'Motor Warranty' },
    { field: 'other_parts_warranty', label: 'Other Parts Warranty' }
  ]
};

////////CREATE FUNCTION WITHOUT/////////////
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       let userId = req.user.id;
//       data.created_by = userId;
//       console.log("data:", data);
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool);
//       await transaction.begin();

//       const nextItem = await DocumentNumbering.getByDocIdType(40, null, req);
//       if (nextItem) {
//         data.invoice_no = nextItem;
//       }

//       let exchangeRate = data.exchange_rate;

//       const id = await SalesInvoice.create(data, req, transaction);


//       await SalesInvoiceItems.insertMultiple(id, data.items, userId, req, transaction);

//       // Update source document statuses
//       const deliveryItem = data.items.some(item => item.base_type === 'sales_delivery');
//       if (deliveryItem) {
//         await SalesDeliveryItems.updateStatus(data.items, userId, req, transaction);
//       }

//       const orderItem = data.items.some(item => item.base_type === 'sales_orders');
//       if (orderItem) {
//         await SalesOrderItems.updateStatus(data.items, userId, req, transaction);
//       }

//       // Handle freight charges
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_invoice", id, data.freight_charges, userId, req, transaction);
//       }

//       // Handle attachments
//       if (id && data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         await Files.updateParentId('sales_invoice', id, attachmentIds, req, transaction);
//       }

//       // Handle payment means
//       if (data.payment_means) {
//         await PaymentMeans.insertOrUpdate("sales_invoice", id, data.payment_means, userId, req, transaction);
//       }

//       // Handle advance payment
//       if (data.advance_payment) {
//         let advancePay = data.advance_payment.filter(item => item.is_selected).map(item => item);
//         await SalesInvoiceDownpayment.insertOrUpdateMultiple(id, advancePay, userId, req, transaction);
//         await AdvPayment.updateInvPaymentStatus(advancePay, userId, req, transaction);
//       }

//       let itemData = data.items;
//       const directItem = itemData.some(item => item.base_type === '' || item.base_type === null);

// // ── Stock entries ─────────────────────────────────────────────────────
// // Check if the sales invoice was created from a delivery order (which already posted stock)
// const hasDeliveryItems = data.items.some(item => 
//     item.base_type === 'sales_delivery' || 
//     (item.base_type && item.base_type.toLowerCase().includes('delivery'))
// );

// // Check if ALL items came from delivery (meaning stock was already posted)
// const allItemsFromDelivery = data.items.every(item => 
//     (item.item_id === '' || item.item_id === null) || 
//     item.base_type === 'sales_delivery' || 
//     (item.base_type && item.base_type.toLowerCase().includes('delivery'))
// );

// // Only post stock if:
// // 1. Sales type is Sales or Trading
// // 2. NOT all items came from delivery (stock already posted)
// // 3. OR if items are direct (not from any source document)
// if ((data.sales_type == "Sales" || data.sales_type == "Trading") && !allItemsFromDelivery) {

//     // Additional check: Only process items that are NOT from delivery
//     const itemsToProcess = data.items.filter(item => {
//         // Skip items that came from delivery (their stock was already posted)
//         if (item.base_type === 'sales_delivery' || 
//             (item.base_type && item.base_type.toLowerCase().includes('delivery'))) {
//             console.log(`Skipping item ${item.item_name} (${item.item_no}) - Already posted from delivery`);
//             return false;
//         }
//         // Process direct items or items from other sources
//         return item.item_id && item.item_id !== '';
//     });

//     if (itemsToProcess.length > 0) {
//         const itemIds = itemsToProcess.map(item => item.item_id);

//         const stockWhereConditions = itemsToProcess
//             .map(item => `(s.item_id = ${item.item_id} AND s.warehouse_id = ${item.warehouse_id})`)
//             .join(' OR ');

//         let sqlQuery = `
//             WITH RankedStocks AS (
//               SELECT 
//                 s.item_id,
//                 s.warehouse_id,
//                 s.item_cost,
//                 ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.created_at DESC) as rn
//               FROM stocks s
//               WHERE s.item_cost IS NOT NULL
//                 AND (${stockWhereConditions})
//             ),
//             InventoryItems AS (
//               SELECT 
//                 id,
//                 CASE 
//                   WHEN item_listed IS NOT NULL AND item_listed LIKE '%1%' 
//                   THEN 1 
//                   ELSE 0 
//                 END as is_inventory
//               FROM items
//               WHERE id IN (${itemIds.join(',')})
//             )
//             SELECT 
//               rs.item_id,
//               rs.warehouse_id,
//               rs.item_cost,
//               ii.is_inventory
//             FROM RankedStocks rs
//             INNER JOIN InventoryItems ii ON rs.item_id = ii.id
//             WHERE ii.is_inventory = 1
//               AND rs.rn = 1
//         `;

//         const result = await new sql.Request(transaction).query(sqlQuery);
//         const stockPriceMap = {};
//         result.recordset.forEach(row => {
//             const key = `${row.item_id}_${row.warehouse_id}`;
//             stockPriceMap[key] = row.item_cost;
//         });

//         // Determine document number
//         let documentNo;
//         let documentType = 'sales_delivery';

//         // Check if any items came from sales order
//         const hasOrderItems = itemsToProcess.some(item => 
//             item.base_type === 'sales_orders' || 
//             (item.base_type && item.base_type.toLowerCase().includes('order'))
//         );

//         // Check if items are direct (no base_type)
//         const hasDirectItems = itemsToProcess.some(item => 
//             !item.base_type || item.base_type === '' || item.base_type === null
//         );

//         // Determine document number based on priority
//         if (hasOrderItems && data.order_no) {
//             documentNo = data.order_no;
//             documentType = 'sales_order';
//             console.log('Using order_no for stock entry:', documentNo);
//         } else if (hasDirectItems && data.invoice_no) {
//             documentNo = data.invoice_no;
//             documentType = 'sales_invoice';
//             console.log('Using invoice_no for stock entry:', documentNo);
//         } else {
//             // Fallback
//             documentNo = data.invoice_no || data.delivery_no || `DOC-${id}`;
//             console.log('Using fallback document number:', documentNo);
//         }

//         const stockItemArr = itemsToProcess
//             .filter(item => {
//                 const key = `${item.item_id}_${item.warehouse_id}`;
//                 return stockPriceMap.hasOwnProperty(key);
//             })
//             .map(item => {
//                 const key = `${item.item_id}_${item.warehouse_id}`;
//                 const itemCost = stockPriceMap[key] || 0;
//                 console.log(`Item ${item.item_id} (${item.item_name}) - Warehouse ${item.warehouse_id} - Cost: ${itemCost}`);

//                 return {
//                     bp_id: data.customer_id,
//                     bp_name: data.name,
//                     item_id: item.item_id,
//                     warehouse_id: item.warehouse_id,
//                     bin_id: item.bin_id || null,
//                     document_date: data.invoice_date || data.delivery_date || data.order_date || data.posting_date || new Date(),
//                     document_due_date: data.due_date || data.invoice_date || data.delivery_date || data.order_date || data.posting_date || new Date(),
//                     posting_date: data.posting_date || new Date(),
//                     document_type: documentType,
//                     document_id: id,
//                     document_no: documentNo,
//                     out_qty: parseFloat(item.quantity) || 0,
//                     stock_price: itemCost,
//                     created_by: userId,
//                     lc_currency_id: data.lc_currency_id || null,
//                     fc_currency_id: data.fc_currency_id || null,
//                     sc_currency_id: data.sc_currency_id || null
//                 };
//             });

//         if (stockItemArr.length > 0) {
//             console.log(`Posting ${stockItemArr.length} items to stock`);
//             await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//         } else {
//             console.log('No items to post to stock');
//         }
//     } else {
//         console.log('No items to process for stock posting (all items from delivery or empty)');
//     }
// } else {
//     if (allItemsFromDelivery) {
//         console.log('Skipping stock posting - All items came from delivery order (stock already posted)');
//     } else if (data.sales_type !== "Sales" && data.sales_type !== "Trading") {
//         console.log('Skipping stock posting - Sales type is not Sales or Trading');
//     }
// }
//       // ============ JOURNAL ENTRY CREATION ============
//    // ============ JOURNAL ENTRY CREATION ============
// const next_journal = await JournalEntry.getLastItem(req);
// const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

// // Fetch customer BP → accounts_receivable_id as control_account_id
// const customerBP = await BusinessPartner.getById(data.customer_id, req);
// const customerControlAccount = customerBP?.accounts_receivable_id || null;

// // // Calculate totals
// // const subTotal = parseFloat(data.sub_total) || 0;
// // const taxAmount = parseFloat(data.tax) || 0; // Footer tax (5,000)
// // const freightAmount = parseFloat(data.freight) || 0;
// // const specialDiscount = parseFloat(data.special_discount) || 0;
// // const roundOff = parseFloat(data.round_off) || 0;

// // // Calculate total invoice amount (this is what customer pays)
// // const totalInvoiceAmount = subTotal + taxAmount + freightAmount - specialDiscount + roundOff;

// const subTotal = parseFloat(data.sub_total) || 0; // 31,875
// const globalDiscount = parseFloat(data.discount) || 0; // 10,875
// const taxAmount = parseFloat(data.tax) || 0;
// const freightAmount = parseFloat(data.freight) || 0; // 1,000
// const specialDiscount = parseFloat(data.special_discount) || 0;
// const roundOff = parseFloat(data.round_off) || 0;

// // Net amount after all deductions (what customer actually pays)
// const netAmount = subTotal - globalDiscount + freightAmount + taxAmount - specialDiscount + roundOff;

// console.log('Journal Entry Calculation:', {
//     subTotal,
//     globalDiscount,
//     taxAmount,
//     freightAmount,
//     specialDiscount,
//     roundOff,
//     netAmount
// });
// // Prepare base journal data
// const journalData = {
//     journal_no: next_journal_no,
//     posting_date: data.posting_date,
//     due_date: data.delivery_date || data.posting_date,
//     document_date: data.posting_date,
//     remarks: `Sales Invoice - ${data.name}`,
//     origin: "SI",
//     origin_no: id,
//     trans_no: '',
//     trans_code: '',
//     bp_project_id: data.bp_project_id,
//     is_active: 1,
//     ref1: `Journal-Sales Invoice - ${data.invoice_no}`,
//     ref2: '',
//     ref3: '',
//     total_amount: netAmount,
//     created_by: userId,
//     updated_by: userId,
//     accounting: []
// };

// // ============ CUSTOMER ACCOUNT ENTRY (DEBIT) ============
// // Debit customer for the full invoice amount
// const customerAccount = {
//      gl_account_id: customerControlAccount,
//     debit: netAmount, // Use netAmount instead of totalInvoiceAmount
//     credit: null,
//     tax_amount: taxAmount,
//     gross_value: netAmount,
//     bas_amount: subTotal - globalDiscount,
//     remarks: 'customer',
//     created_by: userId,
//     debit_sc: convertToSupplierCurrency(netAmount, exchangeRate),
//     control_account_id: customerControlAccount
// };
// journalData.accounting.push(customerAccount);
// // ============ SPECIAL DISCOUNT ENTRY (DEBIT) ============

// const specialDiscountAmount = parseFloat(data.special_discount) || 0;
// if (specialDiscountAmount > 0) {
//     try {
//         // Get the special discount account from chart of accounts
//         const pool = await getConnection(req);
//         const accountResult = await pool.request()
//             .input('account_name', sql.NVarChar, 'Customer Special Discounts')
//             .query(`
//                 SELECT id 
//                 FROM chart_accounts 
//                 WHERE account_name = @account_name 
//                 AND is_active = 1
//             `);

//         let specialDiscountAccountId = null;
//         if (accountResult.recordset.length > 0) {
//             specialDiscountAccountId = accountResult.recordset[0].id;
//         } else {
//             // Fallback to hardcoded ID if not found
//             specialDiscountAccountId = 2311;
//             console.warn('Special discount account not found in DB, using fallback ID:', specialDiscountAccountId);
//         }

//         journalData.accounting.push({
//             gl_account_id: specialDiscountAccountId,
//             debit: specialDiscountAmount,
//             credit: null,
//             tax_amount: 0,
//             gross_value: specialDiscountAmount,
//             bas_amount: specialDiscountAmount,
//             remarks: 'special-discount',
//             created_by: userId,
//             debit_sc: convertToSupplierCurrency(specialDiscountAmount, exchangeRate),
//             control_account_id: specialDiscountAccountId
//         });
//         console.log(`Added special discount debit entry: ${specialDiscountAmount} to account ${specialDiscountAccountId}`);
//     } catch (error) {
//         console.error('Error fetching special discount account:', error);
//         // Fallback to hardcoded ID
//         const specialDiscountAccountId = 2311;
//         journalData.accounting.push({
//             gl_account_id: specialDiscountAccountId,
//             debit: specialDiscountAmount,
//             credit: null,
//             tax_amount: 0,
//             gross_value: specialDiscountAmount,
//             bas_amount: specialDiscountAmount,
//             remarks: 'special-discount',
//             created_by: userId,
//             debit_sc: convertToSupplierCurrency(specialDiscountAmount, exchangeRate),
//             control_account_id: specialDiscountAccountId
//         });
//     }
// }
// // ============ GLOBAL DISCOUNT ENTRY (DEBIT) ============
// const globalDiscountAmount = parseFloat(data.discount) || 0;
// console.log("Global Discount Amount:", globalDiscountAmount);

// if (globalDiscountAmount > 0) {
//     try {
//         const pool = await getConnection(req);
//         const accountResult = await pool.request()
//             .input('account_name', sql.NVarChar, 'Customer Special Discounts')
//             .query(`
//                 SELECT id 
//                 FROM chart_accounts 
//                 WHERE account_name = @account_name 
//                 AND is_active = 1
//             `);

//         let specialDiscountAccountId = null;
//         if (accountResult.recordset.length > 0) {
//             specialDiscountAccountId = accountResult.recordset[0].id;
//         } else {
//             specialDiscountAccountId = 2311;
//             console.warn('Special discount account not found in DB, using fallback ID:', specialDiscountAccountId);
//         }

//         journalData.accounting.push({
//             gl_account_id: specialDiscountAccountId,
//             debit: globalDiscountAmount,
//             credit: null,
//             tax_amount: 0,
//             gross_value: globalDiscountAmount,
//             bas_amount: globalDiscountAmount,
//             remarks: 'global-discount',
//             created_by: userId,
//             debit_sc: convertToSupplierCurrency(globalDiscountAmount, exchangeRate),
//             control_account_id: specialDiscountAccountId
//         });
//         console.log(`Added global discount debit entry: ${globalDiscountAmount}`);
//     } catch (error) {
//         console.error('Error fetching discount account:', error);
//         journalData.accounting.push({
//             gl_account_id: 2311,
//             debit: globalDiscountAmount,
//             credit: null,
//             tax_amount: 0,
//             gross_value: globalDiscountAmount,
//             bas_amount: globalDiscountAmount,
//             remarks: 'global-discount',
//             created_by: userId,
//             debit_sc: convertToSupplierCurrency(globalDiscountAmount, exchangeRate),
//             control_account_id: 2311
//         });
//     }
// }
// // ============ DOWN PAYMENT ENTRY (if applicable) ============
// if (data.down_payment && parseFloat(data.down_payment) !== 0) {
//     const vendor = await BusinessPartner.getById(data.customer_id, req);
//     const debit_account = vendor?.accounts_downpayment_id;

//     if (!debit_account) {
//         await transaction.rollback();
//         return res.status(201).json({
//             status: 'error',
//             message: `Please set Business partner - Down Payment G/L Account.`
//         });
//     }

//     let downPaymentAccount = {
//         gl_account_id: debit_account,
//         debit: parseFloat(data.down_payment),
//         credit: null,
//         tax_amount: 0,
//         gross_value: parseFloat(data.down_payment),
//         bas_amount: parseFloat(data.down_payment),
//         remarks: "down payment",
//         created_by: userId,
//         debit_sc: convertToSupplierCurrency(parseFloat(data.down_payment), exchangeRate),
//         control_account_id: debit_account
//     };
//     journalData.accounting.push(downPaymentAccount);
// }


// // ============ FREIGHT CHARGES PROCESSING ============

// // ============ FREIGHT CHARGES PROCESSING ============

// console.log("freightAccount:", data.freight_charges);
// let freightAccount = data.freight_charges || [];
// console.log("freightAccount:", freightAccount);

// // Flag to track if freight was processed through freight_charges
// let freightProcessed = false;

// if (freightAccount.length > 0) {
//     for (const element of freightAccount) {
//         element.created_by = userId;
//         element.invoice_id = id;

//         // Skip empty freight entries
//         const netAmount = parseFloat(element.net_amount) || 0;
//         if (!element.freight_id || netAmount === 0) {
//             continue;
//         }

//         freightProcessed = true;

//         // Freight as Revenue (you charge customer for shipping)
//         if (element.revenue_account_id) {
//             journalData.accounting.push({
//                 gl_account_id: element.revenue_account_id,
//                 debit: null,
//                 credit: netAmount,
//                 tax_amount: parseFloat(element.tax_amount) || 0,
//                 gross_value: parseFloat(element.gross_amount) || netAmount,
//                 bas_amount: netAmount,
//                 remarks: `freight-revenue-${element.freight_name}`,
//                 created_by: userId,
//                 credit_sc: convertToSupplierCurrency(netAmount, exchangeRate),
//                 control_account_id: element.revenue_account_id
//             });
//         }

//         // Tax Account (Credit) - Output tax on freight
//         if (element.output_gl_account_id && element.tax_amount && parseFloat(element.tax_amount) > 0) {
//             journalData.accounting.push({
//                 gl_account_id: element.output_gl_account_id,
//                 debit: null,
//                 credit: parseFloat(element.tax_amount),
//                 tax_amount: parseFloat(element.tax_amount),
//                 gross_value: parseFloat(element.tax_amount),
//                 bas_amount: parseFloat(element.tax_amount),
//                 remarks: `freight-tax-output-${element.freight_name}`,
//                 created_by: userId,
//                 credit_sc: convertToSupplierCurrency(parseFloat(element.tax_amount), exchangeRate),
//                 control_account_id: element.output_gl_account_id
//             });
//         }
//     }
// }

// // ============ HANDLE FREIGHT WHEN FREIGHT_CHARGES IS EMPTY ============
// // ✅ If freight amount exists, get revenue_account_id from freight_setup table
// if (!freightProcessed && freightAmount > 0) {
//     try {
//         // ✅ GET revenue_account_id FROM freight_setup TABLE
//         const pool = await getConnection(req);
//         const freightSetupResult = await pool.request()
//             .input('id', sql.Int, 1) // id = 1 for 'Road'
//             .query(`
//                 SELECT revenue_account_id 
//                 FROM freight_setup 
//                 WHERE id = @id AND is_active = 1
//             `);

//         if (freightSetupResult.recordset.length > 0) {
//             const freightRevenueAccountId = freightSetupResult.recordset[0].revenue_account_id; // This will be 2194

//             journalData.accounting.push({
//                 gl_account_id: freightRevenueAccountId, // 2194 from freight_setup
//                 debit: null,
//                 credit: freightAmount,
//                 tax_amount: 0,
//                 gross_value: freightAmount,
//                 bas_amount: freightAmount,
//                 remarks: 'freight-revenue',
//                 created_by: userId,
//                 credit_sc: convertToSupplierCurrency(freightAmount, exchangeRate),
//                 control_account_id: freightRevenueAccountId
//             });
//             console.log(`Added freight revenue entry: ${freightAmount} to account ${freightRevenueAccountId} from freight_setup`);
//         } else {
//             console.warn('Freight setup with id=1 not found');
//         }
//     } catch (error) {
//         console.error('Error fetching freight setup:', error);
//     }
// }
// // ============ REVENUE ENTRIES FROM ITEMS ============
// const groupedAccounts = [];

// for (const element of data.items) {
//     element.created_by = userId;
//     element.invoice_id = id;

//     if (!element.item_id || element.item_id === "") continue;

//     let cost_head_1_type = element.cost_head_1_type;
//     let cost_head_1 = element.cost_head_1;
//     let cost_head_2_type = element.cost_head_2_type;
//     let cost_head_2 = element.cost_head_2;
//     let cost_head_3_type = element.cost_head_3_type;
//     let cost_head_3 = element.cost_head_3;
//     let cost_head_4_type = element.cost_head_4_type;
//     let cost_head_4 = element.cost_head_4;
//     let cost_head_5_type = element.cost_head_5_type;
//     let cost_head_5 = element.cost_head_5;

//     const [
//         cost_head_type_1,
//         cost_head_type_2,
//         cost_head_type_3,
//         cost_head_type_4,
//         cost_head_type_5,
//     ] = await Promise.all([
//         CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
//         CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
//         CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
//         CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
//         CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
//     ]);

//     // Collect heads
//     const heads = [
//         [cost_head_1_type, cost_head_1, cost_head_type_1],
//         [cost_head_2_type, cost_head_2, cost_head_type_2],
//         [cost_head_3_type, cost_head_3, cost_head_type_3],
//         [cost_head_4_type, cost_head_4, cost_head_type_4],
//         [cost_head_5_type, cost_head_5, cost_head_type_5],
//     ];

//     // ============ REVENUE ACCOUNT (CREDIT) ============
//     const credit_accountId = element.revenue_account_id;

//     if (!credit_accountId) {
//         await transaction.rollback();
//         return res.status(201).json({
//             status: 'error',
//             message: `Revenue G/L Account not set for item: ${element.item_name}`
//         });
//     }

//     let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
//     let ledgerCreditAccountName = ledgerCreditAccount?.account_name;

//     const requiredCreditType =
//         (ledgerCreditAccountName !== "Assets" &&
//             ledgerCreditAccountName !== "Liabilities" &&
//             ledgerCreditAccountName !== "Capital and Reserves")
//             ? "Cost Center"
//             : "Profit Center";

//     const creditHeads = heads.map(([type, head, obj]) => {
//         return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
//             ? { type, head }
//             : { type: null, head: null };
//     });

//     // ============ REVENUE ENTRY (CREDIT) ============
//     groupedAccounts.push({
//       gl_account_id: credit_accountId,
//     debit: 0,
//     credit: parseFloat(element.total) + parseFloat(element.discount || 0), 
//     tax_amount: parseFloat(element.tax_amount) || 0,
//     gross_value: parseFloat(element.total) + parseFloat(element.discount || 0),
//     bas_amount: parseFloat(element.sub_total) || 0,
//     remarks: 'revenue',
//     created_by: userId,
//         cost_head_1_type: creditHeads[0].type,
//         cost_head_1: creditHeads[0].head,
//         cost_head_2_type: creditHeads[1].type,
//         cost_head_2: creditHeads[1].head,
//         cost_head_3_type: creditHeads[2].type,
//         cost_head_3: creditHeads[2].head,
//         cost_head_4_type: creditHeads[3].type,
//         cost_head_4: creditHeads[3].head,
//         cost_head_5_type: creditHeads[4].type,
//         cost_head_5: creditHeads[4].head,
//         credit_sc: convertToSupplierCurrency(parseFloat(element.total) + parseFloat(element.discount || 0), exchangeRate),
//     control_account_id: credit_accountId
//     });


//     // ============ REMOVED: COST OF GOODS ENTRIES ============
//     // COGS entries should NOT be added here for sales invoices.
// }

// // Group accounts by GL account to combine entries
// let groupedAccounts1 = groupByGLAccount(groupedAccounts);
// console.log("groupedAccounts:", groupedAccounts1);
// journalData.accounting.push(...Array.from(groupedAccounts1.values()));


// // ============ FOOTER TAX (OUTPUT TAX - CREDIT) - Split among tax groups ============

// if (taxAmount > 0) {
//     let taxGroupInfo = null;
//     let taxCodeId = null;

//     // Get customer's billing address from database using BusinesspartnerAddress model
//     const customerBillingAddresses = await BusinesspartnerAddress.getByBpId(
//         data.customer_id, 
//         'billing_address', 
//         req
//     );

//     console.log("customerBillingAddresses from DB:", customerBillingAddresses);

//     // Get the primary/default billing address
//     const billingAddress = customerBillingAddresses && customerBillingAddresses.length > 0 
//         ? customerBillingAddresses.find(addr => addr.is_default === 1) || customerBillingAddresses[0]
//         : null;

//     console.log("billingAddress from DB:", billingAddress);

//     // Get state details from the address
//     let stateId = null;
//     let stateName = null;

//     if (billingAddress) {
//         stateId = billingAddress.state_id;
//         stateName = billingAddress.state_name;
//         console.log(`State from DB - ID: ${stateId}, Name: ${stateName}`);
//     }

//     // Check if customer is from Tamil Nadu (state_id = 33 for Tamil Nadu)
//     const isTamilNadu = stateId === 33 || 
//                         stateName?.toLowerCase() === 'tamilnadu' ||  stateName?.toLowerCase() === 'Tamilnadu' || 
//                         stateName?.toLowerCase() === 'tamil nadu';

//     console.log("isTamilNadu:", isTamilNadu, "State ID:", stateId);

//     // Determine which tax code to use
//     // For Tamil Nadu: use tax_code = 3 (SGST + CGST)
//     // For Other States: use tax_code = 7 (IGST)
//     if (isTamilNadu) {
//         taxCodeId = 3; // SGST + CGST for intra-state (within Tamil Nadu)
//         console.log('Customer is from Tamil Nadu - Using SGST+CGST (tax_code: 3)');
//     } else {
//         taxCodeId = 7; // IGST for inter-state (outside Tamil Nadu)
//         console.log('Customer is from Other State - Using IGST (tax_code: 7)');
//     }

//     // Get tax groups for the determined tax code
//     if (taxCodeId) {
//         taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);
//         console.log(`Tax group info for footer tax (tax_code: ${taxCodeId}):`, taxGroupInfo);
//     }

//     // If no tax groups found with the determined tax code, try to get from items
//     if (!taxGroupInfo || taxGroupInfo.length === 0) {
//         for (const element of data.items) {
//             if (element.tax_code) {
//                 taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
//                 console.log("Tax group info from items:", taxGroupInfo);
//                 if (taxGroupInfo && taxGroupInfo.length > 0) {
//                     break;
//                 }
//             }
//         }
//     }

//     // If still no tax groups, try from distinctTaxCodes
//     if (!taxGroupInfo || taxGroupInfo.length === 0) {
//         const distinctTaxCodes = [...new Set(data.items.map(item => item.tax_code).filter(Boolean))];
//         if (distinctTaxCodes.length > 0) {
//             taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
//             console.log("Tax group info from distinct codes:", taxGroupInfo);
//         }
//     }

//     if (taxGroupInfo && taxGroupInfo.length > 0) {
//         // Split the tax amount equally among all tax groups
//         const numberOfTaxGroups = taxGroupInfo.length;
//         const splitTaxAmount = taxAmount / numberOfTaxGroups;

//         console.log(`Splitting footer tax ${taxAmount} among ${numberOfTaxGroups} tax groups:`, {
//             numberOfTaxGroups,
//             splitTaxAmount,
//             isTamilNadu,
//             taxCodeId,
//             stateId,
//             stateName
//         });

//         for (const taxGroup of taxGroupInfo) {
//             // For sales, use sales_tax_account_id (output tax)
//             const taxAccountId = taxGroup.sales_tax_account_id;

//             if (taxAccountId) {
//                 journalData.accounting.push({
//                     gl_account_id: taxAccountId,
//                     debit: null,
//                     credit: splitTaxAmount,
//                     tax_amount: splitTaxAmount,
//                     gross_value: splitTaxAmount,
//                     bas_amount: splitTaxAmount,
//                     remarks: `footer-tax-output-${taxGroup.tax_group || taxGroup.category || 'tax'}`,
//                     created_by: userId,
//                     credit_sc: convertToSupplierCurrency(splitTaxAmount, exchangeRate),
//                     control_account_id: taxAccountId
//                 });
//                 console.log(`Added footer tax entry for ${taxGroup.tax_group || taxGroup.category}: ${splitTaxAmount}`);
//             } else {
//                 console.warn(`No sales tax account found for tax group:`, taxGroup);
//             }
//         }
//     } else {
//         console.warn('No tax groups found for footer tax.');
//     }
// }
// // ============ VALIDATE JOURNAL BALANCE ============
// console.log("journalDataAccount:", journalData.accounting);
// const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//     return sum + (Number(item.credit) || 0);
// }, 0);

// const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//     return sum + (Number(item.debit) || 0);
// }, 0);

// console.log('Journal Balance Check:', {
//     totalDebits: sum_of_debit,
//     totalCredits: sum_of_credit,
//     difference: sum_of_debit - sum_of_credit
// });

// // Compare with tolerance for floating-point errors
// const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
// if (!isBalanced) {
//     await transaction.rollback();
//     return res.status(201).json({
//         status: 'error',
//         message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(3)}) ≠ Debits (${sum_of_debit.toFixed(3)}).`
//     });
// }
//       // ============ CREATE JOURNAL ENTRY ============
//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await SalesInvoice.updateJournalId(id, journalId, userId, req, transaction);
//       }

//       // ============ APPROVAL PROCESSING ============

//       const menu_id = await MenuSettings.getIdByName(document_type, req);
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

//       if (approvalDetails) {
//         const approvalData = {
//           document_type: document_type,
//           document_id: id,
//           template_id: approvalDetails.template_id,
//           authorizer_id: approvalDetails.authorizer_ids,
//           created_by: userId
//         };

//         const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
//         approvalData.stage_id = stage_data[0]?.stage_id;

//         const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

//         if (approvalInbox && stage_data) {
//           const document_ids = approvalInbox.id.toString();
//           await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);

//           const fisrt_stage = stage_data[0];
//           const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);

//           if (stage_authorizer.length > 0) {
//             const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
//             await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
//               approvalInbox.id, 
//               fisrt_stage.stage_id, 
//               authorizerIds, 
//               userId, 
//               req, 
//               transaction
//             );

//             for (let index = 0; index < stage_authorizer.length; index++) {
//               const element = stage_authorizer[index];
//               const msgData = {
//                 "from_id": userId,
//                 "to_id": element.authorizer_id,
//                 "subject": "Request for Document Approval ",
//                 "message": "Request for Document Approval in " + document_type,
//                 "sender_type": "User",
//                 "message_type": "Approval",
//                 "document_type": "Approval",
//                 "document_ids": document_ids
//               };
//               await Message.insert(msgData, req, transaction);
//             }
//           }
//         }

//         await SalesInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
//       }

//       // ============ UPDATE DOCUMENT NUMBERING ============
//       if (id) {
//         await DocumentNumbering.updateNextNo(40, null, req, transaction);
//       }

//       // ============ COMMIT TRANSACTION ============
//       await transaction.commit();
//       console.log('Transaction committed successfully.');

//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ 
//         status: 'success', 
//         message: 'Sales Invoice created successfully', 
//         data: result1 
//       });
//     });
//   } catch (error) {
//     console.error('Error in create:', error);
//     if (transaction) {
//       await transaction.rollback();
//       console.log('Transaction rolled back due to error.');
//     }
//     return res.status(500).json({ 
//       status: 'error', 
//       message: error.message || "Internal Server Error" 
//     });
//   }
// };



///////wihtout disocunt entry///

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const nextItem = await DocumentNumbering.getByDocIdType(40, null, req);
      if (nextItem) {
        data.invoice_no = nextItem;
      }

      let exchangeRate = data.exchange_rate;

      const id = await SalesInvoice.create(data, req, transaction);
      await SalesInvoiceItems.insertMultiple(id, data.items, userId, req, transaction);

      // Update source document statuses
      const deliveryItem = data.items.some(item => item.base_type === 'sales_delivery');
      if (deliveryItem) {
        await SalesDeliveryItems.updateStatus(data.items, userId, req, transaction);
      }

      const orderItem = data.items.some(item => item.base_type === 'sales_orders');
      if (orderItem) {
        await SalesOrderItems.updateStatus(data.items, userId, req, transaction);
      }

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_invoice", id, data.freight_charges, userId, req, transaction);
      }

      // Handle attachments
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        await Files.updateParentId('sales_invoice', id, attachmentIds, req, transaction);
      }

      // Handle payment means
      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate("sales_invoice", id, data.payment_means, userId, req, transaction);
      }

      // Handle advance payment
      if (data.advance_payment) {
        let advancePay = data.advance_payment.filter(item => item.is_selected).map(item => item);
        await SalesInvoiceDownpayment.insertOrUpdateMultiple(id, advancePay, userId, req, transaction);
        await AdvPayment.updateInvPaymentStatus(advancePay, userId, req, transaction);
      }

      // ── Stock entries ─────────────────────────────────────────────────────
      const allItemsFromDelivery = data.items.every(item =>
        (item.item_id === '' || item.item_id === null) ||
        item.base_type === 'sales_delivery' ||
        (item.base_type && item.base_type.toLowerCase().includes('delivery'))
      );

      if ((data.sales_type == "Sales" || data.sales_type == "Trading") && !allItemsFromDelivery) {
        const itemsToProcess = data.items.filter(item => {
          if (item.base_type === 'sales_delivery' ||
            (item.base_type && item.base_type.toLowerCase().includes('delivery'))) {
            console.log(`Skipping item ${item.item_name} (${item.item_no}) - Already posted from delivery`);
            return false;
          }
          return item.item_id && item.item_id !== '';
        });

        if (itemsToProcess.length > 0) {
          const itemIds = itemsToProcess.map(item => item.item_id);

          const stockWhereConditions = itemsToProcess
            .map(item => `(s.item_id = ${item.item_id} AND s.warehouse_id = ${item.warehouse_id})`)
            .join(' OR ');

          let sqlQuery = `
            WITH RankedStocks AS (
              SELECT 
                s.item_id,
                s.warehouse_id,
                s.item_cost,
                ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.created_at DESC) as rn
              FROM stocks s
              WHERE s.item_cost IS NOT NULL
                AND (${stockWhereConditions})
            ),
            InventoryItems AS (
              SELECT 
                id,
                CASE 
                  WHEN item_listed IS NOT NULL AND item_listed LIKE '%1%' 
                  THEN 1 
                  ELSE 0 
                END as is_inventory
              FROM items
              WHERE id IN (${itemIds.join(',')})
            )
            SELECT 
              rs.item_id,
              rs.warehouse_id,
              rs.item_cost,
              ii.is_inventory
            FROM RankedStocks rs
            INNER JOIN InventoryItems ii ON rs.item_id = ii.id
            WHERE ii.is_inventory = 1
              AND rs.rn = 1
          `;

          const result = await new sql.Request(transaction).query(sqlQuery);
          const stockPriceMap = {};
          result.recordset.forEach(row => {
            const key = `${row.item_id}_${row.warehouse_id}`;
            stockPriceMap[key] = row.item_cost;
          });

          let documentNo;
          let documentType = 'sales_delivery';

          const hasOrderItems = itemsToProcess.some(item =>
            item.base_type === 'sales_orders' ||
            (item.base_type && item.base_type.toLowerCase().includes('order'))
          );

          const hasDirectItems = itemsToProcess.some(item =>
            !item.base_type || item.base_type === '' || item.base_type === null
          );

          if (hasOrderItems && data.order_no) {
            documentNo = data.order_no;
            documentType = 'sales_order';
          } else if (hasDirectItems && data.invoice_no) {
            documentNo = data.invoice_no;
            documentType = 'sales_invoice';
          } else {
            documentNo = data.invoice_no || data.delivery_no || `DOC-${id}`;
          }

          const stockItemArr = itemsToProcess
            .filter(item => {
              const key = `${item.item_id}_${item.warehouse_id}`;
              return stockPriceMap.hasOwnProperty(key);
            })
            .map(item => {
              const key = `${item.item_id}_${item.warehouse_id}`;
              const itemCost = stockPriceMap[key] || 0;
              return {
                bp_id: data.customer_id,
                bp_name: data.name,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                bin_id: item.bin_id || null,
                document_date: data.invoice_date || data.delivery_date || data.order_date || data.posting_date || new Date(),
                document_due_date: data.due_date || data.invoice_date || data.delivery_date || data.order_date || data.posting_date || new Date(),
                posting_date: data.posting_date || new Date(),
                document_type: documentType,
                document_id: id,
                document_no: documentNo,
                out_qty: parseFloat(item.quantity) || 0,
                stock_price: itemCost,
                created_by: userId,
                lc_currency_id: data.lc_currency_id || null,
                fc_currency_id: data.fc_currency_id || null,
                sc_currency_id: data.sc_currency_id || null
              };
            });

          if (stockItemArr.length > 0) {
            await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
          }
        }
      }

      // ============ JOURNAL ENTRY CREATION ============
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      // Fetch customer BP → accounts_receivable_id as control_account_id
      const customerBP = await BusinessPartner.getById(data.customer_id, req);
      const customerControlAccount = customerBP?.accounts_receivable_id || null;

      // Calculate totals
      const subTotal = parseFloat(data.sub_total) || 0;
      const globalDiscount = parseFloat(data.discount) || 0;
      const taxAmount = parseFloat(data.tax) || 0;
      const freightAmount = parseFloat(data.freight) || 0;
      const specialDiscount = parseFloat(data.special_discount) || 0;
      const roundOff = parseFloat(data.round_off) || 0;

      // Net amount after all deductions (what customer actually pays)
      // const netAmount = subTotal - globalDiscount + freightAmount + taxAmount - specialDiscount + roundOff;
      const netRevenueTotal = data.items.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0);
      const netAmount = netRevenueTotal + taxAmount + freightAmount - specialDiscount + roundOff;

      console.log('Journal Entry Calculation:', {
        subTotal,
        globalDiscount,
        taxAmount,
        freightAmount,
        specialDiscount,
        roundOff,
        netAmount
      });

      // Prepare base journal data
      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date,
        due_date: data.delivery_date || data.posting_date,
        document_date: data.posting_date,
        remarks: `Sales Invoice - ${data.name}`,
        origin: "SI",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Sales Invoice - ${data.invoice_no}`,
        ref2: '',
        ref3: '',
        total_amount: netAmount,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // ============ CUSTOMER ACCOUNT ENTRY (DEBIT) ============
      journalData.accounting.push({
        gl_account_id: data.customer_id,
        debit: netAmount,
        credit: null,
        tax_amount: taxAmount,
        gross_value: netAmount,
        bas_amount: subTotal - globalDiscount,
        remarks: 'customer',
        created_by: userId,
        debit_sc: convertToSupplierCurrency(netAmount, exchangeRate),
        control_account_id: customerControlAccount
      });

      // ============ ROUND-OFF ENTRY ============
      if (roundOff !== 0) {
        try {
          const accountResult = await pool.request()
            .input('account_name', sql.NVarChar, 'Round Off Expenses')
            .query(`
              SELECT id 
              FROM chart_accounts 
              WHERE account_name LIKE '%Round%' 
              AND is_active = 1
            `);

          let roundOffAccountId = accountResult.recordset.length > 0
            ? accountResult.recordset[0].id
            : 2316; // Fallback ID

          // IMPORTANT: Round off entries should balance the difference
          // If roundOff is positive, customer pays more → debit
          // If roundOff is negative, customer pays less → credit
          const absRoundOff = Math.abs(roundOff);

          if (roundOff > 0) {
            // Positive round-off: customer pays extra (debit)
            journalData.accounting.push({
              gl_account_id: roundOffAccountId,
              debit: null,
              credit: absRoundOff,
              tax_amount: 0,
              gross_value: absRoundOff,
              bas_amount: absRoundOff,
              remarks: 'round-off-debit',
              created_by: userId,
              debit_sc: convertToSupplierCurrency(absRoundOff, exchangeRate),
              control_account_id: roundOffAccountId
            });
            console.log(`Added round-off debit: ${absRoundOff}`);
          } else {
            // Negative round-off: customer pays less (credit to round-off account)
            journalData.accounting.push({
              gl_account_id: roundOffAccountId,
              debit: absRoundOff,
              credit: null,
              tax_amount: 0,
              gross_value: absRoundOff,
              bas_amount: absRoundOff,
              remarks: 'round-off-credit',
              created_by: userId,
              credit_sc: convertToSupplierCurrency(absRoundOff, exchangeRate),
              control_account_id: roundOffAccountId
            });
            console.log(`Added round-off credit: ${absRoundOff}`);
          }
        } catch (error) {
          console.error('Error fetching round-off account:', error);
          // Fallback
          const roundOffAccountId = 2312;
          const absRoundOff = Math.abs(roundOff);
          if (roundOff > 0) {
            journalData.accounting.push({
              gl_account_id: roundOffAccountId,
              debit: absRoundOff,
              credit: null,
              tax_amount: 0,
              gross_value: absRoundOff,
              bas_amount: absRoundOff,
              remarks: 'round-off-debit',
              created_by: userId,
              debit_sc: convertToSupplierCurrency(absRoundOff, exchangeRate),
              control_account_id: roundOffAccountId
            });
          } else {
            journalData.accounting.push({
              gl_account_id: roundOffAccountId,
              debit: null,
              credit: absRoundOff,
              tax_amount: 0,
              gross_value: absRoundOff,
              bas_amount: absRoundOff,
              remarks: 'round-off-credit',
              created_by: userId,
              credit_sc: convertToSupplierCurrency(absRoundOff, exchangeRate),
              control_account_id: roundOffAccountId
            });
          }
        }
      }

      // ============ SPECIAL DISCOUNT ENTRY (DEBIT) ============
      if (specialDiscount > 0) {
        try {
          const accountResult = await pool.request()
            .input('account_name', sql.NVarChar, 'Customer Special Discounts')
            .query(`
              SELECT id 
              FROM chart_accounts 
              WHERE account_name = @account_name 
              AND is_active = 1
            `);

          let specialDiscountAccountId = accountResult.recordset.length > 0
            ? accountResult.recordset[0].id
            : 2311;

          journalData.accounting.push({
            gl_account_id: specialDiscountAccountId,
            debit: specialDiscount,
            credit: null,
            tax_amount: 0,
            gross_value: specialDiscount,
            bas_amount: specialDiscount,
            remarks: 'special-discount',
            created_by: userId,
            debit_sc: convertToSupplierCurrency(specialDiscount, exchangeRate),
            control_account_id: specialDiscountAccountId
          });
        } catch (error) {
          console.error('Error fetching special discount account:', error);
          journalData.accounting.push({
            gl_account_id: 2311,
            debit: specialDiscount,
            credit: null,
            tax_amount: 0,
            gross_value: specialDiscount,
            bas_amount: specialDiscount,
            remarks: 'special-discount',
            created_by: userId,
            debit_sc: convertToSupplierCurrency(specialDiscount, exchangeRate),
            control_account_id: 2311
          });
        }
      }

      // ============ DOWN PAYMENT ENTRY (if applicable) ============
      if (data.down_payment && parseFloat(data.down_payment) !== 0) {
        const vendor = await BusinessPartner.getById(data.customer_id, req);
        const debit_account = vendor?.accounts_downpayment_id;

        if (!debit_account) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: `Please set Business partner - Down Payment G/L Account.`
          });
        }

        journalData.accounting.push({
          gl_account_id: debit_account,
          debit: parseFloat(data.down_payment),
          credit: null,
          tax_amount: 0,
          gross_value: parseFloat(data.down_payment),
          bas_amount: parseFloat(data.down_payment),
          remarks: "down payment",
          created_by: userId,
          debit_sc: convertToSupplierCurrency(parseFloat(data.down_payment), exchangeRate),
          control_account_id: debit_account
        });
      }

      // ============ FREIGHT REVENUE (CREDIT) ============
      let freightProcessed = false;
      // const companyFreightAccountId = await getFreightAccountByCompany(data.branch_id, req);
      const freightAccount = data.freight_charges || [];

      if (freightAccount.length > 0) {
        for (const element of freightAccount) {
          element.created_by = userId;
          element.invoice_id = id;

          const netAmountFreight = parseFloat(element.net_amount) || 0;
          if (!element.freight_id || netAmountFreight === 0) {
            continue;
          }

          freightProcessed = true;
          // console.log('Processing freight:', { freight_id: element.freight_id });
          const freightRevenueAcc = await getFreightAccountByCompany(data.branch_id, element.freight_id, req);
          if (!freightRevenueAcc) {
            await transaction.rollback();
            return res.status(201).json({
              status: 'error',
              message: `Revenue account is not set for freight "${element.freight_name}" for the selected company. Please set it in Freight Setup.`
            });
          }
          // console.log('FREIGHT ACC:', { branch: data.branch_id, freight_id: element.freight_id, fromMaster: companyFreightAccountId, fallback: element.revenue_account_id });
          if (freightRevenueAcc) {
            journalData.accounting.push({
              gl_account_id: freightRevenueAcc,
              debit: null,
              credit: netAmountFreight,
              tax_amount: parseFloat(element.tax_amount) || 0,
              gross_value: parseFloat(element.gross_amount) || netAmountFreight,
              bas_amount: netAmountFreight,
              remarks: `freight-revenue-${element.freight_name}`,
              created_by: userId,
              credit_sc: convertToSupplierCurrency(netAmountFreight, exchangeRate),
              control_account_id: freightRevenueAcc
            });
          }

          if (element.output_gl_account_id && element.tax_amount && parseFloat(element.tax_amount) > 0) {
            journalData.accounting.push({
              gl_account_id: element.output_gl_account_id,
              debit: null,
              credit: parseFloat(element.tax_amount),
              tax_amount: parseFloat(element.tax_amount),
              gross_value: parseFloat(element.tax_amount),
              bas_amount: parseFloat(element.tax_amount),
              remarks: `freight-tax-output-${element.freight_name}`,
              created_by: userId,
              credit_sc: convertToSupplierCurrency(parseFloat(element.tax_amount), exchangeRate),
              control_account_id: element.output_gl_account_id
            });
          }
        }
      }

      // Handle freight from main freight field if not processed through freight_charges
      if (!freightProcessed && freightAmount > 0) {
        try {
          const freightSetupResult = await pool.request()
            .input('id', sql.Int, 1)
            .query(`
              SELECT revenue_account_id 
              FROM freight_setup 
              WHERE id = @id AND is_active = 1
            `);

          if (freightSetupResult.recordset.length > 0) {
            const freightRevenueAccountId = await getFreightAccountByCompany(data.branch_id, 1, req);
            if (!freightRevenueAccountId) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: 'Freight revenue account is not set for the selected company. Please set it in Freight Setup.'
              });
            }
            journalData.accounting.push({
              gl_account_id: freightRevenueAccountId,
              debit: null,
              credit: freightAmount,
              tax_amount: 0,
              gross_value: freightAmount,
              bas_amount: freightAmount,
              remarks: 'freight-revenue',
              created_by: userId,
              credit_sc: convertToSupplierCurrency(freightAmount, exchangeRate),
              control_account_id: freightRevenueAccountId
            });
          }
        } catch (error) {
          console.error('Error fetching freight setup:', error);
        }
      }

      // ============ REVENUE ENTRIES FROM ITEMS (CREDIT) ============
      const groupedAccounts = [];

      for (const element of data.items) {
        element.created_by = userId;
        element.invoice_id = id;

        if (!element.item_id || element.item_id === "") continue;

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

        const heads = [
          [cost_head_1_type, cost_head_1, cost_head_type_1],
          [cost_head_2_type, cost_head_2, cost_head_type_2],
          [cost_head_3_type, cost_head_3, cost_head_type_3],
          [cost_head_4_type, cost_head_4, cost_head_type_4],
          [cost_head_5_type, cost_head_5, cost_head_type_5],
        ];

        const credit_accountId = element.revenue_account_id;

        if (!credit_accountId) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: `Revenue G/L Account not set for item: ${element.item_name}`
          });
        }

        let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
        let ledgerCreditAccountName = ledgerCreditAccount?.account_name;

        const requiredCreditType =
          (ledgerCreditAccountName !== "Assets" &&
            ledgerCreditAccountName !== "Liabilities" &&
            ledgerCreditAccountName !== "Capital and Reserves")
            ? "Cost Center"
            : "Profit Center";

        const creditHeads = heads.map(([type, head, obj]) => {
          return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
            ? { type, head }
            : { type: null, head: null };
        });

        // Use NET amount (total after discount)
        const netRevenueAmount = parseFloat(element.total) || 0;

        groupedAccounts.push({
          gl_account_id: credit_accountId,
          debit: 0,
          credit: netRevenueAmount,
          tax_amount: parseFloat(element.tax_amount) || 0,
          gross_value: netRevenueAmount,
          bas_amount: parseFloat(element.sub_total) || 0,
          remarks: 'revenue',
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
          credit_sc: convertToSupplierCurrency(netRevenueAmount, exchangeRate),
          control_account_id: credit_accountId
        });
      }

      // Group accounts by GL account to combine entries
      let groupedAccounts1 = groupByGLAccount(groupedAccounts);
      journalData.accounting.push(...Array.from(groupedAccounts1.values()));

      // ============ FOOTER TAX (OUTPUT TAX - CREDIT) ============
      if (taxAmount > 0) {
        let taxGroupInfo = null;
        let taxCodeId = null;

        const customerBillingAddresses = await BusinesspartnerAddress.getByBpId(
          data.customer_id,
          'billing_address',
          req
        );

        const billingAddress = customerBillingAddresses && customerBillingAddresses.length > 0
          ? customerBillingAddresses.find(addr => addr.is_default === 1) || customerBillingAddresses[0]
          : null;

        let stateId = null;
        let stateName = null;

        if (billingAddress) {
          stateId = billingAddress.state_id;
          stateName = billingAddress.state_name;
        }

        const isTamilNadu = stateId === 33 ||
          stateName?.toLowerCase() === 'tamilnadu' ||
          stateName?.toLowerCase() === 'tamil nadu';

        taxCodeId = isTamilNadu ? 3 : 7;

        if (taxCodeId) {
          taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);
        }

        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          for (const element of data.items) {
            if (element.tax_code) {
              taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
              if (taxGroupInfo && taxGroupInfo.length > 0) {
                break;
              }
            }
          }
        }

        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          const distinctTaxCodes = [...new Set(data.items.map(item => item.tax_code).filter(Boolean))];
          if (distinctTaxCodes.length > 0) {
            taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
          }
        }

        if (taxGroupInfo && taxGroupInfo.length > 0) {
          const numberOfTaxGroups = taxGroupInfo.length;
          const splitTaxAmount = taxAmount / numberOfTaxGroups;

          for (const taxGroup of taxGroupInfo) {
            const taxAccountId = taxGroup.sales_tax_account_id;

            if (taxAccountId) {
              journalData.accounting.push({
                gl_account_id: taxAccountId,
                debit: null,
                credit: splitTaxAmount,
                tax_amount: splitTaxAmount,
                gross_value: splitTaxAmount,
                bas_amount: splitTaxAmount,
                remarks: `footer-tax-output-${taxGroup.tax_group || taxGroup.category || 'tax'}`,
                created_by: userId,
                credit_sc: convertToSupplierCurrency(splitTaxAmount, exchangeRate),
                control_account_id: taxAccountId
              });
            }
          }
        }
      }

      // ============ VALIDATE JOURNAL BALANCE ============
      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      console.log('Journal Balance Check:', {
        totalDebits: sum_of_debit,
        totalCredits: sum_of_credit,
        difference: sum_of_debit - sum_of_credit
      });

      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
      if (!isBalanced) {
        await transaction.rollback();
        return res.status(201).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(3)}) ≠ Debits (${sum_of_debit.toFixed(3)}).`
        });
      }

      // ============ CREATE JOURNAL ENTRY ============
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await SalesInvoice.updateJournalId(id, journalId, userId, req, transaction);
      }

      // ============ APPROVAL PROCESSING ============
      const document_type = 'Sales Invoice';
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

      if (approvalDetails) {
        const approvalData = {
          document_type: document_type,
          document_id: id,
          template_id: approvalDetails.template_id,
          authorizer_id: approvalDetails.authorizer_ids,
          created_by: userId
        };

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        approvalData.stage_id = stage_data[0]?.stage_id;

        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

        if (approvalInbox && stage_data) {
          const document_ids = approvalInbox.id.toString();
          await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);

          const first_stage = stage_data[0];
          const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);

          if (stage_authorizer.length > 0) {
            const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
              approvalInbox.id,
              first_stage.stage_id,
              authorizerIds,
              userId,
              req,
              transaction
            );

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
              };
              await Message.insert(msgData, req, transaction);
            }
          }
        }

        await SalesInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // ============ UPDATE DOCUMENT NUMBERING ============
      if (id) {
        await DocumentNumbering.updateNextNo(40, null, req, transaction);
      }

      // ============ COMMIT TRANSACTION ============
      await transaction.commit();
      console.log('Transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({
        status: 'success',
        message: 'Sales Invoice created successfully',
        data: result1
      });
    });
  } catch (error) {
    console.error('Error in create:', error);
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    return res.status(500).json({
      status: 'error',
      message: error.message || "Internal Server Error"
    });
  }
};

async function getByTaxGroupIds(taxGroupIds, req) {
  if (!taxGroupIds || taxGroupIds.length === 0) return [];

  try {
    const pool = await getConnection(req);
    const request = pool.request();

    const idsParam = taxGroupIds.map(id => `'${id}'`).join(',');
    const result = await request.query(`
      SELECT * FROM tax_groups_items 
      WHERE tax_group_id IN (${idsParam})
      AND (effective_from IS NULL OR GETDATE() >= effective_from)
      ORDER BY tax_group_id, effective_from DESC
    `);

    return result.recordset;
  } catch (error) {
    console.error("Error in getByTaxGroupIds:", error);
    return [];
  }
}

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesInvoice = await SalesInvoice.getAll(req);
      res.status(200).json({ status: 'success', data: salesInvoice });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesInvoice = await SalesInvoice.getById(id, req);
      if (salesInvoice) {
        const buyer = await Employee.getById(salesInvoice.sales_emp_id, req);
        salesInvoice.buyer = buyer;
        const owner = await Employee.getById(salesInvoice?.owner_id, req);
        const customer = await BusinessPartner.getById(salesInvoice.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesInvoice.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesInvoice.bp_project_id, req);
        salesInvoice.owner = owner || { last_name: '', first_name: '' };
        salesInvoice.customer = customer;
        salesInvoice.vendor = customer;
        salesInvoice.bp_project = bp_project;
        const items = await SalesInvoiceItems.getByInvoiceId(id, req);
        salesInvoice.items = items;
        const attachments_list = await Files.getByParentId('sales_invoice', id, req);
        salesInvoice.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", id, req);
        salesInvoice.freight_charges = freight_charges;
        const payment_means = await PaymentMeans.getByBaseId("sales_invoice", id, req);
        if (payment_means) {
          payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
          payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
          payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
          payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
          payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
        }
        salesInvoice.payment_means = payment_means;

        const company_details = await CompanyDetails.getById(1, req);
        salesInvoice.company = company_details;

        const journal_entry = await JournalEntry.getById(salesInvoice.journal_id, req);
        salesInvoice.journal_no = journal_entry?.ref1 || '';

        salesInvoice.advance_payment = await SalesInvoiceDownpayment.getByParentId(id, req)

        res.status(200).json({ status: 'success', data: salesInvoice });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Invoice not found' });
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
      const salesInvoice = await SalesInvoice.getLastItem(req);
      let nextItem = 1;
      if (salesInvoice) {
        nextItem = salesInvoice.invoice_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware
//       const result = await SalesInvoice.update(id, data, req);
//       const result2 = await SalesInvoiceItems.insertMultiple(id, data.items, userId, req);
//       //const result3 = await SalesOrderItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_invoice", id, data.freight_charges, userId, req);
//       }
//       if (data.payment_means) {
//         await PaymentMeans.insertOrUpdate("sales_invoice", id, data.payment_means, userId, req);
//       }
//       let itemData = data.items;

//       // let stockItemArr = [];
//       // for (let index = 0; index < itemData.length; index++) {
//       //   const element = itemData[index];
//       //   const stockItem = {}
//       //   if (element.item_id != '' && element.item_id != null) {


//       //     stockItem.bp_id = data.customer_id;

//       //     stockItem.bp_name = data.name;
//       //     stockItem.item_id = element.item_id;
//       //     stockItem.warehouse_id = element?.warehouse_id;
//       //     stockItem.bin_id = element?.bin_id;
//       //     stockItem.document_date = data.invoice_date;
//       //     stockItem.document_due_date = data.invoice_date;
//       //     stockItem.posting_date = data.posting_date;
//       //     stockItem.document_type = 'sales_invoice';
//       //     stockItem.document_id = id;
//       //     stockItem.document_no = data.invoice_no;
//       //     // stockItem.in_qty = element.quantity;
//       //     stockItem.out_qty = element.quantity;
//       //     stockItem.stock_price = element.unit_price;
//       //     //  stockItem.inventory_account = element.inventory_account;
//       //     //  stockItem.inventory_offset_account = element.inventory_offset_account;
//       //     //   stockItem.stock_total = element.stock_total;
//       //     //  stockItem.stock_available = element.stock_available;
//       //     stockItem.created_by = userId;
//       //     // const result4 = await Stocks.create(stockItem);
//       //     stockItemArr.push(stockItem);
//       //   }
//       // }
//       // console.log("stockItemArr:", stockItemArr);
//       // const result4 = await Stocks.insertMultiple(stockItemArr, userId);


//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales Invoice updated successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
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

      // Get old data for logging
      const oldParent = await SalesInvoice.getById(id, req);
      const oldItems = await SalesInvoiceItems.getByInvoiceId(id, req);
      oldParent.items = oldItems;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales invoice items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesInvoiceItems.delete(itemId, req, transaction);
        }
      }

      // Update parent record
      const result = await SalesInvoice.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await SalesInvoiceItems.insertMultiple(id, activeItems, userId, req, transaction);
      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...salesInvoiceAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_invoice", id, data.freight_charges, userId, req, transaction);
      }

      // Handle payment means
      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate("sales_invoice", id, data.payment_means, userId, req, transaction);
      }

      let itemData = activeItems;

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Sales Invoice updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      // await SalesInvoiceLog.create(logData, req); // Uncomment if you have logging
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
      console.log('Sales Invoice transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Invoice updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Invoice transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesInvoice.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Invoice deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
        warehouse_list,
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
      const data = await SalesInvoice.getAllSearch(dataFilter, req);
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
      const salesInvoice = await SalesInvoice.getSearchDocumentNo(document_no, req);
      if (salesInvoice) {
        const owner = await Employee.getById(salesInvoice?.owner_id, req);
        const customer = await BusinessPartner.getById(salesInvoice.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesInvoice.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesInvoice.bp_project_id, req);
        salesInvoice.owner = owner;
        salesInvoice.customer = customer;
        salesInvoice.bp_project = bp_project;
        const items = await SalesInvoiceItems.getByInvoiceId(salesInvoice.id, req);
        salesInvoice.items = items;
        const attachments_list = await Files.getByParentId('sales_invoice', salesInvoice.id, req);
        salesInvoice.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", salesInvoice.id, req);
        salesInvoice.freight_charges = freight_charges;
        const payment_means = await PaymentMeans.getByBaseId("sales_invoice", salesInvoice.id, req);
        if (payment_means) {
          payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
          payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
          payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
          payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
          payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
        }
        salesInvoice.payment_means = payment_means;

        const company_details = await CompanyDetails.getById(1, req);
        salesInvoice.company = company_details;
      }

      res.status(200).json({ status: 'success', data: salesInvoice });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const body = req.body;
      let orderIds;

      if (Array.isArray(body)) {
        orderIds = body;
      } else if (body && typeof body === 'object' && body.id !== undefined) {
        orderIds = [body.id];               // <-- handles { id: 12 }
      } else if (typeof body === 'number' || typeof body === 'string') {
        orderIds = [body];
      } else {
        orderIds = [];
      }

      // filter out junk values just in case
      orderIds = orderIds.filter(id => id !== null && id !== undefined && id !== '' && !isNaN(id));

      if (orderIds.length === 0) {
        return res.status(400).json({ status: 'error', message: 'No invoice id provided' });
      }

      const parent_id = orderIds[0];
      const parentData = await SalesInvoice.getById(parent_id, req);
      const items = await SalesInvoiceItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales quotation items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId_Install_req = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesInvoice.getByCustomerId_Install_req(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesInvoice.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesInvoice.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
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

  const data = await SalesInvoice.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
}


// const cancelEntry = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       let ipjournalData = {};
//       const incomingPay = await SalesInvoice.getById(id, req);

//       if (incomingPay) {

//         const salesInvItems = await SalesInvoiceItems.getByInvoiceId(id, req);

//         const deliveryItem = salesInvItems.filter(item => item.base_type === 'sales_delivery');
//         if (deliveryItem.length > 0) {
//           const result3 = await SalesDeliveryItems.updateReopenStatus(deliveryItem, userId, req, transaction);
//         }

//         const orderItem = salesInvItems.filter(item => item.base_type === 'sales_orders');

//         if (orderItem.length > 0) {
//           const result3 = await SalesOrderItems.updateReopenStatus(orderItem, userId, req, transaction);

//         }

//         const directItem = salesInvItems.some(item => item.base_type === '');
//         console.log("directItem", directItem);
//         if (incomingPay.sales_type == "Sales") {

//           if (directItem) {

//             let stockItemArr = directItem
//               .filter(item => item.item_id && item.item_id !== '' && item.item_type == "Inventory")
//               .map(item => ({
//                 bp_id: incomingPay.vendor_id,
//                 bp_name: incomingPay.name,
//                 item_id: item.item_id,
//                 warehouse_id: item.warehouse_id,
//                 bin_id: item.bin_id,
//                 document_date: incomingPay.invoice_date,
//                 document_due_date: incomingPay.delivery_date,
//                 posting_date: incomingPay.invoice_date,
//                 document_type: 'sales_invoice',
//                 document_id: id,
//                 document_no: incomingPay.invoice_no,
//                 in_qty: item.quantity,
//                 // out_qty: item.quantity,
//                 stock_price: item.unit_price,
//                 created_by: userId
//               }));

//             console.log("stockItemArr:", stockItemArr);
//             const result4 = await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//           }
//         }

//         let journalId = incomingPay.journal_id || '';

//         ipjournalData = await JournalEntry.getById(journalId, req);
//         const accounting = await JournalEntryAccounting.getByParentId(journalId, req);
//         ipjournalData.accounting = [];

//         let debitAccount = accounting.filter(item => item.credit).map(item => ({
//           gl_account_id: item?.gl_account_id,
//           debit: item.credit,
//           credit: null,
//           tax_amount: null,
//           gross_value: Number(item?.gross_value),
//           bas_amount: Number(item?.bas_amount),
//           remarks: item.remarks,
//           created_by: userId
//         }));

//         ipjournalData.accounting.push(...debitAccount); // Spread to avoid nested arrays


//         let creditAccount = accounting.filter(item => item.debit).map(item => ({
//           gl_account_id: item?.gl_account_id,
//           debit: null,
//           credit: item.debit,
//           tax_amount: null,
//           gross_value: Number(item?.gross_value),
//           bas_amount: Number(item?.bas_amount),
//           remarks: item.remarks,
//           created_by: userId
//         }));
//         ipjournalData.accounting.push(...creditAccount); // Spread to avoid nested arrays

//         const next_journal = await JournalEntry.getLastItem(req);
//         const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
//         ipjournalData.id = null;
//         ipjournalData.journal_no = next_journal_no;
//         ipjournalData.posting_date = new Date();
//         ipjournalData.document_date = new Date();
//         //ipjournalData.due_date = data.due_date;
//         // if (cancelDate == "System Date") {
//         //   ipjournalData.document_date = new Date();
//         // }
//         // else if (cancelDate == "Document Date") {
//         //   ipjournalData.document_date = ipjournalData.document_date;
//         // }
//         ipjournalData.created_by = userId;
//         ipjournalData.remarks = 'Sales Invoice - Cancelled';
//       }


//       const journalData = ipjournalData;

//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       // Compare with tolerance for floating-point errors
//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
//       if (!isBalanced) {
//         await transaction.rollback();
//         return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

//       await SalesInvoice.cancelEntry(id, userId, req, transaction);
//       //await SalesInvoice.cancelEntry(id, userId, req, transaction);
//       // await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);
//       res.status(200).json({ status: 'success', message: 'Sales Invoice cancelled successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const incomingPay = await SalesInvoice.getById(id, req);

      if (incomingPay) {
        const salesInvItems = await SalesInvoiceItems.getByInvoiceId(id, req);

        // Sourced from a Sales Delivery: reopen the delivery, no stock move here (delivery already posted it)
        const deliveryItem = salesInvItems.filter(item => item.base_type === 'sales_delivery');
        if (deliveryItem.length > 0) {
          await SalesDeliveryItems.updateReopenStatus(deliveryItem, userId, req, transaction);
        }

        // Sourced from a Sales Order: reopen the order, no stock move here
        const orderItem = salesInvItems.filter(item => item.base_type === 'sales_orders');
        if (orderItem.length > 0) {
          await SalesOrderItems.updateReopenStatus(orderItem, userId, req, transaction);
        }

        // Direct invoice items: THIS invoice posted the stock-out, so reverse it here
        const directItem = salesInvItems.filter(item => !item.base_type || item.base_type === '');
        if (directItem.length > 0) {
          const eligibleItems = directItem.filter(item => item.item_id && item.inventory_account_id);

          if (eligibleItems.length > 0) {
            // Pull the actual stock-out row(s) this invoice originally created, so the
            // reversal reuses the true cost instead of the invoice's selling price.
            const originalStockRows = await Stocks.getByDocId(id, 'sales_invoice', req, transaction);

            const stockItemArr = eligibleItems.map(item => {
              const originalRow = originalStockRows.find(
                s => s.item_id === item.item_id && Number(s.out_qty) > 0
              );
              const costToReverse = originalRow ? originalRow.stock_price : item.unit_price;

              return {
                bp_id: incomingPay.customer_id,
                bp_name: incomingPay.name,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                bin_id: item.bin_id,
                document_date: incomingPay.invoice_date,
                document_due_date: incomingPay.delivery_date,
                posting_date: incomingPay.invoice_date,
                document_type: 'sales_invoice',
                document_id: id,
                document_no: incomingPay.invoice_no,
                in_qty: item.quantity,
                stock_price: costToReverse,
                created_by: userId
              };
            });

            if (stockItemArr.length > 0) {
              await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
            }
          }
        }

        // Value reversal — always, regardless of source: new journal entry, original untouched
        let journalId = incomingPay.journal_id || '';
        if (journalId) {
          const accounting = await JournalEntryAccounting.getByParentId(journalId, req);

          const flip = (rows, fromField, toDebit) => rows.map(item => ({
            gl_account_id: item?.gl_account_id,
            debit: toDebit ? item[fromField] : null,
            credit: toDebit ? null : item[fromField],
            debit_sc: toDebit ? item.credit_sc : null,
            credit_sc: toDebit ? null : item.debit_sc,
            debit_fc: toDebit ? item.credit_fc : null,
            credit_fc: toDebit ? null : item.debit_fc,
            tax_amount: item.tax_amount,
            gross_value: Number(item?.gross_value),
            bas_amount: Number(item?.bas_amount),
            lc_currency_id: item.lc_currency_id,
            sc_currency_id: item.sc_currency_id,
            fc_currency_id: item.fc_currency_id,
            control_account_id: item.control_account_id,
            cost_head_1_type: item.cost_head_1_type, cost_head_1: item.cost_head_1,
            cost_head_2_type: item.cost_head_2_type, cost_head_2: item.cost_head_2,
            cost_head_3_type: item.cost_head_3_type, cost_head_3: item.cost_head_3,
            cost_head_4_type: item.cost_head_4_type, cost_head_4: item.cost_head_4,
            cost_head_5_type: item.cost_head_5_type, cost_head_5: item.cost_head_5,
            remarks: item.remarks,
            created_by: userId
          }));

          // const debitAccount = flip(accounting.filter(item => item.credit), 'credit', true);
          // const creditAccount = flip(accounting.filter(item => item.debit), 'debit', false);
          // const reversalAccounting = [...debitAccount, ...creditAccount];
          const reversalAccounting = accounting
            .filter(item => item.debit || item.credit)
            .map(item =>
              item.debit
                ? flip([item], 'debit', false)[0]   // original debit line -> becomes credit
                : flip([item], 'credit', true)[0]   // original credit line -> becomes debit
            );

          const sum_of_credit = reversalAccounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
          const sum_of_debit = reversalAccounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
          if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
            await transaction.rollback();
            return res.status(201).json({
              status: 'error',
              message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
            });
          }

          const originalJournal = await JournalEntry.getById(journalId, req);
          const next_journal = await JournalEntry.getLastItem(req);
          const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

          const newJournalData = { ...originalJournal };
          newJournalData.id = null;
          newJournalData.journal_no = next_journal_no;
          newJournalData.origin = 'JE';
          newJournalData.origin_no = journalId;
          newJournalData.posting_date = new Date();
          newJournalData.document_date = new Date();
          newJournalData.remarks = `Sales Invoice - Cancelled (Reversal of Invoice #${incomingPay.invoice_no})`;
          newJournalData.created_by = userId;

          const newJournalId = await JournalEntry.create(newJournalData, req, transaction);
          await JournalEntryAccounting.insertMultiple(newJournalId, reversalAccounting, userId, req, transaction);
        }
      }

      await SalesInvoice.cancelEntry(id, userId, req, transaction);
      await transaction.commit();

      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Sales Invoice cancelled successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) { await transaction.rollback(); }
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getCancelJournal = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const invoice = await SalesInvoice.getById(id, req);

      if (!invoice) {
        return res.status(200).json({ status: 'success', data: null });
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('remarks', sql.VarChar, `%Reversal of Invoice #${invoice.invoice_no}%`)
        .query(`
          SELECT TOP 1 id, journal_no
          FROM journal_entry
          WHERE remarks LIKE @remarks
          ORDER BY id DESC
        `);

      res.status(200).json({ status: 'success', data: result.recordset[0] || null });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesInvoice.closeEntry(id, userId, req);

      const now = new Date();
      now.setMonth(now.getMonth() - 1);
      const startDate = now.toISOString().slice(0, 10);
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Sales Invoice closed successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

async function getFreightAccountByCompany(companyBranchId, freightId, req) {
  try {
    if (!companyBranchId || !freightId) return null;
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('branch_id', sql.Int, companyBranchId)
      .input('freight_id', sql.Int, freightId)
      .query(`
        SELECT TOP 1 revenue_account_id
        FROM freight_setup_company_account
        WHERE branch_id = @branch_id AND freight_id = @freight_id AND is_active = 1
      `);
    console.log('getFreightAccountByCompany result:', result.recordset[0]?.revenue_account_id);
    return result.recordset[0]?.revenue_account_id || null;
  } catch (err) {
    console.error('Error in getFreightAccountByCompany:', err);
    return null;
  }
}

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) {
    return null; // or throw an error, or default value
  }
  return localValue / exchangeRate; // assuming rate = local per 1 supplier
}

// account-grouping.js
function groupByGLAccount(data) {
  const grouped = data.reduce((acc, curr) => {
    const id = curr.gl_account_id;

    if (!acc[id]) {
      acc[id] = {
        gl_account_id: id,
        debit: 0,
        credit: 0,
        tax_amount: 0,
        gross_value: 0,
        bas_amount: 0,
        remarks: curr.remarks,
        count: 0
      };
    }

    // Sum numeric values (handle null/undefined/string)
    acc[id].debit += parseFloat(curr.debit) || 0;
    acc[id].credit += parseFloat(curr.credit) || 0;
    acc[id].tax_amount = parseFloat(curr.tax_amount) || 0;
    acc[id].gross_value = parseFloat(curr.gross_value) || 0;
    acc[id].bas_amount = parseFloat(curr.bas_amount) || 0;
    acc[id].count++;

    return acc;
  }, {});

  return Object.values(grouped);
}

// for sales invoice report

const getInvoiceRegisterReport = async (req, res) => {
  const { start_date, end_date, status, customer_id, company_id, branch_id, item_no, executive_id } = req.body;
  console.log('Received request body:', req.body);
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('startDate', sql.Date, start_date)   // ← was startDate
      .input('endDate', sql.Date, end_date)      // ← was endDate
      .input('status', sql.NVarChar, status || 'All')
      .input('customerId', sql.Int, customer_id || null)
      .input('companyId', sql.Int, company_id || null)
      .input('branchId', sql.Int, branch_id || null)
      .input('itemNo', sql.NVarChar, item_no || null)
      .input('executiveId', sql.Int, executive_id || null)
      .execute('sp_GetSalesInvoiceRegisterReport');

    console.log('Stored procedure results:', result.recordset.length);
    res.json({ status: 'success', data: result.recordset });
  } catch (err) {
    console.error('getInvoiceRegisterReport error:', err);
    res.status(500).json({ status: 'error', message: 'Server error', error: err.message });
  }
};

const getCreditMemoRegisterReport = async (req, res) => {
  const { start_date, end_date, status, customer_id, company_id, branch_id, item_no, executive_id } = req.body;
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('startDate', sql.Date, start_date)
      .input('endDate', sql.Date, end_date)
      .input('status', sql.NVarChar, status || 'All')
      .input('customerId', sql.Int, customer_id || null)
      .input('companyId', sql.Int, company_id || null)
      .input('branchId', sql.Int, branch_id || null)
      .input('itemNo', sql.NVarChar, item_no || null)
      .input('executiveId', sql.Int, executive_id || null)
      .execute('sp_GetSalesCreditMemoRegisterReport');

    res.json({ status: 'success', data: result.recordset });
  } catch (err) {
    console.error('getCreditMemoRegisterReport error:', err);
    res.status(500).json({ status: 'error', message: 'Server error', error: err.message });
  }
};

// ── Doc-Wise Sales Credit Memo Report (one row per document) ──
const getCreditMemoDocwiseReport = async (req, res) => {
  const { start_date, end_date, status, customer_id, company_id, branch_id, executive_id } = req.body;
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('startDate', sql.Date, start_date)
      .input('endDate', sql.Date, end_date)
      .input('status', sql.NVarChar, status || 'All')
      .input('customerId', sql.Int, customer_id || null)
      .input('companyId', sql.Int, company_id || null)
      .input('branchId', sql.Int, branch_id || null)
      .input('executiveId', sql.Int, executive_id || null)
      .execute('sp_GetSalesCreditMemoDocwiseReport');

    res.json({ status: 'success', data: result.recordset });
  } catch (err) {
    console.error('getCreditMemoDocwiseReport error:', err);
    res.status(500).json({ status: 'error', message: 'Server error', error: err.message });
  }
};



module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getByCustomerId,
  getBySelectedId,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry,
  getInvoiceRegisterReport,
  getByCustomerId_Install_req,
  getCreditMemoRegisterReport,
  getCreditMemoDocwiseReport,
  getCancelJournal
};