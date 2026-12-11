/**
 * Phase 5.6.5 Focused Regression Suite
 * Covers VER-02 (tenant & req propagation), VER-03 (catalog report authorization),
 * VER-04 (secret startup logging & GET / hygiene), and VER-05 (lazy NLP shadow import safety).
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../../..');

const { normalizeScreenUrl } = require('../../../chatbot/permissionChecker');

function createMockTenantPool({ database = 'cprofit_db', allowedModules = [] } = {}) {
  const allowed = new Set(allowedModules.map(m => m.toLowerCase()));
  const matchScreen = (menuIds, urls) => {
    const idSet = new Set(menuIds.map(Number));
    const urlSet = new Set(urls.map(u => normalizeScreenUrl(u)));
    if (idSet.has(110) || urlSet.has('reports/trial-balance')) {
      return allowed.has('reports') ? { menu_id: 110, url: 'reports/trial-balance' } : null;
    }
    if (idSet.has(5195) || idSet.has(8248) || urlSet.has('reports/customer-receivable-aging') || urlSet.has('reports/customer-aging-report')) {
      return allowed.has('reports') ? { menu_id: 5195, url: 'reports/customer-receivable-aging' } : null;
    }
    return null;
  };
  return {
    connected: true,
    tenant: database,
    database,
    config: { database },
    request() {
      let currentModule = null;
      const menuIds = [];
      const urls = [];
      return {
        input(name, typeOrVal, maybeVal) {
          const val = arguments.length >= 3 ? maybeVal : typeOrVal;
          if (name === 'moduleSearch') {
            currentModule = String(val).replace(/%/g, '').toLowerCase();
          }
          if (/^menuId_?\d+$/.test(name)) {
            menuIds.push(Number(val));
          }
          if (/^(?:menuUrl_?|url)\d+$/.test(name)) {
            urls.push(String(val));
          }
          return this;
        },
        async query(sqlText) {
          if (sqlText.includes('users_menu_access')) {
            if (currentModule) {
              if (allowed.has(currentModule)) {
                return { recordset: [{ id: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }] };
              }
              return { recordset: [] };
            }
            const matched = matchScreen(menuIds, urls);
            if (matched) {
              return {
                recordset: [{
                  id: 1,
                  is_list: 1,
                  is_view: 1,
                  is_fullaccess: 0,
                  menu_id: matched.menu_id,
                  url: matched.url,
                  is_active: 1
                }]
              };
            }
            return { recordset: [] };
          }
          if (sqlText.includes('FROM users')) {
            return { recordset: [{ id: 42, name: 'Test User', is_super_user: 0 }] };
          }
          if (sqlText.includes('FROM chatbot_conversations')) {
            return { recordset: [{ id: 'conv-1', userId: 42 }] };
          }
          if (sqlText.includes('FROM chatbot_messages')) {
            return {
              recordset: [{
                id: 'msg-1',
                conversationId: 'conv-1',
                userId: 42,
                role: 'user',
                content: 'customer aging of C8604',
                version: 1,
                createdAt: new Date().toISOString()
              }]
            };
          }
          if (sqlText.includes('FROM businesspartners')) {
            return { recordset: [{ id: 10, code: 'C8604', name: 'Skale Fitness' }] };
          }
          if (sqlText.includes('bp_opening_items')) {
            return { recordset: [{ opening_balance: 0 }] };
          }
          return { recordset: [{ id: 1, cnt: 0, total: 0 }] };
        },
        async execute() {
          return { recordset: [] };
        }
      };
    }
  };
}

test('PHASE 5.6.5 SECURITY & TENANT REMEDIATION REGRESSION SUITE', async (t) => {

  await t.test('VER-05: chatbot.controller loads in production without importing nlp-engine or canary storage', () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origShadow = process.env.CHATBOT_SHADOW_MODE_ENABLED;
    const controllerPath = require.resolve('../../../server/controllers/chatbot.controller');
    const integrationPath = require.resolve('../../../chatbot/nlp-engine/integration');
    const shadowPath = require.resolve('../../../chatbot/nlp-engine/integration/shadow-runner');
    const canaryPath = require.resolve('../../../chatbot/nlp-engine/integration/canary-runner');

    const prevController = require.cache[controllerPath];
    const prevIntegration = require.cache[integrationPath];
    const prevShadow = require.cache[shadowPath];
    const prevCanary = require.cache[canaryPath];

    try {
      delete require.cache[controllerPath];
      delete require.cache[integrationPath];
      delete require.cache[shadowPath];
      delete require.cache[canaryPath];

      process.env.NODE_ENV = 'production';
      process.env.CHATBOT_SHADOW_MODE_ENABLED = 'false';

      const freshController = require(controllerPath);
      assert.strictEqual(typeof freshController.ask, 'function');
      assert.strictEqual(require.cache[integrationPath], undefined, 'integration/index.js must not be eagerly loaded');
      assert.strictEqual(require.cache[shadowPath], undefined, 'shadow-runner.js must not be loaded when disabled in production');
      assert.strictEqual(require.cache[canaryPath], undefined, 'canary-runner.js must not be loaded on server startup');
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      if (origShadow === undefined) delete process.env.CHATBOT_SHADOW_MODE_ENABLED;
      else process.env.CHATBOT_SHADOW_MODE_ENABLED = origShadow;

      if (prevController) require.cache[controllerPath] = prevController;
      if (prevIntegration) require.cache[integrationPath] = prevIntegration;
      if (prevShadow) require.cache[shadowPath] = prevShadow;
      if (prevCanary) require.cache[canaryPath] = prevCanary;
    }
  });

  await t.test('VER-02: ask, editMessage, and regenerateMessage propagate authenticated req/tenant without DB_NAME leak', async () => {
    const SalesInvoice = require('../../../server/models/SalesInvoice');
    const JournalEntry = require('../../../server/models/JournalEntry');
    const chatbotController = require('../../../server/controllers/chatbot.controller');
    const conversationMemory = require('../../../chatbot/memory');

    const origDbName = process.env.DB_NAME;
    const origReportsEnabled = process.env.CHATBOT_REPORTS_ENABLED;
    const origAging = SalesInvoice.getCustomerAging;
    const origTB = JournalEntry.getTrialBalance;

    const observedTenants = [];
    SalesInvoice.getCustomerAging = async (_filters, req) => {
      observedTenants.push(req?.tenant || req?.headers?.['x-database']);
      return {
        invoices: [],
        openingBalances: [],
        summary: [{ opening_balance: 0, debit_amount: 0, collected_amount: 0, closing_balance: 0 }]
      };
    };
    JournalEntry.getTrialBalance = async (_filter, req) => {
      observedTenants.push(req?.tenant || req?.headers?.['x-database']);
      return [
        { account_no: '1000', account_name: 'Assets', total_debit: 10, total_credit: 5, total_balance: 5, children: [] },
        { account_name: 'Grand Total', total_debit: 10, total_credit: 5, total_balance: 5 }
      ];
    };

    try {
      process.env.DB_NAME = 'efs_live_db';
      process.env.CHATBOT_REPORTS_ENABLED = 'true';
      conversationMemory.sessions.delete('conv-1');

      const cprofitPool = createMockTenantPool({
        database: 'cprofit_db',
        allowedModules: ['Reports', 'Sales', 'Accounts']
      });
      const baseReq = (body = {}, params = {}) => ({
        tenant: 'cprofit_db',
        dbName: 'cprofit_db',
        pool: cprofitPool,
        db: cprofitPool,
        user: { id: 42, is_super_user: 0 },
        headers: { 'x-database': 'cprofit_db' },
        body,
        params
      });
      const makeRes = () => {
        let code = 200;
        let payload = null;
        return {
          status(c) { code = c; return this; },
          json(p) { payload = p; return this; },
          get statusCode() { return code; },
          get data() { return payload; }
        };
      };

      // 1. ask(): customer aging
      const resAskAging = makeRes();
      await chatbotController.ask(baseReq({ message: 'customer aging of C8604', conversationId: 'conv-1' }), resAskAging);
      assert.strictEqual(resAskAging.statusCode, 200);

      // 2. ask(): catalog report
      const resAskReport = makeRes();
      await chatbotController.ask(baseReq({ message: 'trial balance for last month', conversationId: 'conv-1' }), resAskReport);
      assert.strictEqual(resAskReport.statusCode, 200);
      assert.strictEqual(resAskReport.data.intent, 'ERP_REPORT');

      // 3. editMessage(): user message edit
      const resEdit = makeRes();
      await chatbotController.editMessage(baseReq({ message: 'customer aging of C8604' }, { id: 'msg-1' }), resEdit);
      assert.strictEqual(resEdit.statusCode, 200);

      // 4. regenerateMessage(): user message regenerate
      const resRegen = makeRes();
      await chatbotController.regenerateMessage(baseReq({}, { id: 'msg-1' }), resRegen);
      assert.strictEqual(resRegen.statusCode, 200);

      assert.strictEqual(observedTenants.length, 4);
      for (const tName of observedTenants) {
        assert.strictEqual(tName, 'cprofit_db', `Expected authenticated tenant cprofit_db, got ${tName}`);
      }
    } finally {
      if (origDbName === undefined) delete process.env.DB_NAME;
      else process.env.DB_NAME = origDbName;
      if (origReportsEnabled === undefined) delete process.env.CHATBOT_REPORTS_ENABLED;
      else process.env.CHATBOT_REPORTS_ENABLED = origReportsEnabled;
      SalesInvoice.getCustomerAging = origAging;
      JournalEntry.getTrialBalance = origTB;
      conversationMemory.sessions.delete('conv-1');
    }
  });

  await t.test('VER-02 & VER-03: direct reports/runner fails closed without synthetic Admin or DB_NAME fallback', async () => {
    const { runReport } = require('../../../chatbot/domain-packs/energy-fitness/reports/runner');
    const energyPack = require('../../../chatbot/domain-packs/energy-fitness');
    const tbEntry = energyPack.reports.catalog.find(r => r.id === 'trial_balance');
    const pool = createMockTenantPool({ database: 'efs_test_db', allowedModules: ['Sales'] });

    await assert.rejects(
      () => runReport(tbEntry, {}, { pool, user: null }),
      /Authenticated user context is required/
    );
    await assert.rejects(
      () => runReport(tbEntry, {}, { pool, user: { id: 10, is_super_user: false } }),
      /Permission denied/
    );

    // Pool without database/tenant metadata must reject instead of falling back to process.env.DB_NAME
    const untaggedPool = {
      request: () => ({
        input() { return this; },
        async query() { return { recordset: [{ id: 1, is_list: 1, is_view: 1, is_fullaccess: 1 }] }; }
      })
    };
    await assert.rejects(
      () => runReport(tbEntry, {}, { pool: untaggedPool, user: { id: 1, is_super_user: 1 } }),
      /Authenticated tenant context is required/
    );
  });

  await t.test('VER-03: nluCore.understand blocks restricted user on catalog reports and skips memory write', async () => {
    const nluCore = require('../../../chatbot/nlu-core');
    const conversationMemory = require('../../../chatbot/memory');
    const origReportsEnabled = process.env.CHATBOT_REPORTS_ENABLED;

    try {
      process.env.CHATBOT_REPORTS_ENABLED = 'true';
      const convId = 'ver03-mem-test';
      conversationMemory.sessions.delete(convId);

      const salesPool = createMockTenantPool({ database: 'efs_test_db', allowedModules: ['Sales'] });
      const res = await nluCore.understand('trial balance for last month', 'energy-fitness', {
        pool: salesPool,
        user: { id: 42, is_super_user: 0 },
        userId: 42,
        convId,
        req: { tenant: 'efs_test_db', headers: { 'x-database': 'efs_test_db' } }
      });

      assert.strictEqual(res.isHandled, true);
      assert.strictEqual(res.response.intent, 'FORBIDDEN');
      assert.strictEqual(res.response.status, 'forbidden');
      const memHistory = conversationMemory.getHistory(convId);
      assert.strictEqual(memHistory.length, 0);
      conversationMemory.sessions.delete(convId);
    } finally {
      if (origReportsEnabled === undefined) delete process.env.CHATBOT_REPORTS_ENABLED;
      else process.env.CHATBOT_REPORTS_ENABLED = origReportsEnabled;
    }
  });

  await t.test('VER-04: server/index.js and server/app.js do not log or expose DB_PASSWORD, MAILTRAP_PASS, or DB_USER', () => {
    const indexSrc = fs.readFileSync(path.join(ROOT_DIR, 'server/index.js'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'server/app.js'), 'utf8');

    assert.ok(!/console\.log\([^)]*(DB_PASSWORD|MAILTRAP_PASS)/i.test(indexSrc), 'server/index.js must not console.log secrets');
    assert.ok(!/res\.send\([^)]*DB_USER/i.test(appSrc), 'server/app.js GET / must not expose DB_USER');
    assert.ok(!/const\s+DB_PASSWORD\s*=/.test(appSrc), 'server/app.js must not assign DB_PASSWORD local for routes');
  });
});
