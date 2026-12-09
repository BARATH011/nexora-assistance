/**
 * Phase 5.1 AST Builder Test Suite
 * 
 * Verifies:
 * 1. GET_ACCOUNT_BALANCE AST structure and mapping.
 * 2. GET_EMPLOYEE_SALES AST structure and mapping.
 * 3. GET_STOCK_LEVEL AST structure and mapping.
 * 4. OUT_OF_SCOPE AST structure and mapping.
 * 5. English entity extraction & formatting.
 * 6. Tamil entity extraction & formatting.
 * 7. Tanglish entity extraction & formatting.
 * 8. Mixed-language extraction & formatting.
 * 9. Relative date mapping (e.g. "last month").
 * 10. Financial-year mapping (e.g. "this financial year").
 * 11. Amount mapping (e.g. "2.5 lakhs").
 * 12. Comparison mapping (e.g. "greater than 2.5 lakhs", "between 10 and 50").
 * 13. Missing-slot behavior (e.g. "Show customer balance" without customer).
 * 14. Ambiguity behavior (e.g. ambiguous bare keywords).
 * 15. Unsupported request behavior (customer sales, movement history).
 * 16. Invalid AST rejection via validateAst().
 * 17. Strict Entity UNRESOLVED enforcement (resolvedId is null, candidateMatches empty).
 * 18. Original query preservation across all inputs.
 * 19. Existing public API backward compatibility (res.intent, res.entities, etc.).
 * 20. Four Phase 4.9.5 boundary cases.
 */

const assert = require('assert');
const { processQuery, buildAst, validateAst } = require('../index');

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
  console.log('\n--- Running Phase 5.1 AST Builder Tests ---');
  let passed = 0;
  let total = 0;

  // 1. GET_ACCOUNT_BALANCE AST
  total++;
  if (test('1. GET_ACCOUNT_BALANCE AST: valid structure, action and metric', () => {
    const res = processQuery('What is the balance of Skale Enterprises?');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.ast.action, 'GET_BALANCE');
    assert.strictEqual(res.ast.metric, 'OUTSTANDING_AMOUNT');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, true);
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true, 'AST must be structurally valid');
  })) passed++;

  // 2. GET_EMPLOYEE_SALES AST
  total++;
  if (test('2. GET_EMPLOYEE_SALES AST: valid structure, action and metric', () => {
    const res = processQuery('Total sales achieved by Arun this financial year');
    assert.strictEqual(res.ast.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.metric, 'TOTAL_SALES');
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, true);
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  // 3. GET_STOCK_LEVEL AST
  total++;
  if (test('3. GET_STOCK_LEVEL AST: valid structure, action and metric', () => {
    const res = processQuery('Available stock of Treadmill in WH-01');
    assert.strictEqual(res.ast.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(res.ast.action, 'GET_STOCK');
    assert.strictEqual(res.ast.metric, 'AVAILABLE_QUANTITY');
    assert.deepStrictEqual(res.ast.groupBy, ['WAREHOUSE']);
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, true);
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  // 4. OUT_OF_SCOPE AST
  total++;
  if (test('4. OUT_OF_SCOPE AST: identified as unsupported, cannot execute handler', () => {
    const res = processQuery('What is the weather today in Chennai?');
    assert.strictEqual(res.ast.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.ok(res.ast.provenance.unsupportedReason);
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  // 5. English entity extraction
  total++;
  if (test('5. English entity extraction: extracts customer code and proper name', () => {
    const res = processQuery('Check balance for C8604');
    assert.ok(res.ast.entities.customer);
    assert.strictEqual(res.ast.entities.customer.originalText, 'C8604');
    assert.strictEqual(res.ast.entities.customer.type, 'CUSTOMER');
    assert.strictEqual(res.ast.entities.customer.resolutionStatus, 'UNRESOLVED');
  })) passed++;

  // 6. Tamil entity extraction
  total++;
  if (test('6. Tamil entity extraction: extracts inflected name with virama restoration', () => {
    const res = processQuery('வினோத்தின் விற்பனை எவ்வளவு?');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'வினோத்');
    assert.strictEqual(res.ast.entities.employee.type, 'EMPLOYEE');
    assert.strictEqual(res.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
  })) passed++;

  // 7. Tanglish entity extraction
  total++;
  if (test('7. Tanglish entity extraction: extracts possessive name with oda particle', () => {
    const res = processQuery('Priya oda sales report venum');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(res.ast.entities.employee.type, 'EMPLOYEE');
    assert.strictEqual(res.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
  })) passed++;

  // 8. Mixed-language extraction
  total++;
  if (test('8. Mixed-language extraction: Mixed Tanglish-English customer balance', () => {
    const res = processQuery('Skale Fitness pending due evlo?');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(res.ast.entities.customer);
    assert.strictEqual(res.ast.entities.customer.originalText, 'Skale Fitness');
    assert.strictEqual(res.ast.entities.customer.resolutionStatus, 'UNRESOLVED');
  })) passed++;

  // 9. Relative date mapping
  total++;
  if (test('9. Relative date mapping: resolves "last month" with fromDate and toDate', () => {
    const res = processQuery('Show Arun sales last month');
    assert.ok(res.ast.dateRange);
    assert.strictEqual(res.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(res.ast.dateRange.expression, 'last month');
    assert.ok(res.ast.dateRange.fromDate);
    assert.ok(res.ast.dateRange.toDate);
    assert.strictEqual(res.ast.dateRange.isFiscal, false);
  })) passed++;

  // 10. Financial-year mapping
  total++;
  if (test('10. Financial-year mapping: resolves Indian fiscal year (Apr 1 - Mar 31)', () => {
    const res = processQuery('Arun sales this financial year');
    assert.ok(res.ast.dateRange);
    assert.strictEqual(res.ast.dateRange.type, 'FINANCIAL_YEAR');
    assert.strictEqual(res.ast.dateRange.isFiscal, true);
    assert.ok(res.ast.dateRange.fromDate.endsWith('-04-01'));
    assert.ok(res.ast.dateRange.toDate.endsWith('-03-31'));
  })) passed++;

  // 11. Amount mapping
  total++;
  if (test('11. Amount mapping: parses Indian scale "2.5 lakhs" to 250000', () => {
    const res = processQuery('customers with balance greater than 2.5 lakhs');
    assert.ok(res.ast.amount);
    assert.strictEqual(res.ast.amount.normalizedValue, 250000);
    assert.strictEqual(res.ast.amount.currency, 'INR');
    assert.strictEqual(res.ast.amount.multiplier, 100000);
  })) passed++;

  // 12. Comparison mapping
  total++;
  if (test('12. Comparison mapping: parses relational operator GT and bound amount', () => {
    const res = processQuery('customers with balance greater than 2.5 lakhs');
    assert.ok(res.ast.comparison);
    assert.strictEqual(res.ast.comparison.operator, 'GT');
    assert.strictEqual(res.ast.comparison.operatorText, 'greater than');
    assert.deepStrictEqual(res.ast.comparison.values, [250000]);
    assert.strictEqual(res.ast.comparison.isComplete, true);
  })) passed++;

  // 13. Missing-slot behavior
  total++;
  if (test('13. Missing-slot behavior: GET_ACCOUNT_BALANCE without customer flags missingSlots', () => {
    const res = processQuery('Show customer balance');
    assert.strictEqual(res.ast.intent, 'GET_ACCOUNT_BALANCE');
    assert.deepStrictEqual(res.ast.missingSlots, ['customer']);
    assert.strictEqual(res.ast.clarificationRequired, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
  })) passed++;

  // 14. Ambiguity behavior
  total++;
  if (test('14. Ambiguity behavior: bare ERP keyword sets ambiguity and halts execution', () => {
    const res = processQuery('balance');
    assert.strictEqual(res.ast.ambiguity.isAmbiguous, true);
    assert.strictEqual(res.ast.clarificationRequired, true);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
  })) passed++;

  // 15. Unsupported request behavior
  total++;
  if (test('15. Unsupported request behavior: customer sales turnover intercepted with clear reason', () => {
    const res = processQuery('Show customer sales');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.ok(res.ast.provenance.unsupportedReason.includes('Customer sales turnover'));
  })) passed++;

  // 16. Invalid AST rejection
  total++;
  if (test('16. Invalid AST rejection: validateAst() rejects tampered or malformed ASTs', () => {
    // Missing required fields
    assert.strictEqual(validateAst(null).isValid, false);
    assert.strictEqual(validateAst({}).isValid, false);

    // Tampered entity resolution state (security violation)
    const tamperedAst = buildAst(processQuery('Check balance for C8604'));
    tamperedAst.entities.customer.resolutionStatus = 'RESOLVED';
    tamperedAst.entities.customer.resolvedId = 1042;
    const val = validateAst(tamperedAst);
    assert.strictEqual(val.isValid, false);
    assert.ok(val.errors.some(e => e.includes('Security violation')));
  })) passed++;

  // 17. Entity UNRESOLVED enforcement
  total++;
  if (test('17. Entity UNRESOLVED enforcement: all extracted entities must be UNRESOLVED with null resolvedId', () => {
    const res = processQuery('Skale Fitness balance and IC2021ELITE stock in WH-01');
    for (const [key, ent] of Object.entries(res.ast.entities)) {
      if (ent !== null) {
        assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED', `Entity ${key} must be UNRESOLVED`);
        assert.strictEqual(ent.resolvedId, null, `Entity ${key} resolvedId must be null`);
        assert.deepStrictEqual(ent.candidateMatches, [], `Entity ${key} candidateMatches must be empty`);
      }
    }
  })) passed++;

  // 18. Original query preservation
  total++;
  if (test('18. Original query preservation: original input text is preserved intact', () => {
    const raw = '  What is the balance of SKALE FITNESS?  ';
    const res = processQuery(raw);
    assert.strictEqual(res.ast.originalQuery, raw);
  })) passed++;

  // 19. Existing API backward compatibility
  total++;
  if (test('19. Existing API backward compatibility: all legacy fields remain accessible', () => {
    const res = processQuery('Show customer balance for C8604');
    assert.ok('intent' in res);
    assert.ok('confidence' in res);
    assert.ok('entities' in res);
    assert.ok('slots' in res);
    assert.ok('normalizedQuery' in res);
    assert.ok('detectedLanguage' in res);
    assert.ok('ast' in res);
    assert.strictEqual(res.intent, res.ast.intent);
    assert.strictEqual(res.confidence, res.ast.intentConfidence);
  })) passed++;

  // 20. Four Phase 4.9.5 Boundary Cases
  total++;
  if (test('20.1 Boundary Case 1: "How much did Priya sell last month?" (Verbal Predicate)', () => {
    const res = processQuery('How much did Priya sell last month?');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
    assert.ok(res.ast.entities.employee);
    assert.strictEqual(res.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(res.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
    assert.ok(res.ast.dateRange);
    assert.strictEqual(res.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.strictEqual(res.ast.provenance.isSupported, false);
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  total++;
  if (test('20.2 Boundary Case 2: "Overall business sales this year." (Company-Wide Sales)', () => {
    const res = processQuery('Overall business sales this year.');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.scope, 'COMPANY');
    assert.strictEqual(res.ast.entities.employee, null);
    assert.deepStrictEqual(res.ast.missingSlots, []); // BUG-5.1-01: company-wide sales has no missing employee slot
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.ok(res.ast.provenance.unsupportedReason.includes('Company-wide sales analytics'));
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  total++;
  if (test('20.3 Boundary Case 3: "Sales target achievement report." (Generic Report)', () => {
    const res = processQuery('Sales target achievement report.');
    assert.strictEqual(res.ast.action, 'TARGET_ACHIEVEMENT');
    assert.strictEqual(res.ast.scope, 'GENERIC_REPORT');
    assert.strictEqual(res.ast.entities.employee, null);
    assert.deepStrictEqual(res.ast.missingSlots, []); // BUG-5.1-01: generic report has no missing employee slot
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.ok(res.ast.provenance.unsupportedReason.includes('Sales target achievement reports'));
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  total++;
  if (test('20.4 Boundary Case 4: "Sales comparison between branches." (Branch Analytics)', () => {
    const res = processQuery('Sales comparison between branches.');
    assert.strictEqual(res.ast.action, 'COMPARE');
    assert.strictEqual(res.ast.scope, 'BRANCH');
    assert.deepStrictEqual(res.ast.groupBy, ['BRANCH']);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.ok(res.ast.provenance.unsupportedReason.includes('Comparative sales analysis across branches'));
    const val = validateAst(res.ast);
    assert.strictEqual(val.isValid, true);
  })) passed++;

  console.log(`Phase 5.1 AST Builder Results: ${passed}/${total} passed.`);
  return { total, passed };
}

if (require.main === module) {
  run();
}

module.exports = { run };

