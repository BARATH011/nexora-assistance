/**
 * Customer Balance Handler - Sample Retail Pack
 * 
 * Retrieves account balance or store credit for a retail customer.
 */

const { formatCurrency } = require('../../../nlu-core/formatters');
const fakeAdapter = require('../adapter/fakeAdapter');
const config = require('../config');

async function handle(params = {}) {
  const { customerRef } = params;
  const customer = fakeAdapter.findCustomer(customerRef);

  if (!customer) {
    return {
      reply: `I couldn't find any customer matching "${customerRef}". Available sample customers are: **CUST-5001** (Alice Walker), **CUST-5002** (Bob Martinez), **CUST-5003** (Charlie Chen), and **CUST-5004** (Diana Prince).`,
      intent: 'GET_CUSTOMER_BALANCE',
      category: 'RETAIL_QUERY',
      data: null,
      table: null
    };
  }

  const balanceFormatted = formatCurrency(customer.balance, true, config.currency);
  const statusNote = customer.balance > 0
    ? 'Store Credit Available'
    : customer.balance < 0
    ? 'Owing / Unpaid Balance'
    : 'Account Settled ($0.00)';

  const reply = `Account balance for **${customer.name}** (\`${customer.code}\`):\n` +
    `• Current Balance: **${balanceFormatted}** (${statusNote})\n` +
    `• Status: **${customer.status}**\n` +
    `• Contact: \`${customer.email}\` | \`${customer.phone}\``;

  return {
    reply,
    intent: 'GET_CUSTOMER_BALANCE',
    category: 'RETAIL_QUERY',
    data: customer,
    table: {
      columns: ['Customer ID', 'Customer Name', 'Account Balance', 'Status'],
      rows: [
        {
          'Customer ID': customer.code,
          'Customer Name': customer.name,
          'Account Balance': balanceFormatted,
          Status: customer.status
        }
      ]
    }
  };
}

module.exports = { handle };
