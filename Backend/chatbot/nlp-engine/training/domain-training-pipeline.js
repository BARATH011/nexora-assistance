/**
 * Domain Training Pipeline Abstraction
 * Phase 5.5.2 Implementation
 * 
 * Executes isolated model training and temperature calibration for any registered ERP domain pack.
 * Strictly separates generic SGD training logic from domain-specific intent definitions.
 * Output artifacts are saved to isolated, versioned domain directories; existing production models
 * are strictly immutable and never overwritten.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { IntentClassifier } = require('../core/intent-classifier');
const { preprocessTextForClassifier } = require('../core/unified-preprocessor');
const { normalizeText } = require('../core/text-normalizer');
const { normalizeTamil } = require('../core/tamil-normalizer');
const { protectEntities, restoreEntities } = require('../core/entity-preserver');
const { detectLanguage } = require('../core/language-detector');
const { fitTemperature } = require('./calibrator');
const { createTrainingConfig } = require('./domain-training-config');

const EFS_PRODUCTION_MODEL_PATH = path.resolve(__dirname, '../models/intent-model.json');

function preprocessTrainingText(query) {
  return preprocessTextForClassifier(query);
}

/**
 * Execute an isolated domain model training run.
 * 
 * @param {object} params
 * @param {string} params.domainId 
 * @param {string} params.datasetVersion 
 * @param {Array<object>} params.trainPartition 
 * @param {Array<object>} [params.valPartition] 
 * @param {object} params.domainPack 
 * @param {object} [params.config] 
 * @param {string} [params.outputDir]
 * @returns {object} Training and calibration summary
 */
function trainDomainModel(params) {
  if (!params || typeof params !== 'object') {
    const err = new Error('trainDomainModel requires a parameters object');
    err.code = 'ERR_INVALID_TRAINING_PARAMS';
    throw err;
  }

  const {
    domainId,
    datasetVersion,
    trainPartition,
    valPartition = [],
    domainPack,
    config: userConfig,
    outputDir: customOutputDir
  } = params;

  if (typeof domainId !== 'string' || domainId.trim().length === 0) {
    const err = new Error('domainId must be a non-empty string');
    err.code = 'ERR_INVALID_DOMAIN_ID';
    throw err;
  }

  if (typeof datasetVersion !== 'string' || datasetVersion.trim().length === 0) {
    const err = new Error('datasetVersion must be a non-empty string');
    err.code = 'ERR_INVALID_DATASET_VERSION';
    throw err;
  }

  if (!domainPack || domainPack.id !== domainId) {
    const err = new Error(`Domain mismatch: Provided pack '${domainPack?.id}' does not match domainId '${domainId}'`);
    err.code = 'ERR_DOMAIN_MISMATCH';
    throw err;
  }

  const config = createTrainingConfig(userConfig);

  // Safe Isolated Output Path
  const targetDir = customOutputDir || path.resolve(__dirname, '../models/domains', domainId, datasetVersion);
  const targetModelPath = path.resolve(targetDir, 'intent-model.json');

  // Check path traversal
  const nlpEngineRoot = path.resolve(__dirname, '..');
  const normalizedTargetDir = path.normalize(targetDir);
  if (!normalizedTargetDir.startsWith(nlpEngineRoot)) {
    const err = new Error('Path traversal detected: target directory is outside nlp-engine directory');
    err.code = 'ERR_PATH_TRAVERSAL';
    throw err;
  }

  // Reject unsafe symbolic links
  if (fs.existsSync(targetDir) && fs.lstatSync(targetDir).isSymbolicLink()) {
    const err = new Error('Security violation: target directory cannot be a symbolic link');
    err.code = 'ERR_UNSAFE_SYMLINK';
    throw err;
  }

  // STRICT SAFETY INVARIANT: Never overwrite existing production EFS model
  if (targetModelPath.toLowerCase() === EFS_PRODUCTION_MODEL_PATH.toLowerCase()) {
    const err = new Error('CRITICAL SAFETY VIOLATION: Attempted to overwrite existing production EFS model artifact');
    err.code = 'ERR_PROTECTED_MODEL_OVERWRITE';
    throw err;
  }

  // Pre-existence check: Never overwrite an existing experimental or domain model artifact
  if (fs.existsSync(targetModelPath) && !params.allowOverwrite) {
    const err = new Error(`Model artifact already exists at target path: ${targetModelPath}. Overwrite is strictly forbidden.`);
    err.code = 'ERR_MODEL_ARTIFACT_EXISTS';
    throw err;
  }

  // 1. Data Sufficiency Check
  if (!Array.isArray(trainPartition) || trainPartition.length < config.minTrainingRecords) {
    const err = new Error(
      `Insufficient training data for domain '${domainId}': Found ${trainPartition?.length || 0} records, ` +
      `minimum required is ${config.minTrainingRecords}. Refusing to train.`
    );
    err.code = 'ERR_INSUFFICIENT_TRAINING_DATA';
    err.recordCount = trainPartition?.length || 0;
    err.minimumRequired = config.minTrainingRecords;
    throw err;
  }

  const distinctIntents = new Set(trainPartition.map(r => r.intent));
  if (distinctIntents.size < config.minIntentClasses) {
    const err = new Error(
      `Insufficient intent classes for domain '${domainId}': Found ${distinctIntents.size} class(es), ` +
      `minimum required is ${config.minIntentClasses}. Refusing to train.`
    );
    err.code = 'ERR_INSUFFICIENT_TRAINING_DATA';
    err.intentClassesCount = distinctIntents.size;
    err.minimumRequired = config.minIntentClasses;
    throw err;
  }

  // 2. Preprocess training partition through NLP Normalizer
  const preprocessedTrain = trainPartition.map(item => {
    const text = preprocessTrainingText(item.query);
    return {
      text: text || item.query,
      intent: item.intent,
      originalQuery: item.query,
      language: item.language
    };
  });

  // 3. Train Classifier
  const startTime = Date.now();
  const classifier = new IntentClassifier({
    classes: Array.from(distinctIntents)
  });

  classifier.train(preprocessedTrain, {
    epochs: config.epochs,
    learningRate: config.learningRate,
    l2Reg: config.l2Reg,
    batchSize: config.batchSize
  });
  const trainingDurationMs = Date.now() - startTime;

  // 4. Calibration on Validation Partition if available
  let calibrationResult = null;
  if (Array.isArray(valPartition) && valPartition.length > 0) {
    calibrationResult = fitTemperature(valPartition, classifier);
    classifier.temperature = calibrationResult.temperature;
  } else {
    classifier.temperature = 1.0;
  }

  // 5. Compute Checksum
  const checksum = crypto
    .createHash('sha256')
    .update(JSON.stringify(trainPartition))
    .digest('hex');
  classifier.datasetChecksum = checksum;

  // 6. Save Model to Isolated Path
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const serialized = classifier.toJSON();
  fs.writeFileSync(targetModelPath, JSON.stringify(serialized, null, 2), 'utf8');
  const artifactSha256 = crypto.createHash('sha256').update(fs.readFileSync(targetModelPath)).digest('hex');

  return {
    domainId,
    datasetVersion,
    classifier,
    modelPath: targetModelPath,
    classes: classifier.classes,
    featureCount: classifier.featureExtractor?.vocabulary?.size || 0,
    temperature: classifier.temperature,
    trainingDurationMs,
    recordCounts: {
      train: trainPartition.length,
      val: valPartition.length
    },
    calibration: calibrationResult,
    checksum,
    artifactSha256
  };
}

module.exports = {
  trainDomainModel,
  EFS_PRODUCTION_MODEL_PATH
};
