/**
 * Query-Family Clustered Dataset Splitter
 * 
 * Prevents data leakage by ensuring that near-duplicate sentence structures,
 * paraphrases, and entity-substituted templates remain isolated in the same partition.
 * 
 * Partitions data into:
 * - Train (~70%)
 * - Validation (~15%)
 * - Test (~15%)
 */

const { protectEntities } = require('../core/entity-preserver');

/**
 * Seeded pseudo-random number generator (Mulberry32)
 * @param {number} seed 
 * @returns {() => number} Returns float in [0, 1)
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
 * Extract canonical structural template by masking entities, numbers, and person names.
 * @param {string} query 
 * @returns {string}
 */
function extractTemplate(query) {
  if (!query || typeof query !== 'string') return '';
  let q = query.trim();

  // 1. Mask protected entities from EntityPreserver (codes, proper names, amounts)
  const { maskedText } = protectEntities(q);
  let template = maskedText.toLowerCase();

  // 2. Canonicalize common entity placeholder patterns
  template = template.replace(/__entity_\d+__/gi, '<ENTITY>');

  // 3. Mask person names in English and Tamil (including possessive forms)
  const personNames = [
    'vinoth', 'arun', 'varun', 'priya', 'suresh', 'ramesh', 'kumar', 'dinesh', 'kavitha', 'geetha', 'meena', 'rajesh',
    'வினோத்', 'அருண்', 'வருண்', 'பிரியா', 'சுரேஷ்', 'ரமேஷ்', 'குமார்', 'தினேஷ்', 'கவிதா', 'கீதா', 'மீனா', 'ராஜேஷ்'
  ];
  for (const name of personNames) {
    const rx = new RegExp(`(^|\\s|[.,?])${name}(?:வின்|யின்|இன்|ன்|உடைய|ஓட|oda|udaya)?([.,?]|\\s|$)`, 'gi');
    template = template.replace(rx, '$1<PERSON>$2');
  }

  // 4. Mask relative dates
  const dates = [
    'this month', 'last month', 'this year', 'last year', 'this financial year', 'today', 'yesterday',
    'intha month', 'pona month', 'indha year', 'pona year', 'intha financial year', 'innaiku', 'nethu',
    'இந்த மாதம்', 'கடந்த மாதம்', 'இந்த ஆண்டு', 'கடந்த ஆண்டு', 'இந்த நிதியாண்டு', 'இன்று', 'நேற்று'
  ];
  for (const d of dates) {
    const rx = new RegExp(`(^|\\s|[.,?])${d}([.,?]|\\s|$)`, 'gi');
    template = template.replace(rx, '$1<DATE>$2');
  }

  // 5. Canonicalize entity prepositions/connectors
  template = template.replace(/\b(?:for|of|in|at|to|from|by|about|with|oda|udaya|aala|kaga|regarding)\s+(?:<ENTITY>|<PERSON>|<DATE>|<AMOUNT>)/gi, '');
  template = template.replace(/(?:<ENTITY>|<PERSON>|<DATE>|<AMOUNT>)\s*(?:oda|udaya|aala|kaga|in|ku|ின்|வின்|யின்|க்கு|க்கான)/gi, '');
  template = template.replace(/<ENTITY>|<PERSON>|<DATE>|<AMOUNT>/gi, '');

  // 6. Clean whitespace & punctuation
  template = template.replace(/[^\w\u0B80-\u0BFF\s]/g, ' ').replace(/\s+/g, ' ').trim();
  return template;
}

/**
 * Token Jaccard similarity between two strings
 */
function jaccard(s1, s2) {
  const set1 = new Set(s1.split(/\s+/).filter(Boolean));
  const set2 = new Set(s2.split(/\s+/).filter(Boolean));
  if (set1.size === 0 && set2.size === 0) return 1.0;
  const inter = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return inter.size / union.size;
}

/**
 * Group records into query-family clusters based on template similarity and transitive closure.
 * @param {Array<object>} records 
 * @param {number} [simThreshold=0.65] 
 * @returns {Array<{ clusterId: number, intent: string, representativeTemplate: string, records: Array<object> }>}
 */
function clusterRecords(records, simThreshold = 0.65) {
  // Annotate records with template
  const annotated = records.map((r, idx) => ({
    ...r,
    _origIdx: idx,
    _template: extractTemplate(r.query || r.text || '')
  }));

  // Group by intent first so clusters do not mix intents
  const intentGroups = new Map();
  for (const item of annotated) {
    if (!intentGroups.has(item.intent)) {
      intentGroups.set(item.intent, []);
    }
    intentGroups.get(item.intent).push(item);
  }

  const clusters = [];
  let clusterCounter = 0;

  for (const [intent, group] of intentGroups.entries()) {
    const n = group.length;
    const adj = Array.from({ length: n }, () => []);

    // Build adjacency matrix with transitive closure
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const t1 = group[i]._template;
        const t2 = group[j]._template;
        if (t1 === t2 || (t1 && t2 && jaccard(t1, t2) >= simThreshold)) {
          adj[i].push(j);
          adj[j].push(i);
        }
      }
    }

    // Connected components via BFS
    const visited = new Set();
    for (let i = 0; i < n; i++) {
      if (visited.has(i)) continue;
      const comp = [];
      const queue = [i];
      visited.add(i);

      while (queue.length > 0) {
        const curr = queue.shift();
        comp.push(group[curr]);
        for (const neighbor of adj[curr]) {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        }
      }

      clusters.push({
        clusterId: clusterCounter++,
        intent,
        representativeTemplate: comp[0]._template,
        records: comp
      });
    }
  }

  return clusters;
}

/**
 * Perform stratified query-family clustered train/val/test split.
 * 
 * @param {Array<object>} records 
 * @param {object} [options] 
 * @param {number} [options.trainRatio=0.70] 
 * @param {number} [options.valRatio=0.15] 
 * @param {number} [options.testRatio=0.15] 
 * @param {number} [options.seed=12345] 
 * @returns {{
 *   trainSet: Array<object>,
 *   valSet: Array<object>,
 *   testSet: Array<object>,
 *   clusterStats: object
 * }}
 */
function clusteredSplit(records, options = {}) {
  const trainRatio = options.trainRatio || 0.70;
  const valRatio = options.valRatio || 0.15;
  const testRatio = options.testRatio || 0.15;
  const seed = options.seed || 12345;

  const rng = createSeededRng(seed);

  // 1. Cluster records into query families
  const clusters = clusterRecords(records);

  // 2. Separate clusters per intent for stratified distribution
  const intentClusters = new Map();
  for (const c of clusters) {
    if (!intentClusters.has(c.intent)) {
      intentClusters.set(c.intent, []);
    }
    intentClusters.get(c.intent).push(c);
  }

  const trainClusters = [];
  const valClusters = [];
  const testClusters = [];

  for (const [intent, cList] of intentClusters.entries()) {
    // Fisher-Yates shuffle with seeded RNG
    const shuffled = [...cList];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const totalSamplesInIntent = shuffled.reduce((sum, c) => sum + c.records.length, 0);
    const targetVal = Math.round(totalSamplesInIntent * valRatio);
    const targetTest = Math.round(totalSamplesInIntent * testRatio);

    let valCount = 0;
    let testCount = 0;

    for (const c of shuffled) {
      const size = c.records.length;
      if (valCount < targetVal) {
        valClusters.push(c);
        valCount += size;
      } else if (testCount < targetTest) {
        testClusters.push(c);
        testCount += size;
      } else {
        trainClusters.push(c);
      }
    }
  }

  const flattenAndClean = (cList) => {
    const list = [];
    for (const c of cList) {
      for (const r of c.records) {
        const cleaned = { ...r };
        delete cleaned._origIdx;
        delete cleaned._template;
        list.push(cleaned);
      }
    }
    return list;
  };

  const trainSet = flattenAndClean(trainClusters);
  const valSet = flattenAndClean(valClusters);
  const testSet = flattenAndClean(testClusters);

  // Measure cross-partition leakage check
  let leakageCount = 0;
  const trainTemplates = new Set(trainClusters.map(c => c.representativeTemplate));
  for (const c of [...valClusters, ...testClusters]) {
    if (trainTemplates.has(c.representativeTemplate)) {
      leakageCount++;
    }
  }

  const clusterStats = {
    totalRecords: records.length,
    totalClusters: clusters.length,
    trainClusters: trainClusters.length,
    valClusters: valClusters.length,
    testClusters: testClusters.length,
    trainCount: trainSet.length,
    valCount: valSet.length,
    testCount: testSet.length,
    trainRatio: Number((trainSet.length / records.length).toFixed(3)),
    valRatio: Number((valSet.length / records.length).toFixed(3)),
    testRatio: Number((testSet.length / records.length).toFixed(3)),
    templateLeakageCount: leakageCount,
    seed
  };

  return {
    trainSet,
    valSet,
    testSet,
    train: trainSet,
    val: valSet,
    test: testSet,
    clusterStats
  };
}

module.exports = {
  createSeededRng,
  extractTemplate,
  clusterRecords,
  clusteredSplit
};
