/**
 * Reusable Formatting Utilities for NLU Core
 * 
 * Parameterised by domain pack locale, currency symbol, and digit grouping.
 */

const DEFAULT_CURRENCY = {
  symbol: '₹',
  code: 'INR',
  locale: 'en-IN',
  format: 'lakhs_crores'
};

/**
 * Format a number as currency.
 * Supports Indian numbering system (Lakhs / Crores: 2,53,49,970.05) or standard western groupings.
 * 
 * @param {number|string} amount
 * @param {boolean} includeSymbol - Whether to prefix with currency symbol (default: true)
 * @param {object} config - Domain pack currency configuration
 * @returns {string}
 */
function formatCurrency(amount, includeSymbol = true, config = {}) {
  const num = parseFloat(amount);
  const symbol = config.symbol !== undefined ? config.symbol : DEFAULT_CURRENCY.symbol;
  const locale = config.locale || DEFAULT_CURRENCY.locale;
  const prefix = includeSymbol ? (symbol ? `${symbol} ` : '') : '';

  if (isNaN(num)) {
    return includeSymbol ? `${symbol} 0.00` : '0.00';
  }

  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const formatted = absNum.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  return isNegative ? `-${prefix}${formatted}` : `${prefix}${formatted}`;
}

/**
 * Format a date string (YYYY-MM-DD) into DD-MMM-YYYY display format
 */
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateDisplay(dateStr) {
  if (!dateStr) return '';
  if (dateStr instanceof Date) {
    const y = dateStr.getFullYear();
    const m = dateStr.getMonth();
    const d = String(dateStr.getDate()).padStart(2, '0');
    return `${d}-${MONTH_ABBR[m]}-${y}`;
  }
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const y = parts[0];
    const m = parseInt(parts[1], 10) - 1;
    const d = parts[2];
    if (m >= 0 && m < 12) {
      return `${d}-${MONTH_ABBR[m]}-${y}`;
    }
  }
  return dateStr;
}

/**
 * Human-readable table column header mapping
 */
const DEFAULT_HEADERS = {
  customer_code: 'Customer Code',
  customer_name: 'Customer Name',
  employee_name: 'Employee',
  sales_employee: 'Sales Employee',
  total_invoiced: 'Total Invoiced',
  total_sales: 'Total Sales',
  invoice_count: 'Invoices',
  order_count: 'Orders',
  balance: 'Balance',
  closing_balance: 'Closing Balance',
  current_balance: 'Current Balance',
  available_qty: 'Available Qty',
  stock_available: 'Available Stock',
  warehouse_name: 'Warehouse',
  order_no: 'Order No',
  order_date: 'Order Date',
  delivery_date: 'Due Date',
  order_total: 'Order Total',
  remaining_value: 'Remaining Value',
  delivery_status: 'Status',
  aging_bucket: 'Aging Bucket',
  due_date: 'Due Date',
  invoice_no: 'Invoice No',
  invoice_date: 'Invoice Date',
  total_amount: 'Total Amount',
  pending_amount: 'Pending Amount',
  days_overdue: 'Days Overdue'
};

function formatHeader(key, customHeaders = {}) {
  const map = { ...DEFAULT_HEADERS, ...customHeaders };
  return map[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Resolves bracket tag for an employee:
 * When code is a shared branch tag or when branch name is available,
 * show the branch name in brackets instead of the shared branch code.
 */
function formatEmployeeTag(emp, explicitCode = null) {
  if (!emp && !explicitCode) return '';
  const code = (explicitCode || emp?.code || emp?.emp_no || emp?.emp_code || '').trim();
  const branchName = (emp?.branch_name || '').trim();

  const isSharedBranchTag = !code ||
    /^(CHE|CBE|TCY|MDR|HO|ASN|EMP-[A-Z]+)/i.test(code) ||
    /\b(COM|SHR|SERVICE)\b/i.test(code);

  if (isSharedBranchTag && branchName) {
    return branchName;
  }
  return code || branchName || '';
}

module.exports = {
  formatCurrency,
  formatDateDisplay,
  formatHeader,
  formatEmployeeTag
};
