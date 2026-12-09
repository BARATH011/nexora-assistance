/**
 * Sample Retail Domain Pack - Entity Specifications
 * 
 * Defines product, store, and customer entities for the retail domain.
 */

module.exports = {
  types: {
    product: {
      name: 'Product / SKU',
      codeRegex: /^(?:SKU|PROD)-[0-9]{3,5}$/i,
      aliases: ['item', 'merchandise', 'goods', 'sku', 'article'],
      pronouns: ['it', 'its'],
      lookup: {
        table: 'products',
        codeColumn: 'code',
        nameColumn: 'name',
        searchFields: ['code', 'altCode', 'name', 'category']
      }
    },
    store: {
      name: 'Store Location',
      codeRegex: /^STR-[0-9]{3,4}$/i,
      aliases: ['shop', 'branch', 'location', 'outlet', 'market'],
      pronouns: ['it', 'its'],
      lookup: {
        table: 'stores',
        codeColumn: 'code',
        nameColumn: 'name',
        searchFields: ['code', 'name', 'city']
      }
    },
    customer: {
      name: 'Retail Customer',
      codeRegex: /^CUST-[0-9]{4,5}$/i,
      aliases: ['shopper', 'client', 'buyer', 'member', 'patron'],
      pronouns: ['they', 'them', 'he', 'him', 'she', 'her'],
      lookup: {
        table: 'customers',
        codeColumn: 'code',
        nameColumn: 'name',
        searchFields: ['code', 'name', 'email', 'phone']
      }
    }
  }
};
