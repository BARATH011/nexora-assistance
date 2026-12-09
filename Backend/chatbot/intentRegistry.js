/**
 * Intent Registry for Nexora Chatbot
 * Single configuration object mapping each intent to its handler, required params, required permissions, and metadata.
 */

const accountBalanceHandler = require('./handlers/accountBalance.handler');
const bpDetailsHandler = require('./handlers/bpDetails.handler');
const ledgerHandler = require('./handlers/ledger.handler');
const customerAgingHandler = require('./handlers/customerAging.handler');
const outstandingSummaryHandler = require('./handlers/outstandingSummary.handler');
const bpHistoryHandler = require('./handlers/bpHistory.handler');
const vendorBalanceHandler = require('./handlers/vendorBalance.handler');
const enquiryCountHandler = require('./handlers/enquiryCount.handler');
const quotationCountHandler = require('./handlers/quotationCount.handler');
const orderCountHandler = require('./handlers/orderCount.handler');
const invoiceCountHandler = require('./handlers/invoiceCount.handler');
const salesTotalHandler = require('./handlers/salesTotal.handler');
const employeeSalesHandler = require('./handlers/employeeSales.handler');
const employeeTargetHandler = require('./handlers/employeeTarget.handler');
const pendingOrdersHandler = require('./handlers/pendingOrders.handler');
const pendingPurchaseOrdersHandler = require('./handlers/pendingPurchaseOrders.handler');
const purchaseTotalHandler = require('./handlers/purchaseTotal.handler');
const stockLevelHandler = require('./handlers/stockLevel.handler');
const documentStatusHandler = require('./handlers/documentStatus.handler');
const receiptsTotalHandler = require('./handlers/receiptsTotal.handler');
const paymentsTotalHandler = require('./handlers/paymentsTotal.handler');
const fallbackHandler = require('./handlers/fallback.handler');

const INTENT_REGISTRY = {
  GET_ACCOUNT_BALANCE: {
    handler: accountBalanceHandler.handle,
    requiredParams: ['customerCode', 'customerName'],
    requiredPermission: 'Accounts',
    description: 'Fetch current account balance (Dr/Cr) for a Business Partner',
    synonyms: ['balance', 'account balance', 'customer balance', 'due amount', 'how much does customer owe'],
    examples: ['Account balance of C8604', 'What is the balance of SKALE FITNESS?', 'c8604 balance', 'how much does skale fitness owe']
  },
  GET_BP_DETAILS: {
    handler: bpDetailsHandler.handle,
    requiredParams: ['customerCode', 'customerName'],
    requiredPermission: null,
    description: 'Fetch contact info, phone, email, sales employee, branch, credit limit, and payment terms for a BP',
    synonyms: ['contact details', 'bp info', 'customer phone', 'credit limit', 'sales employee for customer'],
    examples: ['Details of C8604', 'Contact number for SKALE FITNESS', 'Who is the sales person for C8604?']
  },
  GET_LEDGER: {
    handler: ledgerHandler.handle,
    requiredParams: ['customerCode', 'customerName'],
    requiredPermission: 'Accounts',
    description: 'Fetch general ledger transactions via sp_GetGeneralLedgerReport',
    synonyms: ['ledger', 'statement of account', 'soa', 'transactions', 'account statement'],
    examples: ['Ledger of C8604 for September', 'General ledger for SKALE FITNESS', 'Statement of account of C8604 from June to October']
  },
  GET_CUSTOMER_AGING: {
    handler: customerAgingHandler.handle,
    requiredParams: ['customerCode', 'customerName'],
    requiredPermission: 'Accounts',
    description: 'Fetch customer receivable aging buckets via sp_GetCustomerReceivableAging',
    synonyms: ['aging', 'ageing', 'receivable aging', 'overdue aging', 'aging report'],
    examples: ['Customer aging of C8604 from June to October', 'Aging report for SKALE FITNESS', 'Receivable aging of C8604']
  },
  GET_OUTSTANDING_SUMMARY: {
    handler: outstandingSummaryHandler.handle,
    requiredParams: [],
    requiredPermission: 'Accounts',
    description: 'Fetch top customers ranked by outstanding balance',
    synonyms: ['top debtors', 'highest outstanding', 'top outstanding', 'who owes us most', 'outstanding summary'],
    examples: ['Top 10 customers by outstanding', 'Highest outstanding balances', 'Top 5 debtors']
  },
  GET_TOP_CUSTOMERS_BY_SALES: {
    handler: null,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch top customers ranked by total sales in a period',
    synonyms: ['top customers by sales', 'highest sales customers', 'best customers', 'top customers this year'],
    examples: ['Top 5 customers by sales this year', 'Top 10 customers by sales this month']
  },
  GET_BP_HISTORY: {
    handler: bpHistoryHandler.handle,
    requiredParams: ['customerCode', 'customerName'],
    requiredPermission: null,
    description: 'Fetch recent invoices, orders, and payments for a customer or vendor',
    synonyms: ['recent transactions', 'transaction history', 'recent invoices', 'recent orders', 'history of customer'],
    examples: ['Recent transactions of C8604', 'History of SKALE FITNESS', 'Recent orders and invoices for C8604']
  },
  GET_VENDOR_BALANCE: {
    handler: vendorBalanceHandler.handle,
    requiredParams: ['vendorName', 'customerCode'],
    requiredPermission: 'Accounts',
    description: 'Fetch outstanding payable balance for a Vendor or Supplier',
    synonyms: ['vendor balance', 'supplier balance', 'payable balance', 'how much do we owe vendor'],
    examples: ['Vendor balance of V1001', 'How much do we owe vendor ABC?', 'Supplier balance of V1002']
  },
  GET_ENQUIRY_COUNT: {
    handler: enquiryCountHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch total enquiry count and status split for a customer or overall',
    synonyms: ['enquiry count', 'total enquiries', 'sales enquiries', 'number of enquiries'],
    examples: ['Total enquiries for SKALE FITNESS this year', 'Total enquiry for C8604', 'Enquiries this month']
  },
  GET_QUOTATION_COUNT: {
    handler: quotationCountHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch total quotation count and status split from sales_quotation',
    synonyms: ['quotation count', 'total quotes', 'sales quotations', 'number of quotations'],
    examples: ['Total quotations this year', 'How many quotations for SKALE FITNESS?', 'Quotation count this month']
  },
  GET_ORDER_COUNT: {
    handler: orderCountHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch total sales orders count and status split from sales_orders',
    synonyms: ['order count', 'total orders', 'sales orders count', 'number of orders'],
    examples: ['Total orders this year', 'How many orders for SKALE FITNESS this month?', 'Order count for current FY']
  },
  GET_INVOICE_COUNT: {
    handler: invoiceCountHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch total sales invoices count and status split from sales_invoice',
    synonyms: ['invoice count', 'total invoices', 'sales invoices count', 'number of invoices'],
    examples: ['Total invoices this month', 'How many invoices for C8604?', 'Invoice count this year']
  },
  GET_SALES_TOTAL: {
    handler: salesTotalHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch invoiced sales total (by company, customer, employee, or period)',
    synonyms: ['sales total', 'total sales', 'turnover', 'revenue', 'invoiced sales'],
    examples: ['Total sales this month', 'Overall sales this year', 'Total sales for SKALE FITNESS this year']
  },
  GET_EMPLOYEE_SALES: {
    handler: employeeSalesHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch salesperson total invoiced sales, invoice count, and top customers',
    synonyms: ['employee sales', 'sales by person', 'my sales', 'rep sales'],
    examples: ['Total sales of Varun this month', 'My sales this month', 'Sales of Varun this financial year']
  },
  GET_EMPLOYEE_TARGET: {
    handler: employeeTargetHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch employee target vs achievement % for the financial year',
    synonyms: ['target', 'sales target', 'quota', 'achievement', 'my target'],
    examples: ['My target for this financial year', 'Varun target for current financial year', 'Target achievement of Varun']
  },
  GET_PENDING_ORDERS: {
    handler: pendingOrdersHandler.handle,
    requiredParams: [],
    requiredPermission: 'Sales',
    description: 'Fetch open and unfulfilled sales orders from sales_orders',
    synonyms: ['pending orders', 'open orders', 'unfulfilled orders', 'backlog orders'],
    examples: ['Pending sales orders', 'Open orders for SKALE FITNESS', 'What orders are pending?']
  },
  GET_PENDING_PURCHASE_ORDERS: {
    handler: pendingPurchaseOrdersHandler.handle,
    requiredParams: [],
    requiredPermission: 'Purchase',
    description: 'Fetch open and unfulfilled purchase orders to vendors',
    synonyms: ['pending po', 'open purchase orders', 'pending purchase orders', 'vendor orders pending'],
    examples: ['Pending purchase orders', 'Open POs for vendor V1001', 'What purchase orders are pending?']
  },
  GET_PURCHASE_TOTAL: {
    handler: purchaseTotalHandler.handle,
    requiredParams: [],
    requiredPermission: 'Purchase',
    description: 'Fetch total purchase spend from purchase_orders',
    synonyms: ['purchase total', 'total purchases', 'procurement spend', 'purchase spend'],
    examples: ['Total purchases this year', 'Purchase spend this month', 'Total purchase for vendor ABC']
  },
  GET_STOCK_LEVEL: {
    handler: stockLevelHandler.handle,
    requiredParams: ['itemName', 'itemCode'],
    requiredPermission: 'Inventory',
    description: 'Fetch available stock / inventory quantity across warehouses',
    synonyms: ['stock', 'inventory', 'quantity available', 'stock level', 'available qty'],
    examples: ['Stock of item Treadmill', 'Inventory level of item 1001', 'What is the stock of Dumbbell?']
  },
  GET_DOCUMENT_STATUS: {
    handler: documentStatusHandler.handle,
    requiredParams: ['docNo'],
    requiredPermission: null,
    description: 'Track status of a specific order, invoice, quotation, or purchase order',
    synonyms: ['document status', 'order status', 'invoice status', 'track document', 'check status'],
    examples: ['Status of order 1234', 'Status of invoice INV/26/001', 'Check status of PO-500']
  },
  GET_RECEIPTS_TOTAL: {
    handler: receiptsTotalHandler.handle,
    requiredParams: [],
    requiredPermission: 'Accounts',
    description: 'Fetch total customer receipts / collections from incoming_payments',
    synonyms: ['receipts total', 'collections total', 'total collections', 'customer payments received'],
    examples: ['Total receipts this month', 'Customer collections this month', 'Total receipts for SKALE FITNESS']
  },
  GET_PAYMENTS_TOTAL: {
    handler: paymentsTotalHandler.handle,
    requiredParams: [],
    requiredPermission: 'Accounts',
    description: 'Fetch total vendor payments from outgoing_payments',
    synonyms: ['payments total', 'vendor payments total', 'total payments', 'payments made'],
    examples: ['Total payments this month', 'Vendor payments this month', 'Payments to vendor V1001']
  },
  FALLBACK: {
    handler: fallbackHandler.handle,
    requiredParams: [],
    requiredPermission: null,
    description: 'Helpful guidance and fallback list of supported queries',
    synonyms: ['help', 'what can you do', 'menu', 'capabilities'],
    examples: ['Help', 'What can you do?']
  }
};

/**
 * Get config for an intent (defaults to FALLBACK)
 */
function getIntentConfig(intentName) {
  return INTENT_REGISTRY[intentName] || INTENT_REGISTRY.FALLBACK;
}

module.exports = {
  INTENT_REGISTRY,
  getIntentConfig
};
