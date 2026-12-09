/**
 * Central Synonym & Alias Registry for Nexora Chatbot Semantic Layer
 * 
 * Rules:
 * 1. Editable without touching parser code.
 * 2. Actions: list/display/fetch, count/how many, ranking (top/highest/largest with metric).
 * 3. Entity aliases: derived from semantic layer plus aliases (SO, PO, invoice, etc.).
 * 4. An alias resolves only if the semantic layer exposes that entity.
 */

const { getEntities } = require('./index');

const ACTION_SYNONYMS = {
  list: ['show', 'list', 'display', 'get', 'fetch', 'find', 'view', 'give me', 'see'],
  count: ['count', 'number of', 'how many', 'total number', 'count of', 'quantity of'],
  ranking: ['top', 'highest', 'largest', 'biggest', 'most'],
  details: ['details', 'profile', 'contact', 'info', 'who is', 'about']
};

const EXTRA_ENTITY_ALIASES = {
  customer: ['customer', 'client', 'debtor', 'buyer', 'party'],
  vendor: ['vendor', 'supplier', 'creditor', 'provider', 'seller'],
  item: ['item', 'product', 'material', 'part', 'sku', 'goods'],
  employee: ['employee', 'staff', 'salesperson', 'salesman', 'salesmen', 'sales person', 'rep'],
  sales_order: ['sales order', 'sales orders', 'so', 'orders', 'order'],
  purchase_order: ['purchase order', 'purchase orders', 'po'],
  sales_invoice: ['sales invoice', 'sales invoices', 'invoice', 'invoices', 'bill', 'bills', 'si']
};

/**
 * Resolve an entity alias string against the semantic layer
 * Returns canonical entity key if exposed in semantic layer, else null.
 */
function resolveEntityAlias(alias) {
  if (!alias || typeof alias !== 'string') return null;
  const lower = alias.toLowerCase().trim();

  const semanticEntities = getEntities ? getEntities() : {};

  for (const [canonical, aliases] of Object.entries(EXTRA_ENTITY_ALIASES)) {
    if (aliases.includes(lower)) {
      // Check if semantic layer exposes it (or virtual/document entity)
      if (semanticEntities[canonical] || ['sales_order', 'purchase_order', 'sales_invoice'].includes(canonical)) {
        return canonical;
      }
    }
  }

  // Also check synonyms registered in entities.json directly
  for (const [key, def] of Object.entries(semanticEntities)) {
    if (key.toLowerCase() === lower) return key;
    if (Array.isArray(def.synonyms) && def.synonyms.map(s => s.toLowerCase()).includes(lower)) {
      return key;
    }
  }

  return null;
}

/**
 * Classify if a term is an action keyword
 */
function getActionKind(term) {
  if (!term || typeof term !== 'string') return null;
  const lower = term.toLowerCase().trim();

  for (const [action, synonyms] of Object.entries(ACTION_SYNONYMS)) {
    if (synonyms.some(s => lower === s || lower.startsWith(s + ' '))) {
      return action;
    }
  }
  return null;
}

module.exports = {
  ACTION_SYNONYMS,
  EXTRA_ENTITY_ALIASES,
  resolveEntityAlias,
  getActionKind
};
