/**
 * Multinomial Logistic Regression Intent Classifier
 * 
 * Implements a Softmax linear model trained with Stochastic Gradient Descent,
 * L2 regularization, and cross-entropy loss.
 * Runs 100% locally in pure Node.js with zero external dependencies.
 */

const { FeatureExtractor } = require('./feature-extractor');

class IntentClassifier {
  constructor(options = {}) {
    this.classes = options.classes || []; // Array of intent string names
    this.featureExtractor = options.featureExtractor || null;
    this.weights = []; // 2D array: [classIndex][featureDimension]
    this.biases = [];  // 1D array: [classIndex]
    this.temperature = options.temperature || 1.0;
    this.datasetChecksum = options.datasetChecksum || null;
    this.isTrained = false;
  }

  /**
   * Numerically stable Softmax function over raw logits with temperature scaling.
   * 
   * @param {number[]} logits - Unnormalized scores [z_0, z_1, ..., z_{K-1}]
   * @param {number} [temperature=1.0] - Scaling factor T > 0
   * @returns {number[]} Probabilities summing to 1.0
   */
  static softmax(logits, temperature = 1.0) {
    const T = Math.max(temperature, 0.01);
    let max = -Infinity;
    for (let i = 0; i < logits.length; i++) {
      const val = logits[i] / T;
      if (val > max) max = val;
    }
    const exps = new Array(logits.length);
    let sum = 0;
    for (let i = 0; i < logits.length; i++) {
      exps[i] = Math.exp((logits[i] / T) - max);
      sum += exps[i];
    }
    const probs = new Array(logits.length);
    for (let i = 0; i < logits.length; i++) {
      probs[i] = exps[i] / (sum || 1);
    }
    return probs;
  }

  /**
   * Train the classifier on labeled training examples.
   * 
   * @param {Array<{ text: string, intent: string }>} trainingData
   * @param {object} [params] - Hyperparameters
   * @param {number} [params.epochs=60]
   * @param {number} [params.learningRate=0.3]
   * @param {number} [params.l2Reg=0.0005]
   * @param {number} [params.batchSize=16]
   */
  train(trainingData, params = {}) {
    const epochs = params.epochs || 70;
    const initialLr = params.learningRate || 0.4;
    const l2Reg = params.l2Reg || 0.0002;
    const batchSize = params.batchSize || 16;

    // 1. Extract unique classes
    const classSet = new Set();
    for (const item of trainingData) {
      classSet.add(item.intent);
    }
    this.classes = Array.from(classSet).sort();
    const K = this.classes.length;
    const classToIdx = new Map();
    this.classes.forEach((cls, idx) => classToIdx.set(cls, idx));

    // 2. Fit feature extractor
    const docs = trainingData.map(d => d.text);
    this.featureExtractor = new FeatureExtractor({ minDf: 1, maxFeatures: 3500 });
    this.featureExtractor.fit(docs);
    const D = this.featureExtractor.vocabulary.size;

    // 3. Initialize weights and biases
    this.weights = Array.from({ length: K }, () => new Float64Array(D));
    this.biases = new Float64Array(K);

    // Transform all training documents into sparse feature vectors
    const dataset = trainingData.map(item => ({
      sparseVec: this.featureExtractor.transformSparse(item.text),
      classIdx: classToIdx.get(item.intent)
    }));

    const N = dataset.length;

    // 4. Mini-batch Gradient Descent with learning rate decay
    for (let epoch = 0; epoch < epochs; epoch++) {
      // Learning rate cosine / step decay
      const lr = initialLr * (1.0 - epoch / epochs);

      // Shuffle dataset
      for (let i = N - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = dataset[i];
        dataset[i] = dataset[j];
        dataset[j] = temp;
      }

      for (let bStart = 0; bStart < N; bStart += batchSize) {
        const bEnd = Math.min(bStart + batchSize, N);
        const actualBatchSize = bEnd - bStart;

        // Accumulators for gradients
        const gradWeights = Array.from({ length: K }, () => new Map());
        const gradBiases = new Float64Array(K);

        for (let idx = bStart; idx < bEnd; idx++) {
          const { sparseVec, classIdx } = dataset[idx];

          // Forward pass: calculate logits
          const logits = new Array(K);
          for (let k = 0; k < K; k++) {
            let z = this.biases[k];
            for (const [featIdx, val] of sparseVec.entries()) {
              z += this.weights[k][featIdx] * val;
            }
            logits[k] = z;
          }

          const probs = IntentClassifier.softmax(logits);

          // Backward pass: gradient of cross-entropy with softmax
          for (let k = 0; k < K; k++) {
            const error = probs[k] - (k === classIdx ? 1.0 : 0.0);
            gradBiases[k] += error;

            for (const [featIdx, val] of sparseVec.entries()) {
              const prev = gradWeights[k].get(featIdx) || 0;
              gradWeights[k].set(featIdx, prev + error * val);
            }
          }
        }

        // Apply weight updates with L2 weight decay
        for (let k = 0; k < K; k++) {
          this.biases[k] -= lr * (gradBiases[k] / actualBatchSize);

          for (const [featIdx, grad] of gradWeights[k].entries()) {
            const currentW = this.weights[k][featIdx];
            const weightDecay = l2Reg * currentW;
            this.weights[k][featIdx] -= lr * (grad / actualBatchSize + weightDecay);
          }
        }
      }
    }

    this.isTrained = true;
    return this;
  }

  /**
   * Predict probabilities for all intent classes given a normalized text query.
   * 
   * @param {string} text - Normalized query text
   * @returns {{ classProbabilities: Array<{ intent: string, score: number }>, topIntent: string, confidence: number }}
   */
  predict(text) {
    if (!this.isTrained) {
      throw new Error('IntentClassifier is not trained or loaded.');
    }

    const sparseVec = this.featureExtractor.transformSparse(text);
    const K = this.classes.length;
    const logits = new Array(K);

    for (let k = 0; k < K; k++) {
      let z = this.biases[k];
      for (const [featIdx, val] of sparseVec.entries()) {
        z += this.weights[k][featIdx] * val;
      }
      logits[k] = z;
    }

    const rawProbs = IntentClassifier.softmax(logits, 1.0);
    const calibProbs = IntentClassifier.softmax(logits, this.temperature);

    const rawClassProbabilities = this.classes.map((cls, idx) => ({
      intent: cls,
      score: Number(rawProbs[idx].toFixed(4))
    })).sort((a, b) => b.score - a.score);

    const classProbabilities = this.classes.map((cls, idx) => ({
      intent: cls,
      score: Number(calibProbs[idx].toFixed(4))
    })).sort((a, b) => b.score - a.score);

    return {
      topIntent: classProbabilities[0].intent,
      confidence: classProbabilities[0].score,
      rawConfidence: rawClassProbabilities[0].score,
      calibratedConfidence: classProbabilities[0].score,
      temperature: this.temperature,
      classProbabilities,
      rawClassProbabilities,
      logits
    };
  }

  /**
   * Serialize trained model to plain JSON.
   */
  toJSON() {
    return {
      version: '1.1.0',
      trainedAt: new Date().toISOString(),
      classes: this.classes,
      temperature: this.temperature || 1.0,
      datasetChecksum: this.datasetChecksum || null,
      featureExtractor: this.featureExtractor.toJSON(),
      weights: this.weights.map(w => Array.from(w)),
      biases: Array.from(this.biases)
    };
  }

  /**
   * Load classifier from serialized JSON.
   */
  static fromJSON(data) {
    const classifier = new IntentClassifier({
      classes: data.classes,
      temperature: data.temperature || 1.0,
      datasetChecksum: data.datasetChecksum || null
    });
    classifier.featureExtractor = FeatureExtractor.fromJSON(data.featureExtractor);
    classifier.weights = data.weights.map(w => new Float64Array(w));
    classifier.biases = new Float64Array(data.biases);
    classifier.isTrained = true;
    return classifier;
  }
}

module.exports = {
  IntentClassifier
};
