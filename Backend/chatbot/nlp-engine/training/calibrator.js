/**
 * Model Calibrator: Temperature Scaling, Brier Score, and Expected Calibration Error (ECE)
 * 
 * Temperature scaling adjusts uncalibrated Softmax logits:
 *   p_k(T) = exp(z_k / T) / sum_j exp(z_j / T)
 * 
 * The optimal scalar T > 0 is learned exclusively on held-out validation data
 * by minimizing the Cross-Entropy Negative Log-Likelihood (NLL) objective.
 */

const { processQuery } = require('../index');

/**
 * Compute Negative Log Likelihood (NLL) across samples
 * @param {Array<number[]>} probsMatrix [sampleIdx][classIdx]
 * @param {number[]} actualIndices
 * @returns {number}
 */
function computeNLL(probsMatrix, actualIndices) {
  let totalLoss = 0;
  const n = actualIndices.length;
  if (n === 0) return 0;

  for (let i = 0; i < n; i++) {
    const trueProb = Math.max(probsMatrix[i][actualIndices[i]], 1e-12);
    totalLoss += -Math.log(trueProb);
  }

  return Number((totalLoss / n).toFixed(6));
}

/**
 * Compute Brier Score across multi-class predictions
 * Brier Score = (1/N) * sum_i sum_k (p_ik - y_ik)^2
 * @param {Array<number[]>} probsMatrix 
 * @param {number[]} actualIndices 
 * @param {number} numClasses 
 * @returns {number} Lower is better (0 is perfect)
 */
function computeBrierScore(probsMatrix, actualIndices, numClasses) {
  const n = actualIndices.length;
  if (n === 0) return 0;
  let totalBrier = 0;

  for (let i = 0; i < n; i++) {
    const actual = actualIndices[i];
    for (let k = 0; k < numClasses; k++) {
      const target = (k === actual ? 1.0 : 0.0);
      const diff = probsMatrix[i][k] - target;
      totalBrier += diff * diff;
    }
  }

  return Number((totalBrier / n).toFixed(6));
}

/**
 * Compute Expected Calibration Error (ECE) across confidence bins
 * 
 * @param {Array<{ confidence: number, correct: boolean }>} predictions
 * @param {number} [numBins=10]
 * @returns {number} ECE in [0, 1]
 */
function computeECE(predictions, numBins = 10) {
  const n = predictions.length;
  if (n === 0) return 0;

  const bins = Array.from({ length: numBins }, () => ({
    count: 0,
    correctCount: 0,
    confidenceSum: 0
  }));

  for (const p of predictions) {
    let binIdx = Math.floor(p.confidence * numBins);
    if (binIdx >= numBins) binIdx = numBins - 1;

    bins[binIdx].count++;
    bins[binIdx].confidenceSum += p.confidence;
    if (p.correct) {
      bins[binIdx].correctCount++;
    }
  }

  let ece = 0;
  for (const bin of bins) {
    if (bin.count === 0) continue;
    const avgConfidence = bin.confidenceSum / bin.count;
    const accuracy = bin.correctCount / bin.count;
    ece += (bin.count / n) * Math.abs(accuracy - avgConfidence);
  }

  return Number(ece.toFixed(6));
}

/**
 * Numerically stable Softmax with temperature scaling
 * @param {number[]} logits 
 * @param {number} [temperature=1.0] 
 * @returns {number[]}
 */
function softmaxWithTemperature(logits, temperature = 1.0) {
  const T = Math.max(temperature, 0.01);
  let max = -Infinity;
  const K = logits.length;
  for (let i = 0; i < K; i++) {
    const val = logits[i] / T;
    if (val > max) max = val;
  }

  let sum = 0;
  const exps = new Float64Array(K);
  for (let i = 0; i < K; i++) {
    const e = Math.exp((logits[i] / T) - max);
    exps[i] = e;
    sum += e;
  }

  const probs = new Array(K);
  for (let i = 0; i < K; i++) {
    probs[i] = exps[i] / sum;
  }
  return probs;
}

/**
 * Fit scalar temperature T on validation records by minimizing NLL.
 * 
 * @param {Array<object>} valRecords - Held-out validation partition
 * @param {object} classifier - Trained IntentClassifier instance
 * @returns {{
 *   temperature: number,
 *   rawNLL: number,
 *   calibratedNLL: number,
 *   rawBrier: number,
 *   calibratedBrier: number,
 *   rawECE: number,
 *   calibratedECE: number
 * }}
 */
function fitTemperature(valRecords, classifier) {
  if (!valRecords || valRecords.length === 0) {
    throw new Error('Validation records cannot be empty for calibration.');
  }

  const K = classifier.classes.length;
  const classMap = new Map();
  classifier.classes.forEach((c, idx) => classMap.set(c, idx));

  // 1. Precompute validation logits and ground-truth indices
  const allLogits = [];
  const actualIndices = [];

  for (const item of valRecords) {
    const processed = processQuery(item.query, { classify: false, canonicalizeTamil: true });
    const textForLogits = processed.normalizedQuery || item.query;
    const sparseVec = classifier.featureExtractor.transformSparse(textForLogits);

    const logits = new Array(K);
    for (let k = 0; k < K; k++) {
      let z = classifier.biases[k];
      for (const [featIdx, val] of sparseVec.entries()) {
        z += classifier.weights[k][featIdx] * val;
      }
      logits[k] = z;
    }

    allLogits.push(logits);
    actualIndices.push(classMap.get(item.intent));
  }

  // 2. Compute Raw (T=1.0) Metrics
  const rawProbs = allLogits.map(l => softmaxWithTemperature(l, 1.0));
  const rawNLL = computeNLL(rawProbs, actualIndices);
  const rawBrier = computeBrierScore(rawProbs, actualIndices, K);

  const rawPreds = rawProbs.map((p, i) => {
    let topIdx = 0;
    let topScore = p[0];
    for (let k = 1; k < K; k++) {
      if (p[k] > topScore) {
        topScore = p[k];
        topIdx = k;
      }
    }
    return {
      confidence: topScore,
      correct: topIdx === actualIndices[i]
    };
  });
  const rawECE = computeECE(rawPreds);

  // 3. 1D Line search / Golden-section search over T in [0.2, 5.0] to minimize NLL
  let bestT = 1.0;
  let minLoss = rawNLL;

  // Grid search with fine resolution 0.02
  for (let t = 0.2; t <= 5.0; t += 0.02) {
    const curT = Number(t.toFixed(2));
    const probs = allLogits.map(l => softmaxWithTemperature(l, curT));
    const loss = computeNLL(probs, actualIndices);

    if (loss < minLoss) {
      minLoss = loss;
      bestT = curT;
    }
  }

  // 4. Compute Calibrated Metrics with bestT
  const calibProbs = allLogits.map(l => softmaxWithTemperature(l, bestT));
  const calibNLL = computeNLL(calibProbs, actualIndices);
  const calibBrier = computeBrierScore(calibProbs, actualIndices, K);

  const calibPreds = calibProbs.map((p, i) => {
    let topIdx = 0;
    let topScore = p[0];
    for (let k = 1; k < K; k++) {
      if (p[k] > topScore) {
        topScore = p[k];
        topIdx = k;
      }
    }
    return {
      confidence: topScore,
      correct: topIdx === actualIndices[i]
    };
  });
  const calibECE = computeECE(calibPreds);

  return {
    temperature: bestT,
    rawNLL,
    calibratedNLL: calibNLL,
    rawBrier,
    calibratedBrier: calibBrier,
    rawECE,
    calibratedECE: calibECE
  };
}

module.exports = {
  computeNLL,
  computeBrierScore,
  computeECE,
  softmaxWithTemperature,
  fitTemperature
};
