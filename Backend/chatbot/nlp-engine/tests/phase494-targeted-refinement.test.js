/**
 * Phase 4.9.4 Targeted Refinement & Adversarial Regression Test Suite
 * 
 * Verifies:
 * 1. Arun employee-sales request & contextual proper-name recognition.
 * 2. Proper-name English variations ('What is Priya's total sales?', 'Show Arun sales').
 * 3. Generic company-wide total-sales requests ('Total sales for all employees', 'Show overall company sales').
 * 4. Customer sales false-positive queries ('Show customer sales', 'Customer sales report').
 * 5. Tanglish customer-sales variations ('customer sales evlo?').
 * 6. Valid customer account-balance requests ('Customer outstanding balance', 'top customer balance evlo?').
 * 7. Valid employee-sales requests ('Arun employee sales report', 'Vinoth sales achievement').
 * 8. Both previously failed adversarial queries ('customer volume report', 'Apex Logistics India Private Limited balance').
 * 9. Existing stock-level safeguards (movement history, stock ledger, low stock).
 * 10. Tamil morphology and virama preservation.
 * 11. Corporate-name masking and entity extraction.
 * 12. Ambiguity detection on bare keywords.
 * 13. Complete 37-query adversarial battery.
 */

const assert = require('assert');
const { processQuery } = require('../index');
const { extractEntities } = require('../core/entity-extractor');

function runPhase494Tests() {
  console.log('\n--- Running Phase 4.9.4 Targeted Refinement & Safeguard Tests ---');
  let passed = 0;
  let total = 0;

  function testCase(desc, fn) {
    total++;
    try {
      fn();
      passed++;
      console.log(`  ✓ ${desc}`);
    } catch (err) {
      console.error(`  ✗ ${desc}`);
      console.error(`    ${err.message}`);
    }
  }

  // 1. Error 1: Arun employee-sales request
  testCase('Error 1: "Total sales achieved by Arun this financial year" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Total sales achieved by Arun this financial year', { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.needsClarification, false);
    assert.ok(res.confidence >= 0.70);
    assert.strictEqual(res.entities.employee?.mention, 'Arun');
  });

  // 2. Other employee proper-name variations
  testCase('Proper Name 1: "Show Arun sales this month" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Show Arun sales this month', { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.entities.employee?.mention, 'Arun');
  });

  testCase('Proper Name 2: "What is Priya\'s total sales?" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery("What is Priya's total sales?", { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.entities.employee?.mention, 'Priya');
  });

  testCase('Proper Name 3: "Karthik sales performance this year" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Karthik sales performance this year', { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.entities.employee?.mention, 'Karthik');
  });

  // 3. Generic company-wide total-sales requests (must remain OUT_OF_SCOPE)
  testCase('Generic Total Sales 1: "Total sales for all employees" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Total sales for all employees', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Generic Total Sales 2: "Show overall company sales" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Show overall company sales', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Generic Total Sales 3: "Total sales this month" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Total sales this month', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 4. Customer sales false-positive cases
  testCase('Customer Sales 1: "Show customer sales" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Show customer sales', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Customer Sales 2: "Customer sales report" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Customer sales report', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Customer Sales 3: "Customer turnover this month" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Customer turnover this month', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 5. Tanglish customer-sales variations
  testCase('Customer Sales Tanglish: "customer sales evlo?" -> OUT_OF_SCOPE', () => {
    const res = processQuery('customer sales evlo?', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 6. Valid customer account-balance requests
  testCase('Valid Balance 1: "Customer outstanding balance" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Customer outstanding balance', { classify: true });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  testCase('Valid Balance 2: "top customer balance evlo?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('top customer balance evlo?', { classify: true });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  testCase('Valid Balance 3: "Customer pending amount" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Customer pending amount', { classify: true });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  testCase('Valid Balance 4: "Show outstanding balance for Theva Enterprises" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Show outstanding balance for Theva Enterprises', { classify: true });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  // 7. Valid employee-sales requests
  testCase('Valid Employee 1: "Arun employee sales report" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Arun employee sales report', { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  });

  testCase('Valid Employee 2: "Employee-wise sales report for last month" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Employee-wise sales report for last month', { classify: true });
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  });

  // 8. Both previously failed adversarial queries
  testCase('Adversarial Fix 1: "customer volume report" -> OUT_OF_SCOPE', () => {
    const res = processQuery('customer volume report', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Adversarial Fix 2: "Apex Logistics India Private Limited balance" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Apex Logistics India Private Limited balance', { classify: true });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(res.confidence >= 0.65);
  });

  // 9. Stock-level safeguards
  testCase('Stock Safeguard 1: "warehouse movement history venum" -> OUT_OF_SCOPE', () => {
    const res = processQuery('warehouse movement history venum', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Stock Safeguard 2: "show stock ledger" -> OUT_OF_SCOPE', () => {
    const res = processQuery('show stock ledger', { classify: true });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  testCase('Stock Level Preserved: "available stock in warehouse 1" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('available stock in warehouse 1', { classify: true });
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // 10. Tamil morphology regression & virama
  testCase('Tamil Morphology: "கார்த்திகேயனின் விற்பனை எவ்வளவு?" extracts கார்த்திகேயன் with virama', () => {
    const entities = extractEntities('கார்த்திகேயனின் விற்பனை எவ்வளவு?', 'TAMIL');
    assert.strictEqual(entities.employee?.mention, 'கார்த்திகேயன்');
    assert.strictEqual(entities.employee?.resolutionStatus, 'UNRESOLVED');
  });

  testCase('Tamil Morphology: "முத்துவேலின் விற்பனை விவரம்" extracts முத்துவேல் with virama', () => {
    const entities = extractEntities('முத்துவேலின் விற்பனை விவரம்', 'TAMIL');
    assert.strictEqual(entities.employee?.mention, 'முத்துவேல்');
    assert.strictEqual(entities.employee?.resolutionStatus, 'UNRESOLVED');
  });

  // 11. Over-stemming protection on business nouns
  testCase('Over-stemming: "நிறுவனத்தின் அறிக்கை" does not extract spurious employee', () => {
    const entities = extractEntities('நிறுவனத்தின் அறிக்கை', 'TAMIL');
    assert.strictEqual(entities.employee, null);
  });

  testCase('Over-stemming: "சரக்கு இருப்பின் விவரம்" does not extract spurious employee', () => {
    const entities = extractEntities('சரக்கு இருப்பின் விவரம்', 'TAMIL');
    assert.strictEqual(entities.employee, null);
  });

  // 12. Full 37-Query Adversarial Safeguard Battery
  testCase('Complete 37-Query Adversarial Safeguard Battery Passes 100%', () => {
    const adversarialBattery = [
      { q: 'intha month top customers yaaru?', exp: 'OUT_OF_SCOPE' },
      { q: 'show top customers this month', exp: 'OUT_OF_SCOPE' },
      { q: 'customer ranking this quarter', exp: 'OUT_OF_SCOPE' },
      { q: 'highest selling customers list', exp: 'OUT_OF_SCOPE' },
      { q: 'customer volume report', exp: 'OUT_OF_SCOPE' },
      { q: 'customer outstanding balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'top customer balance evlo?', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'customer pending amount this month', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'show customer account balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'outstanding balance for Delta Freight Logistics', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'warehouse movement history venum', exp: 'OUT_OF_SCOPE' },
      { q: 'show stock ledger', exp: 'OUT_OF_SCOPE' },
      { q: 'inventory movement history', exp: 'OUT_OF_SCOPE' },
      { q: 'warehouse audit history', exp: 'OUT_OF_SCOPE' },
      { q: 'item transaction history', exp: 'OUT_OF_SCOPE' },
      { q: 'current warehouse stock', exp: 'GET_STOCK_LEVEL' },
      { q: 'available stock', exp: 'GET_STOCK_LEVEL' },
      { q: 'low stock items', exp: 'GET_STOCK_LEVEL' },
      { q: 'item stock level', exp: 'GET_STOCK_LEVEL' },
      { q: 'warehouse-wise stock', exp: 'GET_STOCK_LEVEL' },
      { q: 'விற்பனையாளர் இருப்பு எவ்வளவு?', exp: 'OUT_OF_SCOPE' },
      { q: 'supplier outstanding balance', exp: 'OUT_OF_SCOPE' },
      { q: 'vendor pending payment', exp: 'OUT_OF_SCOPE' },
      { q: 'supplier account balance', exp: 'OUT_OF_SCOPE' },
      { q: 'வாடிக்கையாளர் கணக்கு நிலுவை', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'customer outstanding balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'customer pending amount', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Delta Freight Logistics outstanding balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Apex Logistics India Private Limited balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Theva Enterprises pending balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Royal Brandworks account balance', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'V4 Fitness balance amount', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Logistics Enterprises maintenance schedule', exp: 'OUT_OF_SCOPE' },
      { q: 'Freight Solutions shipping cost', exp: 'OUT_OF_SCOPE' },
      { q: 'Delta Logistics customer ku evlo balance dues?', exp: 'GET_ACCOUNT_BALANCE' },
      { q: 'Hydraulic Valve stock evlo available warehouse la?', exp: 'GET_STOCK_LEVEL' },
      { q: 'Kavitha oda sales achievement intha month evlo?', exp: 'GET_EMPLOYEE_SALES' }
    ];

    for (const item of adversarialBattery) {
      const res = processQuery(item.q, { classify: true });
      assert.strictEqual(res.intent, item.exp, `Failed on "${item.q}": got ${res.intent}, expected ${item.exp}`);
    }
  });

  console.log(`Phase 4.9.4 Targeted Refinement Results: ${passed}/${total} passed.`);
  return { passed, total, failed: total - passed };
}

if (require.main === module) {
  runPhase494Tests();
}

module.exports = { runPhase494Tests };
