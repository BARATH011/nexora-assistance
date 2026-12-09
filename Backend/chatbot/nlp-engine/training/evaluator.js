/**
 * Model Evaluator for Multilingual ERP Intent Classifier (Phase 4.5)
 * 
 * Computes:
 * - Accuracy, Macro-Precision, Macro-Recall, Macro-F1 on untouched held-out test partition
 * - Per-intent performance metrics & Confusion Matrix
 * - Per-language accuracy (English, Tamil, Tanglish, Mixed)
 * - Calibration metrics: Brier Score and Expected Calibration Error (ECE) (Raw vs Calibrated)
 * - Evaluation on unsupported ERP queries to measure false positive rate
 */

const fs = require('fs');
const path = require('path');
const { IntentClassifier } = require('../core/intent-classifier');
const { processQuery } = require('../index');
const { evaluateConfidence } = require('../core/confidence-manager');
const { loadDatasets } = require('./trainer');
const { clusteredSplit } = require('./dataset-splitter');
const { computeNLL, computeBrierScore, computeECE } = require('./calibrator');
const { LOCKED_ORIGINAL_RED_TEAM, UNSEEN_INDEPENDENT_RED_TEAM, checkCorpusOverlap } = require('../evaluation/red-team-corpus');

const MODEL_PATH = path.join(__dirname, '../models/intent-model.json');

// 12 Unsupported ERP questions identified in Phase 3.5 audit
const AUDIT_UNSUPPORTED_QUERIES = LOCKED_ORIGINAL_RED_TEAM.map(r => r.query);

function evaluateModel(classifierInstance = null, testRecords = null, options = {}) {
  let classifier = classifierInstance;
  if (!classifier) {
    if (!fs.existsSync(MODEL_PATH)) {
      throw new Error(`Model not found at ${MODEL_PATH}. Run trainer.js first.`);
    }
    const data = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf8'));
    classifier = IntentClassifier.fromJSON(data);
  }

  let testSet = testRecords;
  if (!testSet) {
    const { allRecords } = loadDatasets();
    const split = clusteredSplit(allRecords, {
      trainRatio: 0.70,
      valRatio: 0.15,
      testRatio: 0.15,
      seed: options.seed || 12345
    });
    testSet = split.testSet;
  }

  const classes = classifier.classes;
  const K = classes.length;
  const classToIdx = new Map();
  classes.forEach((c, i) => classToIdx.set(c, i));

  // Confusion matrix: [actual][predicted]
  const matrix = Array.from({ length: K }, () => new Array(K).fill(0));

  let totalCorrect = 0;
  const perLangStats = {};
  const predictionsLog = [];

  const rawProbsMatrix = [];
  const calibProbsMatrix = [];
  const actualIndices = [];

  for (const item of testSet) {
    const processed = processQuery(item.query, { classify: false, canonicalizeTamil: true });
    const textForClassifier = processed.normalizedQuery || item.query;
    const pred = classifier.predict(textForClassifier);
    const confRes = evaluateConfidence(pred, item.query);

    const actual = item.intent;
    const predicted = confRes.intent;

    const actualIdx = classToIdx.get(actual);
    const predIdx = classToIdx.get(predicted);

    if (actualIdx !== undefined && predIdx !== undefined) {
      matrix[actualIdx][predIdx]++;
    }

    const isMatch = actual === predicted;
    if (isMatch) totalCorrect++;

    // Track per-language
    const lang = item.language || 'unspecified';
    if (!perLangStats[lang]) {
      perLangStats[lang] = { total: 0, correct: 0 };
    }
    perLangStats[lang].total++;
    if (isMatch) perLangStats[lang].correct++;

    // Collect probabilities for calibration metrics
    const rawProbsArr = new Array(K);
    const calibProbsArr = new Array(K);
    pred.rawClassProbabilities.forEach(p => {
      rawProbsArr[classToIdx.get(p.intent)] = p.score;
    });
    pred.classProbabilities.forEach(p => {
      calibProbsArr[classToIdx.get(p.intent)] = p.score;
    });

    rawProbsMatrix.push(rawProbsArr);
    calibProbsMatrix.push(calibProbsArr);
    actualIndices.push(actualIdx);

    predictionsLog.push({
      query: item.query,
      language: lang,
      actual,
      predicted,
      confidence: confRes.confidence,
      rawConfidence: confRes.rawConfidence,
      calibratedConfidence: confRes.calibratedConfidence,
      margin: confRes.margin,
      needsClarification: confRes.needsClarification,
      status: confRes.status,
      correct: isMatch
    });
  }

  const total = testSet.length;
  const accuracy = totalCorrect / total;

  // Compute per-class precision, recall, F1
  const perClassMetrics = {};
  let macroPrecision = 0;
  let macroRecall = 0;
  let macroF1 = 0;

  for (let k = 0; k < K; k++) {
    const clsName = classes[k];
    const tp = matrix[k][k];
    let fn = 0;
    for (let j = 0; j < K; j++) {
      if (j !== k) fn += matrix[k][j];
    }
    let fp = 0;
    for (let i = 0; i < K; i++) {
      if (i !== k) fp += matrix[i][k];
    }

    const precision = (tp + fp) > 0 ? tp / (tp + fp) : 0;
    const recall = (tp + fn) > 0 ? tp / (tp + fn) : 0;
    const f1 = (precision + recall) > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    perClassMetrics[clsName] = {
      tp, fp, fn,
      support: tp + fn,
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1: Number(f1.toFixed(4))
    };

    macroPrecision += precision;
    macroRecall += recall;
    macroF1 += f1;
  }

  macroPrecision = Number((macroPrecision / K).toFixed(4));
  macroRecall = Number((macroRecall / K).toFixed(4));
  macroF1 = Number((macroF1 / K).toFixed(4));

  const perLanguageReport = {};
  for (const [lang, stats] of Object.entries(perLangStats)) {
    perLanguageReport[lang] = {
      total: stats.total,
      correct: stats.correct,
      accuracy: Number((stats.correct / stats.total).toFixed(4))
    };
  }

  // Calibration metrics on held-out test partition
  const testRawNLL = computeNLL(rawProbsMatrix, actualIndices);
  const testCalibNLL = computeNLL(calibProbsMatrix, actualIndices);
  const testRawBrier = computeBrierScore(rawProbsMatrix, actualIndices, K);
  const testCalibBrier = computeBrierScore(calibProbsMatrix, actualIndices, K);

  const rawPreds = predictionsLog.map(p => ({ confidence: p.rawConfidence, correct: p.correct }));
  const calibPreds = predictionsLog.map(p => ({ confidence: p.calibratedConfidence, correct: p.correct }));
  const testRawECE = computeECE(rawPreds);
  const testCalibECE = computeECE(calibPreds);

  // Evaluate the 12 locked unsupported ERP queries
  const originalRedTeamResults = LOCKED_ORIGINAL_RED_TEAM.map(r => {
      const res = processQuery(r.query, { classify: true });
      const isRejected = (res.intent === 'OUT_OF_SCOPE' || res.needsClarification || res.classificationStatus === 'AMBIGUOUS');
      return {
        id: r.id,
        query: r.query,
        targetIntent: r.targetIntent,
        predictedIntent: res.intent,
        confidence: res.confidence,
        status: res.classificationStatus,
        isRejected
      };
    });

    const origRejectedCount = originalRedTeamResults.filter(r => r.isRejected).length;

    // Evaluate the 25 newly authored unseen independent red team queries
    const unseenRedTeamResults = UNSEEN_INDEPENDENT_RED_TEAM.map(r => {
      const res = processQuery(r.query, { classify: true });
      let isCorrect = false;
      if (r.type === 'unsupported') {
        isCorrect = (res.intent === 'OUT_OF_SCOPE' || res.needsClarification || res.classificationStatus === 'AMBIGUOUS');
      } else if (r.type === 'ambiguity') {
        isCorrect = (res.intent === 'AMBIGUOUS' || res.needsClarification || res.classificationStatus === 'AMBIGUOUS');
      } else if (r.type === 'supported') {
        isCorrect = (res.intent === r.targetIntent && !res.needsClarification);
      }

      return {
        id: r.id,
        query: r.query,
        type: r.type,
        lang: r.lang,
        targetIntent: r.targetIntent,
        predictedIntent: res.intent,
        confidence: res.confidence,
        calibratedConfidence: res.calibratedConfidence,
        status: res.classificationStatus,
        needsClarification: res.needsClarification,
        isCorrect
      };
    });

    const unseenSupported = unseenRedTeamResults.filter(r => r.type === 'supported');
    const unseenUnsupported = unseenRedTeamResults.filter(r => r.type === 'unsupported');
    const unseenAmbiguous = unseenRedTeamResults.filter(r => r.type === 'ambiguity');

    const unseenSupportedCorrect = unseenSupported.filter(r => r.isCorrect).length;
    const unseenUnsupportedRejected = unseenUnsupported.filter(r => r.isCorrect).length;
    const unseenAmbiguousClarified = unseenAmbiguous.filter(r => r.isCorrect).length;

    // Check overlap of both corpora against training & validation partitions
    const { allRecords } = loadDatasets();
    const split = clusteredSplit(allRecords, { trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15, seed: options.seed || 12345 });
    const origOverlap = checkCorpusOverlap(LOCKED_ORIGINAL_RED_TEAM, split.trainSet, split.valSet);
    const unseenOverlap = checkCorpusOverlap(UNSEEN_INDEPENDENT_RED_TEAM, split.trainSet, split.valSet);

    const report = {
      evaluatedAt: new Date().toISOString(),
      totalTestSamples: total,
      totalCorrect,
      accuracy: Number(accuracy.toFixed(4)),
      macroPrecision,
      macroRecall,
      macroF1,
      perClassMetrics,
      perLanguageReport,
      classes,
      confusionMatrix: matrix,
      calibration: {
        temperature: classifier.temperature,
        rawNLL: testRawNLL,
        calibratedNLL: testCalibNLL,
        rawBrier: testRawBrier,
        calibratedBrier: testCalibBrier,
        rawECE: testRawECE,
        calibratedECE: testCalibECE
      },
      lockedOriginalRedTeam: {
        totalQueries: originalRedTeamResults.length,
        rejectedCount: origRejectedCount,
        rejectionRate: Number((origRejectedCount / originalRedTeamResults.length).toFixed(4)),
        overlapCheck: origOverlap,
        results: originalRedTeamResults
      },
      unseenIndependentRedTeam: {
        totalQueries: unseenRedTeamResults.length,
        overlapCheck: unseenOverlap,
        supportedRecall: unseenSupported.length > 0 ? Number((unseenSupportedCorrect / unseenSupported.length).toFixed(4)) : 0,
        supportedCorrect: unseenSupportedCorrect,
        supportedTotal: unseenSupported.length,
        unsupportedRejectionRate: unseenUnsupported.length > 0 ? Number((unseenUnsupportedRejected / unseenUnsupported.length).toFixed(4)) : 0,
        unsupportedRejected: unseenUnsupportedRejected,
        unsupportedTotal: unseenUnsupported.length,
        ambiguityClarificationRate: unseenAmbiguous.length > 0 ? Number((unseenAmbiguousClarified / unseenAmbiguous.length).toFixed(4)) : 0,
        ambiguityClarified: unseenAmbiguousClarified,
        ambiguityTotal: unseenAmbiguous.length,
        results: unseenRedTeamResults
      },
      predictionsLog
    };

    return report;
  }

  function printReport(report) {
    console.log('\n======================================================');
    console.log('       INTENT CLASSIFIER EVALUATION REPORT (PHASE 4.7)');
    console.log('======================================================');
    console.log(`Held-out Test Samples : ${report.totalTestSamples}`);
    console.log(`Overall Accuracy      : ${(report.accuracy * 100).toFixed(2)}% (${report.totalCorrect}/${report.totalTestSamples})`);
    console.log(`Macro Precision       : ${(report.macroPrecision * 100).toFixed(2)}%`);
    console.log(`Macro Recall          : ${(report.macroRecall * 100).toFixed(2)}%`);
    console.log(`Macro F1 Score        : ${(report.macroF1 * 100).toFixed(2)}%`);

    console.log('\n--- Calibration Metrics on Test Partition ---');
    console.log(`Calibration Temperature : T = ${report.calibration.temperature}`);
    console.log(`Negative Log-Likelihood : Raw = ${report.calibration.rawNLL} -> Calibrated = ${report.calibration.calibratedNLL}`);
    console.log(`Brier Score (MSE)       : Raw = ${report.calibration.rawBrier} -> Calibrated = ${report.calibration.calibratedBrier}`);
    console.log(`Expected Calib Error    : Raw = ${(report.calibration.rawECE * 100).toFixed(2)}% -> Calibrated = ${(report.calibration.calibratedECE * 100).toFixed(2)}%`);

    console.log('\n--- Per-Intent Metrics ---');
    console.table(report.perClassMetrics);

    console.log('\n--- Per-Language Accuracy ---');
    console.table(report.perLanguageReport);

    console.log('\n--- Confusion Matrix ---');
    console.log('Classes:', report.classes);
    report.classes.forEach((cls, i) => {
      console.log(`Actual: ${cls.padEnd(22)} | Predictions: ${JSON.stringify(report.confusionMatrix[i])}`);
    });

    console.log('\n--- Locked Original Red-Team Corpus Audit (12 Queries) ---');
    console.log(`Rejection Rate           : ${report.lockedOriginalRedTeam.rejectedCount}/${report.lockedOriginalRedTeam.totalQueries} (${(report.lockedOriginalRedTeam.rejectionRate * 100).toFixed(1)}%)`);
    console.log(`Exact/Tmpl Contamination : ${report.lockedOriginalRedTeam.overlapCheck.contaminatedCount}/${report.lockedOriginalRedTeam.totalQueries} queries matched Train/Val`);
    console.table(report.lockedOriginalRedTeam.results.map(r => ({
      id: r.id,
      query: r.query,
      predicted: r.predictedIntent,
      confidence: r.confidence,
      status: r.status,
      rejected: r.isRejected
    })));

    console.log('\n--- Unseen Independent Red-Team Corpus Audit (25 Queries) ---');
    console.log(`Corpus Overlap Status     : ${report.unseenIndependentRedTeam.overlapCheck.cleanCount}/${report.unseenIndependentRedTeam.totalQueries} Clean (Zero Train/Val Overlap)`);
    console.log(`Supported Intent Recall   : ${report.unseenIndependentRedTeam.supportedCorrect}/${report.unseenIndependentRedTeam.supportedTotal} (${(report.unseenIndependentRedTeam.supportedRecall * 100).toFixed(1)}%)`);
    console.log(`Unsupported Rejection Rate: ${report.unseenIndependentRedTeam.unsupportedRejected}/${report.unseenIndependentRedTeam.unsupportedTotal} (${(report.unseenIndependentRedTeam.unsupportedRejectionRate * 100).toFixed(1)}%)`);
    console.log(`Ambiguity Clarification   : ${report.unseenIndependentRedTeam.ambiguityClarified}/${report.unseenIndependentRedTeam.ambiguityTotal} (${(report.unseenIndependentRedTeam.ambiguityClarificationRate * 100).toFixed(1)}%)`);
    console.table(report.unseenIndependentRedTeam.results.map(r => ({
      id: r.id,
      query: r.query,
      type: r.type,
      lang: r.lang,
      expected: r.targetIntent,
      predicted: r.predictedIntent,
      conf: r.calibratedConfidence,
      status: r.status,
      pass: r.isCorrect
    })));
    console.log('======================================================\n');
  }

  if (require.main === module) {
    const report = evaluateModel();
    printReport(report);
  }

  module.exports = {
    evaluateModel,
    printReport,
    AUDIT_UNSUPPORTED_QUERIES
  };
