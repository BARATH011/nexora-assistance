/**
 * AST to Spec Adapter for Multilingual NLP Engine
 * Phase 5.5.22 Foundation & Phase 5.6.1 Expansion
 * 
 * Safely converts validated Abstract Syntax Trees (ASTs) produced by the
 * multilingual NLP engine into the specification contract consumed by
 * the existing specCompiler.js and business handlers.
 * 
 * Guarantees:
 * 1. Fail-closed: Unsupported, ambiguous, or incomplete ASTs can NEVER become executable specifications.
 * 2. Unresolved entities: Entity references remain raw strings; zero database lookups or ID generation.
 * 3. Contract fidelity: Output strictly matches specCompiler and specValidator expectations across all 22 registered intents.
 * 4. Zero SQL generation: Never constructs or injects raw SQL queries.
 * 5. Cross-intent isolation: Never silently substitutes another intent.
 */

'use strict';

const { validateIntegrationAst } = require('./integration-validator');
const { ERROR_CODES, IntegrationError } = require('./integration-errors');

/**
 * Safely extract text representation of an entity
 */
function getEntityRef(entity) {
  if (!entity || typeof entity !== 'object') return null;
  return entity.normalizedText || entity.originalText || entity.code || null;
}

/**
 * Extract human-readable period string from AST dateRange
 */
function extractPeriodString(dateRange) {
  if (!dateRange || typeof dateRange !== 'object') return null;
  if (dateRange.expression) return dateRange.expression;
  if (dateRange.fromDate && dateRange.toDate) {
    return `${dateRange.fromDate} to ${dateRange.toDate}`;
  }
  return null;
}

/**
 * Construct clarification specification response
 */
function makeClarificationSpec(intent, missingSlot, metrics = []) {
  const entityName = missingSlot === 'product' ? 'item' : (missingSlot === 'document' ? 'sales_order' : missingSlot);
  return {
    spec: {
      task: 'clarification',
      intent: intent,
      missingSlots: [missingSlot],
      needsClarification: true,
      metrics: metrics,
      entity: entityName,
      entityRef: null
    },
    isExecutable: false,
    intent: intent,
    needsClarification: true
  };
}

/**
 * Adapt validated AST into existing chatbot specification format
 * 
 * @param {object} ast - Validated AST from ast-builder
 * @returns {{
 *   spec: object,
 *   isExecutable: boolean,
 *   intent: string,
 *   unsupportedReason?: string,
 *   needsClarification?: boolean
 * }}
 */
function convertAstToSpec(ast) {
  // 1. Structural AST Validation
  validateIntegrationAst(ast);

  const isSupported = ast.provenance?.isSupported ?? ast.isSupported ?? false;
  const canExecuteHandler = ast.provenance?.canExecuteHandler ?? ast.canExecuteHandler ?? false;
  const unsupportedReason = ast.provenance?.unsupportedReason || ast.unsupportedReason;
  const isAmbiguous = Boolean(ast.ambiguity?.isAmbiguous || ast.isAmbiguous || ast.clarificationRequired);
  const ambiguityReason = ast.ambiguity?.reason || ast.ambiguityReason;
  const dateRange = ast.dateRange || ast.slots?.date || null;

  // 2. Handle Ambiguous or Clarification-Required ASTs (Fail-Closed)
  if (isAmbiguous) {
    const isMissingSlot = Array.isArray(ast.missingSlots) && ast.missingSlots.length > 0;
    return {
      spec: {
        task: isMissingSlot ? 'clarification' : 'ambiguous',
        intent: 'OUT_OF_SCOPE',
        ambiguityReason: ambiguityReason || (isMissingSlot ? 'MISSING_MANDATORY_SLOT' : 'AMBIGUOUS_QUERY'),
        missingSlots: ast.missingSlots || [],
        needsClarification: true,
        metrics: [],
        entity: null,
        entityRef: null
      },
      isExecutable: false,
      intent: 'OUT_OF_SCOPE',
      needsClarification: true
    };
  }

  // 3. Handle Unsupported Operations or Out-of-Scope Queries (Fail-Closed)
  if (!isSupported || !canExecuteHandler || ast.intent === 'OUT_OF_SCOPE') {
    return {
      spec: {
        task: 'unsupported',
        intent: 'OUT_OF_SCOPE',
        unsupportedReason: unsupportedReason || 'This query is not within the supported ERP operations.',
        needsClarification: false,
        metrics: [],
        entity: null,
        entityRef: null
      },
      isExecutable: false,
      intent: 'OUT_OF_SCOPE',
      unsupportedReason: unsupportedReason || 'Unsupported query.'
    };
  }

  // 4. Map Supported Intent Operations (All 22 Registered Intents)
  switch (ast.intent) {
    // ─── 1. GET_ACCOUNT_BALANCE ──────────────────────────────────────────────
    case 'GET_ACCOUNT_BALANCE': {
      const isVendor = Boolean(ast.entities?.vendor);
      const isCustomer = Boolean(ast.entities?.customer);

      if (!isCustomer && !isVendor) {
        return makeClarificationSpec('GET_ACCOUNT_BALANCE', 'customer', ['customer_account_balance']);
      }

      const entityType = isVendor ? 'vendor' : 'customer';
      const entityObj = isVendor ? ast.entities.vendor : ast.entities.customer;
      const metricName = isVendor ? 'vendor_account_balance' : 'customer_account_balance';

      return {
        spec: {
          task: 'balance',
          entity: entityType,
          entityRef: getEntityRef(entityObj),
          metrics: [metricName],
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_ACCOUNT_BALANCE'
        },
        isExecutable: true,
        intent: 'GET_ACCOUNT_BALANCE'
      };
    }

    // ─── 2. GET_VENDOR_BALANCE ───────────────────────────────────────────────
    case 'GET_VENDOR_BALANCE': {
      if (!ast.entities?.vendor && !ast.entities?.customer) {
        return makeClarificationSpec('GET_VENDOR_BALANCE', 'vendor', ['vendor_account_balance']);
      }
      const vObj = ast.entities?.vendor || ast.entities?.customer;
      return {
        spec: {
          task: 'balance',
          entity: 'vendor',
          entityRef: getEntityRef(vObj),
          metrics: ['vendor_account_balance'],
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_VENDOR_BALANCE'
        },
        isExecutable: true,
        intent: 'GET_VENDOR_BALANCE'
      };
    }

    // ─── 3. GET_CUSTOMER_AGING ───────────────────────────────────────────────
    case 'GET_CUSTOMER_AGING': {
      if (!ast.entities?.customer && !ast.entities?.vendor) {
        return makeClarificationSpec('GET_CUSTOMER_AGING', 'customer', ['customer_receivable_aging']);
      }
      const cObj = ast.entities?.customer || ast.entities?.vendor;
      const isOverdue = Boolean(ast.filters?.overdue || (ast.slots?.comparison?.operatorText && /overdue/i.test(ast.slots.comparison.operatorText)));
      return {
        spec: {
          task: 'aging',
          entity: 'customer',
          entityRef: getEntityRef(cObj),
          metrics: ['customer_receivable_aging'],
          period: extractPeriodString(dateRange),
          fromDate: dateRange?.fromDate || null,
          toDate: dateRange?.toDate || null,
          overdue: isOverdue,
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_CUSTOMER_AGING'
        },
        isExecutable: true,
        intent: 'GET_CUSTOMER_AGING'
      };
    }

    // ─── 4. GET_LEDGER ───────────────────────────────────────────────────────
    case 'GET_LEDGER': {
      if (!ast.entities?.customer && !ast.entities?.vendor) {
        return makeClarificationSpec('GET_LEDGER', 'customer', ['general_ledger']);
      }
      const isV = Boolean(ast.entities?.vendor);
      const partyObj = isV ? ast.entities.vendor : ast.entities.customer;
      return {
        spec: {
          task: 'ledger',
          entity: isV ? 'vendor' : 'customer',
          entityRef: getEntityRef(partyObj),
          metrics: ['general_ledger'],
          period: extractPeriodString(dateRange),
          fromDate: dateRange?.fromDate || null,
          toDate: dateRange?.toDate || null,
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_LEDGER'
        },
        isExecutable: true,
        intent: 'GET_LEDGER'
      };
    }

    // ─── 5. GET_OUTSTANDING_SUMMARY ──────────────────────────────────────────
    case 'GET_OUTSTANDING_SUMMARY': {
      const limit = typeof ast.limit === 'number' ? ast.limit : 10;
      const amountOp = ast.comparison?.operator || null;
      const amountValue = ast.amount?.normalizedValue ?? (ast.comparison?.values?.[0] ?? null);
      let minAmount = null;
      let maxAmount = null;
      if (amountOp === 'BETWEEN' && ast.comparison?.values?.length >= 2) {
        minAmount = Math.min(ast.comparison.values[0], ast.comparison.values[1]);
        maxAmount = Math.max(ast.comparison.values[0], ast.comparison.values[1]);
      } else if (amountOp === '>' || amountOp === '>=') {
        minAmount = amountValue;
      } else if (amountOp === '<' || amountOp === '<=') {
        maxAmount = amountValue;
      }

      return {
        spec: {
          task: 'report',
          intent: 'GET_OUTSTANDING_SUMMARY',
          entity: 'customer',
          metrics: ['customer_account_balance'],
          sort: { field: 'balance', direction: 'DESC' },
          limit: Math.min(Math.max(limit, 1), 50),
          ...(amountOp ? { amountOp } : {}),
          ...(amountValue !== null ? { amountValue } : {}),
          ...(minAmount !== null ? { minAmount } : {}),
          ...(maxAmount !== null ? { maxAmount } : {})
        },
        isExecutable: true,
        intent: 'GET_OUTSTANDING_SUMMARY'
      };
    }

    // ─── 6. GET_TOP_CUSTOMERS_BY_SALES ───────────────────────────────────────
    case 'GET_TOP_CUSTOMERS_BY_SALES': {
      const limit = typeof ast.limit === 'number' ? ast.limit : 10;
      return {
        spec: {
          task: 'report',
          intent: 'GET_TOP_CUSTOMERS_BY_SALES',
          entity: 'customer',
          metrics: ['sales_invoiced_total'],
          sort: { field: 'sales', direction: 'DESC' },
          limit: Math.min(Math.max(limit, 1), 50),
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null
        },
        isExecutable: true,
        intent: 'GET_TOP_CUSTOMERS_BY_SALES'
      };
    }

    // ─── 7. GET_BP_DETAILS ───────────────────────────────────────────────────
    case 'GET_BP_DETAILS': {
      if (!ast.entities?.customer && !ast.entities?.vendor) {
        return makeClarificationSpec('GET_BP_DETAILS', 'customer', []);
      }
      const isV = Boolean(ast.entities?.vendor);
      const bpObj = isV ? ast.entities.vendor : ast.entities.customer;
      return {
        spec: {
          task: 'details',
          entity: isV ? 'vendor' : 'customer',
          entityRef: getEntityRef(bpObj),
          intent: 'GET_BP_DETAILS'
        },
        isExecutable: true,
        intent: 'GET_BP_DETAILS'
      };
    }

    // ─── 8. GET_BP_HISTORY ───────────────────────────────────────────────────
    case 'GET_BP_HISTORY': {
      if (!ast.entities?.customer && !ast.entities?.vendor) {
        return makeClarificationSpec('GET_BP_HISTORY', 'customer', []);
      }
      const isV = Boolean(ast.entities?.vendor);
      const bpH = isV ? ast.entities.vendor : ast.entities.customer;
      return {
        spec: {
          task: 'history',
          entity: isV ? 'vendor' : 'customer',
          entityRef: getEntityRef(bpH),
          period: extractPeriodString(dateRange),
          fromDate: dateRange?.fromDate || null,
          toDate: dateRange?.toDate || null,
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_BP_HISTORY'
        },
        isExecutable: true,
        intent: 'GET_BP_HISTORY'
      };
    }

    // ─── 9. GET_ENQUIRY_COUNT ────────────────────────────────────────────────
    case 'GET_ENQUIRY_COUNT': {
      return {
        spec: {
          task: 'count',
          entity: 'sales_enquiry',
          entityRef: getEntityRef(ast.entities?.customer),
          metrics: ['sales_enquiry_count'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_ENQUIRY_COUNT'
        },
        isExecutable: true,
        intent: 'GET_ENQUIRY_COUNT'
      };
    }

    // ─── 10. GET_QUOTATION_COUNT ─────────────────────────────────────────────
    case 'GET_QUOTATION_COUNT': {
      return {
        spec: {
          task: 'count',
          entity: 'sales_quotation',
          entityRef: getEntityRef(ast.entities?.customer),
          metrics: ['sales_quotation_total'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_QUOTATION_COUNT'
        },
        isExecutable: true,
        intent: 'GET_QUOTATION_COUNT'
      };
    }

    // ─── 11. GET_ORDER_COUNT ─────────────────────────────────────────────────
    case 'GET_ORDER_COUNT': {
      return {
        spec: {
          task: 'count',
          entity: 'sales_order',
          entityRef: getEntityRef(ast.entities?.customer),
          metrics: ['sales_order_count'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_ORDER_COUNT'
        },
        isExecutable: true,
        intent: 'GET_ORDER_COUNT'
      };
    }

    // ─── 12. GET_INVOICE_COUNT ───────────────────────────────────────────────
    case 'GET_INVOICE_COUNT': {
      return {
        spec: {
          task: 'count',
          entity: 'sales_invoice',
          entityRef: getEntityRef(ast.entities?.customer),
          metrics: ['sales_invoiced_total'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_INVOICE_COUNT'
        },
        isExecutable: true,
        intent: 'GET_INVOICE_COUNT'
      };
    }

    // ─── 13. GET_SALES_TOTAL ─────────────────────────────────────────────────
    case 'GET_SALES_TOTAL': {
      const custRef = getEntityRef(ast.entities?.customer);
      const empRef = getEntityRef(ast.entities?.employee);
      const targetRef = custRef || empRef || null;
      return {
        spec: {
          task: 'aggregate',
          entity: custRef ? 'customer' : (empRef ? 'employee' : 'sales_invoice'),
          entityRef: targetRef,
          metrics: ['sales_invoiced_total'],
          period: extractPeriodString(dateRange) || 'this month',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_SALES_TOTAL'
        },
        isExecutable: true,
        intent: 'GET_SALES_TOTAL'
      };
    }

    // ─── 14. GET_EMPLOYEE_SALES ──────────────────────────────────────────────
    case 'GET_EMPLOYEE_SALES': {
      if (!ast.entities?.employee) {
        return makeClarificationSpec('GET_EMPLOYEE_SALES', 'employee', ['sales_invoiced_total']);
      }
      const emp = ast.entities.employee;
      return {
        spec: {
          task: 'aggregate',
          entity: 'employee',
          entityRef: getEntityRef(emp),
          metrics: ['sales_invoiced_total'],
          period: extractPeriodString(dateRange) || 'this month',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_EMPLOYEE_SALES'
        },
        isExecutable: true,
        intent: 'GET_EMPLOYEE_SALES'
      };
    }

    // ─── 15. GET_EMPLOYEE_TARGET ─────────────────────────────────────────────
    case 'GET_EMPLOYEE_TARGET': {
      if (!ast.entities?.employee) {
        return makeClarificationSpec('GET_EMPLOYEE_TARGET', 'employee', ['employee_target']);
      }
      const emp = ast.entities.employee;
      return {
        spec: {
          task: 'aggregate',
          entity: 'employee',
          entityRef: getEntityRef(emp),
          metrics: ['employee_target'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_EMPLOYEE_TARGET'
        },
        isExecutable: true,
        intent: 'GET_EMPLOYEE_TARGET'
      };
    }

    // ─── 16. GET_PENDING_ORDERS ──────────────────────────────────────────────
    case 'GET_PENDING_ORDERS': {
      const targetRef = getEntityRef(ast.entities?.customer) || getEntityRef(ast.entities?.employee) || null;
      const isOverdue = Boolean(ast.overdue || ast.filters?.overdue || (ast.slots?.comparison?.operatorText && /overdue/i.test(ast.slots.comparison.operatorText)));
      const isLargest = Boolean(ast.slots?.comparison?.operatorText && /\b(largest|highest|value)\b/i.test(ast.slots.comparison.operatorText));
      const limit = typeof ast.limit === 'object' ? ast.limit.count : (typeof ast.limit === 'number' ? ast.limit : null);
      return {
        spec: {
          task: 'report',
          intent: 'GET_PENDING_ORDERS',
          entity: 'sales_order',
          entityRef: targetRef,
          metrics: ['sales_order_count'],
          filters: {
            status: 'Open',
            ...(isOverdue ? { overdue: true } : {})
          },
          overdue: isOverdue,
          sort: isLargest
            ? { field: 'value', direction: 'DESC' }
            : isOverdue
              ? { field: 'due_date', direction: 'ASC' }
              : { field: 'date', direction: 'DESC' },
          dateRange: dateRange ? { ...dateRange } : null,
          ...(limit ? { limit } : {}),
          ...(ast.amount ? { amount: { min: ast.amount.minAmount || ast.amount.min, max: ast.amount.maxAmount || ast.amount.max, operator: ast.amount.comparisonOperator || ast.amount.operator } } : {})
        },
        isExecutable: true,
        intent: 'GET_PENDING_ORDERS'
      };
    }

    // ─── 17. GET_PENDING_PURCHASE_ORDERS ─────────────────────────────────────
    case 'GET_PENDING_PURCHASE_ORDERS': {
      const targetRef = getEntityRef(ast.entities?.vendor) || null;
      const isOverdue = Boolean(ast.overdue || ast.filters?.overdue || (ast.slots?.comparison?.operatorText && /overdue/i.test(ast.slots.comparison.operatorText)));
      const isLargest = Boolean(ast.slots?.comparison?.operatorText && /\b(largest|highest|value)\b/i.test(ast.slots.comparison.operatorText));
      const limit = typeof ast.limit === 'object' ? ast.limit.count : (typeof ast.limit === 'number' ? ast.limit : null);
      return {
        spec: {
          task: 'report',
          intent: 'GET_PENDING_PURCHASE_ORDERS',
          entity: 'purchase_order',
          entityRef: targetRef,
          metrics: ['purchase_order_total'],
          filters: {
            status: 'Open',
            ...(isOverdue ? { overdue: true } : {})
          },
          overdue: isOverdue,
          sort: isLargest
            ? { field: 'value', direction: 'DESC' }
            : isOverdue
              ? { field: 'due_date', direction: 'ASC' }
              : { field: 'date', direction: 'DESC' },
          dateRange: dateRange ? { ...dateRange } : null,
          ...(limit ? { limit } : {}),
          ...(ast.amount ? { amount: { min: ast.amount.minAmount || ast.amount.min, max: ast.amount.maxAmount || ast.amount.max, operator: ast.amount.comparisonOperator || ast.amount.operator } } : {})
        },
        isExecutable: true,
        intent: 'GET_PENDING_PURCHASE_ORDERS'
      };
    }

    // ─── 18. GET_PURCHASE_TOTAL ──────────────────────────────────────────────
    case 'GET_PURCHASE_TOTAL': {
      const targetRef = getEntityRef(ast.entities?.vendor) || null;
      return {
        spec: {
          task: 'aggregate',
          entity: 'purchase_order',
          entityRef: targetRef,
          metrics: ['purchase_order_total'],
          period: extractPeriodString(dateRange) || 'this year',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_PURCHASE_TOTAL'
        },
        isExecutable: true,
        intent: 'GET_PURCHASE_TOTAL'
      };
    }

    // ─── 19. GET_STOCK_LEVEL ─────────────────────────────────────────────────
    case 'GET_STOCK_LEVEL': {
      const prod = ast.entities?.product;
      const wh = ast.entities?.warehouse;

      if (!prod && !wh) {
        return makeClarificationSpec('GET_STOCK_LEVEL', 'product', ['stock_available']);
      }

      const itemRef = prod ? getEntityRef(prod) : null;
      const whRef = wh ? getEntityRef(wh) : null;

      return {
        spec: {
          task: 'aggregate',
          entity: 'item',
          entityRef: itemRef,
          itemCode: itemRef,
          itemName: itemRef,
          metrics: ['stock_available'],
          filters: whRef ? { warehouse: whRef } : {},
          showAllWarehouses: Boolean(ast.filters?.showAllWarehouses),
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_STOCK_LEVEL'
        },
        isExecutable: true,
        intent: 'GET_STOCK_LEVEL'
      };
    }

    // ─── 20. GET_DOCUMENT_STATUS ─────────────────────────────────────────────
    case 'GET_DOCUMENT_STATUS': {
      const docNo = ast.docNo || getEntityRef(ast.entities?.document) || (ast.slots?.docNo?.value) || null;
      if (!docNo) {
        return makeClarificationSpec('GET_DOCUMENT_STATUS', 'document', []);
      }
      return {
        spec: {
          task: 'details',
          entity: 'sales_order', // Standard entity key accepted by specValidator
          entityRef: docNo,
          docNo: docNo,
          intent: 'GET_DOCUMENT_STATUS'
        },
        isExecutable: true,
        intent: 'GET_DOCUMENT_STATUS'
      };
    }

    // ─── 21. GET_RECEIPTS_TOTAL ──────────────────────────────────────────────
    case 'GET_RECEIPTS_TOTAL': {
      const targetRef = getEntityRef(ast.entities?.customer) || null;
      return {
        spec: {
          task: 'aggregate',
          entity: 'incoming_payment',
          entityRef: targetRef,
          metrics: [],
          period: extractPeriodString(dateRange) || 'this month',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_RECEIPTS_TOTAL'
        },
        isExecutable: true,
        intent: 'GET_RECEIPTS_TOTAL'
      };
    }

    // ─── 22. GET_PAYMENTS_TOTAL ──────────────────────────────────────────────
    case 'GET_PAYMENTS_TOTAL': {
      const targetRef = getEntityRef(ast.entities?.vendor) || null;
      return {
        spec: {
          task: 'aggregate',
          entity: 'outgoing_payment',
          entityRef: targetRef,
          metrics: [],
          period: extractPeriodString(dateRange) || 'this month',
          dateRange: dateRange ? { ...dateRange } : null,
          intent: 'GET_PAYMENTS_TOTAL'
        },
        isExecutable: true,
        intent: 'GET_PAYMENTS_TOTAL'
      };
    }

    default:
      throw new IntegrationError(
        ERROR_CODES.ERR_UNSUPPORTED_OPERATION,
        `Cannot convert unsupported intent to specification: "${ast.intent}".`
      );
  }
}

module.exports = {
  convertAstToSpec
};
