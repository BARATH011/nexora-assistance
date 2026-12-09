/**
 * Schema Catalog & Keyword Dictionary Builder for Nexora ERP
 * Connects to efs_live_db using read-only metadata queries.
 * Outputs:
 *  - efs-backend/chatbot/generic/catalog.json
 *  - efs-backend/chatbot/generic/keywords.json
 *  - efs-backend/chatbot/generic/overrides.json (if not existing)
 *
 * Usage: npm run chatbot:build-catalog
 */
const fs = require('fs');
const path = require('path');
const sql = require('mssql');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const SENSITIVE_COLUMN_PATTERNS = [
  { pattern: /\b(password|pwd|passphrase|user_pass|admin_pass)\b/i, reason: 'Authentication password or hash' },
  { pattern: /\b(token|jwt|refresh_token|reset_token|device_token|fcm_token|auth_token)\b/i, reason: 'Security or session token' },
  { pattern: /\b(secret|api_key|apikey|private_key|secret_key)\b/i, reason: 'API key or system secret' },
  { pattern: /\b(hash|salt|checksum|pwhash)\b/i, reason: 'Cryptographic hash or salt' },
  { pattern: /\b(otp|pin|verification_code|security_code)\b/i, reason: 'One-time pin or verification code' },
  {
    pattern: /\b(bank_acc|bank_account|bank_account_no)\b/i,
    reason: 'Bank account number'
  },
  {
    pattern: /\b(acc_no|account_no)\b/i,
    reason: 'Bank account number',
    excludeTables: ['chart_accounts', 'gl_account_determination', 'account_type', 'item_level_accounting']
  },
  { pattern: /\b(card_no|card_number|credit_card|debit_card|cvv|cvc)\b/i, reason: 'Credit or debit card details' },
  { pattern: /\b(aadhaar|aadhar|pan|pan_no|ssn|national_id|passport_no|visa_no)\b/i, reason: 'Government identification number' },
  { pattern: /\b(smtp_password|db_password|mail_password)\b/i, reason: 'External service password' }
];

const SENSITIVE_TABLE_PATTERNS = [
  { pattern: /^(users|user|user_device_token|users_device_token|user_tokens|user_sessions|auth_.*|refresh_tokens|oauth_.*|sessions|users_menu_access|users_branch|alert_setup_users)$/i, reason: 'User authentication, permissions, and session credentials' },
  { pattern: /^(revision_logs|document_edit_log|activity_log|audit_.*|error_logs|system_logs|sys_logs|purchase_orders_log|batch_transfer_log)$/i, reason: 'Internal audit and security log table' },
  { pattern: /^(settings|email_settings|system_settings|config|app_config)$/i, reason: 'System configuration with credentials' }
];

const TECHNICAL_TABLE_PATTERNS = [
  { pattern: /^(__efmigrationshistory|migrations|knex_migrations|schema_migrations)$/i, reason: 'Database migration history' },
  { pattern: /^(sysdiagrams|temp_.*|tmp_.*|staging_.*|sync_.*|stockalertlog)$/i, reason: 'System diagrams, alert queues, or temporary/staging data' },
  { pattern: /^(chatbot_.*)$/i, reason: 'Internal chatbot storage table' },
  { pattern: /^(user_menu_sorting_access|user_menu_sorting_order)$/i, reason: 'Internal UI sorting and layout helper' }
];

const MODULE_PERMISSIONS = {
  sales: 'Sales',
  purchase: 'Purchase',
  inventory: 'Inventory',
  stocks: 'Inventory',
  items: 'Inventory',
  warehouses: 'Inventory',
  accounts: 'Accounts',
  finance: 'Accounts',
  payments: 'Accounts',
  reports: 'Reports',
  hr: 'HR',
  employee: 'HR',
  masters: 'Settings',
  settings: 'Settings',
  crm: 'CRM',
  production: 'Production',
  services: 'Services'
};

const ABBREVIATIONS = {
  businesspartners: 'BP',
  sales_orders: 'SO',
  purchase_orders: 'PO',
  sales_invoice: 'SI',
  purchase_invoice: 'PI',
  sales_quotation: 'SQ',
  sales_enquiry: 'SE',
  sales_delivery: 'SD',
  purchase_receipt: 'GRN',
  journal_entry: 'JE',
  chart_accounts: 'COA',
  warehouses: 'WH',
  uom_groups: 'UOM',
  bill_of_materials: 'BOM',
  billmaterials: 'BOM'
};

const CORE_TABLE_CONFIGS = {
  businesspartners: {
    friendlyName: 'Business Partners',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['code', 'name', 'partner_type', 'mobile', 'email', 'credit_limit', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  },
  employee: {
    friendlyName: 'Employees',
    module: 'HR',
    permissionRequired: 'HR',
    defaultDisplayColumns: ['emp_no', 'first_name', 'last_name', 'department_name', 'branch_name', 'mobile_no', 'email_id', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  },
  items: {
    friendlyName: 'Items / Products',
    module: 'Inventory',
    permissionRequired: 'Inventory',
    defaultDisplayColumns: ['item_code', 'name', 'item_group_name', 'unit_price', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  },
  warehouses: {
    friendlyName: 'Warehouses',
    module: 'Inventory',
    permissionRequired: 'Inventory',
    defaultDisplayColumns: ['warehouse_code', 'warehouse_name', 'branch_name', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  },
  branch_details: {
    friendlyName: 'Company Branches',
    module: 'Settings',
    permissionRequired: 'Settings',
    defaultDisplayColumns: ['code', 'name', 'city', 'telephone', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  },
  sales_orders: {
    friendlyName: 'Sales Orders',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['order_no', 'customer_name', 'order_date', 'due_date', 'total', 'status'],
    defaultSort: 'order_date DESC',
    defaultFilter: "status <> 'Cancelled'"
  },
  sales_orders_items: {
    friendlyName: 'Sales Order Lines',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['sales_order_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  sales_invoice: {
    friendlyName: 'Sales Invoices',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['invoice_no', 'customer_name', 'invoice_date', 'total', 'balance_amount', 'status'],
    defaultSort: 'invoice_date DESC',
    defaultFilter: "status <> 'Cancelled'"
  },
  sales_invoice_items: {
    friendlyName: 'Sales Invoice Lines',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['sales_invoice_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  sales_quotation: {
    friendlyName: 'Sales Quotations',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['quotation_no', 'customer_name', 'quotation_date', 'total', 'status'],
    defaultSort: 'quotation_date DESC',
    defaultFilter: "status <> 'Cancelled'"
  },
  sales_quotation_items: {
    friendlyName: 'Sales Quotation Lines',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['sales_quotation_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  sales_enquiry: {
    friendlyName: 'Sales Enquiries',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['enquiry_no', 'customer_name', 'enquiry_date', 'total', 'status'],
    defaultSort: 'enquiry_date DESC',
    defaultFilter: "status <> 'Cancelled'"
  },
  sales_enquiry_items: {
    friendlyName: 'Sales Enquiry Lines',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['sales_enquiry_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  sales_delivery: {
    friendlyName: 'Sales Delivery Notes',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['delivery_no', 'customer_name', 'delivery_date', 'total', 'status'],
    defaultSort: 'delivery_date DESC'
  },
  sales_delivery_items: {
    friendlyName: 'Sales Delivery Lines',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['sales_delivery_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  sales_credit: {
    friendlyName: 'Sales Credit Memos',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['credit_no', 'customer_name', 'credit_date', 'total', 'status'],
    defaultSort: 'credit_date DESC'
  },
  purchase_orders: {
    friendlyName: 'Purchase Orders',
    module: 'Purchase',
    permissionRequired: 'Purchase',
    defaultDisplayColumns: ['order_no', 'vendor_name', 'order_date', 'due_date', 'total', 'status'],
    defaultSort: 'order_date DESC',
    defaultFilter: "status <> 'Cancelled'"
  },
  purchase_order_items: {
    friendlyName: 'Purchase Order Lines',
    module: 'Purchase',
    permissionRequired: 'Purchase',
    defaultDisplayColumns: ['purchase_order_id', 'item_name', 'quantity', 'unit_price', 'total'],
    defaultSort: 'id DESC'
  },
  purchase_receipt: {
    friendlyName: 'Purchase Receipts (GRN)',
    module: 'Purchase',
    permissionRequired: 'Purchase',
    defaultDisplayColumns: ['receipt_no', 'vendor_name', 'receipt_date', 'total', 'status'],
    defaultSort: 'receipt_date DESC'
  },
  purchase_invoice: {
    friendlyName: 'Purchase Invoices',
    module: 'Purchase',
    permissionRequired: 'Purchase',
    defaultDisplayColumns: ['invoice_no', 'vendor_name', 'invoice_date', 'total', 'status'],
    defaultSort: 'invoice_date DESC'
  },
  incoming_payments: {
    friendlyName: 'Customer Incoming Receipts',
    module: 'Accounts',
    permissionRequired: 'Accounts',
    defaultDisplayColumns: ['incoming_no', 'customer_name', 'document_date', 'payment_amount', 'total_amount', 'open_balance'],
    defaultSort: 'document_date DESC'
  },
  outgoing_payments: {
    friendlyName: 'Vendor Outgoing Payments',
    module: 'Accounts',
    permissionRequired: 'Accounts',
    defaultDisplayColumns: ['outgoing_no', 'vendor_name', 'document_date', 'payment_amount', 'total_amount', 'open_balance'],
    defaultSort: 'document_date DESC'
  },
  journal_entry: {
    friendlyName: 'Journal Entries',
    module: 'Accounts',
    permissionRequired: 'Accounts',
    defaultDisplayColumns: ['trans_no', 'trans_type', 'trans_date', 'posting_date', 'narration', 'total_debit', 'total_credit'],
    defaultSort: 'trans_date DESC'
  },
  journal_entry_accounting: {
    friendlyName: 'General Ledger Accounts Lines',
    module: 'Accounts',
    permissionRequired: 'Accounts',
    defaultDisplayColumns: ['journal_entry_id', 'gl_account_id', 'debit', 'credit', 'posting_date'],
    defaultSort: 'posting_date DESC'
  },
  chart_accounts: {
    friendlyName: 'Chart of Accounts',
    module: 'Accounts',
    permissionRequired: 'Accounts',
    defaultDisplayColumns: ['account_no', 'account_name', 'level', 'is_active'],
    defaultSort: 'account_no ASC',
    defaultFilter: 'is_active = 1'
  },
  stocks: {
    friendlyName: 'Stock Movements Ledger',
    module: 'Inventory',
    permissionRequired: 'Inventory',
    defaultDisplayColumns: ['item_name', 'warehouse_name', 'document_no', 'document_type', 'posting_date', 'in_qty', 'out_qty', 'stock_total'],
    defaultSort: 'posting_date DESC'
  },
  employee_targets: {
    friendlyName: 'Sales Employee Targets',
    module: 'Sales',
    permissionRequired: 'Sales',
    defaultDisplayColumns: ['employee_name', 'financial_year', 'annual_target', 'monthly_target', 'is_active'],
    defaultSort: 'id DESC',
    defaultFilter: 'is_active = 1'
  }
};

function splitName(name) {
  if (!name) return [];
  const parts = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_ -]+/g, ' ')
    .toLowerCase()
    .trim()
    .split(/\s+/);
  return Array.from(new Set(parts.filter(Boolean)));
}

function pluralize(word) {
  if (!word) return '';
  if (word.endsWith('s') || word.endsWith('x') || word.endsWith('ch') || word.endsWith('sh')) {
    return word + 'es';
  }
  if (word.endsWith('y') && !/[aeiou]y$/i.test(word)) {
    return word.slice(0, -1) + 'ies';
  }
  return word + 's';
}

function singularize(word) {
  if (!word) return '';
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('es') && (word.endsWith('sses') || word.endsWith('shes') || word.endsWith('ches') || word.endsWith('xes'))) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

async function run() {
  console.log('====================================================');
  console.log('🚀 NEXORA CHATBOT: BUILDING SCHEMA CATALOG & KEYWORDS');
  console.log('====================================================');

  const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: 'efs_live_db',
    port: 1433,
    options: {
      encrypt: true,
      trustServerCertificate: true
    },
    connectionTimeout: 30000,
    requestTimeout: 120000
  };

  const pool = await sql.connect(config);
  console.log('✅ Connected to database: efs_live_db');

  // 1. Fetch Base Tables & Views
  const tableRes = await pool.request().query(`
    SELECT TABLE_NAME, TABLE_TYPE, TABLE_SCHEMA
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = 'dbo'
    ORDER BY TABLE_NAME;
  `);

  // 2. Fetch Columns
  const colRes = await pool.request().query(`
    SELECT TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, IS_NULLABLE,
           CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'dbo'
    ORDER BY TABLE_NAME, ORDINAL_POSITION;
  `);

  // 3. Fetch Primary Keys
  const pkRes = await pool.request().query(`
    SELECT tc.TABLE_NAME, kcu.COLUMN_NAME
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
    JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
      ON tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
      AND tc.TABLE_SCHEMA = kcu.TABLE_SCHEMA
    WHERE tc.CONSTRAINT_TYPE = 'PRIMARY KEY' AND tc.TABLE_SCHEMA = 'dbo';
  `);

  // 4. Fetch Foreign Keys
  const fkRes = await pool.request().query(`
    SELECT
      fk.name AS fk_name,
      tp.name AS table_name,
      cp.name AS column_name,
      tr.name AS referenced_table,
      cr.name AS referenced_column
    FROM sys.foreign_keys fk
    JOIN sys.foreign_key_columns fkc ON fk.object_id = fkc.constraint_object_id
    JOIN sys.tables tp ON fkc.parent_object_id = tp.object_id
    JOIN sys.columns cp ON fkc.parent_object_id = cp.object_id AND fkc.parent_column_id = cp.column_id
    JOIN sys.tables tr ON fkc.referenced_object_id = tr.object_id
    JOIN sys.columns cr ON fkc.referenced_object_id = cr.object_id AND fkc.referenced_column_id = cr.column_id;
  `);

  // 5. Fetch Indexes
  const idxRes = await pool.request().query(`
    SELECT
      t.name AS table_name,
      i.name AS index_name,
      i.type_desc,
      i.is_unique,
      i.is_primary_key,
      c.name AS column_name,
      ic.key_ordinal
    FROM sys.indexes i
    JOIN sys.tables t ON i.object_id = t.object_id
    JOIN sys.index_columns ic ON i.object_id = ic.object_id AND i.index_id = ic.index_id
    JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
    WHERE t.is_ms_shipped = 0
    ORDER BY t.name, i.name, ic.key_ordinal;
  `);

  // 6. Fetch Row Counts
  const rowsRes = await pool.request().query(`
    SELECT t.name AS table_name, SUM(p.rows) AS row_count
    FROM sys.tables t
    JOIN sys.partitions p ON t.object_id = p.object_id AND p.index_id IN (0, 1)
    WHERE t.is_ms_shipped = 0
    GROUP BY t.name;
  `);

  // 7. Fetch Menu Settings
  const menuRes = await pool.request().query(`
    SELECT id, name, current_name, url, parent_id, is_active
    FROM menu_settings;
  `);

  await pool.close();
  console.log('✅ Metadata fetched successfully from database.');

  // Group metadata
  const rowCountMap = {};
  for (const r of rowsRes.recordset) {
    rowCountMap[r.table_name] = parseInt(r.row_count, 10) || 0;
  }

  const pkMap = {};
  for (const pk of pkRes.recordset) {
    if (!pkMap[pk.TABLE_NAME]) pkMap[pk.TABLE_NAME] = [];
    pkMap[pk.TABLE_NAME].push(pk.COLUMN_NAME);
  }

  const fkMap = {};
  for (const fk of fkRes.recordset) {
    if (!fkMap[fk.table_name]) fkMap[fk.table_name] = [];
    fkMap[fk.table_name].push({
      fkName: fk.fk_name,
      column: fk.column_name,
      referencedTable: fk.referenced_table,
      referencedColumn: fk.referenced_column
    });
  }

  const indexMap = {};
  for (const idx of idxRes.recordset) {
    if (!indexMap[idx.table_name]) indexMap[idx.table_name] = {};
    if (!indexMap[idx.table_name][idx.index_name]) {
      indexMap[idx.table_name][idx.index_name] = {
        name: idx.index_name,
        type: idx.type_desc,
        isUnique: idx.is_unique,
        isPrimaryKey: idx.is_primary_key,
        columns: []
      };
    }
    indexMap[idx.table_name][idx.index_name].columns.push(idx.column_name);
  }

  const colMap = {};
  for (const col of colRes.recordset) {
    if (!colMap[col.TABLE_NAME]) colMap[col.TABLE_NAME] = [];
    colMap[col.TABLE_NAME].push({
      name: col.COLUMN_NAME,
      dataType: col.DATA_TYPE,
      isNullable: col.IS_NULLABLE === 'YES',
      maxLength: col.CHARACTER_MAXIMUM_LENGTH,
      precision: col.NUMERIC_PRECISION,
      scale: col.NUMERIC_SCALE
    });
  }

  // Menus map: match URLs and names to tables
  const menuMap = {};
  for (const m of menuRes.recordset) {
    const raw = (m.current_name || m.name || '').trim();
    const url = (m.url || '').trim();
    if (raw) {
      menuMap[raw.toLowerCase()] = { name: raw, url };
      if (url) {
        const urlPart = url.split('/').pop().toLowerCase().replace(/-/g, '_');
        menuMap[urlPart] = { name: raw, url };
      }
    }
  }

  // Load existing semantic entities and permissions
  const semanticDir = path.join(__dirname, '..', 'semantic');
  let semanticEntities = {};
  let semanticPermissions = {};
  try {
    semanticEntities = JSON.parse(fs.readFileSync(path.join(semanticDir, 'entities.json'), 'utf8'));
  } catch (e) {}
  try {
    semanticPermissions = JSON.parse(fs.readFileSync(path.join(semanticDir, 'permissions.json'), 'utf8'));
  } catch (e) {}

  // Load user overrides if present
  const overridesPath = path.join(__dirname, 'overrides.json');
  let overrides = { tables: {}, hidden_tables: {}, columns: {} };
  if (fs.existsSync(overridesPath)) {
    try {
      overrides = JSON.parse(fs.readFileSync(overridesPath, 'utf8'));
    } catch (e) {}
  } else {
    // Create initial template for overrides.json
    fs.writeFileSync(overridesPath, JSON.stringify(overrides, null, 2), 'utf8');
  }

  const catalog = {
    generatedAt: new Date().toISOString(),
    database: 'efs_live_db',
    summary: {
      totalTables: 0,
      baseTables: 0,
      views: 0,
      businessTables: 0,
      technicalTables: 0,
      sensitiveTables: 0,
      hiddenTablesCount: 0
    },
    tables: {},
    hidden_tables: [],
    hidden_columns: []
  };

  for (const t of tableRes.recordset) {
    const tableName = t.TABLE_NAME;
    const isView = t.TABLE_TYPE === 'VIEW';
    const columns = colMap[tableName] || [];
    const pks = pkMap[tableName] || [];
    const fks = fkMap[tableName] || [];
    const indexes = Object.values(indexMap[tableName] || {});
    const approxRows = rowCountMap[tableName] !== undefined ? rowCountMap[tableName] : 0;

    // Detect column categories
    const dateColumns = [];
    const codeColumns = [];
    const nameColumns = [];
    const amountColumns = [];
    let softDeleteCol = null;
    let softDeleteConvention = null;

    const tableHiddenColumns = [];

    for (const c of columns) {
      const cName = c.name;
      const lowerCol = cName.toLowerCase();
      const dt = c.dataType.toLowerCase();

      // Check column sensitivity
      for (const sp of SENSITIVE_COLUMN_PATTERNS) {
        if (sp.excludeTables && sp.excludeTables.includes(tableName.toLowerCase())) {
          continue;
        }
        if (sp.pattern.test(lowerCol)) {
          tableHiddenColumns.push({
            table: tableName,
            column: cName,
            reason: sp.reason
          });
          break;
        }
      }

      // Date columns
      if (['date', 'datetime', 'datetime2', 'smalldatetime', 'timestamp'].includes(dt) || /(date|_at|trans_date|posting_date|doc_date|order_date)/i.test(lowerCol)) {
        dateColumns.push(cName);
      }

      // Code columns
      if (/(^code$|_code$|_no$|^emp_no$|^item_no$|^order_no$|^doc_no$|^inv_no$|^trans_no$)/i.test(lowerCol) && !/(zip_code|hsn_code|country_code|state_code)/i.test(lowerCol)) {
        codeColumns.push(cName);
      }

      // Name columns
      if (/(^name$|_name$|^first_name$|^title$|^description$|^narration$)/i.test(lowerCol)) {
        nameColumns.push(cName);
      }

      // Amount columns
      if (['money', 'smallmoney', 'decimal', 'numeric', 'float'].includes(dt) || /(total|amount|balance|debit|credit|price|rate|cost|salary|target)/i.test(lowerCol)) {
        amountColumns.push(cName);
      }

      // Soft delete / active column convention detection
      if (!softDeleteCol) {
        if (lowerCol === 'is_deleted') {
          softDeleteCol = cName;
          softDeleteConvention = `${cName} = 0`;
        } else if (lowerCol === 'is_active') {
          softDeleteCol = cName;
          softDeleteConvention = `${cName} = 1`;
        } else if (lowerCol === 'status' && !/(order|invoice|quotation|enquiry)/i.test(tableName)) {
          softDeleteCol = cName;
          softDeleteConvention = `${cName} = 'Active'`;
        } else if (lowerCol === 'status' && /(order|invoice|quotation|enquiry)/i.test(tableName)) {
          softDeleteCol = cName;
          softDeleteConvention = `${cName} <> 'Cancelled'`;
        }
      }
    }

    // Classification
    let classification = 'business';
    let hideReason = null;

    // Check table-level sensitivity
    for (const stp of SENSITIVE_TABLE_PATTERNS) {
      if (stp.pattern.test(tableName)) {
        classification = 'sensitive';
        hideReason = stp.reason;
        break;
      }
    }

    // Check if table contains sensitive columns that make entire table sensitive
    if (classification !== 'sensitive') {
      const hasPasswordOrSecret = tableHiddenColumns.some(hc => /password|secret|jwt|token|pin|otp/i.test(hc.reason));
      if (hasPasswordOrSecret && (tableName.includes('user') || tableName.includes('auth') || tableName.includes('login') || tableName.includes('setting'))) {
        classification = 'sensitive';
        hideReason = 'Contains credentials and system secrets';
      }
    }

    // Check technical table
    if (classification === 'business') {
      for (const ttp of TECHNICAL_TABLE_PATTERNS) {
        if (ttp.pattern.test(tableName)) {
          classification = 'technical';
          hideReason = ttp.reason;
          break;
        }
      }
    }

    // Check overrides
    if (overrides.hidden_tables && overrides.hidden_tables[tableName] !== undefined) {
      if (overrides.hidden_tables[tableName] === false) {
        classification = 'business';
        hideReason = null;
      } else {
        classification = 'technical';
        hideReason = overrides.hidden_tables[tableName].reason || 'Manually marked hidden in overrides.json';
      }
    }

    const isHidden = classification !== 'business';
    if (isHidden) {
      catalog.hidden_tables.push({
        table: tableName,
        classification,
        reason: hideReason || `Classified as ${classification}`
      });
    }

    // Append table hidden columns
    for (const hc of tableHiddenColumns) {
      catalog.hidden_columns.push(hc);
    }

    // UI & Friendly Name mapping
    let friendlyName = tableName
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());

    const lowerTName = tableName.toLowerCase();
    if (menuMap[lowerTName]) {
      friendlyName = menuMap[lowerTName].name;
    } else if (semanticEntities[lowerTName]?.description) {
      friendlyName = semanticEntities[lowerTName].description;
    }

    // Determine Module & Permission
    let permission = 'Settings';
    if (/sales|enquiry|quotation|customer|delivery|creditmemo/i.test(tableName)) permission = 'Sales';
    else if (/purchase|vendor|supplier|receipt|indent/i.test(tableName)) permission = 'Purchase';
    else if (/item|stock|inventory|warehouse|uom|material/i.test(tableName)) permission = 'Inventory';
    else if (/journal|account|ledger|payment|contra|bank|financial/i.test(tableName)) permission = 'Accounts';
    else if (/report/i.test(tableName)) permission = 'Reports';
    else if (/employee|hr|leave|payroll|attendance|shift/i.test(tableName)) permission = 'HR';
    else if (/production|job|machine|maintenance|bom|work/i.test(tableName)) permission = 'Production';
    else if (/service|install|amc/i.test(tableName)) permission = 'Services';
    else if (/crm|activity/i.test(tableName)) permission = 'CRM';

    // Default display columns (3 to 8 columns)
    const displayCols = [];
    const nonSensitiveCols = columns.filter(c => !tableHiddenColumns.some(hc => hc.column === c.name));

    // Priority 1: Primary code / doc number
    const primaryCode = codeColumns[0] || (pks.length > 0 ? pks[0] : null);
    if (primaryCode && !displayCols.includes(primaryCode)) displayCols.push(primaryCode);

    // Priority 2: Primary Name / Title
    const primaryName = nameColumns[0];
    if (primaryName && !displayCols.includes(primaryName)) displayCols.push(primaryName);

    // Priority 3: Foreign Key lookups (resolve ID to name)
    for (const fk of fks) {
      if (displayCols.length >= 6) break;
      const refT = fk.referencedTable;
      let virtualCol = null;
      if (refT === 'businesspartners') virtualCol = fk.column.includes('vendor') ? 'vendor_name' : 'customer_name';
      else if (refT === 'items') virtualCol = 'item_name';
      else if (refT === 'employee') virtualCol = 'employee_name';
      else if (refT === 'branch_details') virtualCol = 'branch_name';
      else if (refT === 'warehouses') virtualCol = 'warehouse_name';
      else if (refT === 'department') virtualCol = 'department_name';
      if (virtualCol && !displayCols.includes(virtualCol)) {
        displayCols.push(virtualCol);
      }
    }

    // Priority 4: Date column
    const primaryDate = dateColumns.find(d => !/updated_at/i.test(d)) || dateColumns[0];
    if (primaryDate && !displayCols.includes(primaryDate)) displayCols.push(primaryDate);

    // Priority 5: Amount column
    const primaryAmount = amountColumns.find(a => /total|amount|price/i.test(a)) || amountColumns[0];
    if (primaryAmount && !displayCols.includes(primaryAmount)) displayCols.push(primaryAmount);

    // Priority 6: Status / Active
    if (softDeleteCol && !displayCols.includes(softDeleteCol) && displayCols.length < 7) {
      displayCols.push(softDeleteCol);
    }

    // Fill up to at least 3 columns if sparse
    for (const c of nonSensitiveCols) {
      if (displayCols.length >= 5) break;
      if (!displayCols.includes(c.name)) displayCols.push(c.name);
    }

    // Default Sort
    let defaultSort = 'id DESC';
    if (primaryDate) defaultSort = `${primaryDate} DESC`;
    else if (primaryCode) defaultSort = `${primaryCode} DESC`;

    // Compile table catalog entry
    catalog.tables[tableName] = {
      tableName,
      isView,
      approxRows,
      classification,
      friendlyName,
      module: permission,
      permissionRequired: permission,
      primaryKey: pks,
      foreignKeys: fks,
      indexes: indexes.map(i => ({ name: i.name, isUnique: i.isUnique, columns: i.columns })),
      columns: columns.map(c => ({
        name: c.name,
        dataType: c.dataType,
        isNullable: c.isNullable,
        maxLength: c.maxLength,
        precision: c.precision,
        scale: c.scale
      })),
      dateColumns,
      codeColumns,
      nameColumns,
      amountColumns,
      softDeleteColumn: softDeleteCol,
      defaultFilter: softDeleteConvention,
      defaultSort,
      defaultDisplayColumns: displayCols
    };

    // Apply core table configs
    if (CORE_TABLE_CONFIGS[tableName]) {
      Object.assign(catalog.tables[tableName], CORE_TABLE_CONFIGS[tableName]);
    }

    // Apply any table overrides from overrides.json
    if (overrides.tables && overrides.tables[tableName]) {
      Object.assign(catalog.tables[tableName], overrides.tables[tableName]);
    }
  }

  // Update summary counts
  const allTableEntries = Object.values(catalog.tables);
  catalog.summary.totalTables = allTableEntries.length;
  catalog.summary.views = allTableEntries.filter(t => t.isView).length;
  catalog.summary.baseTables = catalog.summary.totalTables - catalog.summary.views;
  catalog.summary.businessTables = allTableEntries.filter(t => t.classification === 'business').length;
  catalog.summary.technicalTables = allTableEntries.filter(t => t.classification === 'technical').length;
  catalog.summary.sensitiveTables = allTableEntries.filter(t => t.classification === 'sensitive').length;
  catalog.summary.hiddenTablesCount = catalog.hidden_tables.length;

  // ----------------------------------------------------
  // BUILD KEYWORD DICTIONARY (keywords.json)
  // ----------------------------------------------------
  const keywords = {
    generatedAt: new Date().toISOString(),
    tables: {},
    columns: {
      mobile: ['mobile', 'phone', 'contact number', 'cell', 'telephone', 'mobile_no', 'phone_no'],
      code: ['code', 'number', 'no', 'emp_no', 'item_code', 'order_no', 'invoice_no', 'doc_no'],
      name: ['name', 'title', 'description', 'first_name', 'full_name', 'business_name'],
      branch: ['branch', 'showroom', 'location', 'office', 'outlet', 'branch_name'],
      status: ['status', 'state', 'condition', 'active', 'is_active'],
      date: ['date', 'created date', 'order date', 'invoice date', 'doc date', 'posting date', 'created_at'],
      amount: ['amount', 'total', 'value', 'price', 'balance', 'grand total', 'net amount', 'total_amount'],
      email: ['email', 'mail', 'email id', 'email_id', 'contact_email'],
      city: ['city', 'town', 'district', 'area', 'location']
    },
    verbs: {
      list: ['list', 'show', 'display', 'give', 'get', 'fetch', 'find', 'view', 'print', 'tell me', 'what are', 'see', 'check', 'lookup', 'search'],
      count: ['count', 'how many', 'number of', 'total count', 'count of', 'quantity of'],
      aggregate: ['sum', 'total', 'average', 'avg', 'maximum', 'max', 'minimum', 'min', 'highest', 'lowest', 'peak']
    },
    numbers: {
      digitsPattern: '\\b\\d+\\b',
      words: {
        'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
        'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90, 'hundred': 100
      },
      ranking: ['top', 'first', 'latest', 'recent', 'newest', 'last', 'oldest', 'bottom', 'next N', 'next page']
    },
    filterWords: {
      prepositions: ['where', 'with', 'of', 'for', 'in', 'from', 'by', 'named', 'called'],
      patterns: ['starting with', 'ending with', 'containing', 'like', 'equals', 'equal to'],
      comparisons: ['above', 'below', 'greater than', 'less than', 'more than', 'at least', 'between ... and'],
      status: ['open', 'closed', 'pending', 'cancelled', 'active', 'inactive', 'approved', 'rejected']
    },
    nonSelectWords: [
      'insert', 'add', 'create', 'new', 'update', 'change', 'edit', 'modify', 'set',
      'delete', 'remove', 'drop', 'truncate', 'alter', 'merge', 'exec', 'execute', 'run',
      'approve', 'cancel', 'close', 'post', 'reopen', 'rename', 'grant', 'revoke',
      'backup', 'restore', 'import', 'upload'
    ]
  };

  // Populate table keywords for business tables
  for (const t of allTableEntries) {
    if (t.classification !== 'business') continue;
    const tName = t.tableName;
    const splitArr = splitName(tName);
    const sing = singularize(splitArr.join(' '));
    const plur = pluralize(sing);

    const synonyms = new Set([
      tName.toLowerCase(),
      tName.replace(/_/g, ' ').toLowerCase(),
      t.friendlyName.toLowerCase(),
      sing,
      plur
    ]);

    if (ABBREVIATIONS[tName]) {
      synonyms.add(ABBREVIATIONS[tName].toLowerCase());
    }

    keywords.tables[tName] = {
      canonicalName: tName,
      friendlyName: t.friendlyName,
      singular: sing,
      plural: plur,
      splitNames: splitArr,
      abbreviations: ABBREVIATIONS[tName] ? [ABBREVIATIONS[tName]] : [],
      synonyms: Array.from(synonyms)
    };
  }

  // Add specific mappings required: Business partners, Customer, Vendor
  if (keywords.tables['businesspartners']) {
    keywords.tables['businesspartners'].synonyms = Array.from(new Set([
      ...keywords.tables['businesspartners'].synonyms,
      'business partners', 'business partner', 'bp', 'partner', 'partners', 'party', 'parties'
    ]));
  }

  // Virtual filtered entity definitions for Customer & Vendor mapping to businesspartners
  keywords.tables['businesspartners_customer'] = {
    canonicalName: 'businesspartners',
    virtualEntity: 'customer',
    friendlyName: 'Customer',
    singular: 'customer',
    plural: 'customers',
    filter: "partner_type = 'Customer'",
    typeColumn: 'partner_type',
    typeValue: 'Customer',
    synonyms: ['customer', 'customers', 'client', 'clients', 'buyer', 'buyers', 'debtor', 'debtors']
  };

  keywords.tables['businesspartners_supplier'] = {
    canonicalName: 'businesspartners',
    virtualEntity: 'vendor',
    friendlyName: 'Vendor / Supplier',
    singular: 'vendor',
    plural: 'vendors',
    filter: "partner_type = 'Supplier'",
    typeColumn: 'partner_type',
    typeValue: 'Supplier',
    synonyms: ['vendor', 'vendors', 'supplier', 'suppliers', 'creditor', 'creditors', 'seller', 'sellers', 'provider', 'providers']
  };

  // Write catalog.json & keywords.json
  const genericDir = path.join(__dirname);
  fs.writeFileSync(path.join(genericDir, 'catalog.json'), JSON.stringify(catalog, null, 2), 'utf8');
  fs.writeFileSync(path.join(genericDir, 'keywords.json'), JSON.stringify(keywords, null, 2), 'utf8');

  console.log('----------------------------------------------------');
  console.log('📊 CATALOG BUILD SUMMARY:');
  console.log('Total Tables in Schema:   ', catalog.summary.totalTables);
  console.log(' - Base Tables:           ', catalog.summary.baseTables);
  console.log(' - Views:                 ', catalog.summary.views);
  console.log(' - Business Tables:       ', catalog.summary.businessTables);
  console.log(' - Technical Tables:      ', catalog.summary.technicalTables);
  console.log(' - Sensitive Tables:      ', catalog.summary.sensitiveTables);
  console.log(' - Hidden Tables Total:   ', catalog.summary.hiddenTablesCount);
  console.log(' - Hidden Columns Total:  ', catalog.hidden_columns.length);
  console.log('📁 Wrote catalog.json, keywords.json, overrides.json');
  console.log('====================================================');
}

run().catch(err => {
  console.error('❌ BuildCatalog Error:', err);
  process.exit(1);
});
