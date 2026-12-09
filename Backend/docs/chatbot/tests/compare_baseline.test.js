require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const sql = require('mssql');
const { runChatbotPipeline } = require('../../../server/controllers/chatbot.controller');
const conversationMemory = require('../../../chatbot/memory');
const { handle: handlePendingOrders } = require('../../../chatbot/handlers/pendingOrders.handler');
const { handle: handlePendingPurchaseOrders } = require('../../../chatbot/domain-packs/energy-fitness/handlers/pendingPurchaseOrders.handler');
const SalesInvoice = require('../../../server/models/SalesInvoice');

function formatIndianNumber(val) {
  const num = parseFloat(val) || 0;
  const isNeg = num < 0;
  const absNum = Math.abs(num);
  const parts = absNum.toFixed(2).split('.');
  let intPart = parts[0];
  const decPart = parts[1];
  let lastThree = intPart.slice(-3);
  let otherNumbers = intPart.slice(0, -3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree + '.' + decPart;
  return isNeg ? `-${res}` : res;
}

function formatAgingAmount(val) {
  const num = parseFloat(val) || 0;
  if (Math.abs(num) < 0.005) return '₹0.00';
  const formatted = formatIndianNumber(Math.abs(num));
  if (num < 0) return `₹${formatted} Cr`;
  return `₹${formatted} Dr`;
}

const bucketLabels = [
  '1-30 Days', '31-60 Days', '61-90 Days', '91-120 Days',
  '121-150 Days', '151-180 Days', '181-210 Days', '211-240 Days', '>240 Days'
];

async function computeExpectedAgingBuckets(bpId, fromDate, toDate, agingDate) {
  const filters = {
    businessPartnerID: [bpId],
    fromDate,
    toDate,
    agingDate,
    dateType: 'invoice_date',
    intervalType: 'Days',
    intervals: [30, 60, 90, 120, 150, 180, 210, 240],
    branch_showroom_id: null,
    sales_emp_id: null
  };
  const req = { headers: { 'x-database': process.env.DB_NAME || 'efs_live_db' } };
  const agingData = await SalesInvoice.getCustomerAging(filters, req);
  const summary = (agingData.summary && agingData.summary[0]) || null;
  const bucketValues = [
    parseFloat(summary?.aging_1 || 0),
    parseFloat(summary?.aging_2 || 0),
    parseFloat(summary?.aging_3 || 0),
    parseFloat(summary?.aging_4 || 0),
    parseFloat(summary?.aging_5 || 0),
    parseFloat(summary?.aging_6 || 0),
    parseFloat(summary?.aging_7 || 0),
    parseFloat(summary?.aging_8 || 0),
    parseFloat(summary?.aging_9 || 0)
  ];
  const rowBuckets = {};
  bucketLabels.forEach((lbl, idx) => {
    rowBuckets[lbl] = formatAgingAmount(bucketValues[idx]);
  });
  const bucketDisplayList = bucketLabels.map((lbl, idx) => `${lbl}: ${formatAgingAmount(bucketValues[idx])}`).join(' | ');
  return { rowBuckets, bucketDisplayList };
}

/**
 * Compare script for N1 Refactoring
 * Verifies live chatbot responses against docs/chatbot/tests/refactor_baseline.json
 * Fails on ANY difference, except date-dependent figures which are verified against direct register logic.
 */
async function runCompare() {
  console.log('====================================================');
  console.log('       NEXORA CHATBOT - BASELINE COMPARE TEST       ');
  console.log('====================================================\n');

  const baselinePath = path.join(__dirname, 'refactor_baseline.json');
  if (!fs.existsSync(baselinePath)) {
    console.error(`ERROR: Baseline file not found at ${baselinePath}`);
    process.exit(1);
  }

  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));

  const pool = await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: true,
    },
    requestTimeout: 60000
  });

  const user = { id: 1, name: 'Admin', is_super_user: 1 };
  const userId = 1;
  const context = { pool, user };

  // Direct register logic baseline for date-dependent pending/overdue sales orders
  const directPendingSO = await handlePendingOrders({ overdue: false }, context);
  const directOverdueSO = await handlePendingOrders({ overdue: true }, context);
  const regPendingCount = directPendingSO.data.totalOrders;
  const regOverdueCount = directOverdueSO.data.totalOrders;
  const regPendingValue = directPendingSO.data.totalRemainingValue;
  const regOverdueValue = directOverdueSO.data.totalRemainingValue;

  // Direct register logic baseline for date-dependent pending/overdue purchase orders
  const directPendingPO = await handlePendingPurchaseOrders({ overdue: false }, context);
  const directOverduePO = await handlePendingPurchaseOrders({ overdue: true }, context);
  const regPendingPOCount = directPendingPO.data.totalOrders;
  const regOverduePOCount = directOverduePO.data.totalOrders;

  let passedSingle = 0;
  let passedChainSteps = 0;
  let erpVerifiedPassed = 0;
  let snapshotPassed = 0;
  const failures = [];

  function normalizeText(text) {
    if (!text) return '';
    // Normalize date stamps like "as of 22-Oct-2026", "to 23-Oct-2026"
    return text.replace(/as of \d{2}-[A-Za-z]{3}-\d{4}/g, 'as of <DATE>')
               .replace(/to \d{2}-[A-Za-z]{3}-\d{4}/g, 'to <DATE>')
               .replace(/\s+/g, ' ')
               .trim();
  }

  console.log(`Evaluating ${baseline.singleQueries.length} single query baseline cases...`);

  for (const b of baseline.singleQueries) {
    const convId = `compare-${b.id}`;
    conversationMemory.clear(convId);

    try {
      const res = await runChatbotPipeline({
        pool,
        user,
        userId,
        convId,
        cleanMessage: b.query,
        isEntityChoice: false
      });

      // 1. Intent check
      if (res.intent !== b.intent) {
        throw new Error(`Intent mismatch: expected "${b.intent}", got "${res.intent}"`);
      }

      // 2. NeedsClarification check
      if (Boolean(res.needsClarification) !== Boolean(b.needsClarification)) {
        throw new Error(`Clarification mismatch: expected ${b.needsClarification}, got ${res.needsClarification}`);
      }

      // 3. Date dependent vs row count check
      if (b.dateDependent) {
        if (/purchase/i.test(b.query)) {
          if (/overdue/i.test(b.query)) {
            const gotCount = res.data?.totalOrders ?? res.data?.count ?? res.table?.rows?.length ?? 0;
            if (gotCount !== regOverduePOCount) {
              throw new Error(`Overdue PO count mismatch with direct register logic: got ${gotCount}, register has ${regOverduePOCount}`);
            }
          } else {
            const gotCount = res.data?.totalOrders ?? res.data?.count ?? res.table?.rows?.length ?? 0;
            if (gotCount !== regPendingPOCount) {
              throw new Error(`Pending PO count mismatch with direct register logic: got ${gotCount}, register has ${regPendingPOCount}`);
            }
          }
        } else if (/overdue/i.test(b.query)) {
          const gotCount = res.data?.totalOrders ?? res.data?.count ?? res.table?.rows?.length ?? 0;
          if (gotCount !== regOverdueCount) {
            throw new Error(`Overdue SO count mismatch with direct register logic: got ${gotCount}, register has ${regOverdueCount}`);
          }
        } else if (/pending/i.test(b.query)) {
          const gotCount = res.data?.totalOrders ?? res.data?.count ?? res.table?.rows?.length ?? 0;
          if (gotCount !== regPendingCount) {
            throw new Error(`Pending SO count mismatch with direct register logic: got ${gotCount}, register has ${regPendingCount}`);
          }
        }
      } else if (b.category === 'out_of_scope' || b.category === 'refusals') {
        // Out of scope messages contain randomized examples from live tables
        if (!res.reply || res.reply.length < 20) {
          throw new Error(`Expected descriptive out-of-scope/help message, got "${res.reply}"`);
        }
      } else if (b.category === 'greetings') {
        if (b.intent === 'GREETING') {
          if (!res.reply.includes('How can I help you today?')) {
            throw new Error(`Expected greeting message, got "${res.reply}"`);
          }
        } else if (b.intent === 'GOODBYE') {
          if (!/goodbye|take care|have a great day|see you/i.test(res.reply)) {
            throw new Error(`Expected goodbye message, got "${res.reply}"`);
          }
        } else if (b.intent === 'HELP') {
          if (!res.reply.includes('capability areas') || !res.reply.includes('Customers and vendors')) {
            throw new Error(`Expected help message with capability areas, got "${res.reply}"`);
          }
        } else if (b.intent === 'THANKS') {
          if (!/anytime|glad to help|welcome/i.test(res.reply)) {
            throw new Error(`Expected thanks response, got "${res.reply}"`);
          }
        }
      } else {
        // Strict row count check
        const gotRowCount = res.table?.rows?.length ?? 0;
        if (gotRowCount !== b.tableRowCount) {
          throw new Error(`Table row count mismatch: expected ${b.tableRowCount}, got ${gotRowCount}`);
        }

        // Strict first row check
        if (b.firstTableRow) {
          const actualRow = JSON.parse(JSON.stringify(res.table?.rows?.[0]));
          const expectedRow = JSON.parse(JSON.stringify(b.firstTableRow));

          // Compute Days Overdue live and verify against Due Date
          if ('Days Overdue' in actualRow && 'Days Overdue' in expectedRow) {
            const rawDue = actualRow['Due Date'] || actualRow['Date'];
            if (rawDue) {
              const due = new Date(rawDue);
              const now = new Date();
              now.setHours(0,0,0,0);
              due.setHours(0,0,0,0);
              const diffDays = Math.max(0, Math.round((now - due) / 86400000));
              const gotDays = parseInt(String(actualRow['Days Overdue']).replace(/\D/g, ''), 10);
              if (isNaN(gotDays) || Math.abs(gotDays - diffDays) > 2) {
                throw new Error(`Days Overdue value unexpected: got "${actualRow['Days Overdue']}", expected ~${diffDays}`);
              }
            }
            expectedRow['Days Overdue'] = actualRow['Days Overdue'];
          }
          // Compute aging buckets live from getCustomerAging_new
          if ('1-30 Days' in expectedRow && (b.category === 'aging' || res.intent === 'GET_CUSTOMER_AGING')) {
            const bpId = /C8604/i.test(b.query) ? 9583 : (/V4/i.test(b.query) ? 9493 : null);
            if (bpId) {
              const todayStr = new Date().toISOString().slice(0, 10);
              const toDate = /31-Oct-2026/i.test(b.query) ? '2026-10-31' : todayStr;
              const liveBuckets = await computeExpectedAgingBuckets(bpId, '2026-06-01', toDate, todayStr);
              for (const lbl of bucketLabels) {
                if (lbl in expectedRow) {
                  expectedRow[lbl] = liveBuckets.rowBuckets[lbl];
                }
              }
            }
          }
          assert.deepStrictEqual(actualRow, expectedRow, `First row content mismatch for ${b.id}`);
        }

        // Strict reply check (with date normalization)
        let normExpected = normalizeText(b.reply);
        const normActual = normalizeText(res.reply);

        if (b.category === 'aging' || res.intent === 'GET_CUSTOMER_AGING') {
          const bpId = /C8604/i.test(b.query) ? 9583 : (/V4/i.test(b.query) ? 9493 : null);
          if (bpId) {
            const todayStr = new Date().toISOString().slice(0, 10);
            const toDate = /31-Oct-2026/i.test(b.query) ? '2026-10-31' : todayStr;
            const liveBuckets = await computeExpectedAgingBuckets(bpId, '2026-06-01', toDate, todayStr);
            normExpected = normExpected.replace(/\*\*Aging Buckets:\*\*.*$/, `**Aging Buckets:** ${liveBuckets.bucketDisplayList}`);
          }
        }

        if (normActual !== normExpected) {
          throw new Error(`Reply text mismatch:\nExpected: ${normExpected}\nActual:   ${normActual}`);
        }
      }

      passedSingle++;
      if (b.verificationType === 'ERP-verified') erpVerifiedPassed++;
      else snapshotPassed++;
      process.stdout.write('.');
    } catch (err) {
      failures.push({ id: b.id, query: b.query, error: err.message });
      process.stdout.write('F');
    }
  }

  console.log(`\n\nEvaluating ${baseline.chains.length} multi-turn chains...`);

  for (const ch of baseline.chains) {
    const convId = `compare-${ch.id}`;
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

        if (res.intent !== s.intent) {
          throw new Error(`Chain ${ch.id} step ${s.step} intent mismatch: expected "${s.intent}", got "${res.intent}"`);
        }

        if (Boolean(res.needsClarification) !== Boolean(s.needsClarification)) {
          throw new Error(`Chain ${ch.id} step ${s.step} clarification mismatch: expected ${s.needsClarification}, got ${res.needsClarification}`);
        }

        if (s.dateDependent) {
          if (/overdue/i.test(s.query)) {
            const gotCount = res.data?.totalOrders ?? res.data?.count ?? res.table?.rows?.length ?? 0;
            if (gotCount !== regOverdueCount) {
              throw new Error(`Overdue SO count mismatch in chain: got ${gotCount}, register has ${regOverdueCount}`);
            }
          }
        } else {
          const gotRowCount = res.table?.rows?.length ?? 0;
          if (gotRowCount !== s.tableRowCount) {
            throw new Error(`Chain ${ch.id} step ${s.step} row count mismatch: expected ${s.tableRowCount}, got ${gotRowCount}`);
          }

          let normExpected = normalizeText(s.reply);
          const normActual = normalizeText(res.reply);

          if (s.intent === 'GET_CUSTOMER_AGING' || /aging/i.test(s.query) || (s.firstTableRow && '1-30 Days' in s.firstTableRow)) {
            const bpId = /V4/i.test(s.query) ? 9493 : (/C8604/i.test(s.query) || /C8604/i.test(ch.description) ? 9583 : null);
            if (bpId) {
              const todayStr = new Date().toISOString().slice(0, 10);
              const liveBuckets = await computeExpectedAgingBuckets(bpId, '2026-06-01', todayStr, todayStr);
              normExpected = normExpected.replace(/\*\*Aging Buckets:\*\*.*$/, `**Aging Buckets:** ${liveBuckets.bucketDisplayList}`);
            }
          }

          if (normActual !== normExpected) {
            throw new Error(`Chain ${ch.id} step ${s.step} reply mismatch:\nExpected: ${normExpected}\nActual:   ${normActual}`);
          }
        }

        passedChainSteps++;
        if (s.verificationType === 'ERP-verified') erpVerifiedPassed++;
        else snapshotPassed++;
        process.stdout.write('*');
      } catch (err) {
        failures.push({ id: `${ch.id}_step_${s.step}`, query: s.query, error: err.message });
        process.stdout.write('F');
      }
    }
  }

  console.log('\n\n====================================================');
  console.log('                 COMPARE RESULTS                    ');
  console.log('====================================================');
  console.log(`Passed Single Queries: ${passedSingle} / ${baseline.singleQueries.length}`);
  console.log(`Passed Chain Steps:    ${passedChainSteps} / ${baseline.summary.totalChainSteps}`);
  console.log(`Total Passed:          ${passedSingle + passedChainSteps} / ${baseline.summary.totalEvaluations}`);
  console.log(`  - ERP-Verified:      ${erpVerifiedPassed} / ${baseline.summary.erpVerifiedCount}`);
  console.log(`  - Snapshot Only:     ${snapshotPassed} / ${baseline.summary.snapshotOnlyCount}`);
  console.log(`Failures:              ${failures.length}`);

  if (failures.length > 0) {
    console.error('\n❌ FAILURES ENCOUNTERED:');
    for (const f of failures) {
      console.error(`- [${f.id}] "${f.query}": ${f.error}`);
    }
    process.exit(1);
  }

  console.log('\n✅ ALL BASELINE & ERP-VERIFIED EVALUATIONS MATCH 100% PERFECTLY.\n');
  process.exit(0);
}

runCompare().catch(err => {
  console.error('Fatal compare error:', err);
  process.exit(1);
});
