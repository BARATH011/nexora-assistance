/**
 * Stock of Product Handler - Sample Retail Pack
 * 
 * Retrieves inventory availability and unit pricing for a retail product.
 */

const { formatCurrency } = require('../../../nlu-core/formatters');
const fakeAdapter = require('../adapter/fakeAdapter');
const config = require('../config');

async function handle(params = {}) {
  const { productRef, store } = params;
  const product = fakeAdapter.findProduct(productRef);

  if (!product) {
    return {
      reply: `I couldn't find any product matching "${productRef}". Available sample products are: **SKU-1001** (Whole Milk), **SKU-1002** (Sourdough Bread), **SKU-1003** (Espresso), **SKU-1004** (Cold Brew), and **SKU-1005** (Green Tea).`,
      intent: 'GET_PRODUCT_STOCK',
      category: 'RETAIL_QUERY',
      data: null,
      table: null
    };
  }

  const storeInfo = fakeAdapter.findStore(product.storeCode);
  const storeName = storeInfo ? storeInfo.name : product.storeCode;
  const priceFormatted = formatCurrency(product.price, true, config.currency);

  const reply = `Inventory status for **${product.name}** (\`${product.code}\`):\n` +
    `• In Stock: **${product.stock} units**\n` +
    `• Unit Price: **${priceFormatted}**\n` +
    `• Store Location: **${storeName}** (\`${product.storeCode}\`)\n` +
    `• Category: **${product.category}**`;

  return {
    reply,
    intent: 'GET_PRODUCT_STOCK',
    category: 'RETAIL_QUERY',
    data: product,
    table: {
      columns: ['SKU', 'Product Name', 'In Stock', 'Price', 'Store Location'],
      rows: [
        {
          SKU: product.code,
          'Product Name': product.name,
          'In Stock': `${product.stock} units`,
          Price: priceFormatted,
          'Store Location': storeName
        }
      ]
    }
  };
}

module.exports = { handle };
