/**
 * Sample Retail Domain Pack - Task Registry
 * 
 * Defines the 4 required tasks:
 * 1. stock_of_product
 * 2. customer_balance
 * 3. top_products_by_sales
 * 4. pending_orders
 */

module.exports = {
  stock_of_product: {
    id: 'GET_PRODUCT_STOCK',
    description: 'Check stock levels and inventory availability for a retail product or SKU',
    handlerId: 'stockOfProduct',
    requiredSlots: ['productRef'],
    optionalSlots: ['store'],
    protectedPhrases: [
      'stock of product',
      'product stock',
      'inventory level',
      'available stock of product',
      'stock of item'
    ],
    patterns: [
      /\b(?:stock|inventory|qty|quantity)\s+(?:of|for)?\s*(?:product\s+|item\s+|sku\s+)?([A-Za-z0-9-_ ]+)/i,
      /\bhow\s+much\s+(?:stock|inventory)\s+(?:of\s+|do\s+we\s+have\s+of\s+)?([A-Za-z0-9-_ ]+)/i,
      /\b([A-Za-z0-9-_ ]+)\s+(?:stock|inventory|qty)\b/i,
      /^(?:SKU|PROD)-[0-9]{3,5}$/i
    ],
    examplePhrases: [
      'stock of product SKU-1001',
      'how much stock of Artisan Sourdough Bread',
      'check inventory for Fair Trade Espresso',
      'SKU-1004 stock level',
      'quantity of Organic Whole Milk',
      'PROD-101 stock',
      'available inventory SKU-1003',
      'stock of Cold Brew Cans',
      'how many units of SKU-1005 do we have',
      'inventory for SKU-1002'
    ]
  },

  customer_balance: {
    id: 'GET_CUSTOMER_BALANCE',
    description: 'Check account balance or store credit for a retail customer',
    handlerId: 'customerBalance',
    requiredSlots: ['customerRef'],
    optionalSlots: [],
    protectedPhrases: [
      'customer balance',
      'account balance',
      'shopper balance',
      'balance of customer',
      'how much does customer owe'
    ],
    patterns: [
      /\bbalance\s+(?:of|for)?\s*(?:customer\s+|shopper\s+|client\s+)?([A-Za-z0-9-_ ]+)/i,
      /\bhow\s+much\s+does\s+([A-Za-z0-9-_ ]+)\s+owe\b/i,
      /\bhow\s+much\s+(?:credit|store\s+credit)\s+does\s+([A-Za-z0-9-_ ]+)\s+have\b/i,
      /\b([A-Za-z0-9-_ ]+)\s+balance\b/i,
      /^CUST-[0-9]{4,5}$/i
    ],
    examplePhrases: [
      'balance of customer CUST-5001',
      'how much does Alice Walker owe',
      'CUST-5003 balance',
      'customer balance for Bob Martinez',
      'what is the balance of CUST-5004',
      'account balance for Charlie Chen',
      'shopper balance CUST-5001',
      'how much credit does Diana Prince have',
      'balance of CUST-5002',
      'CUST-5001 balance'
    ]
  },

  top_products_by_sales: {
    id: 'GET_TOP_PRODUCTS',
    description: 'List top performing products ranked by revenue or units sold',
    handlerId: 'topProductsBySales',
    requiredSlots: [],
    optionalSlots: ['limit', 'period', 'minAmount'],
    protectedPhrases: [
      'top products by sales',
      'best selling products',
      'highest sales products',
      'top selling items',
      'top products by revenue'
    ],
    patterns: [
      /\b(?:top|best\s*selling|highest\s*sales|leading)\s+(?:(\d+|one|two|three|four|five|ten)\s+)?(?:products|items|skus|goods)(?:\s+by\s+(?:sales|revenue))?\b/i,
      /\btop\s+(?:products|items|skus)\s+by\s+(?:sales|revenue)\b/i,
      /\bmost\s+popular\s+products\b/i,
      /\bbest\s+sellers\b/i
    ],
    examplePhrases: [
      'top products by sales',
      'top 5 products by sales',
      'best selling products this year',
      'top 3 items by sales this month',
      'highest sales products',
      'best selling merchandise',
      'top products with sales above $5000',
      'top 10 products by revenue',
      'leading products by sales in 2026',
      'best sellers in October'
    ]
  },

  pending_orders: {
    id: 'GET_PENDING_ORDERS',
    description: 'List active orders awaiting pickup, fulfillment, or dispatch',
    handlerId: 'pendingOrders',
    requiredSlots: [],
    optionalSlots: ['store', 'status', 'limit'],
    protectedPhrases: [
      'pending orders',
      'open orders',
      'unfulfilled orders',
      'orders pending pickup',
      'active retail orders'
    ],
    patterns: [
      /\b(?:pending|open|unfulfilled|outstanding|active)\s+orders\b/i,
      /\borders\s+(?:pending\s+pickup|awaiting\s+fulfillment|in\s+transit)\b/i,
      /\bhow\s+many\s+pending\s+orders\b/i,
      /\blist\s+open\s+orders\b/i
    ],
    examplePhrases: [
      'pending orders',
      'open store orders',
      'unfulfilled orders in STR-001',
      'list pending orders',
      'show all open orders',
      'orders pending pickup',
      'pending orders for Downtown Flagship',
      'open orders awaiting fulfillment',
      'how many pending orders are there',
      'pending customer orders'
    ]
  }
};
