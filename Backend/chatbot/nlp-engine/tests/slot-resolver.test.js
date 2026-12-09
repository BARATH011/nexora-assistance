/**
 * Unit Tests for Integrated Slot Resolver & processQuery API (Phase 4)
 */

const { resolveSlots } = require('../core/slot-resolver');
const { processQuery } = require('../index');

function runTests() {
  console.log('\n--- Running Slot Resolver Integrated Tests (Phase 4) ---');
  let passed = 0;
  let total = 0;

  function assert(name, condition, details = '') {
    total++;
    if (condition) {
      console.log(`  ✓ ${name}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${name} ${details}`);
    }
  }

  const fixedRefDate = new Date('2026-10-15T10:00:00Z');

  // Test Case 1: Prompt Example 1
  // "Vinoth oda sales intha month evlo?"
  const r1 = processQuery('Vinoth oda sales intha month evlo?', { refDate: fixedRefDate });
  assert('Example 1 - Intent is GET_EMPLOYEE_SALES', r1.intent === 'GET_EMPLOYEE_SALES');
  assert('Example 1 - Employee mention is Vinoth', r1.entities && r1.entities.employee && r1.entities.employee.mention === 'Vinoth');
  assert('Example 1 - Employee resolutionStatus is UNRESOLVED', r1.entities.employee.resolutionStatus === 'UNRESOLVED');
  assert('Example 1 - Date is resolved for THIS_MONTH', r1.slots && r1.slots.date && r1.slots.date.isResolved && r1.slots.date.fromDate === '2026-10-01' && r1.slots.date.toDate === '2026-10-31');

  // Test Case 2: Prompt Example 2
  // "Customer outstanding 2.5 lakh mela irukkura customers kaatu"
  const r2 = processQuery('Customer outstanding 2.5 lakh mela irukkura customers kaatu', { refDate: fixedRefDate });
  assert('Example 2 - Customer entity identified', r2.entities && r2.entities.customer !== null);
  assert('Example 2 - Amount normalized to 250000 INR', r2.slots && r2.slots.amount && r2.slots.amount.normalizedValue === 250000 && r2.slots.amount.currency === 'INR');
  assert('Example 2 - Comparison operator is GT with value 250000', r2.slots && r2.slots.comparison && r2.slots.comparison.operator === 'GT' && r2.slots.comparison.values[0] === 250000);

  // Test Case 3: Customer with code & balance
  // "C8604 customer balance evlo?"
  const r3 = processQuery('C8604 customer balance evlo?', { refDate: fixedRefDate });
  assert('Example 3 - Intent is GET_ACCOUNT_BALANCE', r3.intent === 'GET_ACCOUNT_BALANCE');
  assert('Example 3 - Customer code is C8604', r3.entities && r3.entities.customer && r3.entities.customer.code === 'C8604');

  // Test Case 4: Product stock with code and warehouse
  // "Show IC2021ELITE stock in WH-01"
  const r4 = processQuery('Show IC2021ELITE stock in WH-01', { refDate: fixedRefDate });
  assert('Example 4 - Intent is GET_STOCK_LEVEL', r4.intent === 'GET_STOCK_LEVEL');
  assert('Example 4 - Product code is IC2021ELITE', r4.entities && r4.entities.product && r4.entities.product.code === 'IC2021ELITE');
  assert('Example 4 - Warehouse code is WH-01', r4.entities && r4.entities.warehouse && r4.entities.warehouse.code === 'WH-01');

  // Test Case 5: Tamil query with employee and date
  // "வினோத்தின் விற்பனை இந்த மாதம் எவ்வளவு?"
  const r5 = processQuery('வினோத்தின் விற்பனை இந்த மாதம் எவ்வளவு?', { refDate: fixedRefDate });
  assert('Example 5 - Detected language is TAMIL_UNICODE', r5.detectedLanguage === 'TAMIL_UNICODE');
  assert('Example 5 - Intent is GET_EMPLOYEE_SALES', r5.intent === 'GET_EMPLOYEE_SALES');
  assert('Example 5 - Employee stem is வினோத்', r5.entities && r5.entities.employee && r5.entities.employee.mention === 'வினோத்');
  assert('Example 5 - Tamil Date resolved for this month', r5.slots && r5.slots.date && r5.slots.date.isResolved && r5.slots.date.fromDate === '2026-10-01');

  // Test Case 6: Incomplete BETWEEN flags needsClarification
  const r6 = processQuery('customers with balance between 50k', { refDate: fixedRefDate });
  assert('Example 6 - Incomplete BETWEEN sets needsClarification=true', r6.needsClarification === true);

  // Test Case 7: Conflicting dates flags needsClarification
  const r7 = processQuery('sales today and yesterday report', { refDate: fixedRefDate });
  assert('Example 7 - Conflicting dates sets needsClarification=true', r7.needsClarification === true);

  // Test Case 8: Null and empty handling
  const r8 = processQuery('');
  assert('Example 8 - Empty query has safe null slots', r8.slots && r8.slots.date === null && r8.slots.amount === null);

  const r9 = processQuery(null);
  assert('Example 9 - Null query returns isValid=false with empty structure', r9.isValid === false && r9.entities.customer === null);

  console.log(`Slot Resolver Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
