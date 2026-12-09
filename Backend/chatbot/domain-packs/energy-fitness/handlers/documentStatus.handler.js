/**
 * Handler for GET_DOCUMENT_STATUS
 * Checks status of orders, invoices, quotations, or purchase orders.
 * Enforces strict document-type-specific authorization and scoped SQL lookup.
 */
const sql = require('mssql');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { checkScreenPermission, buildPoliteDenialMessage } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

const DOC_TYPE_CONFIG = {
  purchase_order: { canonical: 'purchase_order', screenKey: 'purchase_order' },
  purchase_orders: { canonical: 'purchase_order', screenKey: 'purchase_order' },
  po: { canonical: 'purchase_order', screenKey: 'purchase_order' },
  sales_order: { canonical: 'sales_order', screenKey: 'sales_order' },
  sales_orders: { canonical: 'sales_order', screenKey: 'sales_order' },
  so: { canonical: 'sales_order', screenKey: 'sales_order' },
  sales_invoice: { canonical: 'sales_invoice', screenKey: 'sales_invoice' },
  invoice: { canonical: 'sales_invoice', screenKey: 'sales_invoice' },
  sales_quotation: { canonical: 'sales_quotation', screenKey: 'sales_quotation' },
  quotation: { canonical: 'sales_quotation', screenKey: 'sales_quotation' },
  quote: { canonical: 'sales_quotation', screenKey: 'sales_quotation' }
};

function resolveDocumentTypeConfig(rawType) {
  if (!rawType || typeof rawType !== 'string') return null;
  const key = rawType.toLowerCase().trim().replace(/[\s-]+/g, '_');
  const entry = DOC_TYPE_CONFIG[key];
  if (!entry) return null;
  const screen = screenPermissions?.[entry.screenKey] || null;
  if (!screen) return null;
  return { canonical: entry.canonical, screen };
}

async function handleDocumentStatus(params, context) {
  const { pool, user, spec } = context || {};
  const docNo = params?.docNo;
  const docTypeInfo = resolveDocumentTypeConfig(params?.docType || spec?.docType || spec?.entity);

  // Fail closed when document type cannot be determined safely
  if (!docTypeInfo) {
    return {
      reply: buildPoliteDenialMessage(),
      intent: 'FORBIDDEN',
      status: 'forbidden',
      needsClarification: false
    };
  }

  // Defense-in-depth exact screen RBAC check aligned strictly to the document type's screen
  const hasPerm = await checkScreenPermission(user, docTypeInfo.screen, pool, { accessType: 'view' });
  if (!hasPerm) {
    return {
      reply: buildPoliteDenialMessage(docTypeInfo.screen.label),
      intent: 'FORBIDDEN',
      status: 'forbidden',
      needsClarification: false
    };
  }

  if (!docNo) {
    return {
      reply: 'Please provide the document number you would like to track (e.g. "Status of order 1234" or "Status of invoice INV-001").',
      intent: 'GET_DOCUMENT_STATUS',
      needsClarification: true
    };
  }

  const cleanDoc = docNo.trim();

  // 1. Search Sales Orders (strictly scoped)
  if (docTypeInfo.canonical === 'sales_order') {
    const soRes = await pool.request()
      .input('docNo', sql.NVarChar(100), cleanDoc)
      .query(`
        SELECT TOP 1 'Sales Order' AS doc_type, so.order_no AS doc_no, so.order_date AS doc_date,
               so.total, so.status, ISNULL(bp.name, so.name) AS partner_name
        FROM sales_orders so
        LEFT JOIN businesspartners bp ON so.customer_id = bp.id
        WHERE so.order_no = @docNo OR so.order_no LIKE '%' + @docNo;
      `);

    if (soRes.recordset.length > 0) {
      return formatDocResponse(soRes.recordset[0]);
    }
  }

  // 2. Search Sales Invoices (strictly scoped)
  if (docTypeInfo.canonical === 'sales_invoice') {
    const invRes = await pool.request()
      .input('docNo', sql.NVarChar(100), cleanDoc)
      .query(`
        SELECT TOP 1 'Sales Invoice' AS doc_type, si.invoice_no AS doc_no, si.invoice_date AS doc_date,
               si.total, si.status, ISNULL(bp.name, si.name) AS partner_name
        FROM sales_invoice si
        LEFT JOIN businesspartners bp ON si.customer_id = bp.id
        WHERE si.invoice_no = @docNo OR si.invoice_no LIKE '%' + @docNo;
      `);

    if (invRes.recordset.length > 0) {
      return formatDocResponse(invRes.recordset[0]);
    }
  }

  // 3. Search Purchase Orders (strictly scoped)
  if (docTypeInfo.canonical === 'purchase_order') {
    const poRes = await pool.request()
      .input('docNo', sql.NVarChar(100), cleanDoc)
      .query(`
        SELECT TOP 1 'Purchase Order' AS doc_type, po.order_no AS doc_no, po.order_date AS doc_date,
               po.total, po.status, ISNULL(bp.name, po.name) AS partner_name
        FROM purchase_orders po
        LEFT JOIN businesspartners bp ON po.vendor_id = bp.id
        WHERE po.order_no = @docNo OR po.order_no LIKE '%' + @docNo;
      `);

    if (poRes.recordset.length > 0) {
      return formatDocResponse(poRes.recordset[0]);
    }
  }

  // 4. Search Sales Quotation (strictly scoped)
  if (docTypeInfo.canonical === 'sales_quotation') {
    const qtRes = await pool.request()
      .input('docNo', sql.NVarChar(100), cleanDoc)
      .query(`
        SELECT TOP 1 'Sales Quotation' AS doc_type, sq.quotation_no AS doc_no, sq.quotation_date AS doc_date,
               sq.total, sq.status, ISNULL(bp.name, sq.name) AS partner_name
        FROM sales_quotation sq
        LEFT JOIN businesspartners bp ON sq.customer_id = bp.id
        WHERE sq.quotation_no = @docNo OR sq.quotation_no LIKE '%' + @docNo;
      `);

    if (qtRes.recordset.length > 0) {
      return formatDocResponse(qtRes.recordset[0]);
    }
  }

  return {
    reply: `I couldn't find any document matching number **"${cleanDoc}"**. Please check the document number and try again.`,
    intent: 'GET_DOCUMENT_STATUS',
    options: [
      { label: 'Pending sales orders', value: 'Pending sales orders' },
      { label: 'Pending purchase orders', value: 'Pending purchase orders' }
    ]
  };
}

function formatDocResponse(doc) {
  const reply = `**${doc.doc_type} #${doc.doc_no}** for **${doc.partner_name || 'Partner'}** is currently **${doc.status || 'Active'}**. Dated ${formatDateDisplay(doc.doc_date)} for **${formatCurrency(doc.total)}**.`;

  const table = {
    columns: ['Document Type', 'Document No', 'Partner', 'Date', 'Total', 'Status'],
    rows: [
      {
        'Document Type': doc.doc_type,
        'Document No': doc.doc_no,
        'Partner': doc.partner_name || '—',
        'Date': formatDateDisplay(doc.doc_date),
        'Total': formatCurrency(doc.total),
        'Status': doc.status || 'Active'
      }
    ]
  };

  const options = [
    { label: 'Pending sales orders', value: 'Pending sales orders' },
    { label: 'Total sales this month', value: 'Total sales this month' }
  ];

  return {
    reply,
    intent: 'GET_DOCUMENT_STATUS',
    data: doc,
    table,
    options
  };
}

module.exports = { handle: handleDocumentStatus };
