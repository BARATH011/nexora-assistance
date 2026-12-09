/**
 * Master Test Runner & Benchmarking Script for NLP Engine
 * Runs Phase 2 regression suites + Phase 3 Intent Classifier tests + Phase 4 Entity & Slot tests.
 */

const langTests = require('./language-detector.test');
const textTests = require('./text-normalizer.test');
const tamilTests = require('./tamil-normalizer.test');
const tanglishTests = require('./tanglish-normalizer.test');
const multiTests = require('./multilingual.test');
const intentTests = require('./intent-classifier.test');
const entityTests = require('./entity-extractor.test');
const dateTests = require('./date-slot-resolver.test');
const amountTests = require('./amount-slot-resolver.test');
const compTests = require('./comparison-extractor.test');
const slotTests = require('./slot-resolver.test');
const phase45Tests = require('./calibration-negative.test');
const phase47Tests = require('./phase47-robustness.test');
const phase49Tests = require('./phase49-tamil-refinement.test');
const phase492Tests = require('./phase492-targeted-refinement.test');
const phase494Tests = require('./phase494-targeted-refinement.test');
const phase51Tests = require('./ast-builder.test');
const phase52Tests = require('./slot-validator.test');
const phase522Tests = require('./phase522-refinement.test');
const { processQuery } = require('../index');

function runAll() {
  console.log('======================================================');
  console.log('  STARTING NLP ENGINE TEST SUITE & BENCHMARK (PHASES 2, 3, 4, 4.5, 4.7, 4.9, 4.9.2 & 4.9.4)');
  console.log('======================================================');

  const startAll = Date.now();

  // Phase 2 Regression Suites
  const r1 = langTests.runTests();
  const r2 = textTests.runTests();
  const r3 = tamilTests.runTests();
  const r4 = tanglishTests.runTests();
  const r5 = multiTests.runTests();

  // Phase 3 Intent Classifier Suite
  const r6 = intentTests.runTests();

  // Phase 4 Entity & Slot Suites
  const r7 = entityTests.runTests();
  const r8 = dateTests.runTests();
  const r9 = amountTests.runTests();
  const r10 = compTests.runTests();
  const r11 = slotTests.runTests();

  // Phase 4.5 Calibration & Leakage Prevention Suite
  const r12 = phase45Tests.runPhase45Tests();

  // Phase 4.7 Robustness & Ambiguity Protection Suite
  const r13 = phase47Tests.runPhase47Tests();

  // Phase 4.9 Tamil NLP & Entity Generalization Suite
  const r14 = phase49Tests.runPhase49Tests();

  // Phase 4.9.2 Targeted Refinement & Morphology Suite
  const r15 = phase492Tests.runPhase492Tests();

  // Phase 4.9.4 Targeted Refinement & Safeguard Suite
  const r16 = phase494Tests.runPhase494Tests();

  // Phase 5.1 AST Builder & Structured Interpretation Suite
  const r17 = phase51Tests.run();

  // Phase 5.2 Declarative Entity & Slot Validator Suite
  const r18 = phase52Tests.run();

  // Phase 5.2.2 Targeted Generic-Noun Disambiguation Suite
  const r19 = phase522Tests.run();

  const phase2Passed = r1.passed + r2.passed + r3.passed + r4.passed + r5.passed;
  const phase2Total = r1.total + r2.total + r3.total + r4.total + r5.total;

  const phase3Passed = r6.passed;
  const phase3Total = r6.total;

  const phase4Passed = r7.passed + r8.passed + r9.passed + r10.passed + r11.passed;
  const phase4Total = r7.total + r8.total + r9.total + r10.total + r11.total;

  const phase45Passed = r12.passed;
  const phase45Total = r12.total;

  const phase47Passed = r13.passed;
  const phase47Total = r13.total;

  const phase49Passed = r14.passed;
  const phase49Total = r14.total;

  const phase492Passed = r15.passed;
  const phase492Total = r15.total;

  const phase494Passed = r16.passed;
  const phase494Total = r16.total;

  const phase51Passed = r17.passed;
  const phase51Total = r17.total;

  const phase52Passed = r18.passed;
  const phase52Total = r18.total;

  const phase522Passed = r19.passed;
  const phase522Total = r19.total;

  const totalPassed = phase2Passed + phase3Passed + phase4Passed + phase45Passed + phase47Passed + phase49Passed + phase492Passed + phase494Passed + phase51Passed + phase52Passed + phase522Passed;
  const totalCases = phase2Total + phase3Total + phase4Total + phase45Total + phase47Total + phase49Total + phase492Total + phase494Total + phase51Total + phase52Total + phase522Total;
  const elapsed = Date.now() - startAll;

  console.log('======================================================');
  console.log(`  ALL SUITES FINISHED in ${elapsed}ms`);
  console.log(`  PHASE 2 REGRESSION TESTS PASSED    : ${phase2Passed} / ${phase2Total} (${((phase2Passed / phase2Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 3 INTENT TESTS PASSED        : ${phase3Passed} / ${phase3Total} (${((phase3Passed / phase3Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4 ENTITY/SLOT TESTS PASSED   : ${phase4Passed} / ${phase4Total} (${((phase4Passed / phase4Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4.5 CALIBRATION TESTS PASSED : ${phase45Passed} / ${phase45Total} (${((phase45Passed / phase45Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4.7 ROBUSTNESS TESTS PASSED  : ${phase47Passed} / ${phase47Total} (${((phase47Passed / phase47Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4.9 TAMIL REFINEMENT PASSED  : ${phase49Passed} / ${phase49Total} (${((phase49Passed / phase49Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4.9.2 TARGETED REFINEMENT    : ${phase492Passed} / ${phase492Total} (${((phase492Passed / phase492Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 4.9.4 TARGETED REFINEMENT    : ${phase494Passed} / ${phase494Total} (${((phase494Passed / phase494Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 5.1 AST BUILDER TESTS PASSED : ${phase51Passed} / ${phase51Total} (${((phase51Passed / phase51Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 5.2 SLOT VALIDATOR PASSED    : ${phase52Passed} / ${phase52Total} (${((phase52Passed / phase52Total) * 100).toFixed(1)}%)`);
  console.log(`  PHASE 5.2.2 TARGETED REFINEMENT    : ${phase522Passed} / ${phase522Total} (${((phase522Passed / phase522Total) * 100).toFixed(1)}%)`);
  console.log(`  TOTAL TESTS PASSED                 : ${totalPassed} / ${totalCases} (${((totalPassed / totalCases) * 100).toFixed(1)}%)`);
  console.log('======================================================');

  // Benchmark Latency over 10,000 queries (Full Normalization + Classification + Entity Extraction + Slot Resolution)
  console.log('\n--- Running In-Process Latency Benchmark (10,000 queries: Full Pipeline) ---');
  const benchmarkQueries = [
    'Show customer balance',
    'வாடிக்கையாளர் இருப்பு எவ்வளவு?',
    'Vinoth oda sales intha month evlo?',
    'customer balance evlo?',
    'இந்த மாதம் sales எவ்வளவு?',
    'C8604 customer balance evlo?',
    'stock kammiya irukkura products kaatu',
    'What is the account balance of Theva Enterprises?',
    'Show available stock of Treadmill IC2021',
    'Customer outstanding 2.5 lakh mela irukkura customers kaatu'
  ];

  const fixedRefDate = new Date('2026-10-15T10:00:00Z');

  // 1. Warm-up Phase (500 iterations to allow V8 JIT compilation)
  const warmupIterations = 500;
  for (let i = 0; i < warmupIterations; i++) {
    const q = benchmarkQueries[i % benchmarkQueries.length];
    processQuery(q, { refDate: fixedRefDate });
  }

  // 2. Memory baseline
  if (global.gc) global.gc();
  const memBefore = process.memoryUsage();

  // 3. Timed Benchmark
  const benchIterations = 10000;
  const benchStart = process.hrtime.bigint();

  for (let i = 0; i < benchIterations; i++) {
    const q = benchmarkQueries[i % benchmarkQueries.length];
    processQuery(q, { refDate: fixedRefDate });
  }

  const benchEnd = process.hrtime.bigint();
  const memAfter = process.memoryUsage();

  const totalNs = Number(benchEnd - benchStart);
  const totalMs = totalNs / 1e6;
  const avgUsPerQuery = (totalNs / benchIterations) / 1000;
  const avgMsPerQuery = totalMs / benchIterations;
  const qps = Math.round(benchIterations / (totalMs / 1000));

  const heapDiffMB = (memAfter.heapUsed - memBefore.heapUsed) / (1024 * 1024);

  console.log(`  Benchmark Queries Processed : ${benchIterations.toLocaleString()}`);
  console.log(`  Warm-up Iterations          : ${warmupIterations}`);
  console.log(`  Model Loading Included      : No (Cached Singleton)`);
  console.log(`  Total Benchmark Time        : ${totalMs.toFixed(2)} ms`);
  console.log(`  Average Latency per Query   : ${avgUsPerQuery.toFixed(2)} µs (${avgMsPerQuery.toFixed(4)} ms)`);
  console.log(`  Throughput                  : ${qps.toLocaleString()} queries/second`);
  console.log(`  Heap Used Baseline          : ${(memBefore.heapUsed / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  Heap Used Post-Benchmark    : ${(memAfter.heapUsed / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  Heap Allocation Differential: ${heapDiffMB.toFixed(2)} MB`);
  console.log('======================================================\n');

  if (totalPassed < totalCases) {
    process.exit(1);
  }
}

if (require.main === module) {
  runAll();
}

module.exports = { runAll };
