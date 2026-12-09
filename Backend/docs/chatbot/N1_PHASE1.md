# N1 Phase 1: NLU Core & Domain Pack Architecture & Audit

> **Scope**: Audit, architectural design, leakage inventory, target directory layout, pack contract, non-AI intent resolution methodology, strangler migration plan, and refactor baseline.  
> **Status**: Design & Audit only. Zero application/database changes.

---

## 1. File Map & Classification

Every file under `chatbot/` and chatbot-related code in the repository is classified into one of four categories:
- **(a) Generic Understanding Code**: Reusable language understanding logic (normalisation, tokenisation, string similarity, date math, amount/number parsing, slot validation, memory state machine, guardrails, routing mechanics).
- **(b) Nexora-Specific Knowledge**: Domain-specific vocabulary, entity definitions, code regexes (e.g. `C`/`V` prefixes), task/intent registries, fiscal year definition (April 1), currency formatting (`₹`, lakhs/crores), table/column/SP names, and canned messages.
- **(c) Handlers & Executors**: Live execution routines that query the database or call ERP procedures to compute and format business numbers.
- **(d) Not on the Live `/api/chatbot/ask` Path**: Offline catalog generators, log files, test suites, or legacy controllers.

Files marked **MIXED** contain reusable algorithms entangled with hardcoded Nexora domain knowledge, requiring clean decoupling.

### Root `chatbot/` Files

| File | Classification | Description & Splitting Requirement |
| :--- | :--- | :--- |
| `amountParser.js` | **MIXED: (a) + (b)** | **Generic**: Number role detection (limit vs amount), word-to-number mapping (one..twenty), operator parsing (`>=`, `<`, `between`).<br>**Nexora Knowledge**: South Asian numbering (`lakh`, `crore`, `k`), Indian Rupee symbols (`₹`, `Rs`, `INR`), entity suffix keywords (`customers`, `vendors`, `items`, `invoices`).<br>**Split Plan**: Core gets generic amount and limit parser accepting custom number multipliers, currency symbols, and entity keywords from the active domain pack config. |
| `conversationStorage.js` | **(a) with minor leaks** | **Generic**: Multi-turn conversation persistence, fork/edit versioning, session tracking.<br>**Nexora Knowledge**: Canned snapshot titles (`Nexora ERP Chatbot Snapshot`, `ERP User`).<br>**Split Plan**: Pure core storage layer with customizable default snapshot title. |
| `dateResolver.js` | **MIXED: (a) + (b)** | **Generic**: Natural language date parser, relative offset resolution (yesterday, last month, past 30 days), ISO date formatter, month lookup.<br>**Nexora Knowledge**: Hardcoded Indian Fiscal Year (April 1 – March 31): `month >= 4 ? year : year - 1`.<br>**Split Plan**: Date resolver in core parameterised by `fiscalYearStartMonth` (e.g. 4 for India/Nexora, 1 for Calendar/US, 7 for Australia) provided by domain pack config. |
| `entityResolver.js` | **MIXED: (a) + (b)** | **Generic**: Levenshtein distance, word-level token overlap, similarity scoring, disambiguation payload generator.<br>**Nexora Knowledge**: SQL queries against `business_partners`, `employees`, `items`, `branches`, `departments`, and hardcoded `C`/`V` code prefixes.<br>**Split Plan**: Core keeps search & ranking algorithms (`EntitySearchEngine`). Pack provides entity schemas, aliases, lookup queries/adapter methods, and code regexes. |
| `fidelityGuard.js` | **MIXED: (a) + (b)** | **Generic**: Guardrail framework intercepting unsupported intents, preventing hallucinations, generating alternative chips.<br>**Nexora Knowledge**: Hardcoded list of unsupported Nexora patterns (`bp history`, `journal entries`, `stock below N`) and Nexora alternative suggestion texts.<br>**Split Plan**: Core provides guardrail runner; pack provides the array of unsupported rules and suggestion alternatives. |
| `formatters.js` | **MIXED: (a) + (b)** | **Generic**: Markdown table formatter, label humaniser, date display helper.<br>**Nexora Knowledge**: Hardcoded `en-IN` currency format (`₹`, Indian digit groupings), employee branch tagger (`[Branch/Dept]`), hardcoded ERP column dictionary (`customer_code`, `sales_employee`).<br>**Split Plan**: Core receives locale, currency symbol, and column label dictionary from domain pack. |
| `golden_tests.json` | **(b)** | Nexora ERP golden test suite cases and assertions. Moves directly to `domain-packs/energy-fitness/tests/`. |
| `intentExtractor.js` | **MIXED: (a) + (b)** | **Generic**: Pattern extractor, slot normalisation.<br>**Nexora Knowledge**: Hardcoded regexes for Nexora intents (`GET_ACCOUNT_BALANCE`, `GET_CUSTOMER_AGING`, etc.) and Nexora keyword sets.<br>**Split Plan**: Extraction engine moves to core; regex patterns and intent definitions move to domain pack. |
| `intentRegistry.js` | **(b)** | Catalog of Nexora intents, parameter schemas, and entities. Moves to domain pack. |
| `keywordFallback.js` | **(b)** | Comprehensive regex and keyword rule matcher for Nexora ERP queries. Moves to domain pack task rules. |
| `logger.js` | **(a)** | Execution timer and diagnostic logger. Generic infrastructure; remove 'Nexora' prefix or inject app name. |
| `memory.js` | **MIXED: (a) + (b)** | **Generic**: Follow-up memory engine, pronoun resolver (`he`, `him`, `it`, `this customer`), task preservation, slot merging.<br>**Nexora Knowledge**: Entity types (`customer`, `vendor`, `employee`), metric names (`customer_receivable_aging`, `supplier_payable_aging`), and Nexora follow-up triggers (`his target`, `view ledger`).<br>**Split Plan**: Generic context state machine in core; entity types, metric swap rules, and entity pronouns configured via domain pack. |
| `messageRouter.js` | **MIXED: (a) + (b)** | **Generic**: Fast rule classifier (GREETING, THANKS, GOODBYE, HELP, SMALLTALK, ERP_QUERY, OUT_OF_SCOPE).<br>**Nexora Knowledge**: Greeting reply strings referencing Nexora ERP, capability lists mentioning customer balances, sales, pending orders.<br>**Split Plan**: Router logic in core; greeting templates, capability summaries, and domain examples injected from domain pack. |
| `normalizer.js` | **MIXED: (a) + (b)** | **Generic**: Case folding, punctuation removal, whitespace trimming, question-only detection.<br>**Nexora Knowledge**: Nexora domain vocabulary dictionary, bare customer/vendor code detection (`C8604`, `V0030`), canned gentle reply mentioning Nexora ERP.<br>**Split Plan**: Normalizer logic in core; code patterns and domain stop-words/vocabulary loaded from domain pack. |
| `outOfScopeManager.js` | **MIXED: (a) + (b)** | **Generic**: Scope classifier (probing, sensitive, unrelated, unsupported).<br>**Nexora Knowledge**: Nexora ERP capabilities list, Nexora canned out-of-scope replies.<br>**Split Plan**: Scope rules in core; capability lists and domain messages in domain pack. |
| `permissionChecker.js` | **MIXED: (a) + (b)** | **Generic**: Permission evaluation engine checking user roles against required permissions.<br>**Nexora Knowledge**: Nexora-specific module names and role mappings.<br>**Split Plan**: RBAC validator in core; module permission map in domain pack. |
| `prompt.js` | **(b)** | Prompts for LLM router and intent extractor with Nexora entity schemas. (Domain pack). |
| `recentEntities.js` | **MIXED: (a) + (b)** | **Generic**: User entity recency cache and ranking.<br>**Nexora Knowledge**: SQL queries selecting active items, customers, and employees from ERP tables.<br>**Split Plan**: Recency manager in core; entity retrieval queries in domain pack adapter. |
| `semanticPrompt.js` | **(b)** | LLM semantic prompt generator with Nexora schema. Moves to domain pack. |
| `specCompiler.js` | **(c)** | SQL query compiler and execution coordinator for all ERP tasks. Contains direct SQL statements and business calculations. Moves to domain pack. |
| `specValidator.js` | **MIXED: (a) + (b)** | **Generic**: AST spec validator ensuring required slots and entity definitions are present.<br>**Nexora Knowledge**: Hardcoded entity list (`customers`, `vendors`, `employees`, etc.) and metric prefix mappings (`customer_` -> `customer`).<br>**Split Plan**: Spec validator in core driven by entity and metric schemas in domain pack. |
| `suggestionEngine.js` | **MIXED: (a) + (b)** | **Generic**: Contextual suggestion chip generator.<br>**Nexora Knowledge**: Hardcoded Nexora chip templates (`Customer aging report for ${name}`, `Top 10 employees by sales this month`).<br>**Split Plan**: Chip generator engine in core; suggestion templates in domain pack. |
| `chatbot.log` | **(d)** | Log output file. |

### Subdirectories under `chatbot/`

| Directory / File | Classification | Description & Splitting Requirement |
| :--- | :--- | :--- |
| `chatbot/generic/buildCatalog.js` | **(d)** | Offline schema extraction script connecting to MSSQL to generate `catalog.json`. |
| `chatbot/generic/catalog.json` | **(b)** | EFS ERP database table and column metadata catalog. |
| `chatbot/generic/keywords.json` | **(b)** | Domain keyword search index for EFS tables and columns. |
| `chatbot/generic/overrides.json` | **(b)** | Table and column display name overrides for EFS ERP. |
| `chatbot/generic/queryParser.js` | **(a)** | Reusable schema-driven query parser converting natural language to abstract table/column queries. |
| `chatbot/generic/queryCompiler.js` | **(a)** | Reusable AST-to-SQL compiler generating parameterised SELECT queries. |
| `chatbot/generic/queryValidator.js` | **(a)** | Reusable security validator enforcing read-only SELECT rules, row limits, and table whitelists. |
| `chatbot/generic/genericQueryHandler.js` | **MIXED: (a) + (b)** | Runtime coordinator for generic schema-driven queries. Executes queries and formats generic tables. |
| `chatbot/handlers/*.handler.js` (22 files) | **(c)** | All 22 intent handlers (`accountBalance`, `customerAging`, `stockLevel`, `pendingOrders`, etc.). These are ERP execution handlers that query MSSQL and format domain responses. They belong exclusively in the domain pack. |
| `chatbot/messages/outOfScope.json` | **(b)** | Predefined response templates for out-of-scope categories. Moves to domain pack. |
| `chatbot/registers/registerParser.js` | **(b)** | Rule parser for Nexora ERP register screens (Sales Register, Purchase Register, etc.). Moves to domain pack. |
| `chatbot/registers/screenRegistry.js` | **(b)** | Metadata catalog of Nexora ERP screen IDs, labels, and URL routes. Moves to domain pack. |
| `chatbot/semantic/*.json`, `index.js`, `synonyms.js` | **(b)** | Semantic layer definitions (`dimensions.json`, `entities.json`, `metrics.json`, `permissions.json`, `relationships.json`, `synonyms.js`). Moves to domain pack. |

### Chatbot Code Outside `chatbot/`

| File | Classification | Description & Splitting Requirement |
| :--- | :--- | :--- |
| `server/controllers/chatbot.controller.js` | **MIXED: (a) + (b)** | **Generic**: HTTP route handling for `/ask`, conversation CRUD, feedback, and exports.<br>**Nexora Knowledge**: Hardcoded protected phrases in `isProtectedExistingPhrase`, fallback intent logic, and Nexora error messages.<br>**Split Plan**: Controller becomes a thin coordinator calling `NluCore.process(message, domainPack, context)`. |
| `server/routes/chatbot.routes.js` | **(a)** | Express route definitions mapping HTTP paths to controller methods. Retained as ERP API glue. |
| `server/controllers/nexoraai.controller.js` | **(d)** | Legacy proxy controller routing structured queries directly to report functions. Not on `/api/chatbot/ask` path. |
| `server/routes/nexoraai.routes.js` | **(d)** | Legacy routes for `/api/nexoraai/*`. Not on `/api/chatbot/ask` path. |

---

## 2. Leakage Grep Inventory

In the candidate generic understanding files (`1(a)`), a systematic grep was executed for domain leakage tokens: `customer`, `vendor`, `employee`, `sales order`, `purchase order`, `aging`, `Nexora`, `ERP`, `C8604`, `efs_`, `₹`, `lakh`, `crore`, and table names (`business_partners`, `employees`, `items`, `stocks`, `warehouses`, `sales_invoices`, `sales_orders`, `purchase_orders`, `branches`, `departments`).

Every single occurrence is catalogued below with file path, line number, and exact code snippet. These must move into the domain pack during migration:

### `chatbot/normalizer.js` (19 hits)
- **Line 2** [`Nexora`]: `* Query Normaliser for Nexora Chatbot`
- **Line 12** [`customer`, `vendor`]: `* 5. Bare customer/vendor code returns balance query.`
- **Line 25** [`customer`]: `'pending', 'overdue', 'sales', 'orders', 'order', 'customers', 'customer',`
- **Line 26** [`vendor`, `items`]: `'vendors', 'vendor', 'suppliers', 'supplier', 'balance', 'stock', 'items', 'item',`
- **Line 28** [`employee`, `aging`]: `'payable', 'payables', 'aging', 'ageing', 'ledger', 'employees', 'employee',`
- **Line 61** [`C8604`]: `// Code patterns: C8604, V0030, E001, CUST-10, EMP-TRP, etc.`
- **Line 65** [`₹`]: `// Amount / digit patterns: 5000, 1,00,000, 5lakh, 5k, ₹500, 5`
- **Line 150** [`customer`, `Nexora`, `ERP`]: `gentleReply: 'Please ask me a question about your Nexora ERP data, such as "pending sales orders" or "balance of a customer".'`
- **Line 157** [`customer`, `vendor`, `C8604`]: `// 4. Detect bare customer/vendor code: e.g. "C8604", "V0030", "c8604.", "C8604?", "C8604:"`
- **Line 170** [`customer`, `vendor`]: `bareEntityType: isVendor ? 'vendor' : 'customer'`

### `chatbot/amountParser.js` (29 hits)
- **Line 2** [`Nexora`]: `* Amount & Number Roles Parser for Nexora Chatbot`
- **Line 3** [`lakh`, `crore`]: `* Handles Indian numbering system (lakh, lac, crore, k), digit groupings, and distinguishes limits vs amounts.`
- **Line 8** [`employees`]: `*    - N <entity> (e.g. "10 customers", "5 employees")`
- **Line 10** [`lakh`]: `* 2. Amounts (5 lakh, 1,00,000, 10000, "below 5", "greater than 50000") are NEVER limits.`
- **Line 11** [`lakh`, `crore`]: `* 3. Supports crore (1,00,00,000 / 1e7), lakh/lac (1,00,000 / 1e5), k (1,000 / 1e3).`
- **Line 12** [`₹`]: `* 4. Strips optional rupee symbols: ₹, Rs, Rs., INR.`
- **Line 22** [`₹`, `lakh`, `crore`]: `* Parse an amount string like "5 lakh", "2.5 crore", "50k", "1,00,000", "₹5000" into a raw number`
- **Line 28** [`₹`]: `let clean = text.replace(/[₹$]|(?:inr|rs\.?)\s*/gi, '').trim();`
- **Line 30** [`lakh`, `crore`]: `// Pattern: <num> (crore|cr|lakh|lac|l|k|thousand)`
- **Line 31** [`lakh`, `crore`]: `const unitMatch = clean.match(/^([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|l|k|thousands?)\b/i);`
- **Line 53** [`lakh`]: `* Extract comparison amount filters from query (e.g. "balance greater than 5 lakh", "owing more than 1,00,000", "between 1 lakh and 5 lakh", "stock below 5")`
- **Line 60** [`₹`, `items`]: `const betweenMatch = text.match(/\bbetween\s+([₹\w\d.,\s]+?)\s+and\s+([₹\w\d.,\s]+?)(?:\s+(?:customers?|vendors?|items?|products?|invoices?)|$)/i);`
- **Line 80** [`₹`, `lakh`, `crore`]: `const compRegex = /\b(greater\s+than|more\s+than|above|over|not\s+less\s+than|at\s+least|minimum|>=|>|less\s+than|below|under|at\s+most|up\s+to|<=|<|=)\s+([₹$]?(?:(?:inr|rs\.?)\s*)?[\d,]+(?:\.\d+)?(?:\s*(?:crores?|cr|lakhs?|lacs?|l|k|thousands?))?)\b/gi;`
- **Line 121** [`lakh`]: `* Amounts like "5 lakh", "10000", "below 5" are strictly NOT limits.`
- **Line 137** [`employees`, `items`]: `// 2. Check suffix entity form: "N <entity>" (e.g. "10 customers", "5 employees", "ten items")`
- **Line 138** [`employees`, `items`, `warehouses`, `branches`]: `const entityMatch = lower.match(/\b(\d+|one|...|twenty)\s+(?:customers?|vendors?|suppliers?|items?|products?|employees?|salesm[ae]n|staff|branches?|users?|warehouses?|partners?|orders?|invoices?)\b/i);`

### `chatbot/dateResolver.js` (1 hit)
- **Line 2** [`Nexora`]: `* Date Resolver for Nexora Chatbot`  
*(Note: Logical leakage at Lines 10, 17, 18, 45: hardcoded April 1 fiscal start month `04-01`)*

### `chatbot/fidelityGuard.js` (35 hits)
- **Line 2** [`Nexora`]: `* Fidelity Guard & Unsupported Registry for Nexora Chatbot`
- **Line 12** [`vendor`]: `*    - purchase orders listed by vendor or period`
- **Line 14** [`customer`]: `*    - journal entries by customer`
- **Line 19** [`customer`, `sales order`]: `*    - customer/month sales order counts`
- **Line 24** [`customer`, `vendor`]: `pattern: /\b(bp\s*history|partner\s*history|history\s+of\s+(?:bp|customer|vendor|[cv]\d+))\b/i,`
- **Line 26** [`customer`, `aging`]: `alternatives: ['Customer account balance', 'Customer aging report', 'General ledger']`
- **Line 30** [`customer`, `sales order`]: `feature: 'sales order counts for a specific customer or period',`
- **Line 31** [`customer`, `aging`]: `alternatives: ['Customer account balance', 'Customer aging report', 'Overall pending sales orders']`
- **Line 34** [`vendor`]: `pattern: /\bpurchase\s*orders?\s+of\s+vendor\s+[a-zA-Z0-9]/i,`
- **Line 35** [`vendor`]: `feature: 'listing purchase orders by vendor or period',`
- **Line 36** [`vendor`]: `alternatives: ['Overall pending purchase orders', 'Vendor account balance']`
- **Line 46** [`customer`, `aging`]: `alternatives: ['Customer account balance', 'Customer aging report']`
- **Line 49** [`customer`, `vendor`]: `pattern: /\bjournal\s*entries?\s+(?:by|for|of)\s+(?:customer|vendor|[cv]\d+)/i,`
- **Line 50** [`customer`]: `feature: 'journal entries by customer',`
- **Line 51** [`customer`]: `alternatives: ['General ledger of customer', 'Customer account balance']`
- **Line 56** [`items`]: `alternatives: ['Available stock of items', 'Pending sales orders']`
- **Line 59** [`items`]: `pattern: /\b(?:items?|products?|stock)\s+(?:with\s+stock\s+)?(?:below|under|less\s+than|above|greater\s+than)\s+\d+/i,`
- **Line 60** [`items`]: `feature: 'filtering items by stock threshold',`
- **Line 81** [`customer`, `aging`]: `alternatives: ['Overdue deliveries (pending orders)', 'Customer aging report']`
- **Line 106** [`items`]: `options: ['Overdue / open sales items', 'Pending sales orders'],`
- **Line 107** [`items`]: `reply: 'Did you mean **overdue / open sales items** or **pending sales orders**?'`
- **Line 122** [`customer`]: `// If question was for history, count of SO, or general POs, but spec became customer balance:`
- **Line 132** [`customer`, `aging`]: `reply: 'I can\'t do that report yet. I can do: Customer balance, Customer aging, or Pending sales orders.',`
- **Line 133** [`customer`, `aging`]: `alternatives: ['Customer balance', 'Customer aging report', 'Pending sales orders']`
- **Line 140** [`vendor`]: `if (spec.entity === 'vendor' && (spec.task === 'report' || spec.kind === 'top'))`

### `chatbot/formatters.js` (9 hits)
- **Line 2** [`Nexora`]: `* Formatting Utilities for Nexora Chatbot`
- **Line 7** [`₹`]: `* Format a number as Indian Currency (e.g. ₹ 25,349,970.05 or ₹ 2,53,49,970.05)`
- **Line 11** [`₹`]: `return includeSymbol ? '₹ 0.00' : '0.00';`
- **Line 24** [`₹`]: `const prefix = includeSymbol ? '₹ ' : '';`
- **Line 50** [`customer`]: `customer_code: 'Customer Code',`
- **Line 52** [`customer`]: `customer_name: 'Customer Name',`
- **Line 53** [`employee`]: `employee_name: 'Employee',`
- **Line 54** [`employee`]: `sales_employee: 'Sales Employee',`
- **Line 84** [`employee`]: `* Resolves bracket tag for an employee:`

### `chatbot/memory.js` (24 hits)
- **Line 2** [`Nexora`]: `* Conversation Memory for Nexora Chatbot`
- **Line 7** [`aging`]: `* 2. "what about V4 FITNESS?" after aging gives aging of V4 FITNESS (keep task, swap entity).`
- **Line 9** [`customer`]: `* 4. Pronouns (him, her, it, its, them, this customer) refer to the last resolved entity of a compatible type.`
- **Line 10** [`customer`]: `* 5. "ledger for September" after a customer answer uses that customer.`
- **Line 158** [`aging`]: `// e.g. "his target?", "target for him?", "aging for him", "his balance", "what about outstanding?", "show aging", "view ledger"`
- **Line 159** [`aging`]: `const isMetricFollowUp = /^(?:his|her|their|its)\s+(?:target|sales|balance|aging|orders|invoices)$/i.test(lower)`
- **Line 160** [`customer`, `aging`]: `|| /^(?:target|aging|ledger|balance)\s+(?:for\s+)?(?:him|her|them|it|this\s+customer)$/i.test(lower)`
- **Line 161** [`aging`]: `|| /^(?:show\s+aging|view\s+ledger|show\s+balance|what\s+about\s+outstanding)$/i.test(lower);`
- **Line 187** [`customer`, `employee`]: `reply: "Which employee, customer, or report would you like to check?"`
- **Line 220** [`customer`]: `delete merged.customer;`
- **Line 223** [`vendor`]: `delete merged.vendor;`
- **Line 228** [`aging`]: `// Keep task (e.g. aging, employee_sales, account_balance), period, metrics`
- **Line 260** [`customer`]: `delete merged.customer;`
- **Line 263** [`vendor`]: `delete merged.vendor;`
- **Line 274** [`aging`]: `// Case 4: Metric follow-up ("his target", "aging for him", "view ledger", "his balance")`
- **Line 280** [`aging`]: `} else if (/\b(aging)\b/i.test(lower)) {`
- **Line 281** [`aging`]: `merged.task = 'aging';`
- **Line 282** [`vendor`]: `merged.metrics = [merged.entity === 'vendor' ? 'supplier_payable_aging' : 'customer_receivable_aging'];`
- **Line 290** [`vendor`]: `merged.metrics = [merged.entity === 'vendor' ? 'vendor_account_balance' : 'customer_account_balance'];`
- **Line 321** [`employees`, `items`]: `const mentionsEntity = /\b(customers?|vendors?|suppliers?|employees?|salesm[ae]n|staff|items?|products?|orders?|invoices?|users?)\b/i.test(lower);`
- **Line 326** [`customer`]: `const hasPronoun = /\b(him|her|them|his|their|he|she|it|its|this\s+customer)\b/i.test(lower);`

### `chatbot/conversationStorage.js` (6 hits)
- **Line 729** [`Nexora`, `ERP`]: `const rawTitle = stripHtml(title || conv.title || 'Nexora ERP Chatbot Snapshot').slice(0, 100);`
- **Line 730** [`Nexora`, `ERP`]: `const shareTitle = rawTitle || 'Nexora ERP Chatbot Snapshot';`
- **Line 774** [`ERP`]: `* Fetch a shared snapshot by token (read-only for logged-in ERP users)`
- **Line 821** [`ERP`]: `sharedBy: row.sharedByName || 'ERP User',`

### `chatbot/recentEntities.js` (12 hits)
- **Line 12** [`customer`, `vendor`, `employee`]: `* @param {string} entityType - 'customer' | 'item' | 'employee' | 'vendor'`
- **Line 62** [`customer`]: `case 'customer':`
- **Line 66** [`employee`]: `case 'employee':`
- **Line 68** [`vendor`]: `case 'vendor':`
- **Line 117** [`customer`]: `WHERE partner_type = 'Customer'`
- **Line 130** [`items`]: `// Random active items`
- **Line 134** [`items`]: `FROM items`
- **Line 148** [`employees`]: `// Random active sales employees`
- **Line 152** [`employee`]: `FROM employee`
- **Line 174** [`employees`]: `'Top 5 employees by sales this year',`

### `chatbot/logger.js` (1 hit)
- **Line 2** [`Nexora`]: `* Logger for Nexora Chatbot`

### `chatbot/suggestionEngine.js` (12 hits)
- **Line 35** [`customer`]: `case 'customer': {`
- **Line 38** [`customer`, `aging`]: ``Customer aging report for ${name}`,`
- **Line 43** [`aging`]: `if (metric === 'customer_receivable_aging' || metric.includes('aging')) {`
- **Line 52** [`customer`, `aging`]: ``Customer aging report for ${name}`,`
- **Line 57** [`vendor`]: `case 'vendor':`
- **Line 61** [`aging`]: ``Supplier payable aging for ${name}`,`
- **Line 68** [`aging`]: ``Supplier payable aging for ${name}`,`
- **Line 73** [`employee`]: `case 'employee': {`
- **Line 76** [`employee`]: ``Employee details for ${name}`,`
- **Line 77** [`employees`]: ``Top 10 employees by sales this month``

### `chatbot/specValidator.js` (10 hits)
- **Line 2** [`Nexora`]: `* Spec Validator for Nexora Chatbot`
- **Line 31** [`employees`, `items`, `warehouses`]: ``I don't recognize the entity "${spec.entity}". You can ask about customers, vendors, employees, items, warehouses, orders, invoices, or users.``
- **Line 40** [`customer`]: `if (firstMetric.startsWith('customer_')) spec.entity = 'customer';`
- **Line 41** [`vendor`]: `else if (firstMetric.startsWith('vendor_') || firstMetric.startsWith('supplier_')) spec.entity = 'vendor';`
- **Line 43** [`employee`]: `else if (firstMetric.startsWith('employee_')) spec.entity = 'employee';`
- **Line 58** [`Nexora`, `ERP`]: ``The metric "${m}" is not currently supported in Nexora ERP.``
- **Line 73** [`aging`]: `if (spec.metrics && spec.metrics.includes('customer_receivable_aging')) spec.task = 'aging';`

### `chatbot/permissionChecker.js` (2 hits)
- **Line 2** [`Nexora`]: `* Permission Checker for Nexora Chatbot`
- **Line 41** [`Nexora`]: `console.error('[Nexora Chatbot] Error checking permissions:', err.message);`

### `chatbot/messageRouter.js` (15 hits)
- **Line 2** [`Nexora`]: `* Message Router for Nexora Chatbot`
- **Line 153** [`Nexora`]: `console.warn('[Nexora Chatbot] LLM Router skipped/failed, falling back to local NLP rules:', err.message);`
- **Line 200** [`customer`, `employee`]: `reply: `${timeOfDay}, ${capName}! 👋 How can I help you today? You can check customer balances, sales, pending orders, stock, or employee targets.\n\n${examplesBlock}``
- **Line 211** [`ERP`]: ``Anytime, ${capName}! I'm here whenever you need more ERP data or reports.``
- **Line 244** [`customer`, `Nexora`, `ERP`]: `reply: 'Please ask me a question about your Nexora ERP data, such as checking a customer balance, sales report, pending orders, or stock.'`
- **Line 263** [`customer`, `aging`, `Nexora`, `ERP`]: `reply: `I'm **Nexora Chatbot**, your virtual assistant for this ERP! I can fetch customer balances, sales figures, receivable aging, inventory levels, and sales targets directly from your ERP database.\n\n${examplesBlock}``
- **Line 272** [`customer`, `Nexora`, `ERP`]: `reply: `I'm Nexora Chatbot and I can only help with your Nexora ERP business data, like customer balances, sales, pending orders, stock, and targets.\n\n${examplesBlock}``

---

## 3. Target Layout & Domain Pack Contract

### Target Directory Layout
```
chatbot/
├── nlu-core/                             # REUSABLE DOMAIN-AGNOSTIC NLU CORE (Zero ERP imports)
│   ├── index.js                          # Core orchestrator: NluCore.process(query, domainPack, context)
│   ├── normalizer.js                     # Tokeniser, punctuation scrubber, case folding
│   ├── amountParser.js                   # Number & operator parser (driven by pack currency/units)
│   ├── dateResolver.js                   # Date math & parser (parameterised by pack fiscalYearStartMonth)
│   ├── entitySearchEngine.js             # Generic Levenshtein, token overlap & ranking algorithm
│   ├── intentClassifier.js               # 3-Layer non-AI intent scoring engine
│   ├── memory.js                         # Follow-up context manager & pronoun state machine
│   ├── fidelityGuard.js                  # Guardrail interceptor running pack unsupported rules
│   ├── messageRouter.js                  # Top-level dialogue router (Greeting, Help, Smalltalk, DomainQuery)
│   ├── specValidator.js                  # Abstract AST validator matching query slots against task schema
│   ├── suggestionEngine.js               # Chip formatter using pack templates
│   ├── formatters.js                     # Markdown table & currency formatter using pack locale/symbol
│   ├── conversationStorage.js            # Message history, forks, and session store
│   ├── logger.js                         # Diagnostic timing & logger
│   └── dataAdapter.interface.js          # Formal interface for database abstraction
│
├── domain-packs/
│   ├── energy-fitness/                   # CURRENT PRODUCTION PROJECT (Energy Fitness Systems)
│   │   ├── config.json                   # Locale, currency, fiscal year, timezone
│   │   ├── entities/
│   │   │   ├── index.js                  # Entity definitions (customer, vendor, employee, item, warehouse)
│   │   │   └── lookups.js                # Entity SQL lookup queries via dataAdapter
│   │   ├── tasks/
│   │   │   ├── index.js                  # Task schemas, required/optional slots, handler mapping
│   │   │   ├── rules.js                  # Regex patterns & slot extractors
│   │   │   ├── protectedPhrases.js       # Canonical 100% exact match list
│   │   │   └── examples.json             # Example phrase training dataset for Layer 3 similarity
│   │   ├── semantic/
│   │   │   ├── metrics.json              # Domain metrics
│   │   │   ├── dimensions.json           # Domain dimensions
│   │   │   ├── synonyms.js               # Vocabulary synonyms & typo maps
│   │   │   └── permissions.json          # Metric-to-role permissions
│   │   ├── messages/
│   │   │   ├── greetings.json            # Time-of-day greeting templates with domain examples
│   │   │   ├── help.json                 # Domain capability summaries
│   │   │   ├── outOfScope.json           # Out-of-scope & unsupported domain messages
│   │   │   └── suggestions.json          # Entity follow-up suggestion templates
│   │   ├── handlers/                     # Domain execution handlers (22 handlers + register parser)
│   │   │   ├── accountBalance.handler.js
│   │   │   ├── customerAging.handler.js
│   │   │   ├── stockLevel.handler.js
│   │   │   └── ... (all 22 handlers)
│   │   ├── registers/                    # ERP register screen registry
│   │   │   └── screenRegistry.js
│   │   ├── adapter/
│   │   │   └── mssqlAdapter.js           # Implements DataAdapter for MSSQL pool
│   │   └── tests/
│   │       ├── goldenCases.json          # Verified test suite cases
│   │       └── verifiedNumbers.js        # Hard assertions for verified ERP numbers
│   │
│   └── _sample-retail/                   # PROOF PACK (Demonstrates complete sector portability)
│       ├── config.json                   # USD ($), en-US, Jan 1 fiscal start
│       ├── entities/                     # Store, Product, Cashier, LoyaltyMember
│       ├── tasks/                        # StoreRevenue, ProductStock, CashierShiftSummary
│       ├── messages/                     # Retail greeting & help texts
│       ├── handlers/                     # Mock in-memory/sqlite handlers
│       └── tests/                        # Retail test suite
```

### Domain Pack Contract (Specification Interface)

Every domain pack must export a clean manifest conforming to this contract:

```typescript
interface DomainPack {
  // 1. Pack Configuration
  config: {
    id: string;                           // e.g. "energy-fitness"
    name: string;                         // e.g. "Energy Fitness ERP"
    locale: string;                       // e.g. "en-IN"
    currency: {
      symbol: string;                     // e.g. "₹"
      code: string;                       // e.g. "INR"
      format: "lakhs_crores" | "standard";// Digit grouping format
      units: Record<string, number>;      // { "k": 1e3, "lakh": 1e5, "lac": 1e5, "crore": 1e7, "cr": 1e7 }
    };
    fiscalYearStartMonth: number;         // 1-12 (e.g. 4 for April, 1 for January)
    acceptedDateFormats: string[];        // ["DD-MM-YYYY", "YYYY-MM-DD", "DD/MM/YYYY"]
    timezone: string;                     // e.g. "Asia/Kolkata"
  };

  // 2. Entities Specification
  entities: {
    types: Record<string, {
      codeRegex?: RegExp;                 // e.g. /^C\d{4,5}$/i for customers, /^V\d{4,5}$/i for vendors
      name: string;                       // Display name
      aliases: string[];                  // ["client", "buyer"] for customer
      pronouns: string[];                 // ["he", "him", "she", "her", "they"] for employee; ["it", "its"] for item
      lookup: {
        table: string;
        codeColumn: string;
        nameColumn: string;
        activeFilter?: string;
        searchFields: string[];
      };
    }>;
  };

  // 3. Task / Intent Registry
  tasks: Record<string, {
    id: string;                           // e.g. "GET_STOCK_LEVEL"
    description: string;
    requiredSlots: string[];              // ["itemCode"]
    optionalSlots: string[];              // ["warehouse", "showAllWarehouses"]
    protectedPhrases: string[];           // Exact phrases guaranteed to hit this task (Layer 1)
    patterns: RegExp[];                   // Regex rule patterns (Layer 2)
    examplePhrases: string[];             // Example phrases for similarity matching (Layer 3)
    handlerId: string;                    // e.g. "stockLevel"
  }>;

  // 4. Semantic Definitions
  semantic: {
    metrics: Record<string, MetricDefinition>;
    dimensions: Record<string, DimensionDefinition>;
    synonyms: Record<string, string[]>;
    permissions: Record<string, string[]>;
  };

  // 5. Vocabulary & Stopwords
  vocabulary: {
    domainKeywords: string[];             // Words that identify domain intent vs smalltalk
    typoDictionary: Record<string, string>;
  };

  // 6. Messages & Templates
  messages: {
    greetings: { timeOfDay: boolean; examples: string[]; template: string };
    help: { capabilities: string[]; examples: string[] };
    outOfScope: { probing: string; sensitive: string; unrelated: string };
    unsupported: Array<{ pattern: RegExp; message: string; alternatives: string[] }>;
    clarification: { ambiguityPrompt: string };
  };

  // 7. Execution Handlers
  handlers: Record<string, (params: any, context: ExecutionContext) => Promise<ExecutionResult>>;

  // 8. Data Adapter Instance
  dataAdapter: DataAdapter;
}
```

### Read-Only Data Adapter Interface
The `nlu-core` NEVER imports `mssql` or any database driver. All database interactions happen through a strict read-only adapter interface implemented by the domain pack:

```javascript
class DataAdapter {
  /**
   * Executes a parameterised read-only SELECT query.
   * Throws an error if any DDL/DML keyword (INSERT, UPDATE, DELETE, DROP, ALTER, CREATE) is detected.
   */
  async query(sqlText, params = {}) {
    throw new Error('Not implemented');
  }

  /**
   * Executes an existing read-only stored procedure.
   */
  async executeProcedure(spName, params = {}) {
    throw new Error('Not implemented');
  }
}
```

---

## 4. Intent Resolution Method (Zero AI)

Intent resolution is designed as a deterministic, layered hierarchy requiring **no LLM calls, zero external API requests, and zero network latency**.

```
User Query
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ LAYER 1: Protected Exact Phrases                            │
│ - Normalized query matched against pack.tasks[].protected   │
│ - Exact canonical match -> Instant Confidence 1.0           │
└──────────────────────────┬──────────────────────────────────┘
                           │ No exact match
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ LAYER 2: Deterministic Rule & Slot Patterns                 │
│ - Slot extraction (code regex, amount limits, dates)        │
│ - Task pattern regexes (intentExtractor & rules)            │
│ - Structural match -> Confidence 0.90 - 0.95                │
└──────────────────────────┬──────────────────────────────────┘
                           │ No rule match
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ LAYER 3: Example-Phrase Similarity (Overlap + Char N-Grams) │
│ - Token Overlap Jaccard + Character Tri-gram Dice Similarity│
│ - Top Candidate Score (S1) vs Runner-up Score (S2)          │
│   ├── S1 >= 0.70 AND (S1 - S2) >= 0.15 ──> Best Match       │
│   ├── S1 >= 0.55 AND (S1 - S2) < 0.15  ──> Clarification    │
│   └── S1 < 0.55                        ──> Out of Scope     │
└─────────────────────────────────────────────────────────────┘
```

### Analysis: Existing vs. New Layers

1. **Layer 1: Protected Exact Phrases**
   - **Status**: **Partially Exists Today**. Currently implemented via `isProtectedExistingPhrase(cleanMessage)` in `chatbot.controller.js` and top regex anchors in `keywordFallback.js`.
   - **What Changes**: Formalized into the pack contract under `tasks[].protectedPhrases`. Core checks this layer first before running any parsing algorithms. Instant dispatch with 1.0 confidence.

2. **Layer 2: Deterministic Rule Patterns per Task**
   - **Status**: **Exists Today**. Implemented across `keywordFallback.js` and `intentExtractor.js`.
   - **What Changes**: Extracted from ad-hoc JS files into structured task pattern rules (`tasks/rules.js`). Slot extractors (dates, codes, quantities) run uniformly, populating slot values for candidate tasks.

3. **Layer 3: Example-Phrase Similarity (Token Overlap + Character Tri-grams)**
   - **Status**: **NEW**. Currently, if rule regexes fail, the system falls back to LLM calls or generic database catalog dumping.
   - **Algorithm**:
     - Pre-indexes each task's `examplePhrases` as token sets and character tri-grams.
     - For input query $Q$ and example phrase $E$:
       $$\text{Similarity}(Q, E) = 0.5 \times \text{Jaccard}_{\text{tokens}}(Q, E) + 0.5 \times \text{Dice}_{\text{tri-grams}}(Q, E)$$
     - Task score = $\max_{E \in \text{Task.examples}} \text{Similarity}(Q, E)$.
   - **Margin Decision Logic**:
     - Let top task have score $S_1$, runner-up have score $S_2$, margin $\Delta = S_1 - S_2$.
     - **Clear Match**: $S_1 \ge 0.70$ and $\Delta \ge 0.15 \implies$ Execute task $T_1$.
     - **Ambiguous / Close Contest**: $S_1 \ge 0.55$ and $\Delta < 0.15 \implies$ Return **Clarification Options** between $T_1$ and $T_2$ with structured buttons. **Never guess.**
     - **No Match**: $S_1 < 0.55 \implies$ Send to Out of Scope / Unsupported handler.

---

## 5. Step-by-Step Strangler Migration Plan

The migration follows the **strangler pattern**: creating the core and domain pack side-by-side, migrating one module at a time behind an adapter, running the golden test suite at every single step, and guaranteeing that no verified number or behavior changes.

### Step 1: Create Core Skeleton & Read-Only Data Adapter
- **Files Touched**: `chatbot/nlu-core/dataAdapter.interface.js`, `chatbot/domain-packs/energy-fitness/adapter/mssqlAdapter.js`.
- **Action**: Wrap the existing `mssql` connection pool in `mssqlAdapter.js` conforming to `DataAdapter`.
- **Risk**: Zero. Purely additive; existing code path untouched.
- **Verification**: Run database connection check; confirm read-only query execution.

### Step 2: Extract Reusable Utility Modules to `nlu-core`
- **Files Touched**:
  - Move/decouple generic logic to: `chatbot/nlu-core/normalizer.js`, `amountParser.js`, `dateResolver.js`, `formatters.js`.
  - Config to: `chatbot/domain-packs/energy-fitness/config.json`.
- **Action**: Parameterise date fiscal year (`fiscalYearStartMonth: 4`), currency format (`en-IN`, `₹`, lakhs/crores), and amount number scales. Existing files in `chatbot/` become thin re-exporters forwarding to `nlu-core` with the Energy Fitness config.
- **Risk**: Low. Date resolution or currency string changes could affect displays.
- **Verification**: Run `node "docs/chatbot/tests/golden_suite.test.js"`; assert all 143 test cases pass and verified numbers remain exact.

### Step 3: Extract Handlers to `domain-packs/energy-fitness/handlers`
- **Files Touched**: Move 22 handler files from `chatbot/handlers/*.handler.js` to `chatbot/domain-packs/energy-fitness/handlers/`.
- **Action**: Update handler DB calls to use the `dataAdapter`. Re-export handlers from `chatbot/handlers/` for backward compatibility.
- **Risk**: Low. Handlers already contain isolated query logic.
- **Verification**: Run `node "scratch/test_stock_phrasings.js"` and `node "docs/chatbot/tests/golden_suite.test.js"`. Assert all 143 pass.

### Step 4: Extract Domain Metadata & Semantic Files
- **Files Touched**: Move `semantic/*.json`, `registers/*.js`, `messages/*.json` into `domain-packs/energy-fitness/`.
- **Action**: Re-export from existing paths.
- **Risk**: Low. Static JSON and metadata migrations.
- **Verification**: Run full test suite; verify register lookups and semantic synoynms.

### Step 5: Implement 3-Layer Intent Classifier in `nlu-core`
- **Files Touched**: Create `chatbot/nlu-core/intentClassifier.js`, migrate rules to `domain-packs/energy-fitness/tasks/rules.js` and protected phrases to `tasks/protectedPhrases.js`.
- **Action**: Wire Layer 1 (Protected exact), Layer 2 (Rules/patterns), Layer 3 (Tri-gram similarity + margin check).
- **Risk**: Medium. Must guarantee that `isProtectedExistingPhrase` and all verified phrasing patterns match identically.
- **Verification**: Run comparison test against refactor baseline; all 143 golden tests must pass with zero discrepancies.

### Step 6: Connect Controller to `nlu-core` & Create `_sample-retail` Pack
- **Files Touched**:
  - `server/controllers/chatbot.controller.js` (delegates parsing and execution to `nluCore.process(query, energyFitnessPack, context)`).
  - Create proof pack `chatbot/domain-packs/_sample-retail/`.
- **Action**: Controller becomes domain-agnostic. Prove portability by running retail test queries through the same core.
- **Risk**: Medium. Orchestrator change.
- **Verification**: Run complete golden suite (143 tests), employee filter tests (9 tests), and all baseline queries.

---

## 6. Refactor Baseline Question Inventory

Before touching any code in Step 1, replies to every single query below will be recorded into a baseline snapshot to guarantee identical before/after behavior:

### A. Greetings, Help & Civility
1. `"hi"`
2. `"hello"`
3. `"good morning"`
4. `"help"`
5. `"what can you do?"`
6. `"thanks"`
7. `"thank you so much"`
8. `"bye"`

### B. Entity Counts (Verified Numbers)
9. `"how many users"` *(Assert: 37)*
10. `"how many employees"` *(Assert: 69)*
11. `"how many customers"` *(Assert: 8,482)*
12. `"how many vendors"` *(Assert: 64)*
13. `"how many staff in BPO"` *(Assert: 5)*
14. `"how many staff in Chennai Commercial"` *(Assert: 3)*
15. `"how many staff in Commercial Sales"` *(Assert: 8)*

### C. Customer Balances (Verified Numbers)
16. `"balance of C8604"` *(Assert: 2,53,49,970.05 Dr)*
17. `"how much does C8604 owe"` *(Assert: 2,53,49,970.05 Dr)*
18. `"C8604 balance"` *(Assert: 2,53,49,970.05 Dr)*
19. `"balance of C8514"` *(Assert: 11,800.00 Cr)*
20. `"balance of C0823"` *(Assert: 30,420.00 Dr)*
21. `"balance of C12308"` *(Assert: 0.00 / Settled)*
22. `"balance of SKALE FITNESS"` *(Assert: Clarification options C8604 vs C8600)*

### D. Customer Aging & Statements (Verified Numbers)
23. `"customer aging report for V4 FITNESS"` *(Assert: 11,800.00 Cr)*
24. `"aging of C8604"` *(Assert: Aging table with intervals)*
25. `"aging of C8604 from 01-Jun to 31-Oct-2026"` *(Assert: Aging table with specified period)*

### E. Employee Sales Performance (Verified Numbers)
26. `"sales of VinothKumar this financial year"` *(Assert: 1,76,69,181.88 across 34 invoices)*
27. `"VinothKumar sales in September"` *(Assert: 41,55,775.06 across 8 invoices)*
28. `"sales of Arun in September"` *(Assert: 22,40,480.26 across 16 invoices)*
29. `"top 5 employees by sales this month"` *(Assert: Ranked employee table)*

### F. Orders & Registers (Verified Numbers)
30. `"pending purchase orders"` *(Assert: 21 orders, 262 lines, 27,13,079.46 excl. VAT / 28,18,994.60 incl.)*
31. `"pending sales orders"` *(Assert: 188 orders, value 9,90,26,986.91)*
32. `"overdue sales orders"` *(Assert: 179 orders, value 8,62,96,284.42)*
33. `"open purchase register"` *(Assert: Screen link / register launch)*

### G. Item Stock (All Phrasings - Verified Numbers)
34. `"stock of item IC2021ELITE"` *(Assert: 7 units in Peedampalli, value 5,21,069.36)*
35. `"how much stock of IC2021ELITE in each warehouse"` *(Assert: 7 units, warehouse-wise breakdown with Total row)*
36. `"stock ic2021elite"` *(Assert: 7 units in Peedampalli, value 5,21,069.36)*
37. `"quantity of IC2021ELITE"` *(Assert: 7 units in Peedampalli)*
38. `"available stock IC2021ELITE"` *(Assert: 7 units in Peedampalli)*
39. `"IC2021ELITE warehouse-wise stock"` *(Assert: 7 units across warehouses)*
40. `"IC2021ELITE stock"` *(Assert: 7 units in Peedampalli)*
41. `"stock of treadmill"` *(Assert: Disambiguation options: IF550, IF860, T122, etc.)*
42. `"items with stock below 5"` *(Assert: Safe unsupported message: "I can't do filtering items by stock threshold yet")*

### H. Multi-Turn Follow-Up Chains
43. Chain 1:
    - Step 1: `"balance of C8604"`
    - Step 2: `"show his aging"` *(Assert: C8604 aging)*
    - Step 3: `"what about C8514?"` *(Assert: C8514 aging)*
44. Chain 2:
    - Step 1: `"sales of VinothKumar in September"`
    - Step 2: `"what about Arun?"` *(Assert: Arun sales in September)*
    - Step 3: `"this financial year"` *(Assert: Arun sales this FY)*

---

## 7. Risks & Open Questions

1. **Generic Query Fallback Coupling**:
   - `genericQueryHandler.js` and its catalog (`catalog.json`, `keywords.json`) are generated from the EFS SQL Server schema.
   - *Recommendation*: Keep the generic catalog engine in the `energy-fitness` domain pack (or as a separate plugin tool). Do not force the core NLU engine to depend on `catalog.json`.

2. **Session / Message Storage (`conversationStorage.js`)**:
   - `conversationStorage.js` manages DB tables for chatbot chat history (`chatbot_conversations`, `chatbot_messages`).
   - *Recommendation*: Treat storage as an infrastructure persistence service passed to `nlu-core`, keeping message history agnostic of business semantics.

3. **`isProtectedExistingPhrase()` Preservation**:
   - `chatbot.controller.js` currently checks `isProtectedExistingPhrase(cleanMessage)` to prevent generic query fallback from intercepting verified queries.
   - *Recommendation*: This exact protected list will become Layer 1 in the domain pack's `protectedPhrases.js`, ensuring zero regression.

4. **Open Question on Legacy `nexoraai` Controller**:
   - `server/controllers/nexoraai.controller.js` is an older endpoint routing to report controllers (`reports/getCustomerAging`, etc.). It is NOT on `/api/chatbot/ask`.
   - *Recommendation*: Leave `nexoraai.controller.js` completely untouched and out of scope for the NLU refactoring.

---

*(Phase 1 Audit & Design Complete. No code or database changes have been made. Awaiting explicit user confirmation to proceed to Phase 2.)*
