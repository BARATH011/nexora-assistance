# Nexora Chatbot Domain Pack Creation Guide

> **Target Audience**: Developers, ERP integration engineers, and technical consultants.  
> **Goal**: Create, configure, test, and ship a fully functional domain pack for any ERP or business domain in **approximately one working day** (8–10 hours).  
> **Architecture**: Reusable domain-agnostic NLU Core (`chatbot/nlu-core/`) + domain-specific metadata & execution pack (`chatbot/domain-packs/<pack-name>/`).

---

## Table of Contents
1. [Architecture Overview](#1-architecture-overview)
2. [Target Directory Layout](#2-target-directory-layout)
3. [The Domain Pack Contract](#3-the-domain-pack-contract)
4. [Step-by-Step 1-Day Implementation Checklist](#4-step-by-step-1-day-implementation-checklist)
5. [Configuring Currency, Locale & Fiscal Year](#5-configuring-currency-locale--fiscal-year)
6. [Defining Entities, Code Patterns & Pronouns](#6-defining-entities-code-patterns--pronouns)
7. [Task Registry, Example Phrases & Synonyms](#7-task-registry-example-phrases--synonyms)
8. [Implementing the Read-Only Data Adapter](#8-implementing-the-read-only-data-adapter)
9. [Writing Execution Handlers](#9-writing-execution-handlers)
10. [Messages, Guardrails & Unsupported Rules](#10-messages-guardrails--unsupported-rules)
11. [Creating the Golden Verification Test Suite](#11-creating-the-golden-verification-test-suite)

---

## 1. Architecture Overview

Nexora Chatbot decouples natural language understanding into two distinct layers:
1. **NLU Core (`chatbot/nlu-core/`)**:
   - Generic understanding logic: tokenisation, punctuation stripping, case folding, typo correction via Levenshtein distance, number/amount parsing, operator comparisons, relative date resolution, markdown table formatting, and conversation memory.
   - **Zero domain hardcoding**: The core does not assume Indian Rupees, April fiscal years, or specific ERP entity codes. All behavior is parameterised by the active pack.
2. **Domain Pack (`chatbot/domain-packs/<pack-name>/`)**:
   - Contains all domain-specific knowledge: currency symbol, digit groupings, fiscal year start month, accepted date formats, entity code regexes, task/intent schemas, SQL queries or stored procedure calls, canned greetings, and out-of-scope guardrails.

---

## 2. Target Directory Layout

Every domain pack lives in its own subdirectory under `chatbot/domain-packs/`:

```
chatbot/domain-packs/<pack-name>/
├── config.js                     # Locale, currency, fiscal year, date formats, typo dictionary
├── index.js                      # Pack entry point exporting the Domain Pack Contract
├── adapter/
│   └── <name>Adapter.js          # Subclass of DataAdapter (MSSQL, Postgres, REST, In-Memory)
├── entities/
│   └── index.js                  # Entity specifications (code patterns, aliases, pronouns)
├── tasks/
│   └── index.js                  # Task schemas, required/optional slots, regexes, examples
├── handlers/                     # Execution handlers querying adapter & formatting replies
│   ├── taskOne.handler.js
│   ├── taskTwo.handler.js
│   └── ...
├── semantic/
│   └── synonyms.js               # Domain synonyms and vocabulary maps
└── messages/
    ├── greetings.json            # Greeting templates & suggestion chips
    ├── help.json                 # Capability list & sample questions
    ├── outOfScope.json           # Domain boundary messages
    └── unsupported.json          # Intercepted unsupported rules with friendly alternatives
```

---

## 3. The Domain Pack Contract

Every domain pack entry point (`index.js`) MUST export a clean manifest satisfying this contract:

```javascript
module.exports = {
  // 1. Pack Metadata
  id: string,                             // e.g. "energy-fitness" or "_sample-retail"
  name: string,                           // e.g. "Energy Fitness ERP"

  // 2. Configuration Object
  config: {
    locale: string,                       // e.g. "en-IN" or "en-US"
    currency: {
      symbol: string,                     // e.g. "₹" or "$"
      code: string,                       // e.g. "INR" or "USD"
      format: "standard" | "lakhs_crores",// Western standard or South Asian groupings
      units: Record<string, number>,      // { "k": 1e3, "m": 1e6 } or { "lakh": 1e5, "crore": 1e7 }
      cleanRegex: RegExp                  // Strips currency tokens before numeric parse
    },
    fiscalYear: {
      startMonth: number                  // 1-12 (e.g. 1 for January, 4 for April, 7 for July)
    },
    dateFormat: {
      display: string,                    // e.g. "DD-MMM-YYYY" or "MM/DD/YYYY"
      sql: string                         // e.g. "YYYY-MM-DD"
    },
    timezone: string,                     // e.g. "Asia/Kolkata" or "America/New_York"
    entities: {
      codePatterns: Array<{ type: string, regex: RegExp }>,
      entityKeywords: string[]
    },
    typoDictionary: Record<string, string>,
    messages: {
      gentleReply: string
    },
    headers: Record<string, string>       // Humanised table header dictionary
  },

  // 3. Entity Specification
  entities: {
    types: Record<string, EntityDefinition>
  },

  // 4. Task / Intent Registry
  tasks: Record<string, TaskDefinition>,

  // 5. Execution Handlers Map
  handlers: Record<string, Function>,

  // 6. Messages & Guardrails
  messages: {
    greetings: object,
    help: object,
    outOfScope: object,
    unsupported: Array<{ pattern: string, reply: string, alternatives: string[] }>
  },

  // 7. Read-Only Data Adapter Instance
  dataAdapter: DataAdapter,
  adapter: DataAdapter,

  // 8. Protected Phrase Matcher
  isProtectedExistingPhrase: (cleanMessage: string) => boolean
};
```

---

## 4. Step-by-Step 1-Day Implementation Checklist

| Time Block | Focus Area | Deliverables | Verification |
| :--- | :--- | :--- | :--- |
| **09:00 - 10:30** | **Config & Adapter** | Create `config.js` and `adapter/` subclassing `DataAdapter`. | Run read-only security test; assert mutation rejection. |
| **10:30 - 12:00** | **Entities & Code Patterns** | Define `entities/index.js` with regexes, aliases, and pronouns. | Test bare code detection in `nluCore.normalizer`. |
| **12:00 - 13:00** | **Semantic & Synonyms** | Define `semantic/synonyms.js` and add typo corrections to `config.js`. | Test typo normalization and entity synonym lookups. |
| **14:00 - 15:30** | **Task Registry** | Define `tasks/index.js` with required/optional slots and 10+ example phrases. | Test regex pattern matching against test queries. |
| **15:30 - 17:00** | **Handlers & Formatters** | Implement execution handlers calling adapter and core formatters. | Assert formatted currency and table layouts. |
| **17:00 - 18:00** | **Messages & Guardrails** | Add `messages/` (greetings, help, unsupported rules with alternatives). | Assert unsupported queries execute zero data operations. |
| **18:00 - 19:00** | **Golden Test Suite** | Create `tests/golden.test.js` asserting numbers against the ERP report. | All test cases pass with exact match. |

---

## 5. Configuring Currency, Locale & Fiscal Year

In `config.js`, specify the financial calendar and currency rules:

```javascript
module.exports = {
  id: 'my-retail-pack',
  name: 'Retail Store ERP',
  locale: 'en-US',
  currency: {
    symbol: '$',
    code: 'USD',
    locale: 'en-US',
    format: 'standard', // 1,000,000.00 (not 10,00,000.00)
    units: {
      k: 1e3,
      thousand: 1e3,
      thousands: 1e3,
      m: 1e6,
      million: 1e6,
      millions: 1e6
    },
    cleanRegex: /[$]|(?:usd)\s*/gi
  },
  fiscalYear: {
    startMonth: 1 // January 1 to December 31
  },
  dateFormat: {
    display: 'MM/DD/YYYY', // or 'DD/MM/YYYY' / 'DD-MMM-YYYY'
    sql: 'YYYY-MM-DD'
  },
  timezone: 'America/New_York'
};
```

### Supported Fiscal Year Start Months:
- `1`: Calendar Year (US / International standard: Jan 1 – Dec 31)
- `4`: Indian Fiscal Year (Apr 1 – Mar 31)
- `7`: Australian / New Zealand Fiscal Year (Jul 1 – Jun 30)
- `10`: US Federal Government Fiscal Year (Oct 1 – Sep 30)

---

## 6. Defining Entities, Code Patterns & Pronouns

Entities enable the normalizer and memory state machine to resolve bare codes and multi-turn pronouns:

```javascript
// entities/index.js
module.exports = {
  types: {
    product: {
      name: 'Product / SKU',
      codeRegex: /^(?:SKU|PROD)-[0-9]{3,5}$/i,
      aliases: ['item', 'merchandise', 'goods', 'sku'],
      pronouns: ['it', 'its']
    },
    customer: {
      name: 'Customer Account',
      codeRegex: /^CUST-[0-9]{4,5}$/i,
      aliases: ['shopper', 'client', 'buyer'],
      pronouns: ['they', 'them', 'he', 'him', 'she', 'her']
    }
  }
};
```

---

## 7. Task Registry, Example Phrases & Synonyms

Each task provides 3 layers of matching:
1. **Layer 1: Protected Phrases**: Exact matches that bypass regexes for instant dispatch.
2. **Layer 2: Regex Patterns**: Deterministic rules extracting slots (dates, amounts, entity codes).
3. **Layer 3: Example Phrases**: Training phrases for non-AI n-gram / token overlap similarity.

```javascript
// tasks/index.js
module.exports = {
  stock_of_product: {
    id: 'GET_PRODUCT_STOCK',
    description: 'Check stock inventory for a product',
    handlerId: 'stockOfProduct',
    requiredSlots: ['productRef'],
    optionalSlots: ['store'],
    protectedPhrases: [
      'stock of product',
      'product stock',
      'inventory level'
    ],
    patterns: [
      /\b(?:stock|inventory|qty|quantity)\s+(?:of|for)?\s*(?:product\s+|sku\s+)?([A-Za-z0-9-_ ]+)/i,
      /^(?:SKU|PROD)-[0-9]{3,5}$/i
    ],
    examplePhrases: [
      'stock of product SKU-1001',
      'how much stock of Artisan Sourdough Bread',
      'check inventory for Fair Trade Espresso',
      'SKU-1004 stock level',
      'quantity of Organic Whole Milk'
    ]
  }
};
```

---

## 8. Implementing the Read-Only Data Adapter

The domain pack MUST interact with its data source via a subclass of `DataAdapter`:
- **Strict Read-Only Enforcement**: Always invoke `this.assertReadOnly(sqlText)` before query execution.
- **Forbidden SQL Tokens**: `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `TRUNCATE`, `GRANT`, `REVOKE`.

```javascript
// adapter/mySqlAdapter.js
const { DataAdapter } = require('../../nlu-core/dataAdapter.interface');

class MySqlAdapter extends DataAdapter {
  constructor(pool) {
    super({ dialect: 'mysql' });
    this.pool = pool;
  }

  async query(sqlText, params = {}) {
    this.assertReadOnly(sqlText); // Throws if any mutation token is present
    const [rows] = await this.pool.execute(sqlText, params);
    return { recordset: rows, rowsAffected: [rows.length] };
  }

  async executeProcedure(spName, params = {}) {
    // Read-only SP execution
  }
}
```

---

## 9. Writing Execution Handlers

Handlers receive parameters, query the data adapter, format monetary values using `nluCore.formatters.formatCurrency`, format headers using `nluCore.formatters.formatHeader`, and return structured responses:

```javascript
// handlers/stockOfProduct.handler.js
const { formatCurrency, formatHeader } = require('../../nlu-core/formatters');
const config = require('../config');

async function handle(params, context) {
  const { productRef } = params;
  const product = await context.adapter.findProduct(productRef);

  if (!product) {
    return {
      reply: `Product "${productRef}" was not found.`,
      intent: 'GET_PRODUCT_STOCK',
      data: null,
      table: null
    };
  }

  const priceFormatted = formatCurrency(product.price, true, config.currency);
  const reply = `Available stock for **${product.name}** (\`${product.code}\`): **${product.stock} units** (Price: ${priceFormatted}).`;

  return {
    reply,
    intent: 'GET_PRODUCT_STOCK',
    category: 'ERP_QUERY',
    data: product,
    table: {
      columns: ['Product', 'In Stock', 'Price'],
      rows: [
        {
          Product: product.name,
          'In Stock': `${product.stock} units`,
          Price: priceFormatted
        }
      ]
    }
  };
}

module.exports = { handle };
```

---

## 10. Messages, Guardrails & Unsupported Rules

Prevent hallucinations and unsupported requests gracefully:
- **Unsupported Registry (`messages/unsupported.json`)**: Intercepts queries the ERP cannot answer, explains why clearly, and suggests valid alternatives.
- **Zero Data Queries**: Unsupported queries must **never** hit the database.

```json
[
  {
    "id": "UNSUPPORTED_SUPPLIER_PURCHASE_ORDERS",
    "pattern": "\\b(?:purchase\\s*orders?|vendor\\s*bills?)\\b",
    "reply": "I cannot manage supplier purchase orders in this portal. You can check: Pending customer orders or Product stock.",
    "alternatives": ["Pending customer orders", "Product stock"]
  }
]
```

---

## 11. Creating the Golden Verification Test Suite

Every domain pack must be accompanied by a Golden Test Suite (`tests/golden.test.js`) asserting numbers directly against native ERP reports.

### The Golden Rule of Verification
> **"Every number returned by the chatbot must match the ERP's own native report for the identical inputs."**

```javascript
// tests/golden.test.js
const assert = require('assert');
const myPack = require('../index');

async function runGoldenTests() {
  // Test 1: Exact Number Match from ERP Trial Balance / Ledger Report
  const res1 = await myPack.processQuery('balance of customer CUST-5001');
  assert.strictEqual(res1.data.balance, 125.50, 'Balance must match ERP customer ledger');
  assert(res1.reply.includes('$ 125.50'), 'Formatted currency must match');

  // Test 2: Inventory Count from ERP Stock Status Report
  const res2 = await myPack.processQuery('stock of product SKU-1001');
  assert.strictEqual(res2.data.stock, 45, 'Stock units must match physical warehouse count');

  // Test 3: Guardrail Check (Zero Data Query)
  const res3 = await myPack.processQuery('purchase orders from vendor Acme');
  assert.strictEqual(res3.intent, 'UNSUPPORTED');
  assert.strictEqual(res3.dataQueryExecuted, false);

  console.log('✅ All Golden Test assertions passed against verified ERP reports.');
}

runGoldenTests();
```

---

## Summary Checklist for Release
- [x] `config.js`: Defined currency symbol, digit grouping (`standard` vs `lakhs_crores`), fiscal start month, date display.
- [x] `entities/index.js`: Specified entity code regexes and aliases.
- [x] `tasks/index.js`: Registered 4+ domain tasks with required slots and example phrases.
- [x] `adapter/`: Subclassed `DataAdapter` and verified mutation rejection.
- [x] `handlers/`: Implemented task query logic using `nluCore.formatters`.
- [x] `messages/`: Configured greetings, help, out-of-scope, and unsupported rules.
- [x] `tests/golden.test.js`: Verified exact mathematical match against ERP report.
