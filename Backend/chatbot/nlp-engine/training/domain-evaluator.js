/**
 * Reusable Domain Model Evaluator
 * Phase 5.5.2 Implementation
 * 
 * Computes multi-class evaluation metrics, confusion matrices, per-language breakdowns,
 * calibration scores, and red-team false-positive resistance for any registered ERP domain.
 */

'use strict';

const { evaluateCalibration } = require('./calibration-evaluator');
const { preprocessTextForClassifier } = require('../core/unified-preprocessor');

/**
 * Evaluate a domain classifier against an untouched test partition.
 * 
 * @param {object} classifier - Classifier instance implementing predict()
 * @param {Array<object>} testRecords - Held-out test records
 * @param {object} [domainPack] - Active domain pack
 * @param {object} [options]
 * @param {Array<object|string>} [options.redTeamRecords] - Negative/unsupported test queries
 * @returns {object} Comprehensive evaluation report
 */
function evaluateDomainClassifier(classifier, testRecords, domainPack = null, options = {}) {
  if (!classifier || typeof classifier.predict !== 'function') {
    const err = new Error('evaluateDomainClassifier requires a classifier instance with predict()');
    err.code = 'ERR_INVALID_CLASSIFIER';
    throw err;
  }

  if (!Array.isArray(testRecords) || testRecords.length === 0) {
    const err = new Error('evaluateDomainClassifier requires a non-empty testRecords array');
    err.code = 'ERR_EMPTY_TEST_RECORDS';
    throw err;
  }

  const classes = Array.isArray(classifier.classes) ? [...classifier.classes] : [];
  const K = classes.length;
  const classToIdx = new Map();
  classes.forEach((cls, i) => classToIdx.set(cls, i));

  // Confusion matrix: [actualIdx][predictedIdx]
  const matrix = Array.from({ length: K }, () => new Array(K).fill(0));

  let totalCorrect = 0;
  const perLangStats = {};
  const intentStats = {};
  for (const cls of classes) {
    intentStats[cls] = { tp: 0, fp: 0, fn: 0, support: 0 };
  }

  for (const rec of testRecords) {
    const actualIntent = rec.intent;
    const lang = rec.language || 'UNKNOWN';

    if (!perLangStats[lang]) {
      perLangStats[lang] = { total: 0, correct: 0 };
    }
    perLangStats[lang].total++;

    const queryToPredict = options.preprocess ? preprocessTextForClassifier(rec.query) : rec.query;
    const pred = classifier.predict(queryToPredict, {
      domainId: domainPack?.id || classifier.domainId,
      originalQuery: rec.query
    });

    const predictedIntent = pred.intent || pred.topIntent || 'UNKNOWN';

    const actualIdx = classToIdx.get(actualIntent);
    const predIdx = classToIdx.get(predictedIntent);

    if (actualIdx !== undefined && predIdx !== undefined) {
      matrix[actualIdx][predIdx]++;
    }

    if (intentStats[actualIntent]) {
      intentStats[actualIntent].support++;
    }

    if (predictedIntent === actualIntent) {
      totalCorrect++;
      perLangStats[lang].correct++;
      if (intentStats[actualIntent]) {
        intentStats[actualIntent].tp++;
      }
    } else {
      if (intentStats[actualIntent]) {
        intentStats[actualIntent].fn++;
      }
      if (intentStats[predictedIntent]) {
        intentStats[predictedIntent].fp++;
      }
    }
  }

  // Calculate Precision, Recall, F1 per intent & Macro averages
  let sumPrecision = 0;
  let sumRecall = 0;
  let sumF1 = 0;
  const perIntentMetrics = {};

  for (const cls of classes) {
    const s = intentStats[cls];
    const prec = s.tp + s.fp > 0 ? s.tp / (s.tp + s.fp) : 0;
    const rec = s.tp + s.fn > 0 ? s.tp / (s.tp + s.fn) : 0;
    const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0;

    sumPrecision += prec;
    sumRecall += rec;
    sumF1 += f1;

    perIntentMetrics[cls] = {
      precision: Number(prec.toFixed(4)),
      recall: Number(rec.toFixed(4)),
      f1Score: Number(f1.toFixed(4)),
      support: s.support,
      tp: s.tp,
      fp: s.fp,
      fn: s.fn
    };
  }

  const accuracy = totalCorrect / testRecords.length;
  const macroPrecision = K > 0 ? sumPrecision / K : 0;
  const macroRecall = K > 0 ? sumRecall / K : 0;
  const macroF1 = K > 0 ? sumF1 / K : 0;

  // Language Breakdown
  const languageBreakdown = {};
  for (const [lang, s] of Object.entries(perLangStats)) {
    languageBreakdown[lang] = {
      total: s.total,
      correct: s.correct,
      accuracy: s.total > 0 ? Number((s.correct / s.total).toFixed(4)) : 0
    };
  }

  // Calibration Metrics on Test Partition
  const calibrationMetrics = evaluateCalibration(testRecords, classifier);

  // Red-Team / Negative False-Positive Evaluation
  let redTeamReport = null;
  const redTeamQueries = options.redTeamRecords || [];
  if (Array.isArray(redTeamQueries) && redTeamQueries.length > 0) {
    let falsePositives = 0;
    const failures = [];

    for (const item of redTeamQueries) {
      const q = typeof item === 'string' ? item : item.query;
      const queryToPredict = options.preprocess ? preprocessTextForClassifier(q) : q;
      const pred = classifier.predict(queryToPredict, {
        domainId: domainPack?.id || classifier.domainId,
        originalQuery: q
      });

      const predictedIntent = pred.intent || pred.topIntent;
      // In a negative red team test, predicting any supported in-scope intent is a False Positive
      if (predictedIntent !== 'OUT_OF_SCOPE' && predictedIntent !== 'UNKNOWN') {
        falsePositives++;
        failures.push({
          query: q,
          predictedIntent,
          confidence: pred.confidence
        });
      }
    }

    const fpRate = redTeamQueries.length > 0 ? falsePositives / redTeamQueries.length : 0;
    redTeamReport = {
      totalRedTeamQueries: redTeamQueries.length,
      falsePositiveCount: falsePositives,
      falsePositiveRate: Number(fpRate.toFixed(4)),
      passedResistance: fpRate <= 0.05, // Target <= 5% false positive rate
      failures
    };
  }

  return {
    testRecordCount: testRecords.length,
    accuracy: Number(accuracy.toFixed(4)),
    macroPrecision: Number(macroPrecision.toFixed(4)),
    macroRecall: Number(macroRecall.toFixed(4)),
    macroF1: Number(macroF1.toFixed(4)),
    classes,
    confusionMatrix: matrix,
    perIntentMetrics,
    languageBreakdown,
    calibration: calibrationMetrics,
    redTeam: redTeamReport
  };
}

module.exports = {
  evaluateDomainClassifier
};

