/**
 * Sample Retail Domain Pack Configuration
 * 
 * Configured for standard US Retail ERP:
 * - Western digit grouping (e.g. 1,234,567.89, thousands / millions)
 * - Currency symbol: $ (USD)
 * - Fiscal year starting 1 January (Calendar year: Jan 1 to Dec 31)
 * - Date display format: MM/DD/YYYY (stated explicitly)
 * - Enforces zero external database dependencies.
 */

module.exports = {
  id: '_sample-retail',
  name: 'Sample Retail Store ERP',
  locale: 'en-US',
  currency: {
    symbol: '$',
    code: 'USD',
    locale: 'en-US',
    format: 'standard', // Western 3-digit groupings
    units: {
      k: 1e3,
      thousand: 1e3,
      thousands: 1e3,
      m: 1e6,
      million: 1e6,
      millions: 1e6
    },
    cleanRegex: /[$]|(?:usd)\s*/gi
  },
  fiscalYear: {
    startMonth: 1, // January 1 (1-indexed: 1 = Jan, 4 = Apr)
    format: 'YYYY'
  },
  dateFormat: {
    display: 'MM/DD/YYYY', // MM/DD/YYYY stated explicitly
    sql: 'YYYY-MM-DD'
  },
  timezone: 'America/New_York',
  entities: {
    codePatterns: [
      { type: 'product', regex: /^(?:SKU|PROD)-[0-9]{3,5}$/i },
      { type: 'store', regex: /^STR-[0-9]{3,4}$/i },
      { type: 'customer', regex: /^CUST-[0-9]{4,5}$/i }
    ],
    entityKeywords: [
      'products', 'product', 'items', 'item', 'merchandise', 'skus', 'sku',
      'stores', 'store', 'shops', 'shop', 'locations', 'outlets',
      'customers', 'customer', 'shoppers', 'shopper', 'clients', 'client',
      'orders', 'order', 'sales'
    ]
  },
  typoDictionary: {
    'produc': 'product',
    'produt': 'product',
    'prodct': 'product',
    'produtcs': 'products',
    'produts': 'products',
    'salss': 'sales',
    'shope': 'store',
    'stor': 'store',
    'balanc': 'balance',
    'balnce': 'balance',
    'pnding': 'pending',
    'pendin': 'pending',
    'stoc': 'stock',
    'invetory': 'inventory',
    'ordr': 'order',
    'custmr': 'customer',
    'custmer': 'customer'
  },
  messages: {
    gentleReply: 'Please ask a retail question, such as "stock of product SKU-1001", "customer balance CUST-5001", "top products by sales", or "pending orders".'
  },
  headers: {
    product_code: 'SKU',
    product_name: 'Product Name',
    store_code: 'Store Code',
    store_name: 'Store Location',
    customer_code: 'Customer ID',
    customer_name: 'Customer Name',
    units_sold: 'Units Sold',
    total_sales: 'Total Revenue',
    stock_qty: 'In Stock',
    unit_price: 'Price',
    balance: 'Account Balance',
    order_id: 'Order #',
    order_date: 'Order Date',
    order_total: 'Total',
    order_status: 'Fulfillment Status'
  }
};
