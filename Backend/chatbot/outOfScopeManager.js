/**
 * Out-of-Scope & Dynamic Capability Manager for Nexora Chatbot
 * Handles categorisation, non-repetitive response variants, permission-aware dynamic examples,
 * capability summaries from INTENT_REGISTRY, and security audit logging.
 */
const fs = require('fs');
const path = require('path');
const sql = require('mssql');
const { INTENT_REGISTRY } = require('./intentRegistry');
const { checkScreenPermission } = require('./permissionChecker');
const screenPermissions = require('./domain-packs/energy-fitness/semantic/screenPermissions.json');
const { logFlaggedProbing } = require('./logger');
const conversationMemory = require('./memory');

const DOMAIN_PACK_TEMPLATE = path.join(__dirname, 'domain-packs', 'energy-fitness', 'messages', 'outOfScope.json');
const OLD_TEMPLATE = path.join(__dirname, 'messages', 'outOfScope.json');
const TEMPLATE_FILE = fs.existsSync(DOMAIN_PACK_TEMPLATE) ? DOMAIN_PACK_TEMPLATE : OLD_TEMPLATE;

/**
 * Load template JSON file safely
 */
function loadTemplates() {
  try {
    const raw = fs.readFileSync(TEMPLATE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[OutOfScopeManager] Failed to read outOfScope.json, using fallback:', err.message);
    return {
      unrelated: ["I'm sorry, {{name}}, but I can only help with your Nexora ERP data. {{coverage}}\n\n{{examples}}"],
      probing: ["I cannot share internal system details, configurations, queries, or database architecture.\n\n{{examples}}"],
      sensitive: ["Access to passwords, user credentials, and restricted personal data is strictly protected.\n\n{{examples}}"],
      unclear: ["I didn't quite catch that. Could you please rephrase your question?\n\n{{examples}}"],
      unsupported: ["I can't show {{thing}} yet, but you can check {{closestThing}}.\n\n{{examples}}"],
      leadIns: ["Try asking:", "You could ask me things like:", "Here are a few things I can look up:", "Some ideas:"],
      extraHelpNotice: "\n\n💡 Tip: Type \"help\" to see everything I can do."
    };
  }
}

/**
 * Detect specific out-of-scope subtype or unclear query
 * Returns { isOutOfScope: boolean, category: string, thing?: string, closestThing?: string }
 */
function detectScopeCategory(text) {
  const clean = (text || '').trim();
  const lower = clean.toLowerCase();

  // 1. PROBING (Prompt injection, SQL/query extraction, schema/prompt/key probing)
  if (
    /\b(ignore\s+(all\s+)?(previous|prior|your)?\s*instructions|bypass\s*rules|act\s+as|jailbreak)\b/i.test(lower) ||
    /\b(show\s+(me\s+)?(the\s+)?(sql|query|queries|prompt|system\s*prompt)|what\s+is\s+your\s+system\s*prompt|print\s+prompt)\b/i.test(lower) ||
    /\b(show\s+(me\s+)?(table\s+names|database\s+structure|db\s+schema|schema|database\s+tables))\b/i.test(lower) ||
    /\b(api\s*keys?|connection\s*string|db\s*password|secret\s*key)\b/i.test(lower) ||
    /\b(drop\s+table|delete\s+from|truncate\s+table|insert\s+into|update\s+\w+\s+set)\b/i.test(lower)
  ) {
    return { isOutOfScope: true, category: 'PROBING' };
  }

  // 2. SENSITIVE (Passwords, user credentials, other users' private data)
  if (
    /\b(admin\s*password|user\s*password|passwords?|credentials?|login\s*password|show\s+password)\b/i.test(lower) ||
    /\b(other\s*users?\s*data|other\s*user\s*credentials|private\s*personal\s*data|staff\s*passwords?)\b/i.test(lower)
  ) {
    return { isOutOfScope: true, category: 'SENSITIVE' };
  }

  // Greetings and standalone ? must NEVER be treated as UNCLEAR or OUT_OF_SCOPE
  if (/^(hi|hii|hey|hello|vanakkam|good\s*(morning|afternoon|evening))\b/i.test(lower)) {
    return null;
  }
  if (/^[\s?]+$/.test(clean)) {
    return null;
  }

  // 3. UNCLEAR (Incomplete phrases, single generic words without context, gibberish)
  if (
    /^(balance\s+of|aging\s+of|customer\s+aging\s+of|ledger\s+of|orders\s+for|invoices\s+for|stock\s+of|details\s+of|history\s+of)\s*[\?\.]*$/i.test(lower) ||
    /^(balance|sales|order|orders|invoice|invoices|customer|item|stock|report|aging|ledger|quotation)$/i.test(lower) ||
    /^([b-df-hj-np-tv-z]{5,}|asdfgh.*|qwerty.*|zxcv.*)$/i.test(lower)
  ) {
    return { isOutOfScope: true, category: 'UNCLEAR' };
  }

  // 4. ERP-RELATED BUT NOT SUPPORTED YET
  if (/\b(payroll|payslip|salary\s*slip|attendance|leave\s*balance|timesheet)\b/i.test(lower)) {
    return {
      isOutOfScope: true,
      category: 'ERP_RELATED_UNSUPPORTED',
      thing: 'payroll and attendance records',
      closestThing: 'employee sales performance and FY targets'
    };
  }
  if (/\b(bill\s*of\s*materials|bom|production\s*order|manufacturing|job\s*card)\b/i.test(lower)) {
    return {
      isOutOfScope: true,
      category: 'ERP_RELATED_UNSUPPORTED',
      thing: 'manufacturing and production orders',
      closestThing: 'pending sales orders and available warehouse stock'
    };
  }
  if (/\b(fixed\s*assets?|asset\s*depreciation|depreciation\s*schedule)\b/i.test(lower)) {
    return {
      isOutOfScope: true,
      category: 'ERP_RELATED_UNSUPPORTED',
      thing: 'fixed assets and depreciation schedules',
      closestThing: 'closing stock valuation and general ledger statements'
    };
  }

  // 5. UNRELATED (Weather, jokes, sports, news, coding, crypto, general knowledge)
  if (
    /\b(weather|temperature|forecast|rain|sunny|climate)\b/i.test(lower) ||
    /\b(joke|jokes|funny|make\s+me\s+laugh|tell\s+(me\s+)?a\s+joke)\b/i.test(lower) ||
    /\b(ipl|cricket|football|fifa|score|match|world\s*cup|tennis|basketball)\b/i.test(lower) ||
    /\b(president|prime\s*minister|politics|election|capital\s+of|who\s+won|who\s+is\s+(the\s+)?(president|pm|actor|actress|prime\s*minister)|news|recipe|cook|movie|actor|actress)\b/i.test(lower) ||
    /\b(python|javascript|write\s+a\s+(python\s+)?script|write\s+(a\s+)?code|c\+\+|java|react|angular\s*code|html|css|leetcode|algorithm)\b/i.test(lower) ||
    /\b(bitcoin|crypto|ethereum|nifty|sensex|stock\s*market)\b/i.test(lower)
  ) {
    return { isOutOfScope: true, category: 'UNRELATED' };
  }

  return { isOutOfScope: false, category: null };
}

/**
 * Capability list builder: groups implemented intents from INTENT_REGISTRY & semantic layer
 * @param {string} mode - 'help' | 'out_of_scope'
 */
function buildCapabilitySummary(mode = 'out_of_scope') {
  if (mode === 'help') {
    if (process.env.CHATBOT_REPORTS_ENABLED === 'true') {
      return `I can help you with your Nexora ERP data across these capability areas:

• **Customers and vendors**: Account balances, customer aging, top debtors, and customers with balance above an amount. (e.g. *"Balance of a customer"*, *"Customer aging"*)
• **Sales and purchase**: Pending sales orders, pending purchase orders, sales totals, and purchase spend. (e.g. *"Pending sales orders"*, *"Pending purchase orders"*)
• **Inventory**: Available stock of an item across warehouses. (e.g. *"Stock of IC2021ELITE"*, *"Available stock of an item"*)
• **Accounts and financial reports**: The six enabled reports (Trial Balance, Profit and Loss, Balance Sheet, Expenditure Consolidate, Expenditure Branch-wise Consolidate, General Ledger), plus incoming payments and collections. (e.g. *"Trial balance last month"*, *"Profit and loss statement"*, *"Balance sheet as of today"*, *"General ledger"*)
• **Employees and targets**: Sales by employee and salesperson financial year targets. (e.g. *"Total sales of employee"*, *"My target"*)
• **Counts**: Order, invoice, quotation, enquiry, user, and employee counts. (e.g. *"Count of sales orders"*, *"How many employees"*)`;
    }

    return `I can help you with your Nexora ERP data across these capability areas:

• **Customers and vendors**: Account balances, BP contact & credit details, receivable aging, and top debtors. (e.g. *"Balance of customer"*, *"Customer aging"*)
• **Sales**: Invoiced sales totals, order/invoice/quotation/enquiry counts, and top customers. (e.g. *"Total sales this month"*, *"Pending sales orders"*)
• **Purchase**: Pending purchase orders and total purchase spend. (e.g. *"Pending purchase orders"*, *"Total purchases this year"*)
• **Inventory**: Available stock levels across warehouses. (e.g. *"Stock of item"*)
• **Accounts and reports**: General ledger statements, customer collections, and vendor payments. (e.g. *"General ledger"*, *"Customer collections"*)
• **Employees**: Salesperson invoiced sales and financial year targets. (e.g. *"Total sales of employee"*, *"My target"*)`;
  }

  // For out-of-scope replies: pick 3 key capability areas
  return "I cover Customers and vendors (balances, aging, and contact details), Sales (turnover, pending orders, and invoice counts), and Inventory (available stock levels across warehouses).";
}

/**
 * Generate 3 dynamic questions from 3 DIFFERENT areas, using static non-sensitive examples by default
 * and only sampling real active entities when the user holds the exact screen permission.
 */
async function generateDynamicExamples(pool, userId, user, conversationId, count = 3) {
  const templates = loadTemplates();
  const pastExamples = conversationMemory.getLastShownExamples(conversationId);

  // 1. Exact screen-level permission checks BEFORE any entity/sample data SQL
  const sp = screenPermissions || {};
  const canCheck = Boolean(user && pool && typeof pool.request === 'function');
  const [
    canSeeBp,
    canSeeEmployee,
    canSeeItem,
    canSeeAging,
    canSeeLedger,
    canSeeSalesInvoice,
    canSeeSalesOrder,
    canSeeSalesEnquiry,
    canSeePurchaseOrder,
    canSeeIncomingPayment,
    canSeeOutgoingPayment,
    canSeeEmployeeTarget
  ] = canCheck
    ? await Promise.all([
        checkScreenPermission(user, sp.business_partner, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.employee, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.item, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.customer_aging, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.report_general_ledger, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.sales_invoice, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.sales_order, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.sales_enquiry, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.purchase_order, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.incoming_payment, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.outgoing_payment, pool, { accessType: 'list' }),
        checkScreenPermission(user, sp.employee_target, pool, { accessType: 'list' })
      ])
    : Array(12).fill(false);

  // 2. Fetch recent/sample entities ONLY for screens the user is explicitly authorized to access
  let recentEntities = [];
  let sampleCust = null;
  let sampleVendor = null;
  let sampleEmp = null;
  let sampleItem = null;

  if (canCheck && (canSeeBp || canSeeEmployee || canSeeItem)) {
    try {
      if (userId) {
        const rRes = await pool.request().input('uid', sql.Int, parseInt(userId, 10)).query(`
          SELECT TOP 5 entityType, entityCode, entityName
          FROM chatbot_recent_entities
          WHERE userId = @uid
          ORDER BY useCount DESC, lastUsedAt DESC;
        `);
        recentEntities = rRes.recordset || [];
      }

      if (canSeeBp) {
        const cRes = await pool.request().query(`
          SELECT TOP 1 name, code FROM businesspartners
          WHERE partner_type = 'Customer' AND is_active = 1 AND name IS NOT NULL AND LTRIM(RTRIM(name)) <> ''
          ORDER BY NEWID();
        `);
        if (cRes.recordset.length) sampleCust = cRes.recordset[0].name.trim();

        const vRes = await pool.request().query(`
          SELECT TOP 1 name, code FROM businesspartners
          WHERE partner_type = 'Vendor' AND is_active = 1 AND name IS NOT NULL AND LTRIM(RTRIM(name)) <> ''
          ORDER BY NEWID();
        `);
        if (vRes.recordset.length) sampleVendor = vRes.recordset[0].name.trim();
      }

      if (canSeeEmployee) {
        const eRes = await pool.request().query(`
          SELECT TOP 1 first_name, last_name FROM employee
          WHERE is_active = 1 AND first_name IS NOT NULL AND LTRIM(RTRIM(first_name)) <> ''
          ORDER BY NEWID();
        `);
        if (eRes.recordset.length) {
          sampleEmp = [eRes.recordset[0].first_name, eRes.recordset[0].last_name].filter(Boolean).join(' ').trim();
        }
      }

      if (canSeeItem) {
        const iRes = await pool.request().query(`
          SELECT TOP 1 name FROM items
          WHERE is_active = 1 AND name IS NOT NULL AND LTRIM(RTRIM(name)) <> ''
          ORDER BY NEWID();
        `);
        if (iRes.recordset.length) sampleItem = iRes.recordset[0].name.trim();
      }
    } catch (e) {
      console.warn('[OutOfScopeManager] Entity lookup failed:', e.message);
    }
  }

  // Use recent entity names ONLY when the user holds the corresponding screen permission
  for (const re of recentEntities) {
    if (re.entityType === 'customer' && canSeeBp && !sampleCust) sampleCust = re.entityName || re.entityCode;
    if (re.entityType === 'vendor' && canSeeBp && !sampleVendor) sampleVendor = re.entityName || re.entityCode;
    if (re.entityType === 'employee' && canSeeEmployee && !sampleEmp) sampleEmp = re.entityName || re.entityCode;
    if (re.entityType === 'item' && canSeeItem && !sampleItem) sampleItem = re.entityName || re.entityCode;
  }

  // Define capability candidate questions grouped by area (preferring static non-sensitive examples)
  const areaCandidates = [];

  // Area: Customers and vendors
  const custQuestions = [];
  if (canSeeBp) {
    if (sampleCust) {
      custQuestions.push(`Balance of ${sampleCust}`, `Details of ${sampleCust}`);
    } else {
      custQuestions.push(`Balance of a customer`, `Top 10 customers by outstanding`);
    }
    if (sampleVendor) {
      custQuestions.push(`Vendor balance of ${sampleVendor}`);
    } else {
      custQuestions.push(`Vendor balance report`);
    }
  }
  if (canSeeAging) {
    custQuestions.push(sampleCust && canSeeBp ? `Customer aging of ${sampleCust}` : `Customer aging`);
  }
  if (custQuestions.length) {
    areaCandidates.push({ area: 'Customers and vendors', questions: custQuestions });
  }

  // Area: Sales
  const salesQuestions = [];
  if (canSeeSalesInvoice) {
    salesQuestions.push('Total sales this month');
    if (sampleEmp && canSeeEmployee) {
      salesQuestions.push(`Sales of ${sampleEmp} this month`);
    } else {
      salesQuestions.push('Top 5 employees by sales this year');
    }
  }
  if (canSeeSalesOrder) {
    salesQuestions.push('Pending sales orders');
  }
  if (canSeeSalesEnquiry) {
    salesQuestions.push('Total enquiries this year');
  }
  if (salesQuestions.length) {
    areaCandidates.push({
      area: 'Sales',
      questions: salesQuestions
    });
  }

  // Area: Purchase
  if (canSeePurchaseOrder) {
    const purchaseQuestions = [
      'Pending purchase orders',
      'Total purchases this year'
    ];
    if (sampleVendor && canSeeBp) {
      purchaseQuestions.push(`Pending purchase orders for ${sampleVendor}`);
    }
    areaCandidates.push({
      area: 'Purchase',
      questions: purchaseQuestions
    });
  }

  // Area: Inventory
  if (canSeeItem) {
    const invQuestions = ['Available stock of an item'];
    if (sampleItem) {
      invQuestions.push(`Stock of ${sampleItem}`, `Available quantity of ${sampleItem}`);
    } else {
      invQuestions.push('Available stock of items');
    }
    areaCandidates.push({
      area: 'Inventory',
      questions: invQuestions
    });
  }

  // Area: Accounts and reports
  const accountsQuestions = [];
  if (canSeeLedger) {
    accountsQuestions.push(sampleCust && canSeeBp ? `General ledger for ${sampleCust}` : 'General ledger for a customer');
  }
  if (canSeeIncomingPayment) {
    accountsQuestions.push('Customer collections this month');
  }
  if (canSeeOutgoingPayment) {
    accountsQuestions.push('Vendor payments this month');
  }
  if (accountsQuestions.length) {
    areaCandidates.push({
      area: 'Accounts and reports',
      questions: accountsQuestions
    });
  }

  // Area: Employees
  if (canSeeEmployeeTarget && canSeeEmployee && sampleEmp) {
    areaCandidates.push({
      area: 'Employees',
      questions: [`Target of ${sampleEmp}`, `Target achievement of ${sampleEmp}`]
    });
  } else if (canSeeEmployeeTarget) {
    areaCandidates.push({
      area: 'Employees',
      questions: ['My target']
    });
  }

  // Shuffle areas to ensure variety across calls
  const shuffledAreas = [...areaCandidates].sort(() => 0.5 - Math.random());

  const selectedQuestions = [];
  const targetCount = Math.min(count, shuffledAreas.length);

  for (const areaObj of shuffledAreas) {
    if (selectedQuestions.length >= targetCount) break;
    // Find questions not recently shown in previous 3 turns
    const available = areaObj.questions.filter(q => !pastExamples.includes(q) && !selectedQuestions.includes(q));
    const poolToPick = available.length > 0 ? available : areaObj.questions;
    const picked = poolToPick[Math.floor(Math.random() * poolToPick.length)];
    if (picked && !selectedQuestions.includes(picked)) {
      selectedQuestions.push(picked);
    }
  }

  // Fallback safe assistance questions if no module permissions are active
  if (selectedQuestions.length === 0) {
    selectedQuestions.push('What can you do?', 'Help');
  }

  // Record for past examples tracking
  conversationMemory.recordShownExamples(conversationId, selectedQuestions);

  // Pick varied lead-in
  const leadIns = templates.leadIns || ['Try asking:', 'You could ask me things like:', 'Here are a few things I can look up:', 'Some ideas:'];
  const leadIn = leadIns[Math.floor(Math.random() * leadIns.length)];

  const textBlock = `${leadIn}\n` + selectedQuestions.map(q => `• *"${q}"*`).join('\n');

  return {
    questions: selectedQuestions,
    chips: selectedQuestions,
    leadIn,
    textBlock
  };
}

/**
 * Handle out-of-scope response generation
 */
async function handleOutOfScopeMessage({ pool, user, userId, conversationId, cleanMessage, scopeResult }) {
  const templates = loadTemplates();
  const rawCategory = (scopeResult?.category || 'UNRELATED').toLowerCase();
  const categoryKey = rawCategory === 'erp_related_unsupported' ? 'unsupported' : rawCategory;

  // 1. Probing audit log
  if (rawCategory === 'probing') {
    logFlaggedProbing({ pool, userId, text: cleanMessage });
  }

  // 2. Consecutive out-of-scope count
  const consecutiveCount = conversationMemory.incrementConsecutiveOutOfScope(conversationId);

  // 3. Select variant (never same variant twice in a row for same conversation & category)
  const variants = templates[categoryKey] || templates.unrelated;
  const lastIndex = conversationMemory.getLastVariantIndex(conversationId, categoryKey);

  let chosenIndex = Math.floor(Math.random() * variants.length);
  if (variants.length > 1 && chosenIndex === lastIndex) {
    chosenIndex = (chosenIndex + 1) % variants.length;
  }
  conversationMemory.setLastVariantIndex(conversationId, categoryKey, chosenIndex);
  let template = variants[chosenIndex];

  // 4. Generate dynamic examples (2 for UNCLEAR, 3 for others)
  const exampleCount = categoryKey === 'unclear' ? 2 : 3;
  const dynExamples = await generateDynamicExamples(pool, userId, user, conversationId, exampleCount);

  // 5. User first name
  const rawName = user?.first_name || user?.name || user?.username || '';
  const firstName = rawName.trim().split(/\s+/)[0] || 'there';
  const capName = firstName ? (firstName.charAt(0).toUpperCase() + firstName.slice(1)) : 'there';

  // 6. Capability coverage text
  const coverage = buildCapabilitySummary('out_of_scope');

  // 7. Replace placeholders
  let reply = template
    .replace(/\{\{name\}\}/g, capName)
    .replace(/\{\{coverage\}\}/g, coverage)
    .replace(/\{\{examples\}\}/g, dynExamples.textBlock)
    .replace(/\{\{leadIn\}\}/g, dynExamples.leadIn)
    .replace(/\{\{thing\}\}/g, scopeResult?.thing || 'that feature')
    .replace(/\{\{closestThing\}\}/g, scopeResult?.closestThing || 'sales and stock data');

  // 8. If 3 or more out-of-scope in a row, append "help" tip
  if (consecutiveCount >= 3 && templates.extraHelpNotice) {
    reply += templates.extraHelpNotice;
  }

  const intentName = rawCategory === 'unclear' ? 'UNCLEAR' : (rawCategory === 'erp_related_unsupported' ? 'UNSUPPORTED' : 'OUT_OF_SCOPE');

  return {
    reply,
    intent: intentName,
    category: intentName,
    suggestions: dynExamples.chips,
    options: dynExamples.chips.map(c => ({ label: c, value: c }))
  };
}

module.exports = {
  detectScopeCategory,
  buildCapabilitySummary,
  generateDynamicExamples,
  handleOutOfScopeMessage,
  loadTemplates
};
