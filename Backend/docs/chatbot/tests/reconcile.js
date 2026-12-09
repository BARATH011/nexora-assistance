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
 * RECONCILIATION SCRIPT
 * docs/chatbot/tests/reconcile.js
 *
 * Re-runs every ERP-verified item and prints PASS/FAIL with the actual retrieved value.
 * Compares date-dependent figures (overdue/pending SO & PO) against direct register logic.
 */
async function runReconcile() {
  console.log('========================================================================');
  console.log('         NEXORA ERP CHATBOT - DATA RECONCILIATION AUDIT         ');
  console.log('========================================================================\n');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log(`Database : ${process.env.DB_NAME} on ${process.env.DB_SERVER}\n`);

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

  const results = [];

  function record(metric, query, expected, actual, pass, note = '') {
    results.push({ metric, query, expected, actual, pass, note });
    const tag = pass ? ' PASS ' : ' FAIL ';
    const color = pass ? '\x1b[32m' : '\x1b[31m';
    console.log(`${color}[${tag}]\x1b[0m ${metric.padEnd(38)} | Value: ${actual} | Target: ${expected}${note ? ' (' + note + ')' : ''}`);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PART 1: CORE SCREEN-CONFIRMED ERP VERIFIED TARGETS
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n--- PART 1: SCREEN-CONFIRMED ERP REGISTERS ---');

  // 1. Users: 37
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-usr', cleanMessage: 'how many users', isEntityChoice: false });
    const cnt = res.data?.count;
    record('Active Users Count', 'how many users', '37 users', `${cnt} users`, cnt === 37);
  }

  // 2. Employees: 69
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-emp', cleanMessage: 'how many employees', isEntityChoice: false });
    const cnt = res.data?.count;
    record('Active Employees Count', 'how many employees', '69 employees', `${cnt} employees`, cnt === 69);
  }

  // 3. Balance C8604: 2,53,49,970.05 Dr
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-c8604', cleanMessage: 'balance of C8604', isEntityChoice: false });
    const hasAmt = res.reply.includes('2,53,49,970.05 Dr');
    record('Customer Balance C8604', 'balance of C8604', '₹ 2,53,49,970.05 Dr', hasAmt ? '₹ 2,53,49,970.05 Dr' : res.reply, hasAmt);
  }

  // 4. Balance C8514: 11,800.00 Cr
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-c8514', cleanMessage: 'balance of C8514', isEntityChoice: false });
    const hasAmt = res.reply.includes('11,800.00 Cr');
    record('Customer Balance C8514 (V4)', 'balance of C8514', '₹ 11,800.00 Cr', hasAmt ? '₹ 11,800.00 Cr' : res.reply, hasAmt);
  }

  // 5. Balance C0823: 30,420.00 Dr
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-c0823', cleanMessage: 'balance of C0823', isEntityChoice: false });
    const hasAmt = res.reply.includes('30,420.00 Dr');
    record('Customer Balance C0823', 'balance of C0823', '₹ 30,420.00 Dr', hasAmt ? '₹ 30,420.00 Dr' : res.reply, hasAmt);
  }

  // 6. Balance C12308: 0.00 Settled
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-c12308', cleanMessage: 'balance of C12308', isEntityChoice: false });
    const hasAmt = res.reply.includes('₹0.00') && res.reply.includes('Settled');
    record('Customer Balance C12308', 'balance of C12308', '₹0.00 Settled', hasAmt ? '₹0.00 (Settled)' : res.reply, hasAmt);
  }

  // 7. VinothKumar Sales FY 2026-27: 1,76,69,181.88 across 34 invoices
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-vk-fy', cleanMessage: 'VinothKumar total sales this year', isEntityChoice: false });
    const total = res.data?.totalSales;
    const invCount = res.data?.invoiceCount;
    const pass = Math.abs(total - 17669181.88) < 0.05 && invCount === 34;
    record('VinothKumar Sales FY 26-27', 'VinothKumar total sales this year', '₹ 1,76,69,181.88 (34 inv)', `₹ ${total?.toLocaleString('en-IN', {minimumFractionDigits: 2})} (${invCount} inv)`, pass);
  }

  // 8. VinothKumar September 2026 Sales: 41,55,775.06 across 8 invoices
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-vk-sep', cleanMessage: 'sales of VinothKumar in September', isEntityChoice: false });
    const total = res.data?.totalSales;
    const invCount = res.data?.invoiceCount;
    const pass = Math.abs(total - 4155775.06) < 0.05 && invCount === 8;
    record('VinothKumar Sept 2026 Sales', 'sales of VinothKumar in September', '₹ 41,55,775.06 (8 inv)', `₹ ${total?.toLocaleString('en-IN', {minimumFractionDigits: 2})} (${invCount} inv)`, pass);
  }

  // 9. Arun September 2026 Sales: 22,40,480.26 across 16 invoices
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-arun-sep', cleanMessage: 'sales of Arun in September', isEntityChoice: false });
    const total = res.data?.totalSales;
    const invCount = res.data?.invoiceCount;
    const pass = Math.abs(total - 2240480.26) < 0.05 && invCount === 16;
    record('Arun Sept 2026 Sales', 'sales of Arun in September', '₹ 22,40,480.26 (16 inv)', `₹ ${total?.toLocaleString('en-IN', {minimumFractionDigits: 2})} (${invCount} inv)`, pass);
  }

  // 10. Customers with balance above 5 lakh: 41 customers
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-amt-5l', cleanMessage: 'customers with balance above 5 lakh', isEntityChoice: false });
    const cnt = Array.isArray(res.data) ? res.data.length : (res.data?.count ?? 0);
    const topRow = res.table?.rows?.[0];
    const pass = (cnt === 41 || res.reply.includes('41 customers')) && topRow?.Code === 'C2277';
    record('Customers with Balance > 5 Lakh', 'customers with balance above 5 lakh', '41 customers (Top: C2277)', `${cnt} customers (Top: ${topRow?.Code})`, pass);
  }

  // 11. Stock of IC2021ELITE: 7 units valued at 5,21,069.36
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-stk-ic', cleanMessage: 'stock of item IC2021ELITE', isEntityChoice: false });
    const qty = res.data?.totalAvailable;
    const val = res.data?.totalValue;
    const pass = qty === 7 && Math.abs(val - 521069.36) < 0.05;
    record('Stock Level IC2021ELITE', 'stock of item IC2021ELITE', '7 units (₹ 5,21,069.36)', `${qty} units (₹ ${val?.toLocaleString('en-IN', {minimumFractionDigits: 2})})`, pass);
  }

  // 12. Pending Sales Orders: 188 orders, 2,164 lines, 9,90,26,986.91
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-so', cleanMessage: 'pending sales orders', isEntityChoice: false });
    const orders = res.data?.totalOrders;
    const lines = res.data?.totalLines;
    const val = res.data?.totalRemainingValue;
    const pass = orders === 188 && lines === 2164 && Math.abs(val - 99026986.91) < 0.05;
    record('Pending Sales Orders Register', 'pending sales orders', '188 orders, 2164 lines, ₹9,90,26,986.91', `${orders} orders, ${lines} lines, ₹${val?.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, pass);
  }

  // 13. Pending Purchase Orders: 22 orders, 262 lines, 27,13,079.46 excl (28,18,994.60 incl)
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-po', cleanMessage: 'pending purchase orders', isEntityChoice: false });
    const orders = res.data?.totalOrders;
    const lines = res.data?.totalLines;
    const val = res.data?.totalRemainingValue;
    const pass = orders === 22 && lines === 262 && Math.abs(val - 2713079.46) < 0.05 && res.reply.includes('28,18,994.60');
    record('Pending Purchase Orders Register', 'pending purchase orders', '22 orders, 262 lines, ₹27,13,079.46 excl', `${orders} orders, ${lines} lines, ₹${val?.toLocaleString('en-IN', {minimumFractionDigits: 2})} excl`, pass);
  }

  // 14. Customer Aging V4 FITNESS: 11,800.00 Cr
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-v4-age', cleanMessage: 'customer aging of V4 FITNESS', isEntityChoice: false });
    const hasAmt = res.reply.includes('11,800.00 Cr');
    record('Customer Aging V4 FITNESS', 'customer aging of V4 FITNESS', '₹ 11,800.00 Cr', hasAmt ? '₹ 11,800.00 Cr' : res.reply, hasAmt);
  }

  // 15. Customer Aging C8604: 2,53,49,970.05 Dr (2 open items)
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-c8604-age', cleanMessage: 'aging of C8604', isEntityChoice: false });
    const hasBal = res.reply.includes('2,53,49,970.05 Dr');
    const hasItems = res.reply.includes('2 open items');
    record('Customer Aging C8604', 'aging of C8604', '₹ 2,53,49,970.05 Dr (2 open items)', hasBal && hasItems ? '₹ 2,53,49,970.05 Dr (2 open items)' : res.reply, hasBal && hasItems);
  }

  // 16. Incoming Payments Recency Order: 1148, 1147, 1146, 1145, 1144
  {
    const res = await runChatbotPipeline({ pool, user, userId, convId: 'rec-pmt-5', cleanMessage: 'latest 5 incoming payments', isEntityChoice: false });
    const actualOrder = (res.table?.rows || []).map(r => r.incoming_no);
    const expectedOrder = ['1148', '1147', '1146', '1145', '1144'];
    const pass = JSON.stringify(actualOrder) === JSON.stringify(expectedOrder);
    record('Incoming Payments Recency Order', 'latest 5 incoming payments', expectedOrder.join(', '), actualOrder.join(', '), pass);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PART 2: DATE-DEPENDENT FIGURES VS DIRECT REGISTER LOGIC
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n--- PART 2: DATE-DEPENDENT REGISTER LOGIC AUDIT ---');

  // Direct register computations
  const directPendingSO = await handlePendingOrders({ overdue: false }, context);
  const directOverdueSO = await handlePendingOrders({ overdue: true }, context);
  const directPendingPO = await handlePendingPurchaseOrders({ overdue: false }, context);
  const directOverduePO = await handlePendingPurchaseOrders({ overdue: true }, context);

  // 17. Live Overdue Sales Orders
  {
    const botOverdueSO = await runChatbotPipeline({ pool, user, userId, convId: 'rec-live-so-od', cleanMessage: 'overdue sales orders', isEntityChoice: false });
    const botCount = botOverdueSO.data?.totalOrders;
    const botVal = botOverdueSO.data?.totalRemainingValue;
    const regCount = directOverdueSO.data?.totalOrders;
    const regVal = directOverdueSO.data?.totalRemainingValue;
    const pass = botCount === regCount && Math.abs(botVal - regVal) < 0.05;
    record('Live Overdue Sales Orders', 'overdue sales orders', `${regCount} orders, ₹${regVal?.toFixed(2)}`, `${botCount} orders, ₹${botVal?.toFixed(2)}`, pass, 'Matched direct register logic');
  }

  // 18. Live Pending Sales Orders
  {
    const botPendingSO = await runChatbotPipeline({ pool, user, userId, convId: 'rec-live-so-pend', cleanMessage: 'pending sales orders', isEntityChoice: false });
    const botCount = botPendingSO.data?.totalOrders;
    const regCount = directPendingSO.data?.totalOrders;
    const pass = botCount === regCount;
    record('Live Pending Sales Orders Count', 'pending sales orders', `${regCount} orders`, `${botCount} orders`, pass, 'Matched direct register logic');
  }

  // 19. Live Overdue Purchase Orders
  {
    const botOverduePO = await runChatbotPipeline({ pool, user, userId, convId: 'rec-live-po-od', cleanMessage: 'overdue purchase orders', isEntityChoice: false });
    const botCount = botOverduePO.data?.totalOrders;
    const botVal = botOverduePO.data?.totalRemainingValue;
    const regCount = directOverduePO.data?.totalOrders;
    const regVal = directOverduePO.data?.totalRemainingValue;
    const pass = botCount === regCount && Math.abs(botVal - regVal) < 0.05;
    record('Live Overdue Purchase Orders', 'overdue purchase orders', `${regCount} orders, ₹${regVal?.toFixed(2)}`, `${botCount} orders, ₹${botVal?.toFixed(2)}`, pass, 'Matched direct register logic');
  }

  // 20. Live Pending Purchase Orders
  {
    const botPendingPO = await runChatbotPipeline({ pool, user, userId, convId: 'rec-live-po-pend', cleanMessage: 'pending purchase orders', isEntityChoice: false });
    const botCount = botPendingPO.data?.totalOrders;
    const regCount = directPendingPO.data?.totalOrders;
    const pass = botCount === regCount;
    record('Live Pending Purchase Orders Count', 'pending purchase orders', `${regCount} orders`, `${botCount} orders`, pass, 'Matched direct register logic');
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PART 3: FOLLOW-UP CHAIN MULTI-TURN RECONCILIATION
  // ───────────────────────────────────────────────────────────────────────────
  console.log('\n--- PART 3: FOLLOW-UP CHAIN AUDIT ---');

  // Chain 1: [balance of C8604 -> and its aging -> what about V4 FITNESS?]
  {
    const convId = 'rec-ch1';
    conversationMemory.clear(convId);
    const s1 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'balance of C8604', isEntityChoice: false });
    const s2 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'and its aging', isEntityChoice: false });
    const s3 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'what about V4 FITNESS?', isEntityChoice: false });

    const p1 = s1.reply.includes('2,53,49,970.05 Dr') && s1.intent === 'GET_ACCOUNT_BALANCE';
    const p2 = s2.reply.includes('2,53,49,970.05 Dr') && s2.intent === 'GET_CUSTOMER_AGING';
    const p3 = s3.reply.includes('11,800.00 Cr') && s3.intent === 'GET_CUSTOMER_AGING';

    record('Chain 1 Step 1 (C8604 Balance)', 'balance of C8604', 'GET_ACCOUNT_BALANCE (₹2,53,49,970.05 Dr)', `${s1.intent}`, p1);
    record('Chain 1 Step 2 (C8604 Aging)', 'and its aging', 'GET_CUSTOMER_AGING (₹2,53,49,970.05 Dr)', `${s2.intent}`, p2);
    record('Chain 1 Step 3 (V4 Aging)', 'what about V4 FITNESS?', 'GET_CUSTOMER_AGING (₹11,800.00 Cr)', `${s3.intent}`, p3);
  }

  // Chain 3: [VinothKumar total sales this year -> and for September? -> what about Arun? -> and last month?]
  {
    const convId = 'rec-ch3';
    conversationMemory.clear(convId);
    const s1 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'VinothKumar total sales this year', isEntityChoice: false });
    const s2 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'and for September?', isEntityChoice: false });
    const s3 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'what about Arun?', isEntityChoice: false });
    const s4 = await runChatbotPipeline({ pool, user, userId, convId, cleanMessage: 'and last month?', isEntityChoice: false });

    const p1 = Math.abs(s1.data?.totalSales - 17669181.88) < 0.05;
    const p2 = Math.abs(s2.data?.totalSales - 4155775.06) < 0.05;
    const p3 = Math.abs(s3.data?.totalSales - 2240480.26) < 0.05;
    const p4 = Math.abs(s4.data?.totalSales - 2240480.26) < 0.05;

    record('Chain 3 Step 1 (VK FY)', 'VinothKumar total sales this year', '₹1,76,69,181.88', `₹${s1.data?.totalSales}`, p1);
    record('Chain 3 Step 2 (VK Sept)', 'and for September?', '₹41,55,775.06', `₹${s2.data?.totalSales}`, p2);
    record('Chain 3 Step 3 (Arun Sept)', 'what about Arun?', '₹22,40,480.26', `₹${s3.data?.totalSales}`, p3);
    record('Chain 3 Step 4 (Arun Last Month)', 'and last month?', '₹22,40,480.26', `₹${s4.data?.totalSales}`, p4);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PART 4: SUMMARY REPORT
  // ───────────────────────────────────────────────────────────────────────────
  const total = results.length;
  const passed = results.filter(r => r.pass).length;
  const failed = total - passed;

  console.log('\n========================================================================');
  console.log('                 RECONCILIATION AUDIT SUMMARY RESULTS                   ');
  console.log('========================================================================');
  console.log(`Total Reconciled Items: ${total}`);
  console.log(`Passed (100% Match)   : ${passed}`);
  console.log(`Failed                : ${failed}`);

  if (failed > 0) {
    console.error('\n❌ RECONCILIATION FAILURES DETECTED:');
    results.filter(r => !r.pass).forEach(f => {
      console.error(`- ${f.metric}: expected ${f.expected}, got ${f.actual}`);
    });
    process.exit(1);
  }

  console.log('\n✅ 100% RECONCILIATION PASS: All screen-verified ERP values, aging breakdowns,');
  console.log('   date-dependent register figures, and multi-turn chains reconcile perfectly.\n');
  process.exit(0);
}

runReconcile().catch(err => {
  console.error('Fatal reconciliation error:', err);
  process.exit(1);
});
