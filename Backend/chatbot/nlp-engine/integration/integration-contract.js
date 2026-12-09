/**
 * Integration Contract for Multilingual NLP Engine & Nexora ERP Chatbot
 * Phase 5.5.22 Implementation
 * 
 * Defines strict type contracts, validation schemas, and invariants
 * for the boundary between the Express/Chatbot controller and the NLP engine.
 * 
 * Rules:
 * 1. Pure Interpretation Layer: Adapter never accesses DB or executes SQL.
 * 2. Immutable Context: Trusted backend context is strictly read-only.
 * 3. Client Invariant: Client headers/body can never override tenant or permissions.
 */

'use strict';

const CONTRACT_VERSION = '1.0.0';

// Supported natural languages recognized by the multilingual pipeline
const SUPPORTED_LANGUAGES = Object.freeze([
  'ENGLISH',
  'TAMIL_UNICODE',
  'TANGLISH',
  'MIXED_TANGLISH_ENGLISH',
  'MIXED_TAMIL_ENGLISH',
  'UNKNOWN'
]);

// Supported business intents produced by the NLP engine
const SUPPORTED_INTENTS = Object.freeze([
  'GET_ACCOUNT_BALANCE',
  'GET_BP_DETAILS',
  'GET_LEDGER',
  'GET_CUSTOMER_AGING',
  'GET_OUTSTANDING_SUMMARY',
  'GET_TOP_CUSTOMERS_BY_SALES',
  'GET_BP_HISTORY',
  'GET_VENDOR_BALANCE',
  'GET_ENQUIRY_COUNT',
  'GET_QUOTATION_COUNT',
  'GET_ORDER_COUNT',
  'GET_INVOICE_COUNT',
  'GET_SALES_TOTAL',
  'GET_EMPLOYEE_SALES',
  'GET_EMPLOYEE_TARGET',
  'GET_PENDING_ORDERS',
  'GET_PENDING_PURCHASE_ORDERS',
  'GET_PURCHASE_TOTAL',
  'GET_STOCK_LEVEL',
  'GET_DOCUMENT_STATUS',
  'GET_RECEIPTS_TOTAL',
  'GET_PAYMENTS_TOTAL',
  'OUT_OF_SCOPE',
  'UNKNOWN'
]);

// Supported entity types in AST
const SUPPORTED_ENTITY_TYPES = Object.freeze([
  'CUSTOMER',
  'EMPLOYEE',
  'PRODUCT',
  'WAREHOUSE',
  'BRANCH',
  'VENDOR',
  'COMPANY',
  'DOCUMENT',
  'UNKNOWN'
]);

// Whitelisted ERP domains
const ALLOWED_DOMAINS = Object.freeze([
  'efs-erp',
  'retail-pos'
]);

// Approved server-side model versions
const ALLOWED_MODEL_VERSIONS = Object.freeze([
  '1.1.0',
  '1.0.0'
]);

// Whitelisted experimental model versions for non-production shadow mode
const ALLOWED_EXPERIMENTAL_MODEL_VERSIONS = Object.freeze([
  '1.4.0-exp1'
]);

// Query constraints
const QUERY_CONSTRAINTS = Object.freeze({
  MIN_LENGTH: 1,
  MAX_LENGTH: 1000,
  MAX_TOKENS: 150
});

module.exports = {
  CONTRACT_VERSION,
  SUPPORTED_LANGUAGES,
  SUPPORTED_INTENTS,
  SUPPORTED_ENTITY_TYPES,
  ALLOWED_DOMAINS,
  ALLOWED_MODEL_VERSIONS,
  ALLOWED_EXPERIMENTAL_MODEL_VERSIONS,
  QUERY_CONSTRAINTS
};

