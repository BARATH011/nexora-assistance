/**
 * Model Training Pipeline for Multilingual ERP Intent Classifier (Phase 4.5)
 * 
 * - Loads and validates JSONL datasets
 * - Query-family clustered Train (~70%) / Validation (~15%) / Test (~15%) splitting (0 leakage)
 * - Trains Multinomial Logistic Regression model using Phase 2 multilingual normalization
 * - Calibrates Softmax confidence using Temperature Scaling fitted exclusively on Validation set
 * - Serializes model, vocabulary, IDF weights, biases, and calibration parameters to intent-model.json
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { IntentClassifier } = require('../core/intent-classifier');
const { processQuery } = require('../index');
const { clusteredSplit } = require('./dataset-splitter');
const { fitTemperature } = require('./calibrator');

const DATASETS_DIR = path.join(__dirname, '../datasets/intents');
const MODEL_SAVE_PATH = path.join(__dirname, '../models/intent-model.json');

/**
 * Load and validate JSONL files from datasets directory.
 */
function loadDatasets() {
  const files = [
    'account-balance.jsonl',
    'employee-sales.jsonl',
    'stock-level.jsonl',
    'out-of-scope.jsonl'
  ];

  const allRecords = [];
  const seenQueries = new Set();
  const duplicates = [];

  for (const file of files) {
    const filePath = path.join(DATASETS_DIR, file);
    if (!fs.existsSync(filePath)) {
      console.warn(`[Trainer] Warning: Dataset file not found: ${file}`);
      continue;
    }

    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim().length > 0);

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      try {
        const record = JSON.parse(lines[lineNum]);
        if (!record.query || !record.intent) {
          console.warn(`[Trainer] Invalid record at ${file}:${lineNum + 1}`);
          continue;
        }

        const normalizedKey = record.query.toLowerCase().trim();
        if (seenQueries.has(normalizedKey)) {
          duplicates.push({ file, line: lineNum + 1, query: record.query });
        } else {
          seenQueries.add(normalizedKey);
          allRecords.push(record);
        }
      } catch (err) {
        console.error(`[Trainer] JSON parse error in ${file}:${lineNum + 1}: ${err.message}`);
      }
    }
  }

  return { allRecords, duplicates };
}

/**
 * Main training and calibration pipeline function.
 */
function trainModel(options = {}) {
  const seed = options.seed || 12345;
  console.log('--- Loading and Validating Datasets ---');
  const { allRecords, duplicates } = loadDatasets();
  console.log(`Total unique records loaded: ${allRecords.length}`);
  if (duplicates.length > 0) {
    console.log(`Duplicates detected and removed: ${duplicates.length}`);
  }

  // Compute dataset checksum
  const checksum = crypto.createHash('sha256')
    .update(JSON.stringify(allRecords))
    .digest('hex');

  // Intent distribution
  const intentCounts = {};
  const langCounts = {};
  for (const r of allRecords) {
    intentCounts[r.intent] = (intentCounts[r.intent] || 0) + 1;
    const l = r.language || 'unspecified';
    langCounts[l] = (langCounts[l] || 0) + 1;
  }

  console.log('Intent Distribution:', intentCounts);
  console.log('Language Distribution:', langCounts);

  // 1. Query-family clustered split (Train ~70%, Val ~15%, Test ~15%)
  console.log('\n--- Partitioning with Query-Family Clustered Splitting ---');
  const split = clusteredSplit(allRecords, {
    trainRatio: 0.70,
    valRatio: 0.15,
    testRatio: 0.15,
    seed
  });

  const { trainSet, valSet, testSet, clusterStats } = split;
  console.log(`Train set      : ${trainSet.length} examples (${clusterStats.trainClusters} clusters)`);
  console.log(`Validation set : ${valSet.length} examples (${clusterStats.valClusters} clusters)`);
  console.log(`Test set       : ${testSet.length} examples (${clusterStats.testClusters} clusters)`);
  console.log(`Cross-split template leakage count: ${clusterStats.templateLeakageCount}`);

  // 2. Preprocess training examples through Phase 2 NLP Normalizer
  console.log('\n--- Preprocessing Training Examples ---');
  const preprocessedTrain = trainSet.map(item => {
    const processed = processQuery(item.query, { classify: false, canonicalizeTamil: true });
    return {
      text: processed.normalizedQuery || item.query,
      intent: item.intent,
      originalQuery: item.query,
      language: item.language
    };
  });

  // 3. Train Multinomial Logistic Regression Model
  console.log('--- Training Multinomial Logistic Regression Model ---');
  const classifier = new IntentClassifier();
  const startTime = Date.now();
  classifier.train(preprocessedTrain, {
    epochs: 85,
    learningRate: 0.35,
    l2Reg: 0.0003,
    batchSize: 16
  });
  const elapsed = Date.now() - startTime;
  console.log(`Model training completed in ${elapsed} ms.`);
  console.log(`Vocabulary size: ${classifier.featureExtractor.vocabulary.size} features`);
  console.log(`Intent classes: ${classifier.classes.join(', ')}`);

  // 4. Confidence Calibration on Validation Set (Temperature Scaling)
  console.log('\n--- Calibrating Confidence on Validation Partition ---');
  const calibrationResult = fitTemperature(valSet, classifier);
  classifier.temperature = calibrationResult.temperature;
  classifier.datasetChecksum = checksum;

  console.log(`Optimal Temperature (T*) : ${calibrationResult.temperature}`);
  console.log(`Validation NLL (Raw)     : ${calibrationResult.rawNLL} -> Calibrated: ${calibrationResult.calibratedNLL}`);
  console.log(`Validation Brier (Raw)   : ${calibrationResult.rawBrier} -> Calibrated: ${calibrationResult.calibratedBrier}`);
  console.log(`Validation ECE (Raw)     : ${(calibrationResult.rawECE * 100).toFixed(2)}% -> Calibrated: ${(calibrationResult.calibratedECE * 100).toFixed(2)}%`);

  // 5. Ensure models directory exists and serialize model
  const modelsDir = path.dirname(MODEL_SAVE_PATH);
  if (!fs.existsSync(modelsDir)) {
    fs.mkdirSync(modelsDir, { recursive: true });
  }

  const serialized = classifier.toJSON();
  fs.writeFileSync(MODEL_SAVE_PATH, JSON.stringify(serialized, null, 2), 'utf8');
  console.log(`Model serialized and saved to: ${MODEL_SAVE_PATH}`);

  return {
    classifier,
    trainSet,
    valSet,
    testSet,
    calibrationResult,
    clusterStats,
    distribution: { intentCounts, langCounts }
  };
}

if (require.main === module) {
  trainModel();
}

module.exports = {
  trainModel,
  loadDatasets
};
