/**
 * Phase 5.2 Declarative Entity and Slot Validator Test Suite
 * 
 * Verifies:
 * 1. Declarative Intent-Slot Schema Registry and Lookup.
 * 2. Action / Scope Compatibility Matrix across all 8 scopes.
 * 3. BUG-5.1-01 Fix: Scope-aware missing-slot validation (Company/Generic reports have empty missingSlots).
 * 4. BUG-5.1-02 Fix: Strict Semantic AST Validation (Date ordering, BETWEEN operands, bounds, contradictory provenance).
 * 5. BUG-5.1-03 Fix: Multi-word corporate verbal extraction vs human employee verbal extraction.
 * 6. Supported Intent Validation (Balance, Sales, Stock Level).
 * 7. Multilingual Slot Validation (Tamil, Tanglish, Mixed).
 * 8. Strict Security Invariant Verification (UNRESOLVED, null resolvedId, empty candidateMatches).
 */

const assert = require('assert');
const {
  processQuery,
  buildAst,
  validateAst,
  validateSlots,
  INTENT_SLOT_SCHEMAS,
  ACTION_SCOPE_COMPATIBILITY_MATRIX,
  getSchema,
  getCompatibility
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
  console.log('\n--- Running Phase 5.2 Slot Validator Tests ---');
  let passed = 0;
  let total = 0;

  // ==========================================
  // SECTION 1: Schema Registry & Compatibility Matrix
  // ==========================================
  total++;
  if (test('1.1 Schema Registry: all canonical schemas are registered', () => {
    assert.ok(INTENT_SLOT_SCHEMAS.GET_ACCOUNT_BALANCE_CUSTOMER);
    assert.ok(INTENT_SLOT_SCHEMAS.GET_EMPLOYEE_SALES_EMPLOYEE);
    assert.ok(INTENT_SLOT_SCHEMAS.GET_STOCK_LEVEL_PRODUCT);
    assert.ok(INTENT_SLOT_SCHEMAS.GET_STOCK_LEVEL_WAREHOUSE);
    assert.ok(INTENT_SLOT_SCHEMAS.BRANCH_SALES_COMPARISON);
    assert.ok(INTENT_SLOT_SCHEMAS.COMPANY_SALES_TURNOVER);
    assert.ok(INTENT_SLOT_SCHEMAS.GENERIC_TARGET_REPORT);
    assert.ok(INTENT_SLOT_SCHEMAS.DEFAULT_OUT_OF_SCOPE);
  })) passed++;

  total++;
  if (test('1.2 Action/Scope Compatibility Matrix: covers all 8 scopes accurately', () => {
    const scopesCovered = new Set();
    for (const actionKey of Object.keys(ACTION_SCOPE_COMPATIBILITY_MATRIX)) {
      for (const scopeKey of Object.keys(ACTION_SCOPE_COMPATIBILITY_MATRIX[actionKey])) {
        scopesCovered.add(scopeKey);
      }
    }
    const expectedScopes = ['EMPLOYEE', 'CUSTOMER', 'PRODUCT', 'WAREHOUSE', 'BRANCH', 'COMPANY', 'GENERIC_REPORT', 'VENDOR'];
    for (const sc of expectedScopes) {
      assert.ok(scopesCovered.has(sc), `Scope ${sc} must be represented in the compatibility matrix`);
    }

    // Supported checks
    assert.strictEqual(getCompatibility('GET_BALANCE', 'CUSTOMER').isSupported, true);
    assert.strictEqual(getCompatibility('SALES_TURNOVER', 'EMPLOYEE').isSupported, true);
    assert.strictEqual(getCompatibility('GET_STOCK', 'PRODUCT').isSupported, true);
    assert.strictEqual(getCompatibility('GET_STOCK', 'WAREHOUSE').isSupported, true);

    // Unsupported checks
    assert.strictEqual(getCompatibility('SALES_TURNOVER', 'COMPANY').isSupported, false);
    assert.strictEqual(getCompatibility('SALES_TURNOVER', 'CUSTOMER').isSupported, false);
    assert.strictEqual(getCompatibility('COMPARE', 'BRANCH').isSupported, false);
    assert.strictEqual(getCompatibility('TARGET_ACHIEVEMENT', 'GENERIC_REPORT').isSupported, false);
    assert.strictEqual(getCompatibility('GET_MOVEMENT_HISTORY', 'WAREHOUSE').isSupported, false);
    assert.strictEqual(getCompatibility('UNKNOWN_ACTION', 'UNKNOWN').isSupported, false);
  })) passed++;

  // ==========================================
  // SECTION 2: BUG-5.1-01 Fix: Scope-Aware Missing Slots
  // ==========================================
  total++;
  if (test('2.1 BUG-5.1-01: Company-wide sales turnover has missingSlots: []', () => {
    const res = processQuery('Overall business sales this year.');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
    assert.strictEqual(res.ast.clarificationRequired, false);
    assert.strictEqual(res.ast.validation.missingSlots.length, 0);
  })) passed++;

  total++;
  if (test('2.2 BUG-5.1-01: Generic sales target achievement has missingSlots: []', () => {
    const res = processQuery('Sales target achievement report.');
    assert.strictEqual(res.ast.action, 'TARGET_ACHIEVEMENT');
    assert.strictEqual(res.ast.scope, 'GENERIC_REPORT');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
    assert.strictEqual(res.ast.clarificationRequired, false);
    assert.strictEqual(res.ast.validation.missingSlots.length, 0);
  })) passed++;

  total++;
  if (test('2.3 BUG-5.1-01: Branch sales comparison has missingSlots: []', () => {
    const res = processQuery('Sales comparison between branches.');
    assert.strictEqual(res.ast.action, 'COMPARE');
    assert.strictEqual(res.ast.scope, 'BRANCH');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
    assert.strictEqual(res.ast.validation.missingSlots.length, 0);
  })) passed++;

  total++;
  if (test('2.4 Incomplete supported query correctly flags missing mandatory slot', () => {
    const res = processQuery('Show customer balance');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.deepStrictEqual(res.ast.missingSlots, ['customer']);
    assert.strictEqual(res.ast.clarificationRequired, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.deepStrictEqual(res.ast.validation.missingSlots, ['customer']);
    assert.ok(res.ast.validation.errorCodes.includes('ERR_MISSING_MANDATORY_SLOT'));
  })) passed++;

  // ==========================================
  // SECTION 3: BUG-5.1-02 Fix: Strict Semantic AST Validation
  // ==========================================
  total++;
  if (test('3.1 BUG-5.1-02: Inverted date range (fromDate > toDate) is rejected', () => {
    const base = processQuery('Total sales achieved by Arun this financial year');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.dateRange.fromDate = '2025-03-31';
    tampered.dateRange.toDate = '2024-04-01'; // Inverted!

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('Date range inverted')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_DATE_RANGE_INVERTED'));
  })) passed++;

  total++;
  if (test('3.2 BUG-5.1-02: Incomplete BETWEEN comparison (operand count !== 2) is rejected', () => {
    const base = processQuery('Show customer balance for C8604');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.comparison = {
      operator: 'BETWEEN',
      operatorText: 'between',
      values: [1000], // Only 1 operand!
      isComplete: true
    };

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('requires exactly 2 values')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_BETWEEN_OPERAND_COUNT'));
  })) passed++;

  total++;
  if (test('3.3 BUG-5.1-02: Out-of-bounds confidences are rejected', () => {
    const base = processQuery('Show customer balance for C8604');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.intentConfidence = 1.45; // Out of bounds!

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('Invalid intentConfidence')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_CONFIDENCE_OUT_OF_BOUNDS'));
  })) passed++;

  total++;
  if (test('3.4 BUG-5.1-02: Contradictory provenance (unsupported query with canExecuteHandler: true) is rejected', () => {
    const base = processQuery('What is the weather today in Chennai?');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.provenance.canExecuteHandler = true; // Contradiction: isSupported is false!

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('Contradictory provenance')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_UNSUPPORTED_ACTION_EXECUTABLE'));
  })) passed++;

  total++;
  if (test('3.5 BUG-5.1-02: Missing slot clarification contradiction is rejected', () => {
    const base = processQuery('Show customer balance');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.clarificationRequired = false; // Contradiction: missingSlots has ['customer']!

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('Clarification must be required')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_CLARIFICATION_CONTRADICTION'));
  })) passed++;

  total++;
  if (test('3.6 BUG-5.1-02: Employee sales turnover requires employee entity for handler execution', () => {
    const base = processQuery('Total sales achieved by Arun this financial year');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.entities.employee = null; // Removed mandatory employee!

    const valAst = validateAst(tampered);
    assert.strictEqual(valAst.isValid, false);
    assert.ok(valAst.errors.some(e => e.includes('Execution safety violation')));

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_MISSING_MANDATORY_SLOT'));
  })) passed++;

  // ==========================================
  // SECTION 4: BUG-5.1-03 Fix: Multi-Word Verbal Extraction
  // ==========================================
  total++;
  if (test('4.1 BUG-5.1-03: "Did Theva Enterprises sell?" resolves customer, not employee', () => {
    const res = processQuery('Did Theva Enterprises sell?');
    assert.ok(res.ast.entities.customer, 'Must extract Theva Enterprises as customer');
    assert.strictEqual(res.ast.entities.customer.originalText, 'Theva Enterprises');
    assert.strictEqual(res.ast.entities.employee, null, 'Must NOT extract employee');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('4.2 BUG-5.1-03: "How much did Skale Fitness sell?" resolves customer, not employee', () => {
    const res = processQuery('How much did Skale Fitness sell?');
    assert.ok(res.ast.entities.customer, 'Must extract Skale Fitness as customer');
    assert.strictEqual(res.ast.entities.customer.originalText, 'Skale Fitness');
    assert.strictEqual(res.ast.entities.employee, null);
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('4.3 BUG-5.1-03: "Did ABC Technologies sell?" resolves customer, not employee', () => {
    const res = processQuery('Did ABC Technologies sell?');
    assert.ok(res.ast.entities.customer);
    assert.strictEqual(res.ast.entities.customer.originalText, 'ABC Technologies');
    assert.strictEqual(res.ast.entities.employee, null);
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('4.4 BUG-5.1-03: "Did Arun\'s company sell more?" resolves company, not employee', () => {
    const res = processQuery('Did Arun\'s company sell more?');
    assert.ok(res.ast.entities.company, 'Must extract company entity');
    assert.strictEqual(res.ast.entities.company.originalText, 'Arun\'s company');
    assert.strictEqual(res.ast.entities.employee, null);
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.deepStrictEqual(res.ast.missingSlots, []);
  })) passed++;

  total++;
  if (test('4.5 BUG-5.1-03: "How much did Priya sell?" resolves human employee', () => {
    const res = processQuery('How much did Priya sell?');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(res.ast.entities.customer, null);
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
  })) passed++;

  total++;
  if (test('4.6 BUG-5.1-03: "Did Arun sell?" resolves human employee', () => {
    const res = processQuery('Did Arun sell?');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'Arun');
    assert.strictEqual(res.ast.entities.customer, null);
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
  })) passed++;

  total++;
  if (test('4.7 BUG-5.1-03: "Did the company sell?" generic noun is rejected from employee extraction', () => {
    const res = processQuery('Did the company sell?');
    assert.strictEqual(res.ast.entities.employee, null);
  })) passed++;

  // ==========================================
  // SECTION 5: Supported Intent Complete AST Validation
  // ==========================================
  total++;
  if (test('5.1 Supported GET_ACCOUNT_BALANCE passes slot validation fully', () => {
    const res = processQuery('What is the balance of Skale Enterprises?');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.isSupported, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
    assert.deepStrictEqual(res.ast.validation.missingSlots, []);
    assert.strictEqual(res.ast.validation.clarificationRequired, false);
    assert.strictEqual(res.ast.validation.appliedSchema, 'GET_ACCOUNT_BALANCE_CUSTOMER');
  })) passed++;

  total++;
  if (test('5.2 Supported GET_EMPLOYEE_SALES passes slot validation fully', () => {
    const res = processQuery('Total sales achieved by Arun this financial year');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.isSupported, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
    assert.deepStrictEqual(res.ast.validation.missingSlots, []);
    assert.strictEqual(res.ast.validation.clarificationRequired, false);
    assert.strictEqual(res.ast.validation.appliedSchema, 'GET_EMPLOYEE_SALES_EMPLOYEE');
  })) passed++;

  total++;
  if (test('5.3 Supported GET_STOCK_LEVEL passes slot validation fully', () => {
    const res = processQuery('Available stock of Treadmill in WH-01');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.isSupported, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
    assert.deepStrictEqual(res.ast.validation.missingSlots, []);
    assert.strictEqual(res.ast.validation.clarificationRequired, false);
  })) passed++;

  // ==========================================
  // SECTION 6: Multilingual Slot Validation
  // ==========================================
  total++;
  if (test('6.1 Tamil GET_ACCOUNT_BALANCE without customer flags missing slot', () => {
    const res = processQuery('வாடிக்கையாளர் கணக்கு நிலுவை என்ன?');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.deepStrictEqual(res.ast.missingSlots, ['customer']);
    assert.strictEqual(res.ast.clarificationRequired, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, false);
  })) passed++;

  total++;
  if (test('6.2 Tamil GET_EMPLOYEE_SALES inflected name passes validation', () => {
    const res = processQuery('வினோத்தின் விற்பனை சாதனை விவரம்');
    assert.strictEqual(res.ast.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'வினோத்');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
  })) passed++;

  total++;
  if (test('6.3 Tanglish GET_EMPLOYEE_SALES passes validation', () => {
    const res = processQuery('Vinoth oda sales evlo?');
    assert.strictEqual(res.ast.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'Vinoth');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
  })) passed++;

  total++;
  if (test('6.4 Mixed GET_ACCOUNT_BALANCE passes validation', () => {
    const res = processQuery('Theva Enterprises oda balance evlo?');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(res.ast.entities.customer);
    assert.strictEqual(res.ast.entities.customer.originalText, 'Theva Enterprises');
    assert.strictEqual(res.ast.validation.isValid, true);
    assert.strictEqual(res.ast.validation.canExecuteHandler, true);
  })) passed++;

  // ==========================================
  // SECTION 7: Strict Security Invariants
  // ==========================================
  total++;
  if (test('7.1 Strict Security: All entities must remain UNRESOLVED with null resolvedId', () => {
    const res = processQuery('Show C8604 customer balance and IC2021ELITE stock in WH-01');
    for (const [key, ent] of Object.entries(res.ast.entities)) {
      if (ent !== null) {
        assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED', `Entity ${key} must have resolutionStatus: UNRESOLVED`);
        assert.strictEqual(ent.resolvedId, null, `Entity ${key} must have resolvedId: null`);
        assert.deepStrictEqual(ent.candidateMatches, [], `Entity ${key} must have empty candidateMatches`);
      }
    }
  })) passed++;

  total++;
  if (test('7.2 Strict Security: Tampered entity state triggers ERR_ENTITY_SECURITY_VIOLATION', () => {
    const base = processQuery('Show customer balance for C8604');
    const tampered = JSON.parse(JSON.stringify(base.ast));
    tampered.entities.customer.resolutionStatus = 'RESOLVED'; // Tampered!
    tampered.entities.customer.resolvedId = 9999;

    const valSlots = validateSlots(tampered);
    assert.strictEqual(valSlots.isValid, false);
    assert.ok(valSlots.errorCodes.includes('ERR_ENTITY_SECURITY_VIOLATION'));
  })) passed++;

  console.log(`\nPhase 5.2 Slot Validator Results: ${passed}/${total} passed.`);
  return { total, passed };
}

if (require.main === module) {
  run();
}

module.exports = { run };
