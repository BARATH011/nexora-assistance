/**
 * Handler for FALLBACK
 * Provides helpful guidance and example chips when an ERP question is not supported yet.
 */

const { getRecentOrSuggestedChips } = require('../../../recentEntities');

async function handleFallback(params, context) {
  const { pool, user } = context || {};
  let chips = [];
  if (pool && user?.id) {
    try {
      chips = await getRecentOrSuggestedChips(pool, user.id, 4);
    } catch (e) {}
  }
  if (!chips || chips.length === 0) {
    chips = [
      'Top 10 customers by outstanding',
      'Top 5 employees by sales this year',
      'Pending sales orders',
      'Available stock of an item'
    ];
  }

  const reply = `I can't fetch that yet, but I can help with:

• **Account Balances**: *"Account balance of a customer"* or *"Vendor balance"*
• **Customer Aging**: *"Customer aging report from June to October"*
• **Sales Enquiries & Quotations**: *"Total enquiries this year"* or *"Pending sales orders"*
• **Employee Sales & Targets**: *"Total sales of employee this month"* or *"My target for this financial year"*
• **Outstanding Ranking**: *"Top 10 customers by outstanding"*
• **Inventory & Stock**: *"Available stock of item"*`;

  const options = chips.map(c => ({ label: c, value: c }));

  return {
    reply,
    intent: 'FALLBACK',
    options
  };
}

module.exports = {
  handle: handleFallback
};
