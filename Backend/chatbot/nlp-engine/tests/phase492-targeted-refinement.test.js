/**
 * Phase 4.9.2 Targeted Classification and Tamil Morphology Refinement Tests
 */

const assert = require('assert');
const { processQuery } = require('../index');
const { extractEntities } = require('../core/entity-extractor');

function runPhase492Tests() {
  console.log('\n--- Running Phase 4.9.2 Targeted Refinement Tests ---');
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
  // Category 1: Three Verified Unsupported False Positives Fixed
  // ==========================================================
  test('FP Case 1: "intha month top customers yaaru?" -> OUT_OF_SCOPE', () => {
    const res = processQuery('intha month top customers yaaru?');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.classificationStatus, 'OUT_OF_SCOPE');
  });

  test('FP Case 2: "warehouse movement history venum" -> OUT_OF_SCOPE', () => {
    const res = processQuery('warehouse movement history venum');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.classificationStatus, 'OUT_OF_SCOPE');
  });

  test('FP Case 3: "விற்பனையாளர் இருப்பு எவ்வளவு?" -> OUT_OF_SCOPE', () => {
    const res = processQuery('விற்பனையாளர் இருப்பு எவ்வளவு?');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.classificationStatus, 'OUT_OF_SCOPE');
  });

  // ==========================================================
  // Category 2: Three Verified Account-Balance False Negatives Fixed
  // ==========================================================
  test('FN Case 1: "Check outstanding balance for Delta Freight Logistics" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('Check outstanding balance for Delta Freight Logistics');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
    assert(res.entities.customer !== null);
    assert.strictEqual(res.entities.customer.mention, 'Delta Freight Logistics');
    assert.strictEqual(res.entities.customer.resolutionStatus, 'UNRESOLVED');
  });

  test('FN Case 2: "நிறுவனத்தின் கணக்கு நிலுவை விபரம் காட்டுங்கள்" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('நிறுவனத்தின் கணக்கு நிலுவை விபரம் காட்டுங்கள்');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
  });

  test('FN Case 3: "வி4 ஃபிட்னஸ் நிறுவனத்தின் நிலுவைத் தொகை" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('வி4 ஃபிட்னஸ் நிறுவனத்தின் நிலுவைத் தொகை');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
    assert(res.entities.customer !== null);
  });

  // ==========================================================
  // Category 3: Five Documented Tamil Morphology Edge Cases
  // ==========================================================
  test('Tamil Morphology 1: கார்த்திகேயனின் -> கார்த்திகேயன்', () => {
    const ent = extractEntities('கார்த்திகேயனின் விற்பனை அறிக்கை');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'கார்த்திகேயன்');
    assert.strictEqual(ent.employee.resolutionStatus, 'UNRESOLVED');
  });

  test('Tamil Morphology 2: பாஸ்கரனின் -> பாஸ்கரன்', () => {
    const ent = extractEntities('பாஸ்கரனின் விற்பனை சாதனை');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'பாஸ்கரன்');
    assert.strictEqual(ent.employee.resolutionStatus, 'UNRESOLVED');
  });

  test('Tamil Morphology 3: சரவணனின் -> சரவணன்', () => {
    const ent = extractEntities('சரவணனின் விற்பனை விவரம்');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'சரவணன்');
    assert.strictEqual(ent.employee.resolutionStatus, 'UNRESOLVED');
  });

  test('Tamil Morphology 4: முத்துவேலின் -> முத்துவேல்', () => {
    const ent = extractEntities('முத்துவேலின் விற்பனை அறிக்கை');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'முத்துவேல்');
    assert.strictEqual(ent.employee.resolutionStatus, 'UNRESOLVED');
  });

  test('Tamil Morphology 5: செந்திலின் -> செந்தில்', () => {
    const ent = extractEntities('செந்திலின் விற்பனை நிலவரம்');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'செந்தில்');
    assert.strictEqual(ent.employee.resolutionStatus, 'UNRESOLVED');
  });

  // ==========================================================
  // Category 4: Previously Successful Tamil Stemmer Cases Preserved
  // ==========================================================
  test('Preserved Tamil Stemmer 1: பிரியாவின் -> பிரியா', () => {
    const ent = extractEntities('பிரியாவின் விற்பனை அறிக்கை');
    assert.strictEqual(ent.employee.mention, 'பிரியா');
  });

  test('Preserved Tamil Stemmer 2: அருணின் -> அருண்', () => {
    const ent = extractEntities('அருணின் விற்பனை சாதனை');
    assert.strictEqual(ent.employee.mention, 'அருண்');
  });

  test('Preserved Tamil Stemmer 3: வினோத்தின் -> வினோத்', () => {
    const ent = extractEntities('வினோத்தின் விற்பனை விவரம்');
    assert.strictEqual(ent.employee.mention, 'வினோத்');
  });

  test('Preserved Tamil Stemmer 4: சுரேஷின் -> சுரேஷ்', () => {
    const ent = extractEntities('சுரேஷின் விற்பனை சாதனை');
    assert.strictEqual(ent.employee.mention, 'சுரேஷ்');
  });

  test('Preserved Tamil Stemmer 5: கணேஷின் -> கணேஷ்', () => {
    const ent = extractEntities('கணேஷின் விற்பனை சாதனை');
    assert.strictEqual(ent.employee.mention, 'கணேஷ்');
  });

  test('Preserved Tamil Stemmer 6: Karthik oda -> Karthik', () => {
    const ent = extractEntities('Karthik oda sales evlo');
    assert.strictEqual(ent.employee.mention, 'Karthik');
  });

  test('Tamil Separate Particle: கார்த்திக் உடைய -> கார்த்திக்', () => {
    const ent = extractEntities('கார்த்திக் உடைய விற்பனை விவரம்');
    assert(ent.employee !== null);
    assert.strictEqual(ent.employee.mention, 'கார்த்திக்');
  });

  // ==========================================================
  // Category 5: Vendor Vocabulary Isolation
  // ==========================================================
  test('Vendor 1: "வழங்குநர் நிலுவை கணக்கு அறிக்கை" -> OUT_OF_SCOPE', () => {
    const res = processQuery('வழங்குநர் நிலுவை கணக்கு அறிக்கை');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Vendor 2: "Supplier pending payable balance" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Supplier pending payable balance');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // ==========================================================
  // Category 6: Customer Ranking vs Account Balance
  // ==========================================================
  test('Ranking 1: "Show top 5 customers by sales volume" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Show top 5 customers by sales volume');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Ranking 2: "top customer balance evlo?" -> GET_ACCOUNT_BALANCE (Has balance term)', () => {
    const res = processQuery('top customer balance evlo?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  // ==========================================================
  // Category 7: Warehouse Movement History vs Stock Level
  // ==========================================================
  test('Movement 1: "Inventory movement report for warehouse 1" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Inventory movement report for warehouse 1');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Stock Level Preserved: "Available stock in warehouse 1" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Available stock in warehouse 1');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // ==========================================================
  // Category 8: Corporate Names with Misleading Keywords
  // ==========================================================
  test('Corporate Balance: "What is the account balance of Skale Logistics India?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('What is the account balance of Skale Logistics India?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Corporate Maintenance: "Maintenance schedule for Skale Logistics India" -> OUT_OF_SCOPE', () => {
    const res = processQuery('Maintenance schedule for Skale Logistics India');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // ==========================================================
  // Category 9: Over-Stemming Protection
  // ==========================================================
  test('Over-stemming protection: "நிறுவனத்தின் அறிக்கை" does not extract employee', () => {
    const ent = extractEntities('நிறுவனத்தின் அறிக்கை');
    assert.strictEqual(ent.employee, null);
  });

  test('Over-stemming protection: "சரக்கு இருப்பின் விவரம்" does not extract employee', () => {
    const ent = extractEntities('சரக்கு இருப்பின் விவரம்');
    assert.strictEqual(ent.employee, null);
  });

  console.log(`Phase 4.9.2 Targeted Refinement Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runPhase492Tests();
}

module.exports = { runPhase492Tests };
