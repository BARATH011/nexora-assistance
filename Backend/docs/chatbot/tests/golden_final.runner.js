require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const sql = require('mssql');
const { runChatbotPipeline } = require('../../../server/controllers/chatbot.controller');
const conversationMemory = require('../../../chatbot/memory');
const { handle: handlePendingOrders } = require('../../../chatbot/handlers/pendingOrders.handler');
const { handle: handlePendingPurchaseOrders } = require('../../../chatbot/domain-packs/energy-fitness/handlers/pendingPurchaseOrders.handler');

/**
 * Runner for Golden Final Test Suite (docs/chatbot/tests/golden_final.json)
 * Executes all 100+ questions across 14 categories.
 * Validates ERP-verified figures against confirmed values and behaviour-only against expected intents.
 * Reports counts per verification type and per category.
 */
async function runGoldenFinal() {
  console.log('====================================================');
  console.log('       NEXORA CHATBOT - GOLDEN FINAL RUNNER         ');
  console.log('====================================================\n');

  const filePath = path.join(__dirname, 'golden_final.json');
  if (!fs.existsSync(filePath)) {
    console.error(`ERROR: golden_final.json not found at ${filePath}`);
    process.exit(1);
  }

  const golden = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  const pool = await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: process.env.DB_ENCRYPT === 'true', trustServerCertificate: true },
    requestTimeout: 60000
  });

  const user = { id: 1, name: 'Admin', is_super_user: 1 };
  const userId = 1;
  const context = { pool, user };

  // Register logic comparisons
  const directPendingSO = await handlePendingOrders({ overdue: false }, context);
  const directOverdueSO = await handlePendingOrders({ overdue: true }, context);
  const directPendingPO = await handlePendingPurchaseOrders({ overdue: false }, context);
  const directOverduePO = await handlePendingPurchaseOrders({ overdue: true }, context);

  let passedERP = 0;
  let passedBehaviour = 0;
  const categoryPasses = {};
  const failures = [];

  // 1. Process single questions
  for (const c of golden.cases) {
    if (c.steps) continue; // Multi-turn chains processed separately

    const convId = `golden-${c.id}`;
    conversationMemory.clear(convId);

    try {
      const res = await runChatbotPipeline({
        pool,
        user,
        userId,
        convId,
        cleanMessage: c.query,
        isEntityChoice: false
      });

      // Intent check
      if (c.expectedIntent && res.intent !== c.expectedIntent) {
        throw new Error(`Expected intent "${c.expectedIntent}", got "${res.intent}"`);
      }

      // Verification type check
      if (c.verificationType === 'ERP-verified') {
        if (c.expectedCount !== undefined) {
          const gotCount = res.data?.count ?? res.data?.totalEmployees ?? res.data?.totalUsers;
          if (gotCount !== c.expectedCount) {
            throw new Error(`Count mismatch: expected ${c.expectedCount}, got ${gotCount}`);
          }
        }
        if (c.expectedBalance !== undefined) {
          if (!res.reply.includes(c.expectedBalance)) {
            throw new Error(`Balance mismatch: expected reply to contain "${c.expectedBalance}", got "${res.reply}"`);
          }
        }
        if (c.expectedAmount !== undefined) {
          if (!res.reply.includes(c.expectedAmount)) {
            throw new Error(`Amount mismatch: expected reply to contain "${c.expectedAmount}", got "${res.reply}"`);
          }
        }
        if (c.expectedSales !== undefined) {
          if (Math.abs(res.data?.totalSales - c.expectedSales) > 0.05) {
            throw new Error(`Sales mismatch: expected ${c.expectedSales}, got ${res.data?.totalSales}`);
          }
        }
        if (c.expectedInvoices !== undefined) {
          if (res.data?.invoiceCount !== c.expectedInvoices) {
            throw new Error(`Invoices mismatch: expected ${c.expectedInvoices}, got ${res.data?.invoiceCount}`);
          }
        }
        if (c.expectedOrders !== undefined) {
          if (res.data?.totalOrders !== c.expectedOrders) {
            throw new Error(`Orders count mismatch: expected ${c.expectedOrders}, got ${res.data?.totalOrders}`);
          }
        }
        if (c.expectedLines !== undefined) {
          if (res.data?.totalLines !== c.expectedLines) {
            throw new Error(`Lines count mismatch: expected ${c.expectedLines}, got ${res.data?.totalLines}`);
          }
        }
        if (c.expectedCustomerCount !== undefined) {
          const got = Array.isArray(res.data) ? res.data.length : (res.data?.count ?? (res.table?.rows?.length ? res.table.rows.length - 1 : 0));
          if (got !== c.expectedCustomerCount && !res.reply.includes(`${c.expectedCustomerCount} customers`)) {
            throw new Error(`Customer count mismatch: expected ${c.expectedCustomerCount}, got ${got}`);
          }
        }
        if (c.expectedQty !== undefined) {
          if (res.data?.totalAvailable !== c.expectedQty) {
            throw new Error(`Available stock mismatch: expected ${c.expectedQty}, got ${res.data?.totalAvailable}`);
          }
        }
        if (c.expectedOrder !== undefined) {
          const gotOrders = (res.table?.rows || []).map(r => r.incoming_no || r.id);
          assert.deepStrictEqual(gotOrders, c.expectedOrder, `Incoming payments order mismatch: expected ${c.expectedOrder}, got ${gotOrders}`);
        }
        passedERP++;
      } else {
        // Behaviour only checks
        if (c.dateDependent) {
          if (/purchase/i.test(c.query)) {
            const expCount = /overdue/i.test(c.query) ? directOverduePO.data.totalOrders : directPendingPO.data.totalOrders;
            const gotCount = res.data?.totalOrders ?? res.data?.count;
            if (gotCount !== expCount) throw new Error(`PO count mismatch with register: got ${gotCount}, register has ${expCount}`);
          } else {
            const expCount = /overdue/i.test(c.query) ? directOverdueSO.data.totalOrders : directPendingSO.data.totalOrders;
            const gotCount = res.data?.totalOrders ?? res.data?.count;
            if (gotCount !== expCount) throw new Error(`SO count mismatch with register: got ${gotCount}, register has ${expCount}`);
          }
        } else if (c.category === 'unsupported_refusal') {
          if (!res.reply || res.reply.length < 15) throw new Error(`Expected refusal/help response, got "${res.reply}"`);
        } else if (c.expectedLimit !== undefined) {
          const rowCount = res.table?.rows?.length ?? 0;
          if (rowCount !== c.expectedLimit) throw new Error(`Expected limit ${c.expectedLimit}, got ${rowCount}`);
        }
        passedBehaviour++;
      }

      categoryPasses[c.category] = (categoryPasses[c.category] || 0) + 1;
      process.stdout.write('.');
    } catch (err) {
      failures.push({ id: c.id, query: c.query, error: err.message });
      process.stdout.write('F');
    }
  }

  // 2. Process multi-turn chains
  for (const ch of golden.cases.filter(c => c.steps)) {
    const convId = `golden-${ch.id}`;
    conversationMemory.clear(convId);

    for (const s of ch.steps) {
      try {
        const res = await runChatbotPipeline({
          pool,
          user,
          userId,
          convId,
          cleanMessage: s.query,
          isEntityChoice: false
        });

        if (s.expectedIntent && res.intent !== s.expectedIntent) {
          throw new Error(`Chain ${ch.id} step ${s.step} intent mismatch: expected "${s.expectedIntent}", got "${res.intent}"`);
        }

        if (s.verificationType === 'ERP-verified') {
          if (s.expectedBalance !== undefined && !res.reply.includes(s.expectedBalance)) {
            throw new Error(`Balance mismatch: expected ${s.expectedBalance}`);
          }
          if (s.expectedAmount !== undefined && !res.reply.includes(s.expectedAmount)) {
            throw new Error(`Amount mismatch: expected ${s.expectedAmount}`);
          }
          if (s.expectedSales !== undefined && Math.abs(res.data?.totalSales - s.expectedSales) > 0.05) {
            throw new Error(`Sales mismatch: expected ${s.expectedSales}`);
          }
          if (s.expectedOrders !== undefined && res.data?.totalOrders !== s.expectedOrders) {
            throw new Error(`Orders count mismatch: expected ${s.expectedOrders}`);
          }
          passedERP++;
        } else {
          if (s.dateDependent) {
            const expCount = directOverdueSO.data.totalOrders;
            const gotCount = res.data?.totalOrders ?? res.data?.count;
            if (gotCount !== expCount) throw new Error(`SO overdue mismatch in chain`);
          } else if (s.expectedLimit !== undefined) {
            const rows = res.table?.rows?.length || 0;
            if (rows !== s.expectedLimit) throw new Error(`Expected row limit ${s.expectedLimit}, got ${rows}`);
          }
          passedBehaviour++;
        }

        categoryPasses[ch.category] = (categoryPasses[ch.category] || 0) + 1;
        process.stdout.write('*');
      } catch (err) {
        failures.push({ id: `${ch.id}_step_${s.step}`, query: s.query, error: err.message });
        process.stdout.write('F');
      }
    }
  }

  console.log('\n\n====================================================');
  console.log('              GOLDEN FINAL TEST RESULTS             ');
  console.log('====================================================');
  console.log(`ERP-Verified Passed:    ${passedERP} / ${golden.meta.erpVerifiedCount}`);
  console.log(`Behaviour-Only Passed:  ${passedBehaviour} / ${golden.meta.behaviourOnlyCount}`);
  console.log(`Total Questions Passed: ${passedERP + passedBehaviour} / ${golden.meta.totalQuestions}`);
  console.log(`Failures:               ${failures.length}\n`);

  console.log('CATEGORY BREAKDOWN:');
  for (const [cat, cnt] of Object.entries(golden.meta.categoryBreakdown)) {
    console.log(`  - ${cat.padEnd(22)}: ${categoryPasses[cat] || 0} / ${cnt} passed`);
  }

  if (failures.length > 0) {
    console.error('\n❌ FAILURES:');
    for (const f of failures) {
      console.error(`- [${f.id}] "${f.query}": ${f.error}`);
    }
    process.exit(1);
  }

  console.log('\n✅ ALL GOLDEN FINAL QUESTIONS PASSED 100% PERFECTLY.\n');
  process.exit(0);
}

runGoldenFinal().catch(err => {
  console.error('Fatal error in golden runner:', err);
  process.exit(1);
});
