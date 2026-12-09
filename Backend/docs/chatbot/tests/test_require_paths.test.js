const assert = require('assert');
const path = require('path');

console.log('Testing that old require paths resolve correctly and export expected functions...');

// 1. normalizer
const normalizerPath = path.resolve(__dirname, '../../../chatbot/normalizer');
const normalizer = require(normalizerPath);
assert.strictEqual(typeof normalizer.normalizeUserQuery, 'function', 'normalizer.normalizeUserQuery must be a function');
assert.strictEqual(typeof normalizer.correctTypoToken, 'function', 'normalizer.correctTypoToken must be a function');
assert.strictEqual(typeof normalizer.stripFillerPrefixes, 'function', 'normalizer.stripFillerPrefixes must be a function');
assert.strictEqual(typeof normalizer.levenshtein, 'function', 'normalizer.levenshtein must be a function');
assert.ok(normalizer.PRESERVED_TOKENS instanceof Set, 'normalizer.PRESERVED_TOKENS must be a Set');
const normResult = normalizer.normalizeUserQuery('C8604.');
assert.strictEqual(normResult.isBareCode, true);
assert.strictEqual(normResult.bareCode, 'C8604');
console.log('  ✓ chatbot/normalizer resolves and functions correctly');

// 2. amountParser
const amountParserPath = path.resolve(__dirname, '../../../chatbot/amountParser');
const amountParser = require(amountParserPath);
assert.strictEqual(typeof amountParser.parseIndianAmount, 'function', 'amountParser.parseIndianAmount must be a function');
assert.strictEqual(typeof amountParser.extractAmountComparisons, 'function', 'amountParser.extractAmountComparisons must be a function');
assert.strictEqual(typeof amountParser.extractRowLimit, 'function', 'amountParser.extractRowLimit must be a function');
assert.strictEqual(amountParser.parseIndianAmount('5 lakh'), 500000);
const comps = amountParser.extractAmountComparisons('greater than 5 lakh');
assert.strictEqual(comps[0].op, '>');
assert.strictEqual(comps[0].value, 500000);
console.log('  ✓ chatbot/amountParser resolves and functions correctly');

// 3. dateResolver
const dateResolverPath = path.resolve(__dirname, '../../../chatbot/dateResolver');
const dateResolver = require(dateResolverPath);
assert.strictEqual(typeof dateResolver.resolveDates, 'function', 'dateResolver.resolveDates must be a function');
assert.strictEqual(typeof dateResolver.extractAndRemoveDateRange, 'function', 'dateResolver.extractAndRemoveDateRange must be a function');
assert.strictEqual(typeof dateResolver.getCurrentFinancialYear, 'function', 'dateResolver.getCurrentFinancialYear must be a function');
assert.strictEqual(typeof dateResolver.formatDate, 'function', 'dateResolver.formatDate must be a function');
assert.strictEqual(typeof dateResolver.formatDisplayDate, 'function', 'dateResolver.formatDisplayDate must be a function');
const fy = dateResolver.getCurrentFinancialYear(new Date('2026-10-22'));
assert.strictEqual(fy.name, '2026-2027');
const resolvedToday = dateResolver.resolveDates('today', null, null, new Date('2026-10-22'));
assert.strictEqual(resolvedToday.fromDate, '2026-10-22');
assert.strictEqual(resolvedToday.toDate, '2026-10-22');
console.log('  ✓ chatbot/dateResolver resolves and functions correctly');

// 4. formatters
const formattersPath = path.resolve(__dirname, '../../../chatbot/formatters');
const formatters = require(formattersPath);
assert.strictEqual(typeof formatters.formatCurrency, 'function', 'formatters.formatCurrency must be a function');
assert.strictEqual(typeof formatters.formatDateDisplay, 'function', 'formatters.formatDateDisplay must be a function');
assert.strictEqual(typeof formatters.formatHeader, 'function', 'formatters.formatHeader must be a function');
assert.strictEqual(typeof formatters.formatEmployeeTag, 'function', 'formatters.formatEmployeeTag must be a function');
assert.strictEqual(formatters.formatCurrency(11800, true), '₹ 11,800.00');
assert.strictEqual(formatters.formatCurrency(25349970.05, false), '2,53,49,970.05');
console.log('  ✓ chatbot/formatters resolves and functions correctly');

// 5. Batch 1 handlers (old and new domain-pack paths)
const batch1Handlers = [
  'bpDetails.handler',
  'bpHistory.handler',
  'documentStatus.handler',
  'enquiryCount.handler',
  'fallback.handler',
  'invoiceCount.handler',
  'orderCount.handler',
  'quotationCount.handler'
];

for (const h of batch1Handlers) {
  const oldPath = path.resolve(__dirname, `../../../chatbot/handlers/${h}`);
  const newPath = path.resolve(__dirname, `../../../chatbot/domain-packs/energy-fitness/handlers/${h}`);

  const oldMod = require(oldPath);
  const newMod = require(newPath);

  assert.strictEqual(typeof oldMod.handle, 'function', `${oldPath} must export a handle function`);
  assert.strictEqual(typeof newMod.handle, 'function', `${newPath} must export a handle function`);
  assert.strictEqual(oldMod.handle, newMod.handle, `${oldPath} and ${newPath} must export the exact same handle function object`);
  console.log(`  ✓ Batch 1: ${h} resolves and exports identical handle from old and new paths`);
}

// 6. Batch 2 handlers (old and new domain-pack paths)
const batch2Handlers = [
  'accountBalance.handler',
  'customerAging.handler',
  'employeeSales.handler',
  'employeeTarget.handler',
  'ledger.handler',
  'outstandingSummary.handler',
  'paymentsTotal.handler',
  'pendingOrders.handler',
  'pendingPurchaseOrders.handler',
  'purchaseTotal.handler',
  'receiptsTotal.handler',
  'salesTotal.handler',
  'stockLevel.handler',
  'vendorBalance.handler'
];

for (const h of batch2Handlers) {
  const oldPath = path.resolve(__dirname, `../../../chatbot/handlers/${h}`);
  const newPath = path.resolve(__dirname, `../../../chatbot/domain-packs/energy-fitness/handlers/${h}`);

  const oldMod = require(oldPath);
  const newMod = require(newPath);

  assert.strictEqual(typeof oldMod.handle, 'function', `${oldPath} must export a handle function`);
  assert.strictEqual(typeof newMod.handle, 'function', `${newPath} must export a handle function`);
  assert.strictEqual(oldMod.handle, newMod.handle, `${oldPath} and ${newPath} must export the exact same handle function object`);
  console.log(`  ✓ Batch 2: ${h} resolves and exports identical handle from old and new paths`);
}

// 7. Step 4 Batch 1: Messages and Registers
const crypto = require('crypto');
const fs = require('fs');

// 7.1 outOfScope.json
const oldOosPath = path.resolve(__dirname, '../../../chatbot/messages/outOfScope.json');
const newOosPath = path.resolve(__dirname, '../../../chatbot/domain-packs/energy-fitness/messages/outOfScope.json');
const oldOosHash = crypto.createHash('sha256').update(fs.readFileSync(oldOosPath)).digest('hex');
const newOosHash = crypto.createHash('sha256').update(fs.readFileSync(newOosPath)).digest('hex');
assert.strictEqual(oldOosHash, newOosHash, 'outOfScope.json SHA256 hashes must be identical between old and new paths');
const oldOosJson = require(oldOosPath);
const newOosJson = require(newOosPath);
assert.deepStrictEqual(oldOosJson, newOosJson, 'outOfScope.json contents must be deep strict equal');
assert.ok(Array.isArray(newOosJson.unrelated), 'outOfScope.json must have unrelated array');
assert.ok(Array.isArray(newOosJson.probing), 'outOfScope.json must have probing array');
console.log('  ✓ Step 4 Batch 1: outOfScope.json identical by hash and deep-equal require across old and new paths');

// 7.2 screenRegistry.js
const oldScreenPath = path.resolve(__dirname, '../../../chatbot/registers/screenRegistry');
const newScreenPath = path.resolve(__dirname, '../../../chatbot/domain-packs/energy-fitness/registers/screenRegistry');
const oldScreenMod = require(oldScreenPath);
const newScreenMod = require(newScreenPath);
assert.strictEqual(oldScreenMod.SCREEN_REGISTRY, newScreenMod.SCREEN_REGISTRY, 'SCREEN_REGISTRY export must be identical');
assert.ok(oldScreenMod.SCREEN_REGISTRY.sales_invoice, 'SCREEN_REGISTRY must contain sales_invoice');
console.log('  ✓ Step 4 Batch 1: screenRegistry resolves and exports identical SCREEN_REGISTRY across old and new paths');

// 7.3 registerParser.js
const oldParserPath = path.resolve(__dirname, '../../../chatbot/registers/registerParser');
const newParserPath = path.resolve(__dirname, '../../../chatbot/domain-packs/energy-fitness/registers/registerParser');
const oldParserMod = require(oldParserPath);
const newParserMod = require(newParserPath);
assert.strictEqual(oldParserMod.parseRegisterQuery, newParserMod.parseRegisterQuery, 'parseRegisterQuery export must be identical');
assert.strictEqual(oldParserMod.matchScreen, newParserMod.matchScreen, 'matchScreen export must be identical');
const parsedOld = oldParserMod.parseRegisterQuery('open purchase register');
const parsedNew = newParserMod.parseRegisterQuery('open purchase register');
assert.deepStrictEqual(parsedOld, parsedNew, 'parseRegisterQuery must produce identical output');
console.log('  ✓ Step 4 Batch 1: registerParser resolves and exports identical functions across old and new paths');

// 8. Step 4 Batch 2: Semantic Metadata & Modules
const semanticJsonFiles = [
  'dimensions.json',
  'entities.json',
  'metrics.json',
  'permissions.json',
  'relationships.json'
];

for (const jf of semanticJsonFiles) {
  const oldJsonPath = path.resolve(__dirname, `../../../chatbot/semantic/${jf}`);
  const newJsonPath = path.resolve(__dirname, `../../../chatbot/domain-packs/energy-fitness/semantic/${jf}`);
  
  const oldHash = crypto.createHash('sha256').update(fs.readFileSync(oldJsonPath)).digest('hex');
  const newHash = crypto.createHash('sha256').update(fs.readFileSync(newJsonPath)).digest('hex');
  assert.strictEqual(oldHash, newHash, `${jf} SHA256 hashes must be identical between old and new paths`);

  const oldJson = require(oldJsonPath);
  const newJson = require(newJsonPath);
  assert.deepStrictEqual(oldJson, newJson, `${jf} contents must be deep strict equal`);
  console.log(`  ✓ Step 4 Batch 2: semantic/${jf} identical by hash and deep-equal require across old and new paths`);
}

// 8.2 synonyms.js
const oldSynPath = path.resolve(__dirname, '../../../chatbot/semantic/synonyms');
const newSynPath = path.resolve(__dirname, '../../../chatbot/domain-packs/energy-fitness/semantic/synonyms');
const oldSynMod = require(oldSynPath);
const newSynMod = require(newSynPath);
assert.strictEqual(oldSynMod.resolveEntityAlias, newSynMod.resolveEntityAlias, 'resolveEntityAlias export must be identical');
assert.strictEqual(oldSynMod.getActionKind, newSynMod.getActionKind, 'getActionKind export must be identical');
assert.deepStrictEqual(oldSynMod.ACTION_SYNONYMS, newSynMod.ACTION_SYNONYMS, 'ACTION_SYNONYMS must match');
assert.deepStrictEqual(oldSynMod.EXTRA_ENTITY_ALIASES, newSynMod.EXTRA_ENTITY_ALIASES, 'EXTRA_ENTITY_ALIASES must match');
assert.strictEqual(oldSynMod.resolveEntityAlias('client'), 'customer', 'resolveEntityAlias("client") must resolve to customer');
assert.strictEqual(newSynMod.resolveEntityAlias('client'), 'customer', 'resolveEntityAlias("client") must resolve to customer');
console.log('  ✓ Step 4 Batch 2: semantic/synonyms resolves and exports identical functions across old and new paths');

// 8.3 index.js
const oldIndexPath = path.resolve(__dirname, '../../../chatbot/semantic/index');
const newIndexPath = path.resolve(__dirname, '../../../chatbot/domain-packs/energy-fitness/semantic/index');
const oldIndexMod = require(oldIndexPath);
const newIndexMod = require(newIndexPath);
assert.strictEqual(oldIndexMod.getEntities, newIndexMod.getEntities, 'getEntities export must be identical');
assert.strictEqual(oldIndexMod.getMetrics, newIndexMod.getMetrics, 'getMetrics export must be identical');
assert.strictEqual(oldIndexMod.getDimensions, newIndexMod.getDimensions, 'getDimensions export must be identical');
assert.strictEqual(oldIndexMod.getRelationships, newIndexMod.getRelationships, 'getRelationships export must be identical');
assert.strictEqual(oldIndexMod.getPermissions, newIndexMod.getPermissions, 'getPermissions export must be identical');
assert.strictEqual(oldIndexMod.findEntityBySynonym, newIndexMod.findEntityBySynonym, 'findEntityBySynonym export must be identical');
assert.strictEqual(oldIndexMod.findMetricBySynonym, newIndexMod.findMetricBySynonym, 'findMetricBySynonym export must be identical');
assert.strictEqual(oldIndexMod.matchCodePattern, newIndexMod.matchCodePattern, 'matchCodePattern export must be identical');
assert.strictEqual(oldIndexMod.validateConfig, newIndexMod.validateConfig, 'validateConfig export must be identical');
const c8604Match = oldIndexMod.matchCodePattern('C8604');
assert.strictEqual(c8604Match.key, 'customer');
console.log('  ✓ Step 4 Batch 2: semantic/index resolves and exports identical functions across old and new paths');

console.log('\n✅ ALL OLD AND NEW REQUIRE PATHS (22 HANDLERS + 4 CORE UTILITIES + MESSAGES & REGISTERS + 7 SEMANTIC FILES) RESOLVE AND OPERATE IDENTICALLY.');


