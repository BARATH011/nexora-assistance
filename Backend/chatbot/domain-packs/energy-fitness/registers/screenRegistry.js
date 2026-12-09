/**
 * Screen Registry for Nexora ERP Document / Register Queries
 * Maps ERP menu screens, underlying tables, join relations, display columns,
 * soft-delete rules, and supported filters.
 */

const SCREEN_REGISTRY = {
  sales_invoice: {
    id: 'sales_invoice',
    title: 'Sales Invoices',
    menuPath: 'Sales / AR > Sales Invoices',
    keywords: [
      'sales invoice', 'sales invoices', 'tax invoice', 'tax invoices',
      'invoice', 'invoices', 'si'
    ],
    table: 'sales_invoice',
    alias: 'si',
    docNoCol: 'invoice_no',
    dateCol: 'invoice_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "si.status <> 'Cancelled'",
    permission: 'sales_invoice',
    defaultSort: 'si.invoice_date DESC, si.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'invoice_no', label: 'Invoice No' },
      { key: 'invoice_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true },
      { key: 'paid_amount', label: 'Paid', isCurrency: true },
      { key: 'balance_amount', label: 'Balance', isCurrency: true }
    ]
  },

  sales_orders: {
    id: 'sales_orders',
    title: 'Sales Orders',
    menuPath: 'Sales / AR > Sales Orders',
    keywords: [
      'sales order', 'sales orders', 'so'
    ],
    table: 'sales_orders',
    alias: 'so',
    docNoCol: 'order_no',
    dateCol: 'order_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "so.status <> 'Cancelled'",
    permission: 'sales_order',
    defaultSort: 'so.order_date DESC, so.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'order_no', label: 'Order No' },
      { key: 'order_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  sales_delivery: {
    id: 'sales_delivery',
    title: 'Sales Deliveries',
    menuPath: 'Sales / AR > Sales Delivery',
    keywords: [
      'sales delivery', 'sales deliveries', 'delivery order', 'delivery orders',
      'delivery', 'deliveries', 'do'
    ],
    table: 'sales_delivery',
    alias: 'sd',
    docNoCol: 'delivery_no',
    dateCol: 'delivery_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "sd.status <> 'Cancelled'",
    permission: 'sales_delivery',
    defaultSort: 'sd.delivery_date DESC, sd.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'delivery_no', label: 'Delivery No' },
      { key: 'delivery_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  sales_quotation: {
    id: 'sales_quotation',
    title: 'Sales Quotations',
    menuPath: 'Sales / AR > Sales Quotations',
    keywords: [
      'sales quotation', 'sales quotations', 'sales quote', 'sales quotes',
      'quotation', 'quotations', 'quote', 'quotes', 'sq'
    ],
    table: 'sales_quotation',
    alias: 'sq',
    docNoCol: 'quotation_no',
    dateCol: 'quotation_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "sq.status <> 'Cancelled'",
    permission: 'sales_quotation',
    defaultSort: 'sq.quotation_date DESC, sq.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'quotation_no', label: 'Quotation No' },
      { key: 'quotation_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  sales_enquiry: {
    id: 'sales_enquiry',
    title: 'Sales Enquiries',
    menuPath: 'Sales / AR > Sales Enquiries',
    keywords: [
      'sales enquiry', 'sales enquiries', 'sales inquiry', 'sales inquiries',
      'enquiry', 'enquiries', 'inquiry', 'inquiries', 'leads'
    ],
    table: 'sales_enquiry',
    alias: 'se',
    docNoCol: 'enquiry_no',
    dateCol: 'enquiry_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "se.status <> 'Cancelled'",
    permission: 'sales_enquiry',
    defaultSort: 'se.enquiry_date DESC, se.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'enquiry_no', label: 'Enquiry No' },
      { key: 'enquiry_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  sales_creditmemo: {
    id: 'sales_creditmemo',
    title: 'Sales Credit Memos',
    menuPath: 'Sales / AR > Sales Credit Memo',
    keywords: [
      'sales credit memo', 'sales credit note', 'credit memo', 'credit memos',
      'credit note', 'credit notes'
    ],
    table: 'sales_creditmemo',
    alias: 'scm',
    docNoCol: 'credit_no',
    dateCol: 'credit_date',
    customerCol: 'customer_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "scm.status <> 'Cancelled'",
    permission: 'sales_credit_memo',
    defaultSort: 'scm.credit_date DESC, scm.id DESC',
    supportedFilters: ['date', 'customer', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'credit_no', label: 'Credit Memo No' },
      { key: 'credit_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'sales_employee_name', label: 'Sales Employee' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  purchase_orders: {
    id: 'purchase_orders',
    title: 'Purchase Orders',
    menuPath: 'Purchase / AP > Purchase Orders',
    keywords: [
      'purchase order', 'purchase orders', 'po'
    ],
    table: 'purchase_orders',
    alias: 'po',
    docNoCol: 'order_no',
    dateCol: 'order_date',
    vendorCol: 'supplier_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "po.status <> 'Cancelled'",
    permission: 'purchase_order',
    defaultSort: 'po.order_date DESC, po.id DESC',
    supportedFilters: ['date', 'vendor', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'order_no', label: 'Order No' },
      { key: 'order_date', label: 'Date', isDate: true },
      { key: 'vendor_name', label: 'Supplier / Vendor' },
      { key: 'sales_employee_name', label: 'Buyer' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  purchase_receipt: {
    id: 'purchase_receipt',
    title: 'Goods Receipt PO (GRN)',
    menuPath: 'Purchase / AP > Goods Receipt PO',
    keywords: [
      'goods receipt po', 'purchase receipt', 'purchase receipts', 'grn', 'goods receipt'
    ],
    table: 'purchase_receipt',
    alias: 'pr',
    docNoCol: 'receipt_no',
    dateCol: 'receipt_date',
    vendorCol: 'vendor_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "pr.status <> 'Cancelled'",
    permission: 'purchase_receipt',
    defaultSort: 'pr.receipt_date DESC, pr.id DESC',
    supportedFilters: ['date', 'vendor', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'receipt_no', label: 'Receipt No' },
      { key: 'receipt_date', label: 'Date', isDate: true },
      { key: 'vendor_name', label: 'Supplier / Vendor' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true }
    ]
  },

  purchase_invoice: {
    id: 'purchase_invoice',
    title: 'Purchase Invoices',
    menuPath: 'Purchase / AP > Purchase Invoices',
    keywords: [
      'purchase invoice', 'purchase invoices', 'ap invoice', 'ap invoices',
      'vendor invoice', 'vendor invoices', 'purchase bill', 'purchase bills'
    ],
    table: 'purchase_invoice',
    alias: 'pi',
    docNoCol: 'invoice_no',
    dateCol: 'invoice_date',
    vendorCol: 'vendor_id',
    employeeCol: 'sales_emp_id',
    branchCol: 'branch_id',
    amountCol: 'total',
    statusCol: 'status',
    softDelete: "pi.status <> 'Cancelled'",
    permission: 'purchase_invoice',
    defaultSort: 'pi.invoice_date DESC, pi.id DESC',
    supportedFilters: ['date', 'vendor', 'employee', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'invoice_no', label: 'Invoice No' },
      { key: 'invoice_date', label: 'Date', isDate: true },
      { key: 'vendor_name', label: 'Supplier / Vendor' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Total', isCurrency: true },
      { key: 'paid_amount', label: 'Paid', isCurrency: true },
      { key: 'balance_amount', label: 'Balance', isCurrency: true }
    ]
  },

  incoming_payments: {
    id: 'incoming_payments',
    title: 'Incoming Payments',
    menuPath: 'Banking > Incoming Payments',
    keywords: [
      'incoming payment', 'incoming payments', 'customer payment', 'customer payments',
      'receipts', 'customer receipt', 'customer receipts', 'collections', 'collection'
    ],
    table: 'incoming_payments',
    alias: 'ip',
    docNoCol: 'incoming_no',
    dateCol: 'posting_date',
    customerCol: 'vendor_id',
    branchCol: 'branch_id',
    amountCol: 'payment_amount',
    statusCol: 'status',
    softDelete: "ip.status <> 'Cancelled'",
    permission: 'incoming_payment',
    defaultSort: 'ip.posting_date DESC, ip.id DESC',
    supportedFilters: ['date', 'customer', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'incoming_no', label: 'Payment No' },
      { key: 'posting_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'payment_amount', label: 'Amount', isCurrency: true }
    ]
  },

  outgoing_payments: {
    id: 'outgoing_payments',
    title: 'Outgoing Payments',
    menuPath: 'Banking > Outgoing Payments',
    keywords: [
      'outgoing payment', 'outgoing payments', 'vendor payment', 'vendor payments',
      'supplier payment', 'supplier payments'
    ],
    table: 'outgoing_payments',
    alias: 'op',
    docNoCol: 'outgoing_no',
    dateCol: 'posting_date',
    vendorCol: 'vendor_id',
    branchCol: 'branch_id',
    amountCol: 'payment_amount',
    statusCol: 'status',
    softDelete: "op.status <> 'Cancelled'",
    permission: 'outgoing_payment',
    defaultSort: 'op.posting_date DESC, op.id DESC',
    supportedFilters: ['date', 'vendor', 'branch', 'status', 'amount', 'doc_no'],
    columns: [
      { key: 'outgoing_no', label: 'Payment No' },
      { key: 'posting_date', label: 'Date', isDate: true },
      { key: 'vendor_name', label: 'Vendor' },
      { key: 'branch_name', label: 'Branch' },
      { key: 'status', label: 'Status' },
      { key: 'payment_amount', label: 'Amount', isCurrency: true }
    ]
  },

  spare_request: {
    id: 'spare_request',
    title: 'Spare Requests',
    menuPath: 'Service > Spare Request',
    keywords: [
      'spare request', 'spare requests', 'spare parts request', 'spare req'
    ],
    table: 'spare_request',
    alias: 'sr',
    docNoCol: 'spare_request_no',
    dateCol: 'spare_request_date',
    customerCol: 'customer_id',
    statusCol: 'status',
    permission: 'spare_request',
    defaultSort: 'sr.spare_request_date DESC, sr.id DESC',
    supportedFilters: ['date', 'customer', 'item', 'status', 'doc_no'],
    columns: [
      { key: 'spare_request_no', label: 'Request No' },
      { key: 'spare_request_date', label: 'Date', isDate: true },
      { key: 'customer_name', label: 'Customer' },
      { key: 'service_call_no', label: 'Service Ticket' },
      { key: 'status', label: 'Status' }
    ]
  }
};

module.exports = {
  SCREEN_REGISTRY
};
