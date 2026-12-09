/**
 * Nexora Enterprise Insights Controller
 * Provides live ERP overview cards and drill-down KPIs linked to Nexora Assistance chatbot prompts.
 */
const sql = require('mssql');
const getConnection = require('../server');
const { getCanonicalTenant } = require('../config/tenantConfig');
const nexoraConnections = require('./nexoraConnections.controller');

async function resolvePool(req) {
  const rawTenant = req.tenant || req.dbName || req.user?.tenant || req.user?.database;
  const dbName = rawTenant ? getCanonicalTenant(rawTenant) : null;
  if (!dbName) return null;
  const verifiedReq = {
    ...req,
    tenant: dbName,
    dbName,
    headers: {
      ...(req.headers || {}),
      'x-database': dbName
    }
  };
  const primaryPool = req.pool || req.db || await getConnection(verifiedReq);
  const connectionId = req.headers?.['x-chatbot-connection-id'] || req.query?.connectionId || null;
  return connectionId ? await nexoraConnections.getTargetPool(primaryPool, connectionId) : primaryPool;
}

async function safeScalar(pool, queryText, branchId) {
  try {
    const request = pool.request();
    if (branchId && branchId !== 'all') {
      request.input('branchId', sql.Int, Number(branchId));
    }
    const res = await request.query(queryText);
    const row = res?.recordset?.[0];
    if (!row) return 0;
    const firstKey = Object.keys(row)[0];
    return Number(row[firstKey]) || 0;
  } catch (_err) {
    return 0;
  }
}

function buildBranchFilter(branchId, alias = '') {
  if (!branchId || branchId === 'all') return '';
  const prefix = alias ? `${alias}.` : '';
  return ` AND ${prefix}branch_id = @branchId`;
}

function formatInr(val) {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

exports.getOverview = async (req, res) => {
  try {
    const pool = await resolvePool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    const branchId = req.query.branchId && req.query.branchId !== 'all' ? String(Number(req.query.branchId)) : 'all';
    const bf = buildBranchFilter(branchId);

    let branches = [];
    try {
      const bRes = await pool.request().query(`SELECT id, name FROM branch_details WHERE ISNULL(is_active, 1) = 1 ORDER BY name ASC`);
      branches = bRes.recordset || [];
    } catch (_e) {
      branches = [];
    }

    const [
      salesOrdersCount,
      salesInvoicesTotal,
      purchaseOrdersCount,
      purchaseInvoicesTotal,
      activeItemsCount,
      partnersCount
    ] = await Promise.all([
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM sales_order WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ar_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM purchase_order WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ap_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM items WHERE ISNULL(is_active, 1) = 1`, branchId),
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM businesspartners WHERE ISNULL(is_active, 1) = 1`, branchId)
    ]);

    const groups = [
      {
        id: 'executive',
        title: 'Executive Dashboard',
        description: 'Executive Dashboard analytics & insights',
        badge: 'EXECUTIVE',
        dashboardCountLabel: '1 dashboard',
        accent: 'indigo',
        icon: 'feather icon-box',
        highlightMetric: formatInr(salesInvoicesTotal),
        highlightLabel: 'Total Sales Revenue'
      },
      {
        id: 'sales',
        title: 'Sales Dashboards',
        description: 'Sales Dashboards analytics & insights',
        badge: 'SYSTEM',
        dashboardCountLabel: '5 dashboards',
        accent: 'blue',
        icon: 'feather icon-shopping-cart',
        highlightMetric: String(salesOrdersCount),
        highlightLabel: 'Sales Orders'
      },
      {
        id: 'purchase',
        title: 'Purchase Dashboards',
        description: 'Purchase Dashboards analytics & insights',
        badge: 'SYSTEM',
        dashboardCountLabel: '5 dashboards',
        accent: 'cyan',
        icon: 'feather icon-bar-chart-2',
        highlightMetric: String(purchaseOrdersCount),
        highlightLabel: 'Purchase Orders'
      },
      {
        id: 'inventory',
        title: 'Inventory Dashboards',
        description: 'Inventory Dashboards analytics & insights',
        badge: 'SYSTEM',
        dashboardCountLabel: '4 dashboards',
        accent: 'violet',
        icon: 'feather icon-layers',
        highlightMetric: String(activeItemsCount),
        highlightLabel: 'Active Items'
      },
      {
        id: 'finance',
        title: 'Finance Dashboards',
        description: 'Finance Dashboards analytics & insights',
        badge: 'SYSTEM',
        dashboardCountLabel: '4 dashboards',
        accent: 'teal',
        icon: 'feather icon-credit-card',
        highlightMetric: `${partnersCount} Partners`,
        highlightLabel: formatInr(purchaseInvoicesTotal) + ' AP'
      }
    ];

    return res.json({
      success: true,
      branches,
      groups
    });
  } catch (err) {
    console.error('[Nexora Insights] Overview error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to load Enterprise Insights' });
  }
};

exports.getGroupDetails = async (req, res) => {
  try {
    const pool = await resolvePool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    const groupId = String(req.params.groupId || 'executive').toLowerCase();
    const branchId = req.query.branchId && req.query.branchId !== 'all' ? String(Number(req.query.branchId)) : 'all';
    const bf = buildBranchFilter(branchId);

    if (groupId === 'sales') {
      const [enquiries, quotations, orders, invoicesTotal] = await Promise.all([
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM sales_enquiry WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM sales_quotation WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM sales_order WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ar_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId)
      ]);
      return res.json({
        success: true,
        groupId,
        title: 'Sales Dashboards',
        kpis: [
          { label: 'Sales Enquiries', value: String(enquiries) },
          { label: 'Sales Quotations', value: String(quotations) },
          { label: 'Sales Orders', value: String(orders) },
          { label: 'AR Invoice Revenue', value: formatInr(invoicesTotal), highlight: true }
        ],
        chatbotPrompts: [
          'Total sales this month',
          'Pending sales orders',
          'Sales register report',
          'Employee sales report'
        ]
      });
    }

    if (groupId === 'purchase') {
      const [indents, pos, grns, apTotal] = await Promise.all([
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM purchase_indent WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM purchase_order WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM goods_receipt WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ap_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId)
      ]);
      return res.json({
        success: true,
        groupId,
        title: 'Purchase Dashboards',
        kpis: [
          { label: 'Purchase Indents', value: String(indents) },
          { label: 'Purchase Orders', value: String(pos) },
          { label: 'Goods Receipts', value: String(grns) },
          { label: 'AP Invoice Spend', value: formatInr(apTotal), highlight: true }
        ],
        chatbotPrompts: [
          'Pending purchase orders',
          'Purchase register report',
          'Supplier aging report',
          'Top 10 suppliers by outstanding'
        ]
      });
    }

    if (groupId === 'inventory') {
      const [itemsCount, groupsCount] = await Promise.all([
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM items WHERE ISNULL(is_active, 1) = 1`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM itemgroups WHERE ISNULL(is_active, 1) = 1`, branchId)
      ]);
      return res.json({
        success: true,
        groupId,
        title: 'Inventory Dashboards',
        kpis: [
          { label: 'Active Items', value: String(itemsCount), highlight: true },
          { label: 'Item Groups', value: String(groupsCount) }
        ],
        chatbotPrompts: [
          'Closing stock report',
          'Low stock alert report',
          'Stock movement report',
          'Inventory audit report'
        ]
      });
    }

    if (groupId === 'finance') {
      const [arTotal, apTotal, partnersCount] = await Promise.all([
        safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ar_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ap_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
        safeScalar(pool, `SELECT COUNT(*) AS cnt FROM businesspartners WHERE ISNULL(is_active, 1) = 1`, branchId)
      ]);
      return res.json({
        success: true,
        groupId,
        title: 'Finance Dashboards',
        kpis: [
          { label: 'Total AR Billed', value: formatInr(arTotal), highlight: true },
          { label: 'Total AP Billed', value: formatInr(apTotal) },
          { label: 'Business Partners', value: String(partnersCount) }
        ],
        chatbotPrompts: [
          'Top 10 customers by outstanding',
          'Customer aging report',
          'Profit and loss statement',
          'Trial balance report'
        ]
      });
    }

    // Default: executive
    const [salesTotal, purchaseTotal, ordersCount, itemsCount] = await Promise.all([
      safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ar_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COALESCE(SUM(ISNULL(grand_total, 0)), 0) AS total FROM ap_invoice WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM sales_order WHERE ISNULL(is_active, 1) = 1${bf}`, branchId),
      safeScalar(pool, `SELECT COUNT(*) AS cnt FROM items WHERE ISNULL(is_active, 1) = 1`, branchId)
    ]);

    return res.json({
      success: true,
      groupId: 'executive',
      title: 'Executive Dashboard',
      kpis: [
        { label: 'Total Sales Revenue', value: formatInr(salesTotal), highlight: true },
        { label: 'Total Purchase Spend', value: formatInr(purchaseTotal) },
        { label: 'Active Sales Orders', value: String(ordersCount) },
        { label: 'Catalog Items', value: String(itemsCount) }
      ],
      chatbotPrompts: [
        'Total sales this month',
        'Top 10 customers by outstanding',
        'Pending sales orders',
        'Closing stock report'
      ]
    });
  } catch (err) {
    console.error('[Nexora Insights] Group details error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard group details' });
  }
};
