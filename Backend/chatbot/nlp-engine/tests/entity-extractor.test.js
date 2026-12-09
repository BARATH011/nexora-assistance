/**
 * Unit Tests for Multilingual Entity Extractor (Phase 4)
 */

const { extractEntities } = require('../core/entity-extractor');

function runTests() {
  console.log('\n--- Running Entity Extractor Tests (Phase 4) ---');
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

  // 1. Customer Entities
  const c1 = extractEntities('Show C8604 customer balance');
  assert('Customer Code (C8604)', c1.customer && c1.customer.code === 'C8604' && c1.customer.resolutionStatus === 'UNRESOLVED');

  const c2 = extractEntities('V4 Fitness customer balance evlo?');
  assert('Customer Proper Name (V4 Fitness)', c2.customer && c2.customer.mention === 'V4 Fitness' && c2.customer.source === 'PROPER_NAME');

  const c3 = extractEntities('Theva Enterprises oda balance evlo?');
  assert('Customer Proper Name with Tanglish token (Theva Enterprises)', c3.customer && c3.customer.mention === 'Theva Enterprises');

  const c4 = extractEntities('வாடிக்கையாளர் இருப்பு காட்டுங்கள்');
  assert('Customer Generic Tamil Mention', c4.customer && c4.customer.mention === 'வாடிக்கையாளர்');

  // 2. Employee Entities
  const e1 = extractEntities('Show Vinoth employee sales');
  assert('Employee Name (Vinoth)', e1.employee && e1.employee.mention === 'Vinoth' && e1.employee.resolutionStatus === 'UNRESOLVED');

  const e2 = extractEntities('Sales for EMP-TRP this financial year');
  assert('Employee Code (EMP-TRP)', e2.employee && e2.employee.code === 'EMP-TRP');

  const e3 = extractEntities('Vinoth oda sales evlo?');
  assert('Employee with Tanglish particle (Vinoth oda)', e3.employee && e3.employee.mention === 'Vinoth');

  const e4 = extractEntities('Arun sales this month');
  assert('Employee Name (Arun sales)', e4.employee && e4.employee.mention === 'Arun');

  const e5 = extractEntities('வினோத்தின் விற்பனை எவ்வளவு?');
  assert('Employee Tamil Inflected Genitive (வினோத்தின் -> வினோத்)', e5.employee && e5.employee.mention === 'வினோத்');

  const e6 = extractEntities('வினோத்துக்கு விற்பனை எவ்வளவு?');
  assert('Employee Tamil Inflected Dative (வினோத்துக்கு -> வினோத்)', e6.employee && e6.employee.mention === 'வினோத்');

  // 3. Product Entities
  const p1 = extractEntities('Treadmill stock evlo?');
  assert('Product Catalog Keyword (Treadmill)', p1.product && p1.product.mention.toLowerCase() === 'treadmill' && p1.product.resolutionStatus === 'UNRESOLVED');

  const p2 = extractEntities('Show IC2021ELITE stock');
  assert('Product Item Code (IC2021ELITE)', p2.product && p2.product.code === 'IC2021ELITE');

  const p3 = extractEntities('Dumbbell 10kg available stock');
  assert('Product Descriptive Mention (Dumbbell 10kg)', p3.product && p3.product.mention === 'Dumbbell 10kg');

  const p4 = extractEntities('இந்த product stock எவ்வளவு?');
  assert('Product Generic Mention in Mixed Query', p4.product && p4.product.mention.toLowerCase() === 'product');

  const p5 = extractEntities('டம்பல் இருப்பு எண்ணிக்கை எவ்வளவு?');
  assert('Product Tamil Keyword (டம்பல்)', p5.product && p5.product.mention === 'டம்பல்');

  // 4. Warehouse & Branch Entities
  const w1 = extractEntities('Available stock in WH-01');
  assert('Warehouse Code (WH-01)', w1.warehouse && w1.warehouse.code === 'WH-01');

  const w2 = extractEntities('Check Main Warehouse stock');
  assert('Warehouse Proper Name (Main Warehouse)', w2.warehouse && w2.warehouse.mention === 'Main Warehouse');

  const b1 = extractEntities('Sales for BR-01');
  assert('Branch Code (BR-01)', b1.branch && b1.branch.code === 'BR-01');

  const b2 = extractEntities('Madurai Branch performance');
  assert('Branch Proper Name (Madurai Branch)', b2.branch && b2.branch.mention === 'Madurai Branch');

  // 5. Edge Cases
  const multi = extractEntities('Show Vinoth sales for C8604 in WH-01');
  assert('Multiple entities in single query', multi.employee && multi.customer && multi.warehouse);

  const empty = extractEntities('');
  assert('Empty query returns all nulls', empty.customer === null && empty.employee === null && empty.product === null);

  const noEntity = extractEntities('What is the weather today?');
  assert('Chitchat query has null entities', noEntity.customer === null && noEntity.employee === null);

  const longQuery = extractEntities('Please check the customer balance for C8604 and also report whether we have any pending balances for V4 Fitness in our records today');
  assert('Long query preserves customer code', longQuery.customer && longQuery.customer.code === 'C8604');

  console.log(`Entity Extractor Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
