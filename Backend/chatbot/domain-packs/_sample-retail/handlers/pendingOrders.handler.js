/**
 * Pending Orders Handler - Sample Retail Pack
 * 
 * Lists open customer orders awaiting fulfillment, pickup, or dispatch.
 * Formats dates in MM/DD/YYYY format and amounts with $ symbol.
 */

const { formatCurrency, formatHeader } = require('../../../nlu-core/formatters');
const { extractRowLimit } = require('../../../nlu-core/amountParser');
const fakeAdapter = require('../adapter/fakeAdapter');
const config = require('../config');

// Helper to format ISO YYYY-MM-DD into MM/DD/YYYY
function formatMmDdYyyy(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${m}/${d}/${y}`;
  }
  return dateStr;
}

async function handle(params = {}) {
  const rawQuery = params.rawQuery || '';
  const limitInfo = extractRowLimit(rawQuery, config.entities.entityKeywords);
  const limit = params.limit || (limitInfo.specified ? limitInfo.limit : 10);

  const orders = fakeAdapter.getPendingOrders({ limit });

  if (!orders || orders.length === 0) {
    return {
      reply: 'There are currently no pending customer orders.',
      intent: 'GET_PENDING_ORDERS',
      category: 'RETAIL_QUERY',
      data: [],
      table: null
    };
  }

  const totalValue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalFormatted = formatCurrency(totalValue, true, config.currency);

  const rows = orders.map(o => ({
    [formatHeader('order_id', config.headers)]: o.orderId,
    [formatHeader('customer_name', config.headers)]: o.customerName,
    [formatHeader('store_name', config.headers)]: o.storeName,
    [formatHeader('order_date', config.headers)]: formatMmDdYyyy(o.orderDate),
    [formatHeader('order_total', config.headers)]: formatCurrency(o.totalAmount, true, config.currency),
    [formatHeader('order_status', config.headers)]: o.status
  }));

  const reply = `Found **${orders.length} open customer orders** with total outstanding value of **${totalFormatted}**:\n` +
    `• Earliest pending order: **${orders[0].orderId}** (${formatMmDdYyyy(orders[0].orderDate)}) for ${orders[0].customerName}\n` +
    `• Latest order: **${orders[orders.length - 1].orderId}** (${formatMmDdYyyy(orders[orders.length - 1].orderDate)})`;

  return {
    reply,
    intent: 'GET_PENDING_ORDERS',
    category: 'RETAIL_QUERY',
    data: orders,
    table: {
      columns: Object.keys(rows[0]),
      rows
    }
  };
}

module.exports = { handle, formatMmDdYyyy };
