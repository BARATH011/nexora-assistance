/**
 * Top Products by Sales Handler - Sample Retail Pack
 * 
 * Ranks retail products by sales revenue or units sold.
 * Integrates limit parsing, amount filtering, and date scopes from NLU Core.
 */

const { formatCurrency, formatHeader } = require('../../../nlu-core/formatters');
const { extractRowLimit, extractAmountComparisons } = require('../../../nlu-core/amountParser');
const { resolveDates } = require('../../../nlu-core/dateResolver');
const fakeAdapter = require('../adapter/fakeAdapter');
const config = require('../config');

async function handle(params = {}) {
  const rawQuery = params.rawQuery || '';
  const limitInfo = extractRowLimit(rawQuery, config.entities.entityKeywords);
  const limit = params.limit || (limitInfo.specified ? limitInfo.limit : 5);

  const amountFilters = extractAmountComparisons(rawQuery, config.currency);
  let minSales = 0;
  if (amountFilters.length > 0) {
    const f = amountFilters[0];
    if (f.op === '>' || f.op === '>=') {
      minSales = f.value;
    }
  }

  // Resolve dates using calendar year starting month 1
  const dateInfo = resolveDates(rawQuery, null, null, new Date(), 'year', config.fiscalYear.startMonth);
  const periodLabel = dateInfo?.periodLabel ? ` (${dateInfo.periodLabel})` : '';

  const items = fakeAdapter.getTopProducts({ limit, minSales });

  if (!items || items.length === 0) {
    return {
      reply: `No products met the sales criteria${minSales > 0 ? ` (above ${formatCurrency(minSales, true, config.currency)})` : ''}.`,
      intent: 'GET_TOP_PRODUCTS',
      category: 'RETAIL_QUERY',
      data: [],
      table: null
    };
  }

  const rows = items.map(p => ({
    [formatHeader('product_code', config.headers)]: p.productCode,
    [formatHeader('product_name', config.headers)]: p.productName,
    [formatHeader('stock_qty', config.headers)]: `${p.stockQty} units`,
    [formatHeader('unit_price', config.headers)]: formatCurrency(p.unitPrice, true, config.currency),
    [formatHeader('units_sold', config.headers)]: `${p.unitsSold} units`,
    [formatHeader('total_sales', config.headers)]: formatCurrency(p.totalSales, true, config.currency)
  }));

  const topProduct = items[0];
  const reply = `Top **${items.length}** products by sales${periodLabel}:\n` +
    `• Leading Product: **${topProduct.productName}** with **${topProduct.unitsSold} units sold** (${formatCurrency(topProduct.totalSales, true, config.currency)})\n` +
    `• Total products listed: **${items.length}**`;

  return {
    reply,
    intent: 'GET_TOP_PRODUCTS',
    category: 'RETAIL_QUERY',
    data: items,
    table: {
      columns: Object.keys(rows[0]),
      rows
    }
  };
}

module.exports = { handle };
