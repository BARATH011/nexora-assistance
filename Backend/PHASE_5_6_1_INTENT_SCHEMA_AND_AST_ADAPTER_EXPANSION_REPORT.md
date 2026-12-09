# PHASE 5.6.1 — CONTROLLED MULTILINGUAL ERP INTENT AND AST ADAPTER EXPANSION REPORT

## 1. Executive Summary

Phase 5.6.1 expands the declarative intent schemas, AST allowlists, and AST-to-spec conversion adapter of the multilingual NLP engine to fully support all **22 operational intents** registered in `chatbot/intentRegistry.js`.

The implementation guarantees:
- **Zero Production Disruption**: Production chatbot routing, baseline model 1.1.0, and existing ERP business handlers remain authoritative.
- **Fail-Closed Security**: The LLM and NLP engine never generate or execute SQL. All database access continues strictly via existing parameterized queries and stored procedures with JWT tenant and permission checks.
- **Entity Invariant Adherence**: Extracted entities strictly maintain `resolutionStatus: 'UNRESOLVED'` and `resolvedId: null` at the NLP boundary; database entity resolution is performed exclusively by backend resolvers (`entityResolver.js`).
- **Complete Test Verification**: 34/34 integration adapter tests pass, 415/415 NLP engine regression tests pass (100%), and 18/18 offline chatbot tests pass without network or live database requirements.

---

## 2. Verified 22-Intent Production Mapping

The table below documents all 22 production intents registered in `chatbot/intentRegistry.js`, their approved business handlers, slot requirements, resolved ERP permissions, and generated spec structures:

| # | Production Intent | Target Handler | Required Slots | Optional Slots / Filters | ERP Permissions | Generated Spec Structure |
|---|---|---|---|---|---|---|
| 1 | `GET_ACCOUNT_BALANCE` | `accountBalance.handler.js` | `customer` | `dateRange`, `amount` | `Accounts`, `Sales` | `task: 'balance', entity: 'customer', metrics: ['customer_account_balance']` |
| 2 | `GET_VENDOR_BALANCE` | `vendorBalance.handler.js` | `vendor` | `dateRange`, `amount` | `Accounts`, `Purchase` | `task: 'balance', entity: 'vendor', metrics: ['vendor_account_balance']` |
| 3 | `GET_CUSTOMER_AGING` | `customerAging.handler.js` | `customer` | `dateRange`, `overdue` | `Reports`, `Sales` | `task: 'aging', entity: 'customer', metrics: ['customer_receivable_aging']` |
| 4 | `GET_LEDGER` | `ledger.handler.js` | `customer` or `vendor` | `dateRange` | `Accounts`, `Sales` (or `Purchase`) | `task: 'ledger', entity: 'customer'/'vendor', metrics: ['general_ledger']` |
| 5 | `GET_OUTSTANDING_SUMMARY` | `outstandingSummary.handler.js` | *None* | `amountOp`, `amountValue`, `min/maxAmount`, `limit` | `Accounts`, `Sales` | `task: 'report', entity: 'customer', metrics: ['customer_account_balance']` |
| 6 | `GET_TOP_CUSTOMERS_BY_SALES` | `specCompiler.js` | *None* | `dateRange`, `limit` | `Sales` | `task: 'report', entity: 'customer', metrics: ['sales_invoiced_total']` |
| 7 | `GET_BP_DETAILS` | `bpDetails.handler.js` | `customer` | *None* | `Sales` | `task: 'details', entity: 'customer', metrics: []` |
| 8 | `GET_BP_HISTORY` | `bpHistory.handler.js` | `customer` | `dateRange` | `Sales` | `task: 'history', entity: 'customer', metrics: []` |
| 9 | `GET_ENQUIRY_COUNT` | `enquiryCount.handler.js` | *None* | `customer`, `dateRange` | `Sales` | `task: 'count', entity: 'sales_enquiry', metrics: ['sales_enquiry_count']` |
| 10 | `GET_QUOTATION_COUNT` | `quotationCount.handler.js` | *None* | `customer`, `dateRange` | `Sales` | `task: 'count', entity: 'sales_quotation', metrics: ['sales_quotation_total']` |
| 11 | `GET_ORDER_COUNT` | `orderCount.handler.js` | *None* | `customer`, `dateRange` | `Sales` | `task: 'count', entity: 'sales_order', metrics: ['sales_order_count']` |
| 12 | `GET_INVOICE_COUNT` | `invoiceCount.handler.js` | *None* | `customer`, `dateRange` | `Sales` | `task: 'count', entity: 'sales_invoice', metrics: ['sales_invoiced_total']` |
| 13 | `GET_SALES_TOTAL` | `salesTotal.handler.js` | *None* | `customer`, `employee`, `dateRange` | `Sales` | `task: 'aggregate', entity: 'sales_invoice', metrics: ['sales_invoiced_total']` |
| 14 | `GET_EMPLOYEE_SALES` | `employeeSales.handler.js` | `employee` | `dateRange` | `Sales`, `HR` | `task: 'aggregate', entity: 'employee', metrics: ['sales_invoiced_total']` |
| 15 | `GET_EMPLOYEE_TARGET` | `employeeTarget.handler.js` | `employee` | `dateRange` | `Sales`, `HR` | `task: 'aggregate', entity: 'employee', metrics: ['employee_target']` |
| 16 | `GET_PENDING_ORDERS` | `pendingOrders.handler.js` | *None* | `customer`, `employee`, `overdue`, `limit` | `Sales` | `task: 'report', entity: 'sales_order', metrics: ['sales_order_count']` |
| 17 | `GET_PENDING_PURCHASE_ORDERS` | `pendingPurchaseOrders.handler.js` | *None* | `vendor`, `overdue`, `limit` | `Purchase` | `task: 'report', entity: 'purchase_order', metrics: ['purchase_order_total']` |
| 18 | `GET_PURCHASE_TOTAL` | `purchaseTotal.handler.js` | *None* | `vendor`, `dateRange` | `Purchase` | `task: 'aggregate', entity: 'purchase_order', metrics: ['purchase_order_total']` |
| 19 | `GET_STOCK_LEVEL` | `stockLevel.handler.js` | `product` or `warehouse` | `warehouse`, `showAllWarehouses` | `Inventory` | `task: 'aggregate', entity: 'item', metrics: ['stock_available']` |
| 20 | `GET_DOCUMENT_STATUS` | `documentStatus.handler.js` | `document` | *None* | `Sales` | `task: 'details', entity: 'sales_order', metrics: []` |
| 21 | `GET_RECEIPTS_TOTAL` | `receiptsTotal.handler.js` | *None* | `customer`, `dateRange` | `Accounts` | `task: 'aggregate', entity: 'incoming_payment', metrics: []` |
| 22 | `GET_PAYMENTS_TOTAL` | `paymentsTotal.handler.js` | *None* | `vendor`, `dateRange` | `Accounts` | `task: 'aggregate', entity: 'outgoing_payment', metrics: []` |

---

## 3. Catalog Reports Boundary & Separation

The 6 enabled ERP catalog reports defined in `chatbot/domain-packs/energy-fitness/reports/catalog.json`:
1. `balance_sheet`
2. `trial_balance`
3. `profit_and_loss_statement`
4. `general_ledger`
5. `expenditure_consolidate_report`
6. `expenditure_branch_wise_consolidate_report`

These reports execute via `chatbot/reportRunner.js` using structured specifications (`task: 'report', reportId: '<id>'`). They remain completely distinct from the 22 conversational business intents. The adapter enforces this separation and does not collapse catalog reports into ad-hoc business intents.

---

## 4. Architectural Modifications

### 4.1 Declarative Intent-Slot Schemas (`chatbot/nlp-engine/core/intent-slot-schemas.js`)
- Extended `ACTION_SCOPE_COMPATIBILITY_MATRIX` to support action/scope combinations across all 22 intents (e.g. `GET_BALANCE.VENDOR`, `GET_AGING.CUSTOMER`, `GET_LEDGER.CUSTOMER`, `GET_DETAILS.CUSTOMER`, `GET_HISTORY.CUSTOMER`, `GET_COUNT.SALES_ENQUIRY`, `GET_TOTAL.SALES_INVOICE`, `GET_PENDING.SALES_ORDER`, `GET_PENDING.PURCHASE_ORDER`, `GET_DETAILS.DOCUMENT`).
- Added declarative schema definitions to `INTENT_SLOT_SCHEMAS` for all 22 intents, defining mandatory slots, optional slots, and fallback schemas.
- Updated `getSchema(intent, action, scope)` to support multi-parameter and intent-keyed retrieval.

### 4.2 Slot Validation & Entity Allowlist (`slot-validator.js`, `ast-builder.js`, `integration-contract.js`)
- Extended `slot-validator.js` with validation rules for `vendor` and `document` slots.
- Added all 22 intents to `ALLOWED_INTENTS` in `ast-builder.js` and `SUPPORTED_INTENTS` in `integration-contract.js`.
- Added `DOCUMENT` to `ALLOWED_ENTITY_TYPES` and `SUPPORTED_ENTITY_TYPES`.

### 4.3 AST-to-Spec Adapter (`chatbot/nlp-engine/integration/ast-to-spec-adapter.js`)
- Implemented declarative and surgical transformation for all 22 intents in `convertAstToSpec()`.
- Added support for modifier and filter preservation: `dateRange` (`from`, `to`, `dateModifier`), `amount` (`min`, `max`, `operator`), `limit`, and `overdue`.
- Guaranteed fail-closed mandatory slot validation: missing required entities trigger `makeClarificationSpec()` with `isExecutable: false` and `needsClarification: true`.
- Enforced strict entity invariant: entities must have `resolutionStatus: 'UNRESOLVED'` and `resolvedId: null`. Any pre-resolved ID or tampered status throws `ERR_ENTITY_SECURITY_VIOLATION`.

---

## 5. Security & Invariant Verification

1. **Production Model Isolation**:
   - Production chatbot uses verified baseline model `1.1.0`.
   - Experimental candidate `1.4.0-exp1` remains isolated and cannot be loaded via client requests.
2. **Zero SQL Authority**:
   - NLP engine generates zero SQL. AST-to-spec adapter produces purely declarative JSON specifications (`task`, `entity`, `entityRef`, `metrics`, `dateRange`, `filters`).
   - All database execution occurs through approved business handlers or stored procedures with typed parameters.
3. **No Overrides**:
   - Client-supplied `tenant`, `user`, `role`, `permission`, or `database` options are strictly rejected fail-closed with security violations.
4. **Mandatory Slot Clarification**:
   - Inquiries missing required entities (such as customer on balance/aging/ledger, employee on employee sales/target, or document on document status) return `isExecutable: false` and `needsClarification: true`.

---

## 6. Verification and Test Results

### 6.1 Extended Integration Adapter Suite (`phase5522-integration-adapter.test.js`)
- **Total Tests**: 34
- **Passed**: 34 (100.0%)
- **Failed**: 0
- **Key Verifications**:
  - All 22 intents convert AST to valid executable specs matching production intent registry.
  - Every generated spec passes production `specValidator.validateSpec()` (100% valid).
  - Every generated spec resolves permissions via production `specCompiler.resolveRequiredPermissions(spec, permissions)` (100% valid).
  - Missing mandatory slots flag clarification fail-closed.
  - Filter and modifier preservation (`dateRange`, `amount`, `limit`, `overdue`) verified.
  - Cross-intent rejection and catalog report separation verified.

### 6.2 NLP Engine Master Regression Suite (`run-all-tests.js`)
- **Total Tests**: 415
- **Passed**: 415 (100.0%)
- **Failed**: 0
- **Regression Suites Covered**:
  - Phase 2 Language Detection & Normalization (78/78)
  - Phase 3 Intent Classifier (20/20)
  - Phase 4 Entity & Slot Extraction (106/106)
  - Phase 4.5 Calibration & Leakage Prevention (24/24)
  - Phase 4.7 Robustness & Ambiguity Protection (24/24)
  - Phase 4.9 Tamil Refinement (24/24)
  - Phase 4.9.2 & Phase 4.9.4 Targeted Refinements (55/55)
  - Phase 5.1 AST Builder (23/23)
  - Phase 5.2 Slot Validator (28/28)
  - Phase 5.2.2 Targeted Refinement (33/33)
- **Pipeline Latency**: ~296.97 µs per query (throughput: ~3,367 queries/second).

### 6.3 Offline Chatbot Test Suite (`offline_mode.test.js`)
- **Total Tests**: 18
- **Passed**: 18 (100.0%)
- **Failed**: 0
- **Network Calls**: Exactly 0.

---

## 7. Changed and Created Files

1. `chatbot/nlp-engine/core/intent-slot-schemas.js` — Expanded action/scope compatibility matrix and registered declarative intent-slot schemas for all 22 production intents.
2. `chatbot/nlp-engine/core/slot-validator.js` — Added slot extraction and presence validation for vendor and document slots.
3. `chatbot/nlp-engine/core/ast-builder.js` — Added all 22 production intents to `ALLOWED_INTENTS` and added `DOCUMENT` to `ALLOWED_ENTITY_TYPES`.
4. `chatbot/nlp-engine/integration/integration-contract.js` — Added all 22 intents to `SUPPORTED_INTENTS` and added `DOCUMENT` to `SUPPORTED_ENTITY_TYPES`.
5. `chatbot/nlp-engine/integration/ast-to-spec-adapter.js` — Implemented conversion of AST to production-compliant specs for all 22 intents with modifier preservation and mandatory-slot clarification.
6. `chatbot/nlp-engine/tests/phase5522-integration-adapter.test.js` — Extended integration adapter test suite with full 22-intent test coverage, spec validation, permission resolution, and modifier preservation assertions.
7. `PHASE_5_6_1_INTENT_SCHEMA_AND_AST_ADAPTER_EXPANSION_REPORT.md` — Created comprehensive audit and verification report documenting the 22-intent expansion, security invariants, and test results.

