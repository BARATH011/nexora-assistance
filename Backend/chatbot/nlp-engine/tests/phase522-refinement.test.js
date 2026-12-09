/**
 * Phase 5.2.2 Targeted Disambiguation and Entity-Schema Refinement Test Suite
 * 
 * Verifies:
 * 1. BUG-5.2-01 Fix: Generic noun phrase disambiguation in verbal predicates.
 * 2. BUG-5.2-01 Fix: Product disambiguation vs human employee extraction.
 * 3. BUG-5.2-01 Fix: Preservation of genuine human employee names.
 * 4. BUG-5.2-01 Fix: Preservation of multi-word corporate customer names.
 * 5. BUG-5.2-02 Fix: Corporate possessive entity attachment to entities.company.
 * 6. BUG-5.2-02 Fix: Non-extraction of company owner as employee entity.
 * 7. BUG-5.2-03 Fix: Polymorphic getSchema() API (3-arg, 2-arg, options-object, schemaId).
 * 8. Strict Security Invariants (resolutionStatus: "UNRESOLVED", resolvedId: null).
 */

const assert = require('assert');
const {
  processQuery,
  buildAst,
  validateAst,
  validateSlots,
  getSchema,
  extractEntities
} = require('../index');

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    return true;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    return false;
  }
}

function run() {
  console.log('\n--- Running Phase 5.2.2 Targeted Refinement Tests ---');
  let passed = 0;
  let total = 0;

  // ==========================================
  // SECTION 1: Generic Noun Phrase Disambiguation (BUG-5.2-01)
  // ==========================================
  const genericQueries = [
    'Did the customer sell?',
    'Did a customer sell?',
    'Did the sales team sell?',
    'Did the warehouse sell?',
    'Did the company sell?',
    'Did the product sell?',
    'Did an employee sell?',
    'Did the manager sell?',
    'Did the department sell?',
    'Did the branch sell?'
  ];

  genericQueries.forEach((q, idx) => {
    total++;
    if (test(`1.${idx + 1} Generic noun phrase "${q}" is NOT extracted as EMPLOYEE`, () => {
      const res = processQuery(q);
      assert.strictEqual(
        res.ast.entities.employee,
        null,
        `Expected employee to be null for "${q}", got "${res.ast.entities.employee ? res.ast.entities.employee.originalText : ''}"`
      );
    })) passed++;
  });

  // ==========================================
  // SECTION 2: Product Disambiguation in Verbal Predicates (BUG-5.2-01)
  // ==========================================
  total++;
  if (test('2.1 "Did the treadmill sell?" extracts product, not employee', () => {
    const res = processQuery('Did the treadmill sell?');
    assert.strictEqual(res.ast.entities.employee, null, 'Must NOT extract employee');
    assert.ok(res.ast.entities.product, 'Must extract product entity');
    assert.strictEqual(res.ast.entities.product.resolutionStatus, 'UNRESOLVED');
  })) passed++;

  total++;
  if (test('2.2 "Did the dumbbell sell?" extracts product, not employee', () => {
    const res = processQuery('Did the dumbbell sell?');
    assert.strictEqual(res.ast.entities.employee, null, 'Must NOT extract employee');
    assert.ok(res.ast.entities.product, 'Must extract product entity');
    assert.strictEqual(res.ast.entities.product.resolutionStatus, 'UNRESOLVED');
  })) passed++;

  // ==========================================
  // SECTION 3: Genuine Employee Name Extraction Preservation
  // ==========================================
  const employeeQueries = [
    { q: 'Did Priya sell?', name: 'Priya' },
    { q: 'Did Arun sell?', name: 'Arun' },
    { q: 'Did Mohammed sell?', name: 'Mohammed' },
    { q: 'How much did Priya sell last month?', name: 'Priya' },
    { q: 'Did employee EMP-102 sell?', name: 'EMP-102' }
  ];

  employeeQueries.forEach((tc, idx) => {
    total++;
    if (test(`3.${idx + 1} Genuine employee "${tc.q}" extracts "${tc.name}"`, () => {
      const res = processQuery(tc.q);
      assert.ok(res.ast.entities.employee, `Must extract employee for "${tc.q}"`);
      assert.strictEqual(res.ast.entities.employee.originalText, tc.name);
      assert.strictEqual(res.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
      assert.strictEqual(res.ast.entities.employee.resolvedId, null);
    })) passed++;
  });

  // ==========================================
  // SECTION 4: Multi-Word Corporate Customer Extraction Preservation
  // ==========================================
  const corporateQueries = [
    { q: 'Did Theva Enterprises sell?', name: 'Theva Enterprises' },
    { q: 'Did Skale Fitness sell?', name: 'Skale Fitness' },
    { q: 'Did ABC Technologies sell?', name: 'ABC Technologies' },
    { q: 'Did Apex Logistics India Private Limited sell?', name: 'Apex Logistics India Private Limited' }
  ];

  corporateQueries.forEach((tc, idx) => {
    total++;
    if (test(`4.${idx + 1} Corporate query "${tc.q}" extracts customer "${tc.name}"`, () => {
      const res = processQuery(tc.q);
      assert.strictEqual(res.ast.entities.employee, null, 'Must NOT extract employee');
      assert.ok(res.ast.entities.customer, `Must extract customer for "${tc.q}"`);
      assert.strictEqual(res.ast.entities.customer.originalText, tc.name);
      assert.strictEqual(res.ast.scope, 'CUSTOMER');
      assert.strictEqual(res.ast.provenance.isSupported, false);
    })) passed++;
  });

  // ==========================================
  // SECTION 5: Corporate Possessive Entity Attachment (BUG-5.2-02)
  // ==========================================
  total++;
  if (test('5.1 "Arun\'s company sales" attaches company entity and sets scope: COMPANY', () => {
    const res = processQuery("Arun's company sales");
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.ok(res.ast.entities.company, 'Must attach company entity');
    assert.strictEqual(res.ast.entities.company.originalText, "Arun's company");
    assert.strictEqual(res.ast.entities.company.type, 'COMPANY');
    assert.strictEqual(res.ast.entities.company.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(res.ast.entities.company.resolvedId, null);
    assert.deepStrictEqual(res.ast.entities.company.candidateMatches, []);
    assert.strictEqual(res.ast.entities.employee, null, 'Owner must NOT be extracted as employee');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('5.2 "Priya\'s company turnover" attaches company entity and sets scope: COMPANY', () => {
    const res = processQuery("Priya's company turnover");
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.ok(res.ast.entities.company, 'Must attach company entity');
    assert.strictEqual(res.ast.entities.company.originalText, "Priya's company");
    assert.strictEqual(res.ast.entities.employee, null, 'Owner must NOT be extracted as employee');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('5.3 "Arun\'s company sold this month" attaches company entity and sets scope: COMPANY', () => {
    const res = processQuery("Arun's company sold this month");
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.ok(res.ast.entities.company, 'Must attach company entity');
    assert.strictEqual(res.ast.entities.company.originalText, "Arun's company");
    assert.strictEqual(res.ast.entities.employee, null);
    assert.strictEqual(res.ast.provenance.isSupported, false);
  })) passed++;

  total++;
  if (test('5.4 "The company owned by Arun" attaches company entity and sets scope: COMPANY', () => {
    const res = processQuery("The company owned by Arun");
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.ok(res.ast.entities.company, 'Must attach company entity');
    assert.strictEqual(res.ast.entities.company.originalText, "The company owned by Arun");
    assert.strictEqual(res.ast.entities.employee, null);
  })) passed++;

  total++;
  if (test('5.5 "Arun and Priya sales comparison" does NOT extract company entity', () => {
    const res = processQuery("Arun and Priya sales comparison");
    assert.strictEqual(res.ast.entities.company, null, 'Company entity must be null');
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
  })) passed++;

  // ==========================================
  // SECTION 6: getSchema() Polymorphic API (BUG-5.2-03)
  // ==========================================
  total++;
  if (test('6.1 Three-argument form: getSchema(intent, action, scope)', () => {
    const s = getSchema('GET_ACCOUNT_BALANCE', 'GET_BALANCE', 'CUSTOMER');
    assert.strictEqual(s.schemaId, 'GET_ACCOUNT_BALANCE_CUSTOMER');
    assert.strictEqual(s.isSupported, true);
  })) passed++;

  total++;
  if (test('6.2 Two-argument form: getSchema(action, scope)', () => {
    const s1 = getSchema('GET_BALANCE', 'CUSTOMER');
    assert.strictEqual(s1.schemaId, 'GET_ACCOUNT_BALANCE_CUSTOMER');
    assert.strictEqual(s1.isSupported, true);

    const s2 = getSchema('SALES_TURNOVER', 'EMPLOYEE');
    assert.strictEqual(s2.schemaId, 'GET_EMPLOYEE_SALES_EMPLOYEE');
    assert.strictEqual(s2.isSupported, true);

    const s3 = getSchema('SALES_TURNOVER', 'COMPANY');
    assert.strictEqual(s3.schemaId, 'COMPANY_SALES_TURNOVER');
    assert.strictEqual(s3.isSupported, false);
  })) passed++;

  total++;
  if (test('6.3 Options-object form: getSchema({ action, scope })', () => {
    const s = getSchema({ action: 'GET_STOCK', scope: 'PRODUCT' });
    assert.strictEqual(s.schemaId, 'GET_STOCK_LEVEL_PRODUCT');
    assert.strictEqual(s.isSupported, true);
  })) passed++;

  total++;
  if (test('6.4 Options-object form with intent: getSchema({ intent, action, scope })', () => {
    const s = getSchema({ intent: 'GET_STOCK_LEVEL', action: 'GET_STOCK', scope: 'WAREHOUSE' });
    assert.strictEqual(s.schemaId, 'GET_STOCK_LEVEL_WAREHOUSE');
    assert.strictEqual(s.isSupported, true);
  })) passed++;

  total++;
  if (test('6.5 Schema identifier form: getSchema(schemaId)', () => {
    const s = getSchema('GET_EMPLOYEE_SALES_EMPLOYEE');
    assert.strictEqual(s.schemaId, 'GET_EMPLOYEE_SALES_EMPLOYEE');
  })) passed++;

  total++;
  if (test('6.6 Safe fallback for unknown arguments', () => {
    assert.strictEqual(getSchema('UNKNOWN', 'UNKNOWN').schemaId, 'DEFAULT_OUT_OF_SCOPE');
    assert.strictEqual(getSchema(null, null).schemaId, 'DEFAULT_OUT_OF_SCOPE');
    assert.strictEqual(getSchema({}).schemaId, 'DEFAULT_OUT_OF_SCOPE');
  })) passed++;

  // ==========================================
  // SECTION 7: Strict Security Invariants
  // ==========================================
  total++;
  if (test('7.1 All extracted entities strictly remain UNRESOLVED across all queries', () => {
    const testSample = [
      'Show balance for C8604',
      'Total sales achieved by Arun this financial year',
      'Available stock of Treadmill in WH-01',
      "Arun's company sales",
      'Did Theva Enterprises sell?'
    ];
    for (const q of testSample) {
      const res = processQuery(q);
      for (const [k, ent] of Object.entries(res.ast.entities)) {
        if (ent !== null) {
          assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED', `Entity ${k} must be UNRESOLVED`);
          assert.strictEqual(ent.resolvedId, null, `Entity ${k} resolvedId must be null`);
          assert.deepStrictEqual(ent.candidateMatches, [], `Entity ${k} candidateMatches must be empty`);
        }
      }
    }
  })) passed++;

  console.log(`\nPhase 5.2.2 Targeted Refinement Results: ${passed}/${total} passed.`);
  return { total, passed };
}

if (require.main === module) {
  run();
}

module.exports = { run };

