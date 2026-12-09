/**
 * Phase 4.9 Tamil NLP, Entity Generalization and Classifier Refinement Tests
 */

const assert = require('assert');
const { processQuery, classifyIntent } = require('../index');

function runPhase49Tests() {
  console.log('\n--- Running Phase 4.9 Tamil NLP & Entity Generalization Tests ---');
  let passed = 0;
  let total = 0;

  function test(desc, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ ${desc}`);
      passed++;
    } catch (err) {
      console.log(`  ✗ ${desc}`);
      console.error(`    ${err.message}`);
    }
  }

  // ==========================================================
  // Category 1: Tamil Unicode Employee Sales with Possessives & Achievements
  // ==========================================================
  test('Tamil Possessive 1: "கீதாவின் விற்பனை அறிக்கை காட்டுங்கள்" -> GET_EMPLOYEE_SALES (Geetha stemmed)', () => {
    const res = processQuery('கீதாவின் விற்பனை அறிக்கை காட்டுங்கள்');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
    assert(res.entities.employee !== null, 'Employee entity must be extracted');
    assert.strictEqual(res.entities.employee.mention, 'கீதா');
    assert.strictEqual(res.entities.employee.resolutionStatus, 'UNRESOLVED');
  });

  test('Tamil Possessive 2: "சுரேஷின் விற்பனை சாதனை விவரங்கள் என்ன?" -> GET_EMPLOYEE_SALES (Suresh stemmed)', () => {
    const res = processQuery('சுரேஷின் விற்பனை சாதனை விவரங்கள் என்ன?');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
    assert(res.entities.employee !== null, 'Employee entity must be extracted');
    assert.strictEqual(res.entities.employee.mention, 'சுரேஷ்');
  });

  test('Tamil Possessive 3: "ரமேஷின் விற்பனை இலக்கு சாதனை விவரம்" -> GET_EMPLOYEE_SALES (Ramesh stemmed)', () => {
    const res = processQuery('ரமேஷின் விற்பனை இலக்கு சாதனை விவரம்');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.entities.employee.mention, 'ரமேஷ்');
  });

  test('Tamil Generic Employee: "பணியாளரின் மாதாந்திர விற்பனை அறிக்கை விவரம்" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('பணியாளரின் மாதாந்திர விற்பனை அறிக்கை விவரம்');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
  });

  // ==========================================================
  // Category 2: Tamil Stock & Low Stock Recognition
  // ==========================================================
  test('Tamil Stock 1: "குறைந்த இருப்பு விவரங்களை காட்டுங்கள்" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('குறைந்த இருப்பு விவரங்களை காட்டுங்கள்');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
  });

  test('Tamil Stock 2: "குறைந்த இருப்பில் உள்ள பொருட்கள் விவரம்" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('குறைந்த இருப்பில் உள்ள பொருட்கள் விவரம்');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Tamil Stock 3: "கிடங்கில் குறைந்த அளவு இருப்பு உள்ள பொருட்கள்" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('கிடங்கில் குறைந்த அளவு இருப்பு உள்ள பொருட்கள்');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Tamil Stock 4: "டம்பல்ஸ் சரக்கு இருப்பு விவரம் வேண்டும்" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('டம்பல்ஸ் சரக்கு இருப்பு விவரம் வேண்டும்');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // ==========================================================
  // Category 3: Financial Balance Sheet Disambiguation (OUT_OF_SCOPE)
  // ==========================================================
  test('Balance Sheet 1: "இருப்பு நிலைக் குறிப்பு அறிக்கை காட்டுங்கள்" -> OUT_OF_SCOPE', () => {
    const res = processQuery('இருப்பு நிலைக் குறிப்பு அறிக்கை காட்டுங்கள்');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.classificationStatus, 'OUT_OF_SCOPE');
  });

  test('Balance Sheet 2: "நிறுவனத்தின் இருப்புநிலை குறிப்பு விவரம் வேண்டும்" -> OUT_OF_SCOPE', () => {
    const res = processQuery('நிறுவனத்தின் இருப்புநிலை குறிப்பு விவரம் வேண்டும்');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Balance Sheet 3: "Show company balance sheet report for FY 2026" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Show company balance sheet report for FY 2026');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Financial Statement: "லாப நஷ்ட கணக்கு அறிக்கை காட்டுங்கள்" -> OUT_OF_SCOPE', () => {
    const res = processQuery('லாப நஷ்ட கணக்கு அறிக்கை காட்டுங்கள்');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // ==========================================================
  // Category 4: Corporate Customer Entities & Balance
  // ==========================================================
  test('Corporate Balance 1: "How much does the customer owe us?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('How much does the customer owe us?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
  });

  test('Corporate Balance 2: "How much does Delta Freight Logistics owe us?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('How much does Delta Freight Logistics owe us?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert(res.entities.customer !== null);
    assert.strictEqual(res.entities.customer.mention, 'Delta Freight Logistics');
    assert.strictEqual(res.entities.customer.resolutionStatus, 'UNRESOLVED');
  });

  test('Corporate Balance 3: "காவேரி லாஜிஸ்டிக்ஸ் வாடிக்கையாளர் கணக்கு நிலுவை" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('காவேரி லாஜிஸ்டிக்ஸ் வாடிக்கையாளர் கணக்கு நிலுவை');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert(res.entities.customer !== null);
    assert.strictEqual(res.entities.customer.mention, 'காவேரி லாஜிஸ்டிக்ஸ்');
    assert.strictEqual(res.entities.customer.resolutionStatus, 'UNRESOLVED');
  });

  test('Corporate Balance 4: "Outstanding receivables for Skale Enterprises Private Limited" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Outstanding receivables for Skale Enterprises Private Limited');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert(res.entities.customer !== null);
    assert.strictEqual(res.entities.customer.mention, 'Skale Enterprises Private Limited');
  });

  // ==========================================================
  // Category 5: Tanglish & Mixed Language Variations
  // ==========================================================
  test('Tanglish Employee Sales: "Kavitha oda sales achievement intha month evlo?" -> GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Kavitha oda sales achievement intha month evlo?');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert(res.entities.employee !== null);
    assert.strictEqual(res.entities.employee.mention, 'Kavitha');
  });

  test('Tanglish Customer Balance: "intha customer ku pending dues evlo irukku?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('intha customer ku pending dues evlo irukku?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Tanglish Low Stock: "warehouse la low stock irukura items kaatu" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('warehouse la low stock irukura items kaatu');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Mixed Language Stock: "Hydraulic Valve stock evlo available warehouse la?" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Hydraulic Valve stock evlo available warehouse la?');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
    assert(res.entities.product !== null);
  });

  test('Mixed Language Balance: "Delta Logistics customer ku evlo balance dues?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Delta Logistics customer ku evlo balance dues?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  // ==========================================================
  // Category 6: Negative Testing & Administrative Isolation
  // ==========================================================
  test('Negative Test 1: "பணியாளர் வருகை பதிவு விவரம் காட்டு" -> OUT_OF_SCOPE (HR Attendance)', () => {
    const res = processQuery('பணியாளர் வருகை பதிவு விவரம் காட்டு');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Negative Test 2: "பணியாளர் சம்பள விவர அறிக்கை வேண்டும்" -> OUT_OF_SCOPE (Payroll Report)', () => {
    const res = processQuery('பணியாளர் சம்பள விவர அறிக்கை வேண்டும்');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Negative Test 3: "Machine maintenance schedule for Apex Logistics Private Limited" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Machine maintenance schedule for Apex Logistics Private Limited');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  console.log(`Phase 4.9 Tamil Refinement Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runPhase49Tests();
}

module.exports = { runPhase49Tests };
