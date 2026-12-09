/**
 * Retail Vocabulary Synonyms & Mapping
 */

module.exports = {
  entities: {
    product: ['item', 'merchandise', 'goods', 'sku', 'article', 'ware'],
    store: ['shop', 'branch', 'location', 'outlet', 'market', 'storefront'],
    customer: ['shopper', 'client', 'buyer', 'member', 'patron', 'purchaser'],
    order: ['purchase', 'checkout', 'transaction', 'invoice']
  },
  metrics: {
    stock: ['inventory', 'units', 'qty', 'quantity', 'on hand', 'available'],
    balance: ['credit', 'store credit', 'owing', 'due', 'tab', 'statement'],
    sales: ['revenue', 'turnover', 'earnings', 'volume', 'receipts'],
    pending: ['open', 'unfulfilled', 'outstanding', 'backordered', 'awaiting pickup']
  }
};
