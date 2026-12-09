/**
 * EFS Nexora ERP Domain Pack
 * 
 * Extracted, modularized domain pack for EFS Nexora ERP.
 * Complies with the Phase 5.4.0 DomainPackDefinition specification.
 * 
 * Scope:
 * - 4 Intent Classes: GET_ACCOUNT_BALANCE, GET_EMPLOYEE_SALES, GET_STOCK_LEVEL, OUT_OF_SCOPE
 * - Entity Types: Customer, Employee, Product, Warehouse, Branch, Vendor, Company
 * - Supported Languages: English, Tamil Unicode, Tanglish, Mixed Tanglish-English, Mixed Tamil-English
 * - Pure declarative metadata; no SQL or live database execution.
 */

const path = require('path');
const erpVocabulary = require('./vocabulary/erp-vocabulary.json');
const entityVocabulary = require('./vocabulary/entity-vocabulary.json');
const fitnessCatalog = require('./vocabulary/fitness-catalog.json');
const intentSchemas = require('./schemas/intent-schemas.json');
const actionScopeMatrix = require('./schemas/action-scope-matrix.json');

const EFS_DOMAIN_PACK = {
  id: 'efs-erp',
  name: 'EFS Nexora ERP Core Domain',
  version: '1.0.0',
  engineCompatibility: '^5.4.0',
  description: 'Enterprise ERP conversational intent and entity pack for EFS Nexora Fitness & Distribution.',

  supportedLanguages: [
    'ENGLISH',
    'TAMIL_UNICODE',
    'TANGLISH',
    'MIXED_TANGLISH_ENGLISH',
    'MIXED_TAMIL_ENGLISH'
  ],

  entityTypes: {
    customer: {
      displayName: 'Customer',
      codePrefixes: entityVocabulary.customer.code_prefixes,
      codeRegex: '^(C\\d{3,6}|CUST-[A-Za-z0-9]+)$',
      keywords: {
        en: entityVocabulary.customer.keywords,
        ta: entityVocabulary.customer.tamil_keywords,
        tanglish: ['vaadikkaiyaalar', 'vaadikkaiyalar', 'cust']
      },
      isMasterEntity: true
    },
    employee: {
      displayName: 'Employee',
      codePrefixes: entityVocabulary.employee.code_prefixes,
      codeRegex: '^(EMP-[A-Za-z0-9]+|E\\d{3,6})$',
      keywords: {
        en: entityVocabulary.employee.keywords,
        ta: entityVocabulary.employee.tamil_keywords,
        tanglish: ['velai aal', 'aal', 'emp']
      },
      isMasterEntity: true
    },
    product: {
      displayName: 'Product / Item',
      codePrefixes: entityVocabulary.product.code_prefixes,
      codeRegex: '^(IC\\d{3,6}[A-Za-z0-9]*|ITEM-[A-Za-z0-9]+|PROD-[A-Za-z0-9]+)$',
      keywords: {
        en: entityVocabulary.product.keywords,
        ta: entityVocabulary.product.tamil_keywords,
        tanglish: ['porul', 'item']
      },
      catalogWords: {
        en: fitnessCatalog.products,
        ta: fitnessCatalog.tamil_products
      },
      isMasterEntity: true
    },
    warehouse: {
      displayName: 'Warehouse / Godown',
      codePrefixes: entityVocabulary.warehouse.code_prefixes,
      codeRegex: '^(WH-[A-Za-z0-9]+|GODOWN-[A-Za-z0-9]+)$',
      keywords: {
        en: entityVocabulary.warehouse.keywords,
        ta: entityVocabulary.warehouse.tamil_keywords,
        tanglish: ['godown', 'wh']
      },
      isMasterEntity: true
    },
    branch: {
      displayName: 'Branch Office',
      codePrefixes: entityVocabulary.branch.code_prefixes,
      codeRegex: '^(BR-[A-Za-z0-9]+)$',
      keywords: {
        en: entityVocabulary.branch.keywords,
        ta: entityVocabulary.branch.tamil_keywords,
        tanglish: ['kilai', 'branch']
      },
      isMasterEntity: true
    },
    vendor: {
      displayName: 'Supplier / Vendor',
      codePrefixes: ['V', 'VEND'],
      keywords: {
        en: ['vendor', 'vendors', 'supplier', 'suppliers'],
        ta: ['விற்பனையாளர்'],
        tanglish: ['vendor', 'supplier']
      },
      isMasterEntity: true
    },
    company: {
      displayName: 'Company / Organization',
      keywords: {
        en: ['company', 'enterprise', 'organization', 'firm'],
        ta: ['நிறுவனம்'],
        tanglish: ['company']
      },
      isMasterEntity: false
    },
    document: {
      displayName: 'Document / Order Reference',
      codePrefixes: ['SO-', 'PO-', 'INV-', 'QT-', 'ENQ-'],
      codeRegex: '^(SO|PO|INV|QT|ENQ)-\\d+$',
      keywords: {
        en: ['order', 'document', 'invoice', 'quotation', 'enquiry', 'po', 'so'],
        ta: ['ஆவணம்', 'ஆர்டர்', 'விலைப்பட்டியல்'],
        tanglish: ['document', 'order', 'invoice']
      },
      isMasterEntity: false
    }
  },

  intents: intentSchemas,

  actionScopeMatrix: actionScopeMatrix,

  genericGuardWords: {
    en: erpVocabulary.entities || ['customer', 'employee', 'product', 'item', 'branch', 'warehouse', 'company', 'manager', 'department'],
    ta: ['வாடிக்கையாளர்', 'ஊழியர்', 'பொருள்', 'கிளை', 'கிடங்கு', 'நிறுவனம்']
  },

  modelArtifact: {
    path: path.join(__dirname, '../../models/intent-model.json'),
    classes: ['GET_ACCOUNT_BALANCE', 'GET_EMPLOYEE_SALES', 'GET_STOCK_LEVEL', 'OUT_OF_SCOPE']
  },

  temporalPreferences: {
    defaultFiscalYearStartMonth: 4 // Indian Financial Year: April 1 to March 31
  }
};

module.exports = {
  EFS_DOMAIN_PACK,
  erpVocabulary,
  entityVocabulary,
  fitnessCatalog,
  intentSchemas,
  actionScopeMatrix
};

