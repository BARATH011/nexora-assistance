/**
 * Integration Error Definitions for Multilingual NLP Adapter
 * Phase 5.5.22 Implementation
 * 
 * Defines strongly-typed error classes and sanitization utilities
 * to guarantee no sensitive database, credential, or stack information
 * is ever exposed across the integration boundary.
 */

'use strict';

const ERROR_CODES = Object.freeze({
  ERR_INVALID_REQUEST: 'ERR_INVALID_REQUEST',
  ERR_OVERSIZED_QUERY: 'ERR_OVERSIZED_QUERY',
  ERR_EMPTY_QUERY: 'ERR_EMPTY_QUERY',
  ERR_INVALID_DOMAIN_CONTEXT: 'ERR_INVALID_DOMAIN_CONTEXT',
  ERR_TENANT_SECURITY_VIOLATION: 'ERR_TENANT_SECURITY_VIOLATION',
  ERR_PERMISSION_SECURITY_VIOLATION: 'ERR_PERMISSION_SECURITY_VIOLATION',
  ERR_MODEL_UNAVAILABLE: 'ERR_MODEL_UNAVAILABLE',
  ERR_INVALID_AST: 'ERR_INVALID_AST',
  ERR_ENTITY_SECURITY_VIOLATION: 'ERR_ENTITY_SECURITY_VIOLATION',
  ERR_UNSUPPORTED_OPERATION: 'ERR_UNSUPPORTED_OPERATION',
  ERR_INTERNAL_ADAPTER_ERROR: 'ERR_INTERNAL_ADAPTER_ERROR'
});

class IntegrationError extends Error {
  /**
   * @param {string} code - Standard ERROR_CODES key
   * @param {string} message - Descriptive internal message
   * @param {object} [details] - Non-sensitive context details
   */
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'IntegrationError';
    this.code = code || ERROR_CODES.ERR_INTERNAL_ADAPTER_ERROR;
    this.details = details;
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Return a sanitized, safe client representation
   * Strips file paths, stack traces, and internal identifiers.
   */
  toSafeClientResponse() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.getUserFacingMessage(),
        timestamp: this.timestamp
      }
    };
  }

  /**
   * Map internal error code to polite, non-technical message
   */
  getUserFacingMessage() {
    switch (this.code) {
      case ERROR_CODES.ERR_OVERSIZED_QUERY:
        return 'Your question is too long. Please shorten your inquiry.';
      case ERROR_CODES.ERR_EMPTY_QUERY:
        return 'Please enter a valid question or command.';
      case ERROR_CODES.ERR_INVALID_REQUEST:
        return 'Invalid request format received.';
      case ERROR_CODES.ERR_TENANT_SECURITY_VIOLATION:
      case ERROR_CODES.ERR_PERMISSION_SECURITY_VIOLATION:
        return 'Security validation failed: Unauthorized request context.';
      case ERROR_CODES.ERR_MODEL_UNAVAILABLE:
        return 'The requested natural language model is currently unavailable.';
      case ERROR_CODES.ERR_UNSUPPORTED_OPERATION:
        return 'The requested operation is not supported by the natural language engine.';
      case ERROR_CODES.ERR_INVALID_AST:
      case ERROR_CODES.ERR_ENTITY_SECURITY_VIOLATION:
        return 'Semantic specification validation failed.';
      default:
        return 'An internal processing error occurred while interpreting the query.';
    }
  }
}

module.exports = {
  ERROR_CODES,
  IntegrationError
};

