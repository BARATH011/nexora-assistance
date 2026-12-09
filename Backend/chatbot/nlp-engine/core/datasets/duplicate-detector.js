/**
 * Dataset Duplicate and Leakage Detector
 * Phase 5.5.2 Implementation
 * 
 * Analyzes datasets for exact duplicates, normalized duplicates,
 * template-family collisions, cross-lingual equivalence, and near-duplicates.
 * Does not mutate, delete, or silently merge records.
 */

'use strict';

const { extractTemplate } = require('./template-normalizer');
const { cleanWhitespaceAndPunctuation } = require('../text-normalizer');

/**
 * Token Jaccard similarity between two strings.
 * @param {string} a 
 * @param {string} b 
 * @returns {number} Float in [0, 1]
 */
function jaccardSimilarity(a, b) {
  if (!a || !b) return 0;
  const setA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const setB = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  if (setA.size === 0 && setB.size === 0) return 1.0;
  if (setA.size === 0 || setB.size === 0) return 0.0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Detect all forms of duplication and template overlap across dataset records.
 * 
 * @param {Array<object>} records 
 * @param {object} [domainPack] 
 * @param {object} [options]
 * @param {number} [options.nearDuplicateThreshold=0.85]
 * @returns {object} Comprehensive duplicate diagnosis report
 */
function detectDuplicates(records, domainPack = null, options = {}) {
  const threshold = options.nearDuplicateThreshold || 0.85;

  const exactSeen = new Map();
  const normalizedSeen = new Map();
  const templateSeen = new Map();
  const familyToLangs = new Map();

  const exactDuplicates = [];
  const normalizedDuplicates = [];
  const templateDuplicates = [];
  const nearDuplicates = [];

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const qRaw = rec.query || '';
    const qExact = qRaw.toLowerCase().trim();
    const qNorm = cleanWhitespaceAndPunctuation(qRaw).toLowerCase().trim();
    const qTemplate = extractTemplate(qRaw, domainPack);

    // 1. Exact query match
    if (exactSeen.has(qExact)) {
      exactDuplicates.push({
        query: qRaw,
        firstRecordId: exactSeen.get(qExact),
        duplicateRecordId: rec.recordId
      });
    } else {
      exactSeen.set(qExact, rec.recordId);
    }

    // 2. Normalized query match (differing only in punctuation or extra spaces)
    if (normalizedSeen.has(qNorm)) {
      if (!exactSeen.has(qExact) || exactSeen.get(qExact) !== rec.recordId) {
        normalizedDuplicates.push({
          query: qRaw,
          firstRecordId: normalizedSeen.get(qNorm),
          duplicateRecordId: rec.recordId
        });
      }
    } else {
      normalizedSeen.set(qNorm, rec.recordId);
    }

    // 3. Structural template match
    if (templateSeen.has(qTemplate)) {
      templateDuplicates.push({
        template: qTemplate,
        firstRecordId: templateSeen.get(qTemplate),
        duplicateRecordId: rec.recordId,
        query: qRaw
      });
    } else {
      templateSeen.set(qTemplate, rec.recordId);
    }

    // 4. Family language tracking
    if (rec.queryFamilyId) {
      if (!familyToLangs.has(rec.queryFamilyId)) {
        familyToLangs.set(rec.queryFamilyId, new Set());
      }
      familyToLangs.get(rec.queryFamilyId).add(rec.language);
    }
  }

  // Cross-language template families (families spanning multiple languages)
  const crossLanguageFamilies = [];
  for (const [familyId, langs] of familyToLangs.entries()) {
    if (langs.size > 1) {
      crossLanguageFamilies.push({
        queryFamilyId: familyId,
        languages: Array.from(langs)
      });
    }
  }

  // 5. Near-duplicate pairwise scan (sampled or bounded for efficiency)
  const maxScan = Math.min(records.length, 500); // Prevent quadratic explosion on huge datasets
  for (let i = 0; i < maxScan; i++) {
    for (let j = i + 1; j < maxScan; j++) {
      const q1 = records[i].query;
      const q2 = records[j].query;
      if (q1.toLowerCase() === q2.toLowerCase()) continue;

      const sim = jaccardSimilarity(q1, q2);
      if (sim >= threshold) {
        nearDuplicates.push({
          query1: q1,
          query2: q2,
          recordId1: records[i].recordId,
          recordId2: records[j].recordId,
          similarity: Number(sim.toFixed(4))
        });
      }
    }
  }

  return {
    exactDuplicates,
    normalizedDuplicates,
    templateDuplicates,
    crossLanguageFamilies,
    nearDuplicates,
    stats: {
      totalRecords: records.length,
      exactDuplicateCount: exactDuplicates.length,
      normalizedDuplicateCount: normalizedDuplicates.length,
      templateDuplicateCount: templateDuplicates.length,
      crossLanguageFamilyCount: crossLanguageFamilies.length,
      nearDuplicateCount: nearDuplicates.length
    }
  };
}

module.exports = {
  detectDuplicates,
  jaccardSimilarity
};

