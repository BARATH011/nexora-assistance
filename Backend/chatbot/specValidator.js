/**
 * Spec Validator for Nexora Chatbot
 * Validates parsed LLM / Fallback specs strictly against the semantic catalogue allowlist.
 */
const { getEntities, getMetrics } = require('./semantic');

/**
 * Validates spec against the allowlist
 * @param {object} spec
 * @returns {{ valid: boolean, reason?: string, message?: string, spec?: object }}
 */
function validateSpec(spec) {
  if (!spec || typeof spec !== 'object') {
    return {
      valid: false,
      reason: 'invalid_format',
      message: "I couldn't understand that question format. Could you rephrase your question?"
    };
  }

  const entities = getEntities();
  const metrics = getMetrics();

  // 1. Validate Entity
  if (spec.entity) {
    const entityKey = String(spec.entity).toLowerCase();
    if (!entities[entityKey]) {
      return {
        valid: false,
        reason: 'unknown_entity',
        message: `I don't recognize the entity "${spec.entity}". You can ask about customers, vendors, employees, items, warehouses, orders, invoices, or users.`
      };
    }
    // Normalize entity key
    spec.entity = entityKey;
  } else {
    // If no entity provided, check if metrics imply an entity
    if (Array.isArray(spec.metrics) && spec.metrics.length > 0) {
      const firstMetric = spec.metrics[0];
      if (firstMetric.startsWith('customer_')) spec.entity = 'customer';
      else if (firstMetric.startsWith('vendor_') || firstMetric.startsWith('supplier_')) spec.entity = 'vendor';
      else if (firstMetric.startsWith('stock_')) spec.entity = 'item';
      else if (firstMetric.startsWith('employee_')) spec.entity = 'employee';
      else if (firstMetric.startsWith('sales_order')) spec.entity = 'sales_order';
      else if (firstMetric.startsWith('sales_invoice') || firstMetric.startsWith('sales_')) spec.entity = 'sales_invoice';
      else if (firstMetric.startsWith('purchase_')) spec.entity = 'purchase_order';
    }
  }

  // 2. Validate Metrics
  if (Array.isArray(spec.metrics)) {
    for (const m of spec.metrics) {
      if (m === 'count') continue; // Standard count
      if (!metrics[m]) {
        return {
          valid: false,
          reason: 'unknown_metric',
          message: `The metric "${m}" is not currently supported in Nexora ERP.`
        };
      }
    }
  }

  // 3. Ensure sensible limit
  const isFilteredRequest = Boolean(spec.amountOp || spec.minAmount !== undefined || spec.maxAmount !== undefined);
  if (isFilteredRequest && !spec.userSpecifiedLimit) {
    spec.limit = 500;
  } else if (spec.limit) {
    spec.limit = Math.min(Math.max(parseInt(spec.limit, 10) || 10, 1), 50);
  } else {
    spec.limit = 10;
  }

  // 4. Default task if missing
  if (!spec.task) {
    if (spec.metrics && spec.metrics.includes('customer_receivable_aging')) spec.task = 'aging';
    else if (spec.metrics && spec.metrics.includes('general_ledger')) spec.task = 'ledger';
    else if (spec.limit && spec.sort) spec.task = 'report';
    else spec.task = 'aggregate';
  }

  return {
    valid: true,
    spec
  };
}

module.exports = {
  validateSpec
};
