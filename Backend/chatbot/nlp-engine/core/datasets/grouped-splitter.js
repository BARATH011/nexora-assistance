/**
 * Query-Family Grouped Dataset Splitter
 * Phase 5.5.2 Implementation
 * 
 * Partitions dataset records into Train, Validation, and Test sets
 * with zero leakage across partitions.
 * 
 * Enforces:
 * 1. Atomicity of queryFamilyId and templateFamilyId clusters.
 * 2. Cross-language variants of the same family locked in the same partition.
 * 3. Seeded Mulberry32 PRNG for deterministic reproducibility.
 * 4. Stratified cluster allocation by intent.
 * 5. Explicit reporting of rare intents and small-dataset warnings.
 */

'use strict';

/**
 * Seeded Mulberry32 PRNG
 * @param {number} seed 
 * @returns {() => number} Float in [0, 1)
 */
function createSeededRng(seed = 12345) {
  let s = seed >>> 0;
  return function () {
    s |= 0;
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/**
 * Perform leakage-resistant grouped splitting across dataset records.
 * 
 * @param {Array<object>} records 
 * @param {object} [options]
 * @param {number} [options.trainRatio=0.70]
 * @param {number} [options.valRatio=0.15]
 * @param {number} [options.testRatio=0.15]
 * @param {number} [options.seed=12345]
 * @returns {object} Split partitions, distributions, and leakage verification
 */
function groupedSplit(records, options = {}) {
  const trainRatio = options.trainRatio !== undefined ? options.trainRatio : 0.70;
  const valRatio = options.valRatio !== undefined ? options.valRatio : 0.15;
  const testRatio = options.testRatio !== undefined ? options.testRatio : 0.15;
  const seed = options.seed !== undefined ? options.seed : 12345;

  if (!Array.isArray(records) || records.length === 0) {
    return {
      trainSet: [],
      valSet: [],
      testSet: [],
      stats: {
        totalRecords: 0,
        totalClusters: 0,
        isReliableSplit: false,
        warnings: ['Empty records array provided']
      }
    };
  }

  const warnings = [];

  // 1. Group records into atomic clusters by queryFamilyId (and secondary templateFamilyId)
  const familyClusters = new Map();
  for (const r of records) {
    const key = r.queryFamilyId || r.templateFamilyId || r.recordId;
    if (!familyClusters.has(key)) {
      familyClusters.set(key, {
        familyId: key,
        intent: r.intent,
        records: []
      });
    }
    familyClusters.get(key).records.push(r);
  }

  const clusters = Array.from(familyClusters.values());

  // Check dataset size warnings
  const isReliableSplit = clusters.length >= 6 && records.length >= 15;
  if (!isReliableSplit) {
    warnings.push(
      `Dataset has only ${clusters.length} independent query families and ${records.length} records. Statistical partition balance may be degraded.`
    );
  }

  // 2. Group clusters by intent for stratified allocation
  const intentToClusters = new Map();
  for (const c of clusters) {
    if (!intentToClusters.has(c.intent)) {
      intentToClusters.set(c.intent, []);
    }
    intentToClusters.get(c.intent).push(c);
  }

  // Check rare intents
  const rareIntents = [];
  for (const [intent, clList] of intentToClusters.entries()) {
    if (clList.length < 3) {
      rareIntents.push({ intent, clusterCount: clList.length });
      warnings.push(
        `Intent '${intent}' has only ${clList.length} query families. Cannot be represented across all 3 partitions simultaneously.`
      );
    }
  }

  // 3. Shuffle clusters within each intent using seeded RNG
  const rng = createSeededRng(seed);
  function seededShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }

  const trainClusters = [];
  const valClusters = [];
  const testClusters = [];

  for (const [_, clList] of intentToClusters.entries()) {
    seededShuffle(clList);

    if (clList.length === 1) {
      // Single cluster goes to Train
      trainClusters.push(clList[0]);
    } else if (clList.length === 2) {
      // 2 clusters: 1 to Train, 1 to Val
      trainClusters.push(clList[0]);
      valClusters.push(clList[1]);
    } else {
      // 3 or more clusters: proportional assignment
      const n = clList.length;
      let nVal = Math.max(1, Math.round(n * valRatio));
      let nTest = Math.max(1, Math.round(n * testRatio));
      if (nVal + nTest >= n) {
        nVal = 1;
        nTest = 1;
      }
      const nTrain = n - nVal - nTest;

      trainClusters.push(...clList.slice(0, nTrain));
      valClusters.push(...clList.slice(nTrain, nTrain + nVal));
      testClusters.push(...clList.slice(nTrain + nVal));
    }
  }

  // 4. Flatten records
  const trainSet = [];
  const valSet = [];
  const testSet = [];

  for (const c of trainClusters) trainSet.push(...c.records);
  for (const c of valClusters) valSet.push(...c.records);
  for (const c of testClusters) testSet.push(...c.records);

  // 5. Verification: Compute cross-split leakage
  const trainFamilies = new Set(trainClusters.map(c => c.familyId));
  const valFamilies = new Set(valClusters.map(c => c.familyId));
  const testFamilies = new Set(testClusters.map(c => c.familyId));

  let leakageCount = 0;
  for (const f of trainFamilies) {
    if (valFamilies.has(f) || testFamilies.has(f)) leakageCount++;
  }
  for (const f of valFamilies) {
    if (testFamilies.has(f)) leakageCount++;
  }

  // 6. Partition distributions
  function getDistribution(dataset) {
    const intents = {};
    const langs = {};
    for (const r of dataset) {
      intents[r.intent] = (intents[r.intent] || 0) + 1;
      langs[r.language] = (langs[r.language] || 0) + 1;
    }
    return { intents, langs };
  }

  const trainDist = getDistribution(trainSet);
  const valDist = getDistribution(valSet);
  const testDist = getDistribution(testSet);

  return {
    trainSet: Object.freeze(trainSet),
    valSet: Object.freeze(valSet),
    testSet: Object.freeze(testSet),
    stats: {
      totalRecords: records.length,
      totalClusters: clusters.length,
      trainCount: trainSet.length,
      valCount: valSet.length,
      testCount: testSet.length,
      trainClusters: trainClusters.length,
      valClusters: valClusters.length,
      testClusters: testClusters.length,
      leakageCount,
      isReliableSplit,
      rareIntents,
      warnings,
      distributions: {
        train: trainDist,
        val: valDist,
        test: testDist
      }
    }
  };
}

module.exports = {
  groupedSplit,
  createSeededRng
};

