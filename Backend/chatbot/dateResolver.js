/**
 * Date Resolver Re-exporter (Backwards Compatibility Layer)
 * 
 * Re-exports from chatbot/nlu-core/dateResolver parameterised by energy-fitness pack config.
 */

const coreDateResolver = require('./nlu-core/dateResolver');
const config = require('./domain-packs/energy-fitness/config');

const fyStartMonth = config.fiscalYear?.startMonth || 4;
const defaultDateConvention = coreDateResolver.resolveDateConvention(config);

function withPackDefaults(options) {
  if (options && typeof options === 'object') {
    return {
      fyStartMonth,
      dateConvention: defaultDateConvention,
      ...options
    };
  }
  return { fyStartMonth, dateConvention: defaultDateConvention };
}

function getCurrentFinancialYear(refDate = new Date()) {
  return coreDateResolver.getCurrentFinancialYear(refDate, fyStartMonth);
}

function resolveDates(rawText = '', extractedFromDate = null, extractedToDate = null, refDate = new Date(), defaultScope = 'month', options = undefined) {
  return coreDateResolver.resolveDates(rawText, extractedFromDate, extractedToDate, refDate, defaultScope, fyStartMonth, withPackDefaults(options));
}

function parseSingleDateToken(token, refDate, currentFY, options = undefined) {
  return coreDateResolver.parseSingleDateToken(token, refDate, currentFY || getCurrentFinancialYear(refDate), withPackDefaults(options));
}

function parseExplicitDateRange(text, refDate, currentFY, options = undefined) {
  return coreDateResolver.parseExplicitDateRange(text, refDate, currentFY || getCurrentFinancialYear(refDate), withPackDefaults(options));
}

function extractAndRemoveDateRange(rawText, refDate = new Date(), options = undefined) {
  return coreDateResolver.extractAndRemoveDateRange(rawText, refDate, fyStartMonth, withPackDefaults(options));
}

module.exports = {
  getCurrentFinancialYear,
  formatDate: coreDateResolver.formatDate,
  formatDisplayDate: coreDateResolver.formatDisplayDate,
  resolveDates,
  parseSingleDateToken,
  parseExplicitDateRange,
  extractAndRemoveDateRange,
  extractSingleExplicitDate: coreDateResolver.extractSingleExplicitDate,
  resolveDateConvention: coreDateResolver.resolveDateConvention,
  expandTwoDigitYear: coreDateResolver.expandTwoDigitYear,
  MONTH_NAMES: coreDateResolver.MONTH_NAMES,
  isValidCalendarDate: coreDateResolver.isValidCalendarDate
};
