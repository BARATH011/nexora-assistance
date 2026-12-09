/**
 * Unit Tests for Nexora Chatbot Employee Filter Extractor & Resolver
 * Location: docs/chatbot/tests/employeeFilter.test.js
 * Run: node docs/chatbot/tests/employeeFilter.test.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const assert = require('assert');
const sql = require('mssql');
const { extractEmployeeFilterTerm, matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { resolveEmployeeFilter } = require('../../../chatbot/entityResolver');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');

async function getPool() {
  return await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: false, trustServerCertificate: true },
    requestTimeout: 60000
  });
}

console.log('Running Employee Filter Extractor & Resolver Unit Tests...\n');
let passedCount = 0;
let totalCount = 0;

function runSyncTest(name, fn) {
  totalCount++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

async function runAsyncTest(name, fn) {
  totalCount++;
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PART 1: EXTRACTOR UNIT TESTS (Pure regex/string logic, no DB needed)
// ─────────────────────────────────────────────────────────────────────────────

runSyncTest('1.1: BPO variations all extract as "BPO"', () => {
  const variations = [
    'BPO department',
    'BPO dept',
    'BPO team',
    'BPO employees',
    'employees of BPO',
    'BPO staff',
    'total employee in BPO department',
    'how many employees in bpo'
  ];

  for (const phrase of variations) {
    const extracted = extractEmployeeFilterTerm(phrase);
    assert(extracted, `Expected filter extraction for "${phrase}"`);
    assert.strictEqual(
      extracted.toLowerCase(),
      'bpo',
      `Expected "bpo" for "${phrase}", got "${extracted}"`
    );
  }
});

runSyncTest('1.2: General counts produce NO filter', () => {
  const noFilterPhrases = [
    'number of employees',
    'total employee',
    'total employees',
    'employee count',
    'count of employees'
  ];

  for (const phrase of noFilterPhrases) {
    const extracted = extractEmployeeFilterTerm(phrase);
    assert.strictEqual(
      extracted,
      null,
      `Expected null filter for "${phrase}", got "${extracted}"`
    );
  }
});

runSyncTest('1.3: "commercial sales department" extracts "commercial sales"', () => {
  const extracted1 = extractEmployeeFilterTerm('total employee in commercial sales department');
  assert.strictEqual(extracted1?.toLowerCase(), 'commercial sales');

  const extracted2 = extractEmployeeFilterTerm('commercial sales department');
  assert.strictEqual(extracted2?.toLowerCase(), 'commercial sales');
});

runSyncTest('1.4: matchSpecByKeywords routes employee counts correctly', () => {
  const spec1 = matchSpecByKeywords('total employee in BPO department');
  assert.strictEqual(spec1.task, 'count');
  assert.strictEqual(spec1.entity, 'employee');
  assert.strictEqual(spec1.filterTerm?.toLowerCase(), 'bpo');

  const spec2 = matchSpecByKeywords('number of employees');
  assert.strictEqual(spec2.task, 'count');
  assert.strictEqual(spec2.entity, 'employee');
  assert.strictEqual(spec2.filterTerm, null);

  const spec3 = matchSpecByKeywords('total employee in commercial sales department');
  assert.strictEqual(spec3.task, 'count');
  assert.strictEqual(spec3.entity, 'employee');
  assert.strictEqual(spec3.filterTerm?.toLowerCase(), 'commercial sales');
});

// ─────────────────────────────────────────────────────────────────────────────
// PART 2: DATABASE RESOLUTION & COUNT VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────

async function runDbTests() {
  let pool;
  try {
    pool = await getPool();
  } catch (err) {
    console.warn(`\n[WARN] Skipping DB-backed tests: ${err.message}`);
    console.log(`\nResults: ${passedCount}/${totalCount} tests passed.\n`);
    return;
  }

  const context = {
    pool,
    user: { id: 1, name: 'Admin', is_super_user: 1 }
  };

  await runAsyncTest('2.1: Resolves "BPO" to Department BPO and returns 5 active employees', async () => {
    const resolved = await resolveEmployeeFilter('BPO', pool);
    assert(resolved.match, 'Expected match for BPO');
    assert.strictEqual(resolved.kind, 'department');
    assert.strictEqual(resolved.match.name, 'BPO');

    const result = await compileAndExecuteSpec({ task: 'count', entity: 'employee', filterTerm: 'BPO' }, context);
    assert.strictEqual(result.data.count, 5);
    assert.strictEqual(result.data.filterName, 'BPO');
    assert.strictEqual(result.data.filterKind, 'department');
    assert(result.reply.includes('5 active employees in BPO (department)'));
  });

  await runAsyncTest('2.2: Resolves "commercial sales department" to Commercial Sales (count 8)', async () => {
    const resolved = await resolveEmployeeFilter('commercial sales department', pool);
    assert(resolved.match, 'Expected match for commercial sales department');
    assert.strictEqual(resolved.kind, 'department');
    assert.strictEqual(resolved.match.name, 'Commercial Sales');

    const result = await compileAndExecuteSpec({ task: 'count', entity: 'employee', filterTerm: 'commercial sales department' }, context);
    assert.strictEqual(result.data.count, 8);
    assert.strictEqual(result.data.filterName, 'Commercial Sales');
    assert(result.reply.includes('8 active employees in Commercial Sales (department)'));
  });

  await runAsyncTest('2.3: Resolves "Chennai Commercial" to Branch (count 3)', async () => {
    const resolved = await resolveEmployeeFilter('Chennai Commercial', pool);
    assert(resolved.match, 'Expected match for Chennai Commercial');
    assert.strictEqual(resolved.kind, 'branch');
    assert.strictEqual(resolved.match.name, 'Chennai Commercial');

    const result = await compileAndExecuteSpec({ task: 'count', entity: 'employee', filterTerm: 'Chennai Commercial' }, context);
    assert.strictEqual(result.data.count, 3);
    assert.strictEqual(result.data.filterName, 'Chennai Commercial');
    assert(result.reply.includes('3 active employees in Chennai Commercial (branch)'));
  });

  await runAsyncTest('2.4: Total employee count without filter is 69', async () => {
    const result = await compileAndExecuteSpec({ task: 'count', entity: 'employee' }, context);
    assert(result.reply.includes('69'));
  });

  await runAsyncTest('2.5: Unknown filter returns clarification options (top 10 departments)', async () => {
    const resolved = await resolveEmployeeFilter('NonExistentXYZDept', pool);
    assert(resolved.needsClarification, 'Expected needsClarification: true');
    assert(resolved.options && resolved.options.length > 0, 'Expected clarification options');
    assert(resolved.options.length <= 10, 'Expected at most 10 clarification options');
  });

  console.log(`\nResults: ${passedCount}/${totalCount} tests passed.\n`);
  try {
    await pool.close();
  } catch (e) {}
  if (passedCount !== totalCount) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runDbTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
