/**
 * Fake In-Memory Data Adapter for Sample Retail Pack
 * 
 * Subclasses DataAdapter from NLU Core.
 * Completely standalone and in-memory: ZERO database or network connections.
 * Enforces read-only operations via assertReadOnly().
 */

const { DataAdapter } = require('../../../nlu-core/dataAdapter.interface');

// Made-up in-memory retail records
const PRODUCTS = [
  { code: 'SKU-1001', altCode: 'PROD-101', name: 'Organic Whole Milk 1gal', stock: 45, price: 4.99, storeCode: 'STR-001', category: 'Dairy' },
  { code: 'SKU-1002', altCode: 'PROD-102', name: 'Artisan Sourdough Bread', stock: 18, price: 6.50, storeCode: 'STR-001', category: 'Bakery' },
  { code: 'SKU-1003', altCode: 'PROD-103', name: 'Fair Trade Espresso 12oz', stock: 62, price: 14.99, storeCode: 'STR-002', category: 'Coffee' },
  { code: 'SKU-1004', altCode: 'PROD-104', name: 'Cold Brew Cans 4pk', stock: 120, price: 11.50, storeCode: 'STR-001', category: 'Beverages' },
  { code: 'SKU-1005', altCode: 'PROD-105', name: 'Organic Green Tea 20ct', stock: 85, price: 5.25, storeCode: 'STR-002', category: 'Tea' }
];

const CUSTOMERS = [
  { code: 'CUST-5001', name: 'Alice Walker', balance: 125.50, status: 'Store Credit', phone: '555-0101', email: 'alice@example.com' },
  { code: 'CUST-5002', name: 'Bob Martinez', balance: 0.00, status: 'Settled', phone: '555-0102', email: 'bob@example.com' },
  { code: 'CUST-5003', name: 'Charlie Chen', balance: -45.00, status: 'Owing', phone: '555-0103', email: 'charlie@example.com' },
  { code: 'CUST-5004', name: 'Diana Prince', balance: 520.00, status: 'Store Credit', phone: '555-0104', email: 'diana@example.com' }
];

const STORES = [
  { code: 'STR-001', name: 'Downtown Flagship', city: 'New York', state: 'NY', manager: 'Sarah Connor' },
  { code: 'STR-002', name: 'Uptown Market', city: 'New York', state: 'NY', manager: 'John Smith' }
];

const SALES_SUMMARY = [
  { productCode: 'SKU-1003', productName: 'Fair Trade Espresso 12oz', unitsSold: 840, totalSales: 12591.60, stockQty: 62, unitPrice: 14.99 },
  { productCode: 'SKU-1004', productName: 'Cold Brew Cans 4pk', unitsSold: 650, totalSales: 7475.00, stockQty: 120, unitPrice: 11.50 },
  { productCode: 'SKU-1001', productName: 'Organic Whole Milk 1gal', unitsSold: 520, totalSales: 2594.80, stockQty: 45, unitPrice: 4.99 },
  { productCode: 'SKU-1005', productName: 'Organic Green Tea 20ct', unitsSold: 410, totalSales: 2152.50, stockQty: 85, unitPrice: 5.25 },
  { productCode: 'SKU-1002', productName: 'Artisan Sourdough Bread', unitsSold: 310, totalSales: 2015.00, stockQty: 18, unitPrice: 6.50 }
];

const PENDING_ORDERS = [
  { orderId: 'ORD-901', customerCode: 'CUST-5001', customerName: 'Alice Walker', storeCode: 'STR-001', storeName: 'Downtown Flagship', orderDate: '2026-10-15', totalAmount: 84.50, status: 'Pending Pickup', items: '2x Organic Whole Milk, 1x Espresso' },
  { orderId: 'ORD-902', customerCode: 'CUST-5002', customerName: 'Bob Martinez', storeCode: 'STR-002', storeName: 'Uptown Market', orderDate: '2026-10-20', totalAmount: 210.00, status: 'Awaiting Fulfillment', items: '14x Fair Trade Espresso' },
  { orderId: 'ORD-903', customerCode: 'CUST-5003', customerName: 'Charlie Chen', storeCode: 'STR-001', storeName: 'Downtown Flagship', orderDate: '2026-10-22', totalAmount: 45.00, status: 'In Transit', items: '3x Cold Brew Cans 4pk' },
  { orderId: 'ORD-904', customerCode: 'CUST-5004', customerName: 'Diana Prince', storeCode: 'STR-002', storeName: 'Uptown Market', orderDate: '2026-10-23', totalAmount: 157.25, status: 'Ready for Dispatch', items: '25x Organic Green Tea' }
];

class FakeRetailAdapter extends DataAdapter {
  constructor() {
    super({ dialect: 'in-memory-retail' });
    this.products = PRODUCTS;
    this.customers = CUSTOMERS;
    this.stores = STORES;
    this.salesSummary = SALES_SUMMARY;
    this.pendingOrders = PENDING_ORDERS;
  }

  /**
   * Mock read-only query execution
   */
  async query(sqlText, params = {}) {
    this.assertReadOnly(sqlText);

    const cleanSql = (sqlText || '').toLowerCase();
    if (cleanSql.includes('from products') || cleanSql.includes('product')) {
      return { recordset: this.products, rowsAffected: [this.products.length] };
    }
    if (cleanSql.includes('from customers') || cleanSql.includes('customer')) {
      return { recordset: this.customers, rowsAffected: [this.customers.length] };
    }
    if (cleanSql.includes('from pending_orders') || cleanSql.includes('order')) {
      return { recordset: this.pendingOrders, rowsAffected: [this.pendingOrders.length] };
    }
    if (cleanSql.includes('from sales') || cleanSql.includes('top')) {
      return { recordset: this.salesSummary, rowsAffected: [this.salesSummary.length] };
    }

    return { recordset: [], rowsAffected: [0] };
  }

  /**
   * Mock stored procedure execution
   */
  async executeProcedure(spName, params = {}) {
    const sp = (spName || '').toLowerCase();
    if (sp.includes('product') || sp.includes('stock')) {
      return { recordset: this.products, recordsets: [this.products] };
    }
    if (sp.includes('customer') || sp.includes('balance')) {
      return { recordset: this.customers, recordsets: [this.customers] };
    }
    if (sp.includes('order')) {
      return { recordset: this.pendingOrders, recordsets: [this.pendingOrders] };
    }
    return { recordset: [], recordsets: [[]] };
  }

  // High-level query helpers
  findProduct(ref) {
    if (!ref) return null;
    const clean = ref.trim().toLowerCase();
    return this.products.find(p =>
      p.code.toLowerCase() === clean ||
      (p.altCode && p.altCode.toLowerCase() === clean) ||
      p.name.toLowerCase().includes(clean)
    ) || null;
  }

  findCustomer(ref) {
    if (!ref) return null;
    const clean = ref.trim().toLowerCase();
    return this.customers.find(c =>
      c.code.toLowerCase() === clean ||
      c.name.toLowerCase().includes(clean)
    ) || null;
  }

  findStore(ref) {
    if (!ref) return null;
    const clean = ref.trim().toLowerCase();
    return this.stores.find(s =>
      s.code.toLowerCase() === clean ||
      s.name.toLowerCase().includes(clean)
    ) || null;
  }

  getTopProducts({ limit = 5, minSales = 0 } = {}) {
    let filtered = [...this.salesSummary];
    if (minSales > 0) {
      filtered = filtered.filter(item => item.totalSales >= minSales);
    }
    filtered.sort((a, b) => b.totalSales - a.totalSales);
    return filtered.slice(0, limit);
  }

  getPendingOrders({ storeCode = null, limit = 10 } = {}) {
    let orders = [...this.pendingOrders];
    if (storeCode) {
      orders = orders.filter(o => o.storeCode.toLowerCase() === storeCode.toLowerCase());
    }
    return orders.slice(0, limit);
  }
}

module.exports = new FakeRetailAdapter();
