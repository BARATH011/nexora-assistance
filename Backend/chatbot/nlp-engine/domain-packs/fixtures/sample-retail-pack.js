/**
 * Sample Retail POS Domain Pack (Test Fixture)
 * 
 * Used for independent verification of:
 * 1. Multi-domain coexistence in DomainRegistry.
 * 2. Cross-domain vocabulary and schema isolation.
 * 3. Separation of model classes and intent schemas.
 */

const SAMPLE_RETAIL_PACK = {
  id: 'retail-pos',
  name: 'Retail Point-of-Sale Pack',
  version: '1.0.0',
  engineCompatibility: '^5.4.0',
  description: 'Retail POS inventory, pricing, and customer loyalty domain.',

  supportedLanguages: [
    'ENGLISH',
    'TAMIL_UNICODE',
    'TANGLISH'
  ],

  entityTypes: {
    barcode: {
      displayName: 'Barcode / SKU',
      codePrefixes: ['SKU', 'BAR'],
      codeRegex: '\\b(SKU-\\d{5,8}|BAR-\\d{5,8})\\b',
      keywords: {
        en: ['barcode', 'sku', 'product code', 'item code'],
        ta: ['பார்கோடு']
      },
      isMasterEntity: true
    },
    loyalty_member: {
      displayName: 'Loyalty Club Member',
      codePrefixes: ['LOY', 'MEM'],
      codeRegex: '\\b(LOY-\\d{4,8})\\b',
      keywords: {
        en: ['member', 'loyalty card', 'club member', 'rewards card'],
        ta: ['உறுப்பினர்']
      },
      isMasterEntity: true
    },
    cashier: {
      displayName: 'Cashier Staff',
      codePrefixes: ['CASH'],
      codeRegex: '\\b(CASH-\\d{3,6})\\b',
      keywords: {
        en: ['cashier', 'counter staff', 'register operator'],
        ta: ['காசாளர்']
      },
      isMasterEntity: true
    },
    store: {
      displayName: 'Retail Store Location',
      codePrefixes: ['STR'],
      codeRegex: '\\b(STR-\\d{1,6})\\b',
      keywords: {
        en: ['store', 'outlet', 'shop', 'retail branch'],
        ta: ['கடை']
      },
      isMasterEntity: true
    },
    customer_order: {
      displayName: 'Retail Customer Order',
      codePrefixes: ['ORD'],
      codeRegex: '\\b(ORD-\\d{5,8})\\b',
      keywords: {
        en: ['order', 'receipt', 'pickup order', 'sales slip'],
        ta: ['ஆர்டர்']
      },
      isMasterEntity: true
    },
    product_category: {
      displayName: 'Retail Product Category',
      codePrefixes: ['CAT'],
      codeRegex: '\\b(CAT-[A-Z0-9]+)\\b',
      keywords: {
        en: ['category', 'aisle', 'department', 'section'],
        ta: ['பிரிவு']
      },
      isMasterEntity: false
    }
  },

  intents: {
    CHECK_PRICE: {
      displayName: 'Check Item Price',
      action: 'GET_PRICE',
      metric: 'UNIT_PRICE',
      scope: 'BARCODE',
      isSupported: true,
      mandatorySlots: ['barcode'],
      optionalSlots: ['store'],
      allowedEntityTypes: ['BARCODE', 'STORE'],
      clarificationBehavior: {
        barcode: {
          promptCode: 'MISSING_BARCODE',
          promptText: {
            en: 'Please scan or state the item barcode or SKU to check price.'
          }
        }
      },
      handlerRef: 'sp_CheckRetailPrice'
    },
    GET_CUSTOMER_LOYALTY: {
      displayName: 'Get Loyalty Points Balance',
      action: 'GET_POINTS',
      metric: 'REWARD_POINTS',
      scope: 'LOYALTY_MEMBER',
      isSupported: true,
      mandatorySlots: ['loyalty_member'],
      optionalSlots: [],
      allowedEntityTypes: ['LOYALTY_MEMBER'],
      clarificationBehavior: {
        loyalty_member: {
          promptCode: 'MISSING_MEMBER_ID',
          promptText: {
            en: 'Please state the loyalty card or member ID.'
          }
        }
      },
      handlerRef: 'sp_GetLoyaltyPoints'
    },
    CHECK_INVENTORY: {
      displayName: 'Check Retail Store Inventory',
      action: 'CHECK_STOCK',
      metric: 'ON_SHELF_QTY',
      scope: 'BARCODE',
      isSupported: true,
      mandatorySlots: ['barcode'],
      optionalSlots: ['store'],
      allowedEntityTypes: ['BARCODE', 'STORE'],
      clarificationBehavior: {
        barcode: {
          promptCode: 'MISSING_BARCODE',
          promptText: {
            en: 'Please state the item barcode or SKU to check shelf availability.'
          }
        }
      },
      handlerRef: 'sp_CheckRetailInventory'
    },
    GET_STORE_SALES: {
      displayName: 'Get Store Register Sales',
      action: 'GET_RETAIL_SALES',
      metric: 'TOTAL_REGISTER_SALES',
      scope: 'STORE',
      isSupported: true,
      mandatorySlots: ['store'],
      optionalSlots: ['dateRange'],
      allowedEntityTypes: ['STORE'],
      clarificationBehavior: {
        store: {
          promptCode: 'MISSING_STORE',
          promptText: {
            en: 'Please specify the store or outlet identifier to view sales.'
          }
        }
      },
      handlerRef: 'sp_GetStoreSales'
    },
    GET_CUSTOMER_ORDER: {
      displayName: 'Get Customer Order Status',
      action: 'GET_ORDER_STATUS',
      metric: 'ORDER_DETAILS',
      scope: 'CUSTOMER_ORDER',
      isSupported: true,
      mandatorySlots: ['customer_order'],
      optionalSlots: [],
      allowedEntityTypes: ['CUSTOMER_ORDER'],
      clarificationBehavior: {
        customer_order: {
          promptCode: 'MISSING_ORDER_ID',
          promptText: {
            en: 'Please provide the customer order or receipt number.'
          }
        }
      },
      handlerRef: 'sp_GetRetailOrder'
    },
    OUT_OF_SCOPE: {
      displayName: 'Retail Out of Scope',
      action: 'UNKNOWN',
      metric: 'NONE',
      scope: 'OUT_OF_SCOPE',
      isSupported: false,
      mandatorySlots: [],
      optionalSlots: [],
      allowedEntityTypes: []
    }
  },

  actionScopeMatrix: {
    GET_PRICE: {
      BARCODE: {
        isSupported: true,
        handlerRef: 'sp_CheckRetailPrice'
      }
    },
    GET_POINTS: {
      LOYALTY_MEMBER: {
        isSupported: true,
        handlerRef: 'sp_GetLoyaltyPoints'
      }
    },
    CHECK_STOCK: {
      BARCODE: {
        isSupported: true,
        handlerRef: 'sp_CheckRetailInventory'
      }
    },
    GET_RETAIL_SALES: {
      STORE: {
        isSupported: true,
        handlerRef: 'sp_GetStoreSales'
      }
    },
    GET_ORDER_STATUS: {
      CUSTOMER_ORDER: {
        isSupported: true,
        handlerRef: 'sp_GetRetailOrder'
      }
    }
  },

  genericGuardWords: {
    en: ['barcode', 'member', 'cashier', 'store', 'counter', 'register', 'aisle', 'shelf', 'order', 'receipt']
  },

  modelArtifact: {
    path: 'models/retail-intent-model.json',
    classes: ['CHECK_PRICE', 'GET_CUSTOMER_LOYALTY', 'CHECK_INVENTORY', 'GET_STORE_SALES', 'GET_CUSTOMER_ORDER', 'OUT_OF_SCOPE']
  }
};

module.exports = {
  SAMPLE_RETAIL_PACK
};
