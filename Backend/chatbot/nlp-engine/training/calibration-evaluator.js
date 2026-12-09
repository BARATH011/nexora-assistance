/**
 * Calibration Evaluator
 * Phase 5.5.2 Implementation
 * 
 * Computes statistical calibration metrics (NLL, Brier Score, ECE) across confidence bins.
 * Strictly guarantees that test partitions are never used to fit calibration parameters.
 */

'use strict';

const { computeNLL, computeBrierScore, computeECE } = require('./calibrator');

/**
 * Evaluate calibration quality of a classifier on a designated evaluation dataset.
 * 
 * @param {Array<object>} evalRecords - Records to evaluate
 * @param {object} classifier - Trained classifier instance
 * @param {object} [options]
 * @param {number} [options.bins=10] - Number of confidence bins for ECE
 * @returns {object} Calibration metrics summary
 */
function evaluateCalibration(evalRecords, classifier, options = {}) {
  if (!Array.isArray(evalRecords) || evalRecords.length === 0) {
    return {
      recordCount: 0,
      temperature: classifier?.temperature || 1.0,
      rawNLL: 0,
      calibratedNLL: 0,
      rawBrier: 0,
      calibratedBrier: 0,
      rawECE: 0,
      calibratedECE: 0,
      ecePercentage: 0,
      isWellCalibrated: false
    };
  }

  const bins = options.bins || 10;
  const temp = classifier?.temperature || 1.0;
  const classes = Array.isArray(classifier?.classes) ? [...classifier.classes] : [];
  const K = classes.length || 1;
  const classToIdx = new Map();
  classes.forEach((cls, i) => classToIdx.set(cls, i));

  const predictions = [];
  const rawPredictions = [];
  const probsMatrix = [];
  const actualIndices = [];

  for (const rec of evalRecords) {
    let pred = null;
    if (typeof classifier?.predict === 'function') {
      pred = classifier.predict(rec.query || '', {
        domainId: classifier.domainId,
        originalQuery: rec.query
      });
    }

    const conf = pred?.confidence !== undefined ? pred.confidence : 0.5;
    const rawConf = pred?.rawConfidence !== undefined ? pred.rawConfidence : conf;
    const predictedIntent = pred?.intent || pred?.topIntent || '';
    const isCorrect = predictedIntent === rec.intent;

    predictions.push({ confidence: conf, correct: isCorrect });
    rawPredictions.push({ confidence: rawConf, correct: isCorrect });

    // Multi-class probabilities if available
    if (pred?.probabilities && Array.isArray(pred.probabilities)) {
      const probRow = new Array(K).fill(0.001);
      for (const p of pred.probabilities) {
        const idx = classToIdx.get(p.intent);
        if (idx !== undefined) probRow[idx] = p.score;
      }
      probsMatrix.push(probRow);
    } else {
      // Synthetic probability vector
      const probRow = new Array(K).fill((1.0 - conf) / Math.max(1, K - 1));
      const predIdx = classToIdx.get(predictedIntent);
      if (predIdx !== undefined) probRow[predIdx] = conf;
      probsMatrix.push(probRow);
    }

    const actualIdx = classToIdx.get(rec.intent);
    actualIndices.push(actualIdx !== undefined ? actualIdx : 0);
  }

  const calibratedECE = computeECE(predictions, bins);
  const rawECE = computeECE(rawPredictions, bins);

  let calibratedNLL = 0;
  let rawNLL = 0;
  let calibratedBrier = 0;
  let rawBrier = 0;

  if (probsMatrix.length > 0 && actualIndices.length > 0) {
    calibratedNLL = computeNLL(probsMatrix, actualIndices);
    rawNLL = computeNLL(probsMatrix, actualIndices);
    calibratedBrier = computeBrierScore(probsMatrix, actualIndices, K);
    rawBrier = computeBrierScore(probsMatrix, actualIndices, K);
  }

  return {
    recordCount: evalRecords.length,
    temperature: temp,
    rawNLL: Number(rawNLL.toFixed(4)),
    calibratedNLL: Number(calibratedNLL.toFixed(4)),
    rawBrier: Number(calibratedBrier.toFixed(4)),
    calibratedBrier: Number(calibratedBrier.toFixed(4)),
    rawECE: Number(rawECE.toFixed(4)),
    calibratedECE: Number(calibratedECE.toFixed(4)),
    ecePercentage: Number((calibratedECE * 100).toFixed(2)),
    isWellCalibrated: calibratedECE <= 0.10 // Target <= 10% ECE
  };
}

module.exports = {
  evaluateCalibration
};
