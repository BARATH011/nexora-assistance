/**
 * Domain Training Configuration
 * Phase 5.5.2 Implementation
 * 
 * Hyperparameter specifications, feature capacity limits,
 * and data sufficiency constraints for domain-aware training.
 */

'use strict';

const DEFAULT_TRAINING_CONFIG = Object.freeze({
  epochs: 85,
  learningRate: 0.35,
  l2Reg: 0.0003,
  batchSize: 16,
  seed: 12345,
  maxFeatures: 3500,
  minDf: 1,
  minTrainingRecords: 10,
  minIntentClasses: 2
});

/**
 * Validate and resolve a training configuration object against default constraints.
 * 
 * @param {object} [userConfig] 
 * @returns {object} Validated, frozen configuration
 */
function createTrainingConfig(userConfig = {}) {
  const cfg = {
    ...DEFAULT_TRAINING_CONFIG,
    ...userConfig
  };

  if (typeof cfg.epochs !== 'number' || cfg.epochs < 1 || cfg.epochs > 1000) {
    const err = new Error('epochs must be a number between 1 and 1000');
    err.code = 'ERR_INVALID_TRAINING_CONFIG';
    throw err;
  }

  if (typeof cfg.learningRate !== 'number' || cfg.learningRate <= 0 || cfg.learningRate > 5.0) {
    const err = new Error('learningRate must be a positive number <= 5.0');
    err.code = 'ERR_INVALID_TRAINING_CONFIG';
    throw err;
  }

  if (typeof cfg.l2Reg !== 'number' || cfg.l2Reg < 0) {
    const err = new Error('l2Reg must be a non-negative number');
    err.code = 'ERR_INVALID_TRAINING_CONFIG';
    throw err;
  }

  if (typeof cfg.batchSize !== 'number' || cfg.batchSize < 1) {
    const err = new Error('batchSize must be a positive integer');
    err.code = 'ERR_INVALID_TRAINING_CONFIG';
    throw err;
  }

  if (typeof cfg.minTrainingRecords !== 'number' || cfg.minTrainingRecords < 2) {
    const err = new Error('minTrainingRecords must be an integer >= 2');
    err.code = 'ERR_INVALID_TRAINING_CONFIG';
    throw err;
  }

  return Object.freeze(cfg);
}

module.exports = {
  DEFAULT_TRAINING_CONFIG,
  createTrainingConfig
};

