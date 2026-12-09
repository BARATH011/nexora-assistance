/**
 * Phase 2 — Universal ERP Chatbot Screen-Level RBAC Regression Suite
 * Strictly offline (mocked mssql pools, stubbed models/runners, CHATBOT_LLM_MODE=off).
 * Covers Scenarios A through O, verifying zero business SQL queries on every denial.
 */
process.env.CHATBOT_LLM_MODE = 'off';
process.env.CHATBOT_REPORTS_ENABLED = 'true';
process.env.CHATBOT_GENERIC_QUERY_ENABLED = 'true';

const assert = require('assert');
const jwt = require('jsonwebtoken');
const nluCore = require('../../../chatbot/nlu-core');
const { normalizeUserQuery } = require('../../../chatbot/normalizer');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const { checkScreenPermission } = require('../../../chatbot/permissionChecker');
const { handleGenericQuery } = require('../../../chatbot/generic/genericQueryHandler');
const { runChatbotPipeline } = require('../../../server/controllers/chatbot.controller');
const { verifyToken } = require('../../../server/middleware/authJwt');
const memory = require('../../../chatbot/memory');
const SalesInvoice = require('../../../server/models/SalesInvoice');

// Stub external SP/model helpers and track calls to guarantee zero execution on denied requests
let agingCalls = 0;
let ledgerCalls = 0;
let reportRunnerCalls = 0;

SalesInvoice.getCustomerAging = async () => {
  agingCalls++;
  return {
    summary: { totalOutstanding: 5000, bucket0_30: 5000, bucket31_60: 0, bucket61_90: 0, bucket90Plus: 0 },
    invoices: [{ invoice_no: 'INV-100', balance: 5000 }]
  };
};

const pack = nluCore.resolveDomainPack('energy-fitness');
const origRunReport = pack.reports.runReport;
pack.reports.runReport = async (catalogEntry, filters, context) => {
  // Preserve defense-in-depth screen RBAC check inside domain pack runner
  const ok = await checkScreenPermission(
    context.user,
    { menuIds: [catalogEntry.menu_id], urls: [catalogEntry.frontend_route] },
    context.pool
  );
  if (!ok) {
    throw new Error(`Permission denied for ${catalogEntry.display_name}`);
  }
  reportRunnerCalls++;
  return {
    rows: [{ account: 'Cash', debit: 1000, credit: 0 }],
    columns: ['account', 'debit', 'credit'],
    totalCount: 1,
    periodDisplay: `${filters.startDate} to ${filters.endDate}`
  };
};

// Mock ledger.handler via require cache? No: ledger.handler queries businesspartners first, then calls sp_GetGeneralLedgerReport
// on pool.request().execute('sp_GetGeneralLedgerReport'), which our mockPool tracks directly!

const MENU_CATALOG_ROWS = [
  { id: 109, name: 'Balance Sheet', url: 'reports/balance-sheets', is_active: 1 },
  { id: 110, name: 'Trial Balance', url: 'reports/trial-balance', is_active: 1 },
  { id: 111, name: 'Profit and Loss Statement', url: 'reports/profit-loss-statement', is_active: 1 },
  { id: 5194, name: 'General Ledger', url: 'reports/general-ledger', is_active: 1 },
  { id: 5195, name: 'Customer Receivable Aging Reports', url: 'reports/customer-receivable-aging', is_active: 1 },
  { id: 8277, name: 'Expenditure Consolidate Report', url: 'reports/expenditure-consolidated-report', is_active: 1 },
  { id: 8278, name: 'Expenditure Branch Wise Consolidate Report', url: 'reports/expenditure-consolidate-branch-wise-report', is_active: 1 },
  { id: 10, name: 'Sales Orders', url: '/sales/orders', is_active: 1 },
  { id: 11, name: 'Sales Invoice', url: '/sales/invoice', is_active: 1 },
  { id: 12, name: 'Sales Quotation', url: '/sales/quotation', is_active: 1 },
  { id: 13, name: 'Sales Enquiry', url: '/sales/enquiry', is_active: 1 },
  { id: 14, name: 'Purchase Orders', url: '/purchase/orders', is_active: 1 },
  { id: 15, name: 'Incoming Payments', url: '/payments/incoming', is_active: 1 },
  { id: 16, name: 'Outgoing Payments', url: '/payments/outgoing', is_active: 1 },
  { id: 17, name: 'Users', url: '/masters/users', is_active: 1 },
  { id: 18, name: 'Items', url: 'masters/items', is_active: 1 },
  { id: 19, name: 'Business Partner', url: 'masters/businesspartner', is_active: 1 },
  { id: 20, name: 'Employee', url: 'masters/employees', is_active: 1 },
  { id: 21, name: 'Target', url: 'masters/target', is_active: 1 },
  { id: 9901, name: 'Inactive Aging', url: 'reports/customer-receivable-aging', is_active: 0 }
];

function createScreenPool({ accessEntries = [], extraMenus = [] } = {}) {
  // accessEntries: [{ userId, menuId, is_list=1, is_view=1, is_fullaccess=0 }]
  const allMenus = [...MENU_CATALOG_ROWS, ...extraMenus];
  const capturedBusinessQueries = [];
  const capturedPermissionQueries = [];
  const capturedInfraQueries = [];

  return {
    capturedBusinessQueries,
    capturedPermissionQueries,
    capturedInfraQueries,
    request() {
      const inputs = {};
      return {
        input(k, t, v) {
          inputs[k] = v !== undefined ? v : t;
          return this;
        },
        async execute(spName) {
          capturedBusinessQueries.push({ sp: spName, inputs: { ...inputs } });
          if (/GeneralLedger/i.test(spName)) ledgerCalls++;
          return { recordset: [{ voucher_no: 'JV-1', debit: 1000, credit: 0 }] };
        },
        async query(sqlText) {
          if (/FROM\s+users_menu_access\s+uma/i.test(sqlText)) {
            capturedPermissionQueries.push({ sql: sqlText, inputs: { ...inputs } });
            const reqUserId = Number(inputs.userId);
            const reqMenuIds = Object.entries(inputs)
              .filter(([k]) => /^menuId\d+$/.test(k))
              .map(([, v]) => Number(v));
            const reqUrls = Object.entries(inputs)
              .filter(([k]) => /^url\d+$/.test(k))
              .map(([, v]) => String(v).trim().toLowerCase());

            const hits = [];
            for (const ace of accessEntries) {
              if (Number(ace.userId) !== reqUserId) continue;
              const hasFlag = Boolean(ace.is_list || ace.is_view || ace.is_fullaccess);
              if (!hasFlag) continue;

              const ms = allMenus.find(m => Number(m.id) === Number(ace.menuId));
              if (!ms || ms.is_active !== 1) continue;

              const msUrlLower = String(ms.url || '').trim().toLowerCase();
              const matchedById = reqMenuIds.includes(Number(ms.id));
              const matchedByUrl = reqUrls.includes(msUrlLower);
              if (matchedById || matchedByUrl) {
                hits.push({ id: ace.menuId, is_list: ace.is_list ? 1 : 0, is_view: ace.is_view ? 1 : 0, is_fullaccess: ace.is_fullaccess ? 1 : 0, menu_id: ms.id, url: ms.url });
              }
            }
            return { recordset: hits };
          }

          if (/chatbot_messages|chatbot_logs|chatbot_conversations|sys\.tables/i.test(sqlText)) {
            capturedInfraQueries.push({ sql: sqlText, inputs: { ...inputs } });
            return { recordset: [] };
          }

          capturedBusinessQueries.push({ sql: sqlText, inputs: { ...inputs } });

          if (/businesspartners/i.test(sqlText)) {
            return { recordset: [{ id: 10, code: 'C8604', name: 'SKALE FITNESS', type: 'Customer', balance: 5000 }] };
          }
          if (/sales_orders/i.test(sqlText)) {
            return { recordset: [{ doc_type: 'Sales Order', doc_no: 'SO-100', order_no: 'SO-100', order_date: new Date('2026-11-26'), doc_date: new Date('2026-11-26'), total: 12000, status: 'Open', partner_name: 'SKALE FITNESS', count: 4, total_val: 12000 }] };
          }
          if (/sales_invoice/i.test(sqlText)) {
            return { recordset: [{ doc_type: 'Sales Invoice', doc_no: 'INV-100', total_sales: 85000, invoice_count: 3, month_label: '2026-11', status: 'Open', count: 3, total_val: 85000, doc_date: new Date('2026-11-26'), total: 85000, partner_name: 'SKALE FITNESS' }] };
          }
          if (/sales_quotation/i.test(sqlText)) {
            return { recordset: [{ status: 'Open', count: 2, total_val: 4000 }] };
          }
          if (/purchase_orders/i.test(sqlText)) {
            return { recordset: [{ doc_type: 'Purchase Order', doc_no: 'PO-500', total_purchase: 42000, po_count: 2, doc_date: new Date('2026-11-26'), total: 42000, status: 'Open', partner_name: 'VENDOR ONE' }] };
          }
          if (/FROM\s+\[?users\]?/i.test(sqlText)) {
            return { recordset: [{ total_count: 14 }] };
          }
          return { recordset: [{ total_count: 5 }] };
        }
      };
    }
  };
}

async function askFlow(queryText, { user, pool, convId }) {
  const norm = normalizeUserQuery(queryText);
  const cleanMsg = norm.normalized || queryText;
  const u = await nluCore.understand(cleanMsg, 'energy-fitness', { pool, user, userId: user.id, convId });
  if (u.isHandled) return u.response;
  return await compileAndExecuteSpec(u.spec, { pool, user, rawQuery: queryText });
}

function assertDeniedClean(res, pool, preAging, preLedger, preReports, label) {
  assert.strictEqual(res.intent, 'FORBIDDEN', `[${label}] Expected FORBIDDEN, got ${res.intent}: ${res.reply}`);
  assert(/Sorry, you don't currently have permission to access/i.test(res.reply), `[${label}] Denial reply not polite: ${res.reply}`);
  assert.strictEqual(res.table ?? null, null, `[${label}] Denied response leaked table`);
  assert.strictEqual(res.data, undefined, `[${label}] Denied response leaked data`);
  assert.strictEqual(pool.capturedBusinessQueries.length, 0, `[${label}] Executed restricted SQL queries on denial!`);
  assert.strictEqual(agingCalls, preAging, `[${label}] Called SalesInvoice.getCustomerAging on denial!`);
  assert.strictEqual(ledgerCalls, preLedger, `[${label}] Called sp_GetGeneralLedgerReport on denial!`);
  assert.strictEqual(reportRunnerCalls, preReports, `[${label}] Executed pack.reports.runReport on denial!`);
  assert(!/85,000|42,000|12,000|SKALE FITNESS|VENDOR ONE|INV-100|PO-500|SO-100/i.test(res.reply), `[${label}] Reply leaked sensitive data!`);
}

(async () => {
  console.log('\n====================================================================');
  console.log('  PHASE 2 — SCREEN-LEVEL RBAC REGRESSION SUITE (A–O)');
  console.log('====================================================================\n');

  const uA = { id: 101, name: 'UserA', is_super_user: 0 };
  const uB = { id: 102, name: 'UserB', is_super_user: 0 };
  const uC = { id: 103, name: 'UserC', is_super_user: 0 };
  const uD = { id: 104, name: 'UserD', is_super_user: 0 };
  const uE = { id: 105, name: 'UserE', is_super_user: 0 };
  const uF = { id: 106, name: 'UserF', is_super_user: 0 };
  const uG = { id: 107, name: 'UserG', is_super_user: 0 };
  const uH = { id: 108, name: 'UserH', is_super_user: 0 };
  const uAdmin = { id: 1, name: 'Admin', is_super_user: 1 };
  const uMaster21 = { id: 21, name: 'MasterAdmin', is_super_user: 0 };

  // A. User with menu_id 5195 only (Customer Aging ALLOW; General Ledger & Trial Balance DENY)
  {
    const pool = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    memory.clear('A');
    const ok = await askFlow('Show customer aging of C8604', { user: uA, pool, convId: 'A' });
    assert.strictEqual(ok.intent, 'GET_CUSTOMER_AGING');

    const poolGL = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denyGL = await askFlow('General ledger for last month', { user: uA, pool: poolGL, convId: 'A2' });
    assertDeniedClean(denyGL, poolGL, pA, pL, pR, 'A: GL denied for 5195-only');

    const poolTB = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    const denyTB = await askFlow('Trial balance last month', { user: uA, pool: poolTB, convId: 'A3' });
    assertDeniedClean(denyTB, poolTB, pA, pL, pR, 'A: TB denied for 5195-only');
    console.log('  ✓ A. menu_id 5195 only: Customer Aging ALLOW, General Ledger & Trial Balance DENY');
  }

  // B. User with menu_id 5194 only (General Ledger ALLOW; Customer Aging DENY)
  {
    const pool = createScreenPool({ accessEntries: [{ userId: 102, menuId: 5194, is_list: 1 }] });
    memory.clear('B1');
    const okGL = await askFlow('General ledger last month', { user: uB, pool, convId: 'B1' });
    assert.strictEqual(okGL.intent, 'ERP_REPORT');

    const poolBP = createScreenPool({ accessEntries: [{ userId: 102, menuId: 5194, is_list: 1 }] });
    const okBPLedger = await askFlow('Ledger of C8604', { user: uB, pool: poolBP, convId: 'B2' });
    assert.strictEqual(okBPLedger.intent, 'GET_LEDGER');

    const poolAg = createScreenPool({ accessEntries: [{ userId: 102, menuId: 5194, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denyAg = await askFlow('Show customer aging of C8604', { user: uB, pool: poolAg, convId: 'B3' });
    assertDeniedClean(denyAg, poolAg, pA, pL, pR, 'B: Aging denied for 5194-only');
    console.log('  ✓ B. menu_id 5194 only: General Ledger & BP Ledger ALLOW, Customer Aging DENY');
  }

  // C. User with menu_id 110 only (Trial Balance ALLOW; Balance Sheet DENY)
  {
    const poolTB = createScreenPool({ accessEntries: [{ userId: 103, menuId: 110, is_list: 1 }] });
    memory.clear('C1');
    const okTB = await askFlow('Trial balance last month', { user: uC, pool: poolTB, convId: 'C1' });
    assert.strictEqual(okTB.intent, 'ERP_REPORT');

    const poolBS = createScreenPool({ accessEntries: [{ userId: 103, menuId: 110, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denyBS = await askFlow('Balance sheet as of today', { user: uC, pool: poolBS, convId: 'C2' });
    assertDeniedClean(denyBS, poolBS, pA, pL, pR, 'C: Balance Sheet denied for 110-only');
    console.log('  ✓ C. menu_id 110 only: Trial Balance ALLOW, Balance Sheet DENY');
  }

  // D. Sales Orders only (menu_id 10): SO ALLOW; Sales Invoices & Quotations DENY
  {
    const poolSO = createScreenPool({ accessEntries: [{ userId: 104, menuId: 10, is_list: 1 }] });
    const okSO = await askFlow('pending sales orders', { user: uD, pool: poolSO, convId: 'D1' });
    assert.strictEqual(okSO.intent, 'GET_PENDING_ORDERS');

    const poolInv = createScreenPool({ accessEntries: [{ userId: 104, menuId: 10, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denyInv = await askFlow('how many invoices this month', { user: uD, pool: poolInv, convId: 'D2' });
    assertDeniedClean(denyInv, poolInv, pA, pL, pR, 'D: Sales Invoices denied for SO-only');

    const poolQt = createScreenPool({ accessEntries: [{ userId: 104, menuId: 10, is_list: 1 }] });
    const denyQt = await askFlow('how many quotations this year', { user: uD, pool: poolQt, convId: 'D3' });
    assertDeniedClean(denyQt, poolQt, pA, pL, pR, 'D: Sales Quotations denied for SO-only');
    console.log('  ✓ D. Sales Orders only: Sales Orders ALLOW, Sales Invoices & Quotations DENY');
  }

  // E. Sales Invoices only (menu_id 11): Sales Invoices & sales value ALLOW; Sales Orders DENY
  {
    const poolInv = createScreenPool({ accessEntries: [{ userId: 105, menuId: 11, is_list: 1 }] });
    const okInv = await askFlow('how many invoices this month', { user: uE, pool: poolInv, convId: 'E1' });
    assert.strictEqual(okInv.intent, 'GET_INVOICE_COUNT');

    const okSales = await askFlow('yesterday sale value', { user: uE, pool: poolInv, convId: 'E1b' });
    assert.strictEqual(okSales.intent, 'GET_EMPLOYEE_SALES');

    const poolSO = createScreenPool({ accessEntries: [{ userId: 105, menuId: 11, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denySO = await askFlow('pending sales orders', { user: uE, pool: poolSO, convId: 'E2' });
    assertDeniedClean(denySO, poolSO, pA, pL, pR, 'E: Sales Orders denied for Invoice-only');
    console.log('  ✓ E. Sales Invoices only: Sales Invoices & Sales Value ALLOW, Sales Orders DENY');
  }

  // F. Purchase Orders only (menu_id 14): Purchase Orders ALLOW; Sales Orders DENY
  {
    const poolPO = createScreenPool({ accessEntries: [{ userId: 106, menuId: 14, is_list: 1 }] });
    const okPO = await askFlow('pending purchase orders', { user: uF, pool: poolPO, convId: 'F1' });
    assert.strictEqual(okPO.intent, 'GET_PENDING_PURCHASE_ORDERS');

    const poolSO = createScreenPool({ accessEntries: [{ userId: 106, menuId: 14, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denySO = await askFlow('pending sales orders', { user: uF, pool: poolSO, convId: 'F2' });
    assertDeniedClean(denySO, poolSO, pA, pL, pR, 'F: Sales Orders denied for PO-only');
    console.log('  ✓ F. Purchase Orders only: Purchase Orders ALLOW, Sales Orders DENY');
  }

  // G. No screen permissions ([]) -> All protected screens DENY
  {
    for (const q of [
      'Show customer aging of C8604',
      'Trial balance last month',
      'Balance sheet as of today',
      'General ledger last month',
      'pending sales orders',
      'how many invoices this month',
      'pending purchase orders',
      'yesterday sale value',
      'total receipts this month',
      'total payments this month',
      'stock of Treadmill'
    ]) {
      const pool = createScreenPool({ accessEntries: [] });
      const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
      const res = await askFlow(q, { user: uG, pool, convId: 'G' });
      assertDeniedClean(res, pool, pA, pL, pR, `G: No perms "${q}"`);
    }
    console.log('  ✓ G. No screen permissions: all 11 protected queries DENY with 0 business SQL');
  }

  // H. Inactive menu (is_active = 0) with stale users_menu_access row -> DENY
  {
    const pool = createScreenPool({ accessEntries: [{ userId: 108, menuId: 9901, is_list: 1, is_view: 1, is_fullaccess: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const res = await askFlow('Show customer aging of C8604', { user: uH, pool, convId: 'H' });
    assertDeniedClean(res, pool, pA, pL, pR, 'H: Inactive menu must DENY');
    console.log('  ✓ H. Inactive menu (is_active=0) with stale users_menu_access row -> DENY');
  }

  // I. Permission revoked mid-conversation -> follow-up DENY
  {
    memory.clear('I-conv');
    const poolAllowed = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    const t1 = await askFlow('Show customer aging of C8604', { user: uA, pool: poolAllowed, convId: 'I-conv' });
    assert.strictEqual(t1.intent, 'GET_CUSTOMER_AGING');
    memory.addEntry('I-conv', { role: 'assistant', message: 'Show customer aging of C8604', spec: t1.spec });

    const poolRevoked = createScreenPool({ accessEntries: [] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const t2 = await askFlow('what about V4 FITNESS?', { user: uA, pool: poolRevoked, convId: 'I-conv' });
    assertDeniedClean(t2, poolRevoked, pA, pL, pR, 'I: Follow-up after revocation must DENY');
    console.log('  ✓ I. Permission revoked mid-conversation -> next turn DENY');
  }

  // J. Alternative wording, typos, Tamil & Tanglish enforce exact same screen RBAC
  {
    const agingPhrases = ['Show customer aging of C8604', 'Receivable ageing of C8604', 'recivable agin of C8604', 'Customer aging of C8604 evlo?'];
    for (const q of agingPhrases) {
      const pDeny = createScreenPool({ accessEntries: [{ userId: 105, menuId: 11, is_list: 1 }] }); // Sales Invoice only, no Aging
      const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
      const dRes = await askFlow(q, { user: uE, pool: pDeny, convId: 'J1' });
      assertDeniedClean(dRes, pDeny, pA, pL, pR, `J-deny: "${q}"`);

      const pOk = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
      const okRes = await askFlow(q, { user: uA, pool: pOk, convId: 'J2' });
      assert.strictEqual(okRes.intent, 'GET_CUSTOMER_AGING', `J-allow failed for "${q}"`);
    }

    for (const sq of ['நேற்று விற்பனை எவ்வளவு?', 'Nethu sales amount sollu', 'Yestarday sale ammount']) {
      const pDeny = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] }); // Aging only, no Sales Invoice
      const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
      const dRes = await askFlow(sq, { user: uA, pool: pDeny, convId: 'J3' });
      assertDeniedClean(dRes, pDeny, pA, pL, pR, `J-sales-deny: "${sq}"`);

      const pOk = createScreenPool({ accessEntries: [{ userId: 105, menuId: 11, is_list: 1 }] }); // Sales Invoice only
      const okRes = await askFlow(sq, { user: uE, pool: pOk, convId: 'J4' });
      assert.strictEqual(okRes.intent, 'GET_EMPLOYEE_SALES', `J-sales-allow failed for "${sq}"`);
    }
    console.log('  ✓ J. Alternative wording, typos, Tamil & Tanglish enforce identical screen RBAC');
  }

  // K. Direct runChatbotPipeline (/api/chatbot/ask backend execution) independent of UI gating
  {
    const pool = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const directDeny = await runChatbotPipeline({
      pool,
      user: uA,
      userId: uA.id,
      convId: 'K1',
      cleanMessage: 'Trial balance last month'
    });
    assertDeniedClean(directDeny, pool, pA, pL, pR, 'K: Direct backend Trial Balance denied for Aging-only user');

    const directOk = await runChatbotPipeline({
      pool,
      user: uA,
      userId: uA.id,
      convId: 'K2',
      cleanMessage: 'Show customer aging of C8604'
    });
    assert.strictEqual(directOk.intent, 'GET_CUSTOMER_AGING');
    console.log('  ✓ K. Direct backend pipeline enforces exact screen RBAC independently of UI');
  }

  // L. Generic "how many users" enforces Users screen permission BEFORE querying [users]
  {
    const pDeny = createScreenPool({ accessEntries: [{ userId: 104, menuId: 10, is_list: 1 }] }); // SO only, no Users (17)
    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const dUsers = await handleGenericQuery('how many users', { pool: pDeny, user: uD, userId: uD.id, convId: 'L1' });
    assertDeniedClean(dUsers, pDeny, pA, pL, pR, 'L: Generic "how many users" must execute 0 [users] SQL on denial');

    const pAllow = createScreenPool({ accessEntries: [{ userId: 104, menuId: 17, is_list: 1 }] }); // Users screen (17)
    const aUsers = await handleGenericQuery('how many users', { pool: pAllow, user: uD, userId: uD.id, convId: 'L2' });
    assert.strictEqual(aUsers.intent, 'COUNT');
    assert.strictEqual(aUsers.data.count, 14);
    console.log('  ✓ L. Generic "how many users" authorizes before querying [users]');
  }

  // M. Superuser (id=1, id=21, is_super_user=1) behavior preserved on mapped screens
  {
    const emptyPool = createScreenPool({ accessEntries: [] });
    for (const su of [uAdmin, uMaster21]) {
      const rAg = await askFlow('Show customer aging of C8604', { user: su, pool: emptyPool, convId: 'M' });
      assert.strictEqual(rAg.intent, 'GET_CUSTOMER_AGING');
      const rTB = await askFlow('Trial balance last month', { user: su, pool: emptyPool, convId: 'M' });
      assert.strictEqual(rTB.intent, 'ERP_REPORT');
      const rSO = await askFlow('pending sales orders', { user: su, pool: emptyPool, convId: 'M' });
      assert.strictEqual(rSO.intent, 'GET_PENDING_ORDERS');
    }
    console.log('  ✓ M. Superuser (id=1, id=21) access preserved cleanly across mapped screens');
  }

  // N. Unknown/unmapped screen fails closed (even for superuser!)
  {
    const emptyPool = createScreenPool({ accessEntries: [] });
    assert.strictEqual(await checkScreenPermission(uAdmin, null, emptyPool), false);
    assert.strictEqual(await checkScreenPermission(uAdmin, { menuIds: [], urls: [] }, emptyPool), false);
    assert.strictEqual(await checkScreenPermission(uAdmin, { urls: ['%Reports%'] }, emptyPool), false, 'Wildcard URL must be rejected');

    const unmappedGeneric = await handleGenericQuery('list 5 approval_stages', { pool: emptyPool, user: uAdmin, userId: uAdmin.id, convId: 'N1' });
    if (unmappedGeneric.intent === 'FORBIDDEN' || unmappedGeneric.intent === 'FALLBACK') {
      assert.strictEqual(emptyPool.capturedBusinessQueries.length, 0);
    }
    const unknownSpec = await compileAndExecuteSpec({ task: 'status', intent: 'GET_DOCUMENT_STATUS', entity: null, docType: null, docNo: '123', metrics: [] }, { pool: emptyPool, user: uAdmin });
    assert.strictEqual(unknownSpec.intent, 'FORBIDDEN');
    console.log('  ✓ N. Unknown/unmapped screens & wildcard descriptors fail closed');
  }

  // O. Tenant isolation: permission in Tenant A never authorizes Tenant B; JWT/header mismatch denied 403
  {
    const poolTenantA = createScreenPool({ accessEntries: [{ userId: 101, menuId: 5195, is_list: 1 }] });
    const poolTenantB = createScreenPool({ accessEntries: [] }); // user 101 has no access in Tenant B

    const okTenantA = await askFlow('Show customer aging of C8604', { user: uA, pool: poolTenantA, convId: 'O1' });
    assert.strictEqual(okTenantA.intent, 'GET_CUSTOMER_AGING');

    const pA = agingCalls, pL = ledgerCalls, pR = reportRunnerCalls;
    const denyTenantB = await askFlow('Show customer aging of C8604', { user: uA, pool: poolTenantB, convId: 'O2' });
    assertDeniedClean(denyTenantB, poolTenantB, pA, pL, pR, 'O: Cross-tenant permission isolation');

    // Verify verifyToken blocks mismatched x-database header
    const origSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'phase2-test-secret';
    const token = jwt.sign({ id: 101, tenant: 'efs_live_db' }, process.env.JWT_SECRET);
    let httpStatus = 200;
    let body = null;
    await verifyToken(
      { headers: { authorization: `Bearer ${token}`, 'x-database': 'efs_other_tenant' } },
      { status(s) { httpStatus = s; return this; }, json(b) { body = b; return this; } },
      async () => {}
    );
    process.env.JWT_SECRET = origSecret;
    assert.strictEqual(httpStatus, 403);
    assert(/Cross-tenant access denied/i.test(body?.message || ''));
    console.log('  ✓ O. Tenant pool isolation + verifyToken cross-tenant guard verified');
  }

  pack.reports.runReport = origRunReport;

  console.log('\n====================================================================');
  console.log('ALL PHASE 2 SCREEN-LEVEL RBAC TESTS (A–O) PASSED!');
  console.log('====================================================================\n');
})();
