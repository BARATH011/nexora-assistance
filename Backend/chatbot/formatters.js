/**
 * Formatters Re-exporter (Backwards Compatibility Layer)
 * 
 * Re-exports from chatbot/nlu-core/formatters parameterised by energy-fitness pack config.
 */

const coreFormatters = require('./nlu-core/formatters');
const config = require('./domain-packs/energy-fitness/config');

function formatCurrency(amount, includeSymbol = true) {
  return coreFormatters.formatCurrency(amount, includeSymbol, {
    symbol: config.currency?.symbol,
    locale: config.locale
  });
}

module.exports = {
  formatCurrency,
  formatDateDisplay: coreFormatters.formatDateDisplay,
  formatHeader: coreFormatters.formatHeader,
  formatEmployeeTag: coreFormatters.formatEmployeeTag
};
