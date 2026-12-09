/**
 * Declarative Intent-Slot Schema Registry & Action/Scope Compatibility Matrix
 * 
 * Reusable, declarative definitions of:
 * 1. Action/Scope Compatibility Matrix (Defines which action-scope pairs are supported).
 * 2. Intent-Slot Schemas (Defines mandatory slots, optional slots, and allowed entity types).
 * 
 * Operates purely offline without database dependencies.
 */

const ACTION_SCOPE_COMPATIBILITY_MATRIX = {
  GET_BALANCE: {
    CUSTOMER: {
      isSupported: true,
      handler: 'sp_GetAccountBalance',
      description: 'Fetch outstanding account balance for customer'
    },
    VENDOR: {
      isSupported: true,
      handler: 'vendorBalanceHandler',
      description: 'Fetch outstanding payable balance for vendor/supplier'
    },
    COMPANY: {
      isSupported: false,
      handler: null,
      reason: 'Company-wide balance sheet is not supported in conversational interface.'
    }
  },
  SALES_TURNOVER: {
    EMPLOYEE: {
      isSupported: true,
      handler: 'sp_GetEmployeeSales',
      description: 'Fetch sales turnover achieved by a specific sales employee'
    },
    CUSTOMER: {
      isSupported: false,
      handler: null,
      reason: 'Customer-specific sales turnover via this legacy action is unsupported; use GET_SALES_TOTAL.'
    },
    COMPANY: {
      isSupported: false,
      handler: null,
      reason: 'Company-wide sales analytics are not supported in the conversational interface. Inquiries must target a specific employee.'
    },
    BRANCH: {
      isSupported: false,
      handler: null,
      reason: 'Comparative sales analysis across branches is not supported in the conversational interface.'
    }
  },
  GET_STOCK: {
    PRODUCT: {
      isSupported: true,
      handler: 'sp_GetStockLevel',
      description: 'Fetch available stock quantity for item or product'
    },
    WAREHOUSE: {
      isSupported: true,
      handler: 'sp_GetStockLevel',
      description: 'Fetch available stock quantity for warehouse location'
    }
  },
  GET_AGING: {
    CUSTOMER: {
      isSupported: true,
      handler: 'sp_GetCustomerReceivableAging',
      description: 'Fetch customer receivable aging breakdown across overdue buckets'
    },
    VENDOR: {
      isSupported: false,
      handler: null,
      reason: 'Vendor payable aging is not enabled in conversational interface.'
    }
  },
  GET_LEDGER: {
    CUSTOMER: {
      isSupported: true,
      handler: 'sp_GetGeneralLedgerReport',
      description: 'Fetch customer general ledger transaction statement'
    },
    VENDOR: {
      isSupported: true,
      handler: 'sp_GetGeneralLedgerReport',
      description: 'Fetch vendor general ledger transaction statement'
    }
  },
  GET_DETAILS: {
    CUSTOMER: {
      isSupported: true,
      handler: 'bpDetailsHandler',
      description: 'Fetch customer contact info, credit limit, and terms'
    },
    EMPLOYEE: {
      isSupported: true,
      handler: 'employeeDetailsHandler',
      description: 'Fetch employee profile, designation, and department details'
    }
  },
  GET_HISTORY: {
    CUSTOMER: {
      isSupported: true,
      handler: 'bpHistoryHandler',
      description: 'Fetch recent customer invoices, orders, and payments'
    },
    VENDOR: {
      isSupported: true,
      handler: 'bpHistoryHandler',
      description: 'Fetch recent vendor purchase orders, bills, and payments'
    }
  },
  GET_SUMMARY: {
    OUTSTANDING: {
      isSupported: true,
      handler: 'outstandingSummaryHandler',
      description: 'Fetch top customers ranked by outstanding balance'
    }
  },
  TOP_RECORDS: {
    CUSTOMER_SALES: {
      isSupported: true,
      handler: 'salesTotalHandler',
      description: 'Fetch top customers ranked by total sales turnover'
    },
    EMPLOYEE_SALES: {
      isSupported: true,
      handler: 'employeeSalesHandler',
      description: 'Fetch top sales employees ranked by revenue'
    }
  },
  GET_COUNT: {
    SALES_ENQUIRY: {
      isSupported: true,
      handler: 'enquiryCountHandler',
      description: 'Fetch total sales enquiries count'
    },
    SALES_QUOTATION: {
      isSupported: true,
      handler: 'quotationCountHandler',
      description: 'Fetch total sales quotations count'
    },
    SALES_ORDER: {
      isSupported: true,
      handler: 'orderCountHandler',
      description: 'Fetch total sales orders count'
    },
    SALES_INVOICE: {
      isSupported: true,
      handler: 'invoiceCountHandler',
      description: 'Fetch total sales invoices count'
    },
    USER: {
      isSupported: true,
      handler: 'userCountHandler',
      description: 'Fetch active ERP users count'
    },
    EMPLOYEE: {
      isSupported: true,
      handler: 'employeeCountHandler',
      description: 'Fetch employee count by department or branch'
    }
  },
  GET_TARGET: {
    EMPLOYEE: {
      isSupported: true,
      handler: 'employeeTargetHandler',
      description: 'Fetch employee target vs achievement % for financial year'
    },
    GENERIC_REPORT: {
      isSupported: false,
      handler: null,
      reason: 'Sales target achievement reports are not supported without a specific employee or sales representative.'
    }
  },
  GET_PENDING: {
    SALES_ORDER: {
      isSupported: true,
      handler: 'pendingOrdersHandler',
      description: 'Fetch open and unfulfilled sales orders'
    },
    PURCHASE_ORDER: {
      isSupported: true,
      handler: 'pendingPurchaseOrdersHandler',
      description: 'Fetch open and unfulfilled purchase orders to vendors'
    }
  },
  GET_TOTAL: {
    SALES: {
      isSupported: true,
      handler: 'salesTotalHandler',
      description: 'Fetch invoiced sales total by customer, employee, or period'
    },
    PURCHASE: {
      isSupported: true,
      handler: 'purchaseTotalHandler',
      description: 'Fetch total purchase spend from purchase orders'
    },
    RECEIPTS: {
      isSupported: true,
      handler: 'receiptsTotalHandler',
      description: 'Fetch total customer receipts and collections from incoming payments'
    },
    PAYMENTS: {
      isSupported: true,
      handler: 'paymentsTotalHandler',
      description: 'Fetch total vendor payments made from outgoing payments'
    }
  },
  GET_STATUS: {
    DOCUMENT: {
      isSupported: true,
      handler: 'documentStatusHandler',
      description: 'Track document status for specific order, invoice, or purchase order'
    }
  },
  COMPARE: {
    BRANCH: {
      isSupported: false,
      handler: null,
      reason: 'Comparative sales analysis across branches is not supported in the conversational interface.'
    },
    EMPLOYEE: {
      isSupported: false,
      handler: null,
      reason: 'Cross-employee comparative ranking is not supported in the conversational interface.'
    }
  },
  TARGET_ACHIEVEMENT: {
    GENERIC_REPORT: {
      isSupported: false,
      handler: null,
      reason: 'Sales target achievement reports are not supported without a specific employee or sales representative.'
    },
    EMPLOYEE: {
      isSupported: true,
      handler: 'employeeTargetHandler',
      description: 'Employee sales target tracking.'
    }
  },
  GET_MOVEMENT_HISTORY: {
    WAREHOUSE: {
      isSupported: false,
      handler: null,
      reason: 'Warehouse movement history and stock ledgers are not supported.'
    }
  },
  UNKNOWN: {
    UNKNOWN: {
      isSupported: false,
      handler: null,
      reason: 'Inquiry is not within supported ERP chatbot intents.'
    }
  }
};

const INTENT_SLOT_SCHEMAS = {
  GET_ACCOUNT_BALANCE_CUSTOMER: {
    schemaId: 'GET_ACCOUNT_BALANCE_CUSTOMER',
    intent: 'GET_ACCOUNT_BALANCE',
    action: 'GET_BALANCE',
    metric: 'OUTSTANDING_AMOUNT',
    scope: 'CUSTOMER',
    isSupported: true,
    mandatorySlots: ['customer'],
    optionalSlots: ['date', 'amount', 'comparison'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: {
      missingCustomer: 'Please specify the customer name or code (e.g., C8604 or Skale Fitness) to check balance.'
    }
  },
  GET_VENDOR_BALANCE: {
    schemaId: 'GET_VENDOR_BALANCE',
    intent: 'GET_VENDOR_BALANCE',
    action: 'GET_BALANCE',
    metric: 'PAYABLE_AMOUNT',
    scope: 'VENDOR',
    isSupported: true,
    mandatorySlots: ['vendor'],
    optionalSlots: ['date', 'amount'],
    allowedEntityTypes: ['VENDOR'],
    clarificationBehavior: {
      missingVendor: 'Please specify the vendor or supplier name/code (e.g., V1001) to check payable balance.'
    }
  },
  GET_CUSTOMER_AGING: {
    schemaId: 'GET_CUSTOMER_AGING',
    intent: 'GET_CUSTOMER_AGING',
    action: 'GET_AGING',
    metric: 'RECEIVABLE_AGING',
    scope: 'CUSTOMER',
    isSupported: true,
    mandatorySlots: ['customer'],
    optionalSlots: ['dateRange', 'overdue'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: {
      missingCustomer: 'Please specify the customer name or code (e.g., C8604 or Skale Fitness) to check aging.'
    }
  },
  GET_LEDGER: {
    schemaId: 'GET_LEDGER',
    intent: 'GET_LEDGER',
    action: 'GET_LEDGER',
    metric: 'TRANSACTION_LEDGER',
    scope: 'CUSTOMER',
    isSupported: true,
    mandatorySlots: ['customer'],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['CUSTOMER', 'VENDOR'],
    clarificationBehavior: {
      missingCustomer: 'Please specify the customer name or code (e.g., C8604) to view ledger transactions.'
    }
  },
  GET_OUTSTANDING_SUMMARY: {
    schemaId: 'GET_OUTSTANDING_SUMMARY',
    intent: 'GET_OUTSTANDING_SUMMARY',
    action: 'GET_SUMMARY',
    metric: 'OUTSTANDING_AMOUNT',
    scope: 'OUTSTANDING',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['amount', 'comparison', 'limit'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_TOP_CUSTOMERS_BY_SALES: {
    schemaId: 'GET_TOP_CUSTOMERS_BY_SALES',
    intent: 'GET_TOP_CUSTOMERS_BY_SALES',
    action: 'TOP_RECORDS',
    metric: 'TOTAL_SALES',
    scope: 'CUSTOMER_SALES',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['dateRange', 'limit'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_BP_DETAILS: {
    schemaId: 'GET_BP_DETAILS',
    intent: 'GET_BP_DETAILS',
    action: 'GET_DETAILS',
    metric: 'CONTACT_AND_CREDIT',
    scope: 'CUSTOMER',
    isSupported: true,
    mandatorySlots: ['customer'],
    optionalSlots: [],
    allowedEntityTypes: ['CUSTOMER', 'VENDOR'],
    clarificationBehavior: {
      missingCustomer: 'Please specify the customer or business partner name/code to view details.'
    }
  },
  GET_BP_HISTORY: {
    schemaId: 'GET_BP_HISTORY',
    intent: 'GET_BP_HISTORY',
    action: 'GET_HISTORY',
    metric: 'TRANSACTION_HISTORY',
    scope: 'CUSTOMER',
    isSupported: true,
    mandatorySlots: ['customer'],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['CUSTOMER', 'VENDOR'],
    clarificationBehavior: {
      missingCustomer: 'Please specify the customer or vendor name/code to view transaction history.'
    }
  },
  GET_ENQUIRY_COUNT: {
    schemaId: 'GET_ENQUIRY_COUNT',
    intent: 'GET_ENQUIRY_COUNT',
    action: 'GET_COUNT',
    metric: 'ENQUIRY_COUNT',
    scope: 'SALES_ENQUIRY',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_QUOTATION_COUNT: {
    schemaId: 'GET_QUOTATION_COUNT',
    intent: 'GET_QUOTATION_COUNT',
    action: 'GET_COUNT',
    metric: 'QUOTATION_COUNT',
    scope: 'SALES_QUOTATION',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_ORDER_COUNT: {
    schemaId: 'GET_ORDER_COUNT',
    intent: 'GET_ORDER_COUNT',
    action: 'GET_COUNT',
    metric: 'ORDER_COUNT',
    scope: 'SALES_ORDER',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_INVOICE_COUNT: {
    schemaId: 'GET_INVOICE_COUNT',
    intent: 'GET_INVOICE_COUNT',
    action: 'GET_COUNT',
    metric: 'INVOICE_COUNT',
    scope: 'SALES_INVOICE',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_SALES_TOTAL: {
    schemaId: 'GET_SALES_TOTAL',
    intent: 'GET_SALES_TOTAL',
    action: 'GET_TOTAL',
    metric: 'TOTAL_SALES',
    scope: 'SALES',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'employee', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER', 'EMPLOYEE'],
    clarificationBehavior: null
  },
  GET_EMPLOYEE_SALES_EMPLOYEE: {
    schemaId: 'GET_EMPLOYEE_SALES_EMPLOYEE',
    intent: 'GET_EMPLOYEE_SALES',
    action: 'SALES_TURNOVER',
    metric: 'TOTAL_SALES',
    scope: 'EMPLOYEE',
    isSupported: true,
    mandatorySlots: ['employee'],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['EMPLOYEE'],
    clarificationBehavior: {
      missingEmployee: 'Please specify the sales employee name or code (e.g., Arun or EMP-TRP) to check sales turnover.'
    }
  },
  GET_EMPLOYEE_TARGET: {
    schemaId: 'GET_EMPLOYEE_TARGET',
    intent: 'GET_EMPLOYEE_TARGET',
    action: 'GET_TARGET',
    metric: 'TARGET_VS_ACHIEVEMENT',
    scope: 'EMPLOYEE',
    isSupported: true,
    mandatorySlots: ['employee'],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['EMPLOYEE'],
    clarificationBehavior: {
      missingEmployee: 'Please specify the sales employee name or code (e.g., Arun or EMP-TRP) to check target.'
    }
  },
  GET_PENDING_ORDERS: {
    schemaId: 'GET_PENDING_ORDERS',
    intent: 'GET_PENDING_ORDERS',
    action: 'GET_PENDING',
    metric: 'PENDING_ORDERS',
    scope: 'SALES_ORDER',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'employee', 'limit', 'overdue'],
    allowedEntityTypes: ['CUSTOMER', 'EMPLOYEE'],
    clarificationBehavior: null
  },
  GET_PENDING_PURCHASE_ORDERS: {
    schemaId: 'GET_PENDING_PURCHASE_ORDERS',
    intent: 'GET_PENDING_PURCHASE_ORDERS',
    action: 'GET_PENDING',
    metric: 'PENDING_PURCHASE_ORDERS',
    scope: 'PURCHASE_ORDER',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['vendor', 'limit', 'overdue'],
    allowedEntityTypes: ['VENDOR'],
    clarificationBehavior: null
  },
  GET_PURCHASE_TOTAL: {
    schemaId: 'GET_PURCHASE_TOTAL',
    intent: 'GET_PURCHASE_TOTAL',
    action: 'GET_TOTAL',
    metric: 'TOTAL_PURCHASE',
    scope: 'PURCHASE',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['vendor', 'dateRange'],
    allowedEntityTypes: ['VENDOR'],
    clarificationBehavior: null
  },
  GET_STOCK_LEVEL_PRODUCT: {
    schemaId: 'GET_STOCK_LEVEL_PRODUCT',
    intent: 'GET_STOCK_LEVEL',
    action: 'GET_STOCK',
    metric: 'AVAILABLE_QUANTITY',
    scope: 'PRODUCT',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['product', 'warehouse'],
    allowedEntityTypes: ['PRODUCT', 'WAREHOUSE'],
    clarificationBehavior: null
  },
  GET_STOCK_LEVEL_WAREHOUSE: {
    schemaId: 'GET_STOCK_LEVEL_WAREHOUSE',
    intent: 'GET_STOCK_LEVEL',
    action: 'GET_STOCK',
    metric: 'AVAILABLE_QUANTITY',
    scope: 'WAREHOUSE',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['product', 'warehouse'],
    allowedEntityTypes: ['PRODUCT', 'WAREHOUSE'],
    clarificationBehavior: null
  },
  GET_DOCUMENT_STATUS: {
    schemaId: 'GET_DOCUMENT_STATUS',
    intent: 'GET_DOCUMENT_STATUS',
    action: 'GET_STATUS',
    metric: 'DOCUMENT_STATUS',
    scope: 'DOCUMENT',
    isSupported: true,
    mandatorySlots: ['document'],
    optionalSlots: [],
    allowedEntityTypes: ['DOCUMENT'],
    clarificationBehavior: {
      missingDocument: 'Please provide the document number (e.g., order, invoice, or PO number) to check status.'
    }
  },
  GET_RECEIPTS_TOTAL: {
    schemaId: 'GET_RECEIPTS_TOTAL',
    intent: 'GET_RECEIPTS_TOTAL',
    action: 'GET_TOTAL',
    metric: 'TOTAL_RECEIPTS',
    scope: 'RECEIPTS',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['customer', 'dateRange'],
    allowedEntityTypes: ['CUSTOMER'],
    clarificationBehavior: null
  },
  GET_PAYMENTS_TOTAL: {
    schemaId: 'GET_PAYMENTS_TOTAL',
    intent: 'GET_PAYMENTS_TOTAL',
    action: 'GET_TOTAL',
    metric: 'TOTAL_PAYMENTS',
    scope: 'PAYMENTS',
    isSupported: true,
    mandatorySlots: [],
    optionalSlots: ['vendor', 'dateRange'],
    allowedEntityTypes: ['VENDOR'],
    clarificationBehavior: null
  },
  COMPANY_SALES_TURNOVER: {
    schemaId: 'COMPANY_SALES_TURNOVER',
    intent: 'OUT_OF_SCOPE',
    action: 'SALES_TURNOVER',
    metric: 'TOTAL_SALES',
    scope: 'COMPANY',
    isSupported: false,
    mandatorySlots: [],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['COMPANY'],
    clarificationBehavior: null
  },
  BRANCH_SALES_COMPARISON: {
    schemaId: 'BRANCH_SALES_COMPARISON',
    intent: 'OUT_OF_SCOPE',
    action: 'COMPARE',
    metric: 'SALES_TURNOVER',
    scope: 'BRANCH',
    isSupported: false,
    mandatorySlots: [],
    optionalSlots: ['dateRange'],
    allowedEntityTypes: ['BRANCH'],
    clarificationBehavior: null
  },
  GENERIC_TARGET_REPORT: {
    schemaId: 'GENERIC_TARGET_REPORT',
    intent: 'OUT_OF_SCOPE',
    action: 'TARGET_ACHIEVEMENT',
    metric: 'TARGET_VS_ACTUAL',
    scope: 'GENERIC_REPORT',
    isSupported: false,
    mandatorySlots: [],
    optionalSlots: [],
    allowedEntityTypes: [],
    clarificationBehavior: null
  },
  DEFAULT_OUT_OF_SCOPE: {
    schemaId: 'DEFAULT_OUT_OF_SCOPE',
    intent: 'OUT_OF_SCOPE',
    action: 'UNKNOWN',
    metric: 'UNKNOWN',
    scope: 'UNKNOWN',
    isSupported: false,
    mandatorySlots: [],
    optionalSlots: [],
    allowedEntityTypes: [],
    clarificationBehavior: null
  }
};

/**
 * Lookup action and scope compatibility
 */
function getCompatibility(action, scope) {
  const safeAction = action || 'UNKNOWN';
  const safeScope = scope || 'UNKNOWN';

  if (ACTION_SCOPE_COMPATIBILITY_MATRIX[safeAction] && ACTION_SCOPE_COMPATIBILITY_MATRIX[safeAction][safeScope]) {
    return ACTION_SCOPE_COMPATIBILITY_MATRIX[safeAction][safeScope];
  }

  return {
    isSupported: false,
    handler: null,
    reason: `Action '${safeAction}' with scope '${safeScope}' is not supported.`
  };
}

/**
 * Lookup matching intent-slot schema.
 * 
 * Supported invocation signatures (BUG-5.2-03 resolution):
 * 1. Three-argument: getSchema(intent, action, scope)
 * 2. Two-argument: getSchema(action, scope)  [intent defaults to null]
 * 3. Options object: getSchema({ intent, action, scope })
 * 4. Schema identifier: getSchema(schemaId)
 * 
 * @param {string|object} arg1 - Intent, Action, Options object, or Schema ID
 * @param {string} [arg2] - Action (if 3 args) or Scope (if 2 args)
 * @param {string} [arg3] - Scope (if 3 args)
 * @returns {object} Canonical intent-slot schema definition or DEFAULT_OUT_OF_SCOPE
 */
function getSchema(arg1, arg2, arg3) {
  let intent = null;
  let action = null;
  let scope = null;

  if (arg1 && typeof arg1 === 'object' && !Array.isArray(arg1)) {
    // 1. Options-object form: getSchema({ intent, action, scope })
    intent = typeof arg1.intent === 'string' ? arg1.intent : null;
    action = typeof arg1.action === 'string' ? arg1.action : null;
    scope = typeof arg1.scope === 'string' ? arg1.scope : null;
  } else if (arguments.length === 2) {
    // 2. Two-argument form: getSchema(action, scope)
    action = typeof arg1 === 'string' ? arg1 : null;
    scope = typeof arg2 === 'string' ? arg2 : null;
  } else if (arguments.length >= 3) {
    // 3. Three-argument form: getSchema(intent, action, scope)
    intent = typeof arg1 === 'string' ? arg1 : null;
    action = typeof arg2 === 'string' ? arg2 : null;
    scope = typeof arg3 === 'string' ? arg3 : null;
  } else if (arguments.length === 1 && typeof arg1 === 'string') {
    // 4. Single schemaId lookup form: getSchema('GET_ACCOUNT_BALANCE_CUSTOMER')
    if (INTENT_SLOT_SCHEMAS[arg1]) {
      return INTENT_SLOT_SCHEMAS[arg1];
    }
    intent = arg1;
  }

  // 1. Exact match by action and scope (primary deterministic resolution)
  if (action && scope) {
    for (const [key, schema] of Object.entries(INTENT_SLOT_SCHEMAS)) {
      if (schema.action === action && schema.scope === scope) {
        return schema;
      }
    }
  }

  // 2. Fallback resolution by intent and scope
  if (intent === 'GET_ACCOUNT_BALANCE') {
    if (scope === 'VENDOR') return INTENT_SLOT_SCHEMAS.GET_VENDOR_BALANCE;
    return INTENT_SLOT_SCHEMAS.GET_ACCOUNT_BALANCE_CUSTOMER;
  }
  if (intent === 'GET_VENDOR_BALANCE') return INTENT_SLOT_SCHEMAS.GET_VENDOR_BALANCE;
  if (intent === 'GET_CUSTOMER_AGING') return INTENT_SLOT_SCHEMAS.GET_CUSTOMER_AGING;
  if (intent === 'GET_LEDGER') return INTENT_SLOT_SCHEMAS.GET_LEDGER;
  if (intent === 'GET_OUTSTANDING_SUMMARY') return INTENT_SLOT_SCHEMAS.GET_OUTSTANDING_SUMMARY;
  if (intent === 'GET_TOP_CUSTOMERS_BY_SALES') return INTENT_SLOT_SCHEMAS.GET_TOP_CUSTOMERS_BY_SALES;
  if (intent === 'GET_BP_DETAILS') return INTENT_SLOT_SCHEMAS.GET_BP_DETAILS;
  if (intent === 'GET_BP_HISTORY') return INTENT_SLOT_SCHEMAS.GET_BP_HISTORY;
  if (intent === 'GET_ENQUIRY_COUNT') return INTENT_SLOT_SCHEMAS.GET_ENQUIRY_COUNT;
  if (intent === 'GET_QUOTATION_COUNT') return INTENT_SLOT_SCHEMAS.GET_QUOTATION_COUNT;
  if (intent === 'GET_ORDER_COUNT') return INTENT_SLOT_SCHEMAS.GET_ORDER_COUNT;
  if (intent === 'GET_INVOICE_COUNT') return INTENT_SLOT_SCHEMAS.GET_INVOICE_COUNT;
  if (intent === 'GET_SALES_TOTAL') return INTENT_SLOT_SCHEMAS.GET_SALES_TOTAL;
  if (intent === 'GET_EMPLOYEE_SALES') {
    if (scope === 'COMPANY') return INTENT_SLOT_SCHEMAS.COMPANY_SALES_TURNOVER;
    return INTENT_SLOT_SCHEMAS.GET_EMPLOYEE_SALES_EMPLOYEE;
  }
  if (intent === 'GET_EMPLOYEE_TARGET') return INTENT_SLOT_SCHEMAS.GET_EMPLOYEE_TARGET;
  if (intent === 'GET_PENDING_ORDERS') return INTENT_SLOT_SCHEMAS.GET_PENDING_ORDERS;
  if (intent === 'GET_PENDING_PURCHASE_ORDERS') return INTENT_SLOT_SCHEMAS.GET_PENDING_PURCHASE_ORDERS;
  if (intent === 'GET_PURCHASE_TOTAL') return INTENT_SLOT_SCHEMAS.GET_PURCHASE_TOTAL;
  if (intent === 'GET_STOCK_LEVEL') {
    if (scope === 'WAREHOUSE') return INTENT_SLOT_SCHEMAS.GET_STOCK_LEVEL_WAREHOUSE;
    return INTENT_SLOT_SCHEMAS.GET_STOCK_LEVEL_PRODUCT;
  }
  if (intent === 'GET_DOCUMENT_STATUS') return INTENT_SLOT_SCHEMAS.GET_DOCUMENT_STATUS;
  if (intent === 'GET_RECEIPTS_TOTAL') return INTENT_SLOT_SCHEMAS.GET_RECEIPTS_TOTAL;
  if (intent === 'GET_PAYMENTS_TOTAL') return INTENT_SLOT_SCHEMAS.GET_PAYMENTS_TOTAL;

  // 3. Fallback to default unsupported schema
  return INTENT_SLOT_SCHEMAS.DEFAULT_OUT_OF_SCOPE;
}

module.exports = {
  ACTION_SCOPE_COMPATIBILITY_MATRIX,
  INTENT_SLOT_SCHEMAS,
  getCompatibility,
  getSchema
};

