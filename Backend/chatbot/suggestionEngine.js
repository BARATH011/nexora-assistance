/**
 * Contextual Suggestion Engine
 * Phase 6: Generates contextual follow-up questions based on the entity
 * and metric just shown, using real entity details.
 */

/**
 * Generate contextual follow-up chips for a resolved entity
 * @param {object} entity - { type, code, name }
 * @param {string|string[]} [metrics] - The metric(s) that were just executed
 * @returns {string[]} Array of 3 complete natural language follow-up questions
 */
function generateContextualSuggestions(entity, metrics) {
  if (!entity || !entity.type) return [];
  const type = String(entity.type).toLowerCase();
  const name = (entity.name || entity.code || '').trim();
  const metric = Array.isArray(metrics) ? metrics[0] : (metrics || '');

  switch (type) {
    case 'item': {
      if (metric === 'stock_available' || metric.includes('stock')) {
        return [
          `Stock by warehouse for ${name}`,
          `Stock movement last 30 days for ${name}`,
          `Pending sales orders for ${name}`
        ];
      }
      return [
        `Available stock of ${name}`,
        `Stock by warehouse for ${name}`,
        `Pending sales orders for ${name}`
      ];
    }

    case 'customer': {
      if (metric === 'customer_account_balance' || metric.includes('balance')) {
        return [
          `Customer aging report for ${name}`,
          `Ledger statement for ${name} this month`,
          `Pending sales orders for ${name}`
        ];
      }
      if (metric === 'customer_receivable_aging' || metric.includes('aging')) {
        return [
          `Account balance of ${name}`,
          `Recent transactions of ${name}`,
          `Total enquiries for ${name} this year`
        ];
      }
      return [
        `Account balance of ${name}`,
        `Customer aging report for ${name}`,
        `Pending sales orders for ${name}`
      ];
    }

    case 'vendor':
    case 'supplier': {
      if (metric === 'vendor_account_balance' || metric.includes('balance')) {
        return [
          `Supplier payable aging for ${name}`,
          `Purchase orders for ${name} this year`,
          `Ledger statement for ${name}`
        ];
      }
      return [
        `Account balance of ${name}`,
        `Supplier payable aging for ${name}`,
        `Pending purchase orders for ${name}`
      ];
    }

    case 'employee': {
      return [
        `Total sales of ${name} this financial year`,
        `Employee details for ${name}`,
        `Top 10 employees by sales this month`
      ];
    }

    default:
      return [];
  }
}

module.exports = {
  generateContextualSuggestions
};
