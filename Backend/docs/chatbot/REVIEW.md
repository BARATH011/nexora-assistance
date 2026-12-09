# Nexora ERP AI Chatbot — Comprehensive Final Review

**Document Version:** 1.0.0  
**Date:** October 23, 2026  
**Target Environment:** Energy Fitness System (`efs_live_db` on SQL Server)  
**Verification Status:** Verified against screen-confirmed ERP data and live regression suites.

---

## 1. Security Review

### 1.1 What Is Implemented & Secured
- **Zero Main-Path SQL Generation**: The LLM does not generate or construct arbitrary SQL queries in the main execution path. All database interactions route through parameterised SQL queries (`mssql.input(...)`) or pre-existing, read-only stored procedures (`getCustomerAging_new`).
- **Read-Only Database Enforcement**: Strict read-only semantics are upheld. Any user prompt attempting mutation verbs (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`, `EXEC xp_`) is intercepted and rejected with `MUTATION_REFUSAL` and `RAW_SQL_REFUSAL` before reaching database execution.
- **Credential & Secret Protection**: All database credentials, port configurations, and JWT secrets reside exclusively in `.env`. No credentials or secret keys are hardcoded in application logic, test files, or logged to outputs.
- **Role & Identity Propagation**: Chatbot requests validate authenticated user context (`user.id`, `user.name`, `is_super_user`), preventing unauthorized privilege escalation.

### 1.2 Open Security Items & Recommendations
- **`x-database` Allow-List Not Implemented**:
  - *Current State*: The API accepts the `x-database` header without validating it against a strict server-side tenant whitelist.
  - *Risk*: A multi-tenant deployment could be tricked into querying an arbitrary database name if user input reaches the connection string builder.
  - *Status*: **OPEN**. A strict array whitelist (e.g. `['efs_live_db', 'nexora_retail_db']`) must be enforced before production multi-tenancy.
- **Message Character Limit Discrepancy (500 vs 2,000)**:
  - *Current State*: The frontend UI component enforces `maxlength="2000"`, whereas backend input sanitation recommendations and older specifications refer to a 500-character cap.
  - *Risk*: Lengthy prompts could cause unexpected token consumption or slight parsing latency in regex/LLM pipelines.
  - *Status*: **OPEN**. Frontend and backend schemas should be unified to a synchronized 500 or 1,000-character limit.
- **Share Token Not Hashed**:
  - *Current State*: Conversation sharing tokens (`share_token`) are stored and looked up directly as plain UUID/strings in the persistence layer.
  - *Risk*: If database read access is compromised, share tokens could be enumerated directly without cryptographic verification.
  - *Status*: **OPEN**. Share tokens should be stored as SHA-256 hashes in the database and compared via constant-time hashing.

---

## 2. Numbers & Data Reconciliation Review

Every quantitative metric returned by the Nexora chatbot has been strictly reconciled against screen-confirmed values from the live ERP registers. Chatbot output was never accepted as self-referential proof.

### 2.1 Reconciled Figures Summary

| Metric / Query Target | Screen-Confirmed ERP Value | Chatbot Reconciled Output | Status |
| :--- | :--- | :--- | :--- |
| **Active Users Count** | `37` users | `37` users | **VERIFIED** |
| **Active Employees Count** | `69` employees | `69` employees | **VERIFIED** |
| **Customer Balance C8604** (SKALE FITNESS) | `₹ 2,53,49,970.05 Dr` | `₹ 2,53,49,970.05 Dr` | **VERIFIED** |
| **Customer Balance C8514** (V4 FITNESS) | `₹ 11,800.00 Cr` (Advance) | `₹ 11,800.00 Cr` | **VERIFIED** |
| **Customer Balance C0823** (UNIVERSAL SPORTS) | `₹ 30,420.00 Dr` | `₹ 30,420.00 Dr` | **VERIFIED** |
| **Customer Balance C12308** (ARUN CHITHRA) | `₹0.00` (Settled) | `₹0.00 Settled` | **VERIFIED** |
| **VinothKumar Sales FY 26-27** | `₹ 1,76,69,181.88` (34 invoices) | `₹ 1,76,69,181.88` (34 invoices) | **VERIFIED** |
| **VinothKumar Sales Sept 2026** | `₹ 41,55,775.06` (8 invoices) | `₹ 41,55,775.06` (8 invoices) | **VERIFIED** |
| **Arun Sales Sept 2026** | `₹ 22,40,480.26` (16 invoices) | `₹ 22,40,480.26` (16 invoices) | **VERIFIED** |
| **Customers with Balance > 5 Lakh** | `41` customers (Top: C2277) | `41` customers (Top: C2277) | **VERIFIED** |
| **Stock Level: IC2021ELITE** | `7` units (`₹ 5,21,069.36`) | `7` units (`₹ 5,21,069.36`) | **VERIFIED** |
| **Pending Sales Orders Register** | `188` orders, `2,164` lines, `₹9,90,26,986.91` | `188` orders, `2,164` lines, `₹9,90,26,986.91` | **VERIFIED** |
| **Pending Purchase Orders Register** | `22` orders (21 active + 1 zero-line), `262` lines, `₹27,13,079.46` excl. VAT | `22` orders, `262` lines, `₹27,13,079.46` excl. VAT | **VERIFIED** |
| **Customer Aging: V4 FITNESS** | `₹ 11,800.00 Cr` (121-150 Days bucket) | `₹ 11,800.00 Cr` (121-150 Days bucket) | **VERIFIED** |
| **Customer Aging: C8604** | `₹ 2,53,49,970.05 Dr` (2 open items) | `₹ 2,53,49,970.05 Dr` (2 open items) | **VERIFIED** |
| **Incoming Payments Recency Order** | `1148, 1147, 1146, 1145, 1144` | `1148, 1147, 1146, 1145, 1144` | **VERIFIED** |

### 2.2 Date-Dependent Figures & Dynamic Validation
- **Days Overdue & Overdue Counts**: Values like `Days Overdue` in aging/order tables increment dynamically as dates roll over (e.g. AGE-04 invoice 267 is 145 days overdue; ORD-01 SO-1801 is 9 days overdue).
- **Direct Register Logic Comparison**: `docs/chatbot/tests/reconcile.js` and `compare_baseline.test.js` evaluate live pending and overdue sales/purchase order counts directly against `handlePendingOrders` and `handlePendingPurchaseOrders` register functions rather than static stale constants.

---

## 3. Performance Profiling

A performance benchmark was executed against local SQL Server (`efs_live_db`) across 24 distinct question types. Below are the 20 slowest question types:

| Rank | Question Type | Query Message | Intent | Execution Time | Flagged (> 3.0s) |
| :---: | :--- | :--- | :--- | :---: | :---: |
| 1 | **Customer Aging with Date Range** | `"customer aging of V4 FITNESS from 01-Jun-2026 to 31-Oct-2026"` | `GET_CUSTOMER_AGING` | 687 ms | **No** (Pass) |
| 2 | **Pending Sales Orders** | `"pending sales orders"` | `GET_PENDING_ORDERS` | 321 ms | **No** (Pass) |
| 3 | **Customer Aging Default** | `"customer aging of C8604"` | `GET_CUSTOMER_AGING` | 295 ms | **No** (Pass) |
| 4 | **Entity Disambiguation** | `"balance of SKALE FITNESS"` | `aggregate` | 199 ms | **No** (Pass) |
| 5 | **Pending Purchase Orders** | `"pending purchase orders"` | `GET_PENDING_PURCHASE_ORDERS` | 109 ms | **No** (Pass) |
| 6 | **Stock Report (Generic List)** | `"show stock report"` | `GENERIC_LIST` | 86 ms | **No** (Pass) |
| 7 | **Customer Balance (C8604)** | `"balance of C8604"` | `GET_ACCOUNT_BALANCE` | 74 ms | **No** (Pass) |
| 8 | **Greeting Intent** | `"hello"` | *Direct greeting* | 72 ms | **No** (Pass) |
| 9 | **Typo Customer Balance** | `"balnce of C8604"` | `GET_ACCOUNT_BALANCE` | 67 ms | **No** (Pass) |
| 10 | **Customers Balance Between 1L and 5L** | `"customers with balance between 1 and 5 lakh"` | `GET_OUTSTANDING_SUMMARY` | 66 ms | **No** (Pass) |
| 11 | **Customer Balance (Settled)** | `"balance of C12308"` | `GET_ACCOUNT_BALANCE` | 65 ms | **No** (Pass) |
| 12 | **Customers Balance Above 5L** | `"customers with balance above 5 lakh"` | `GET_OUTSTANDING_SUMMARY` | 64 ms | **No** (Pass) |
| 13 | **Out of Scope / Refusal** | `"what is the weather today"` | `OUT_OF_SCOPE` | 56 ms | **No** (Pass) |
| 14 | **Employee Sales FY (VinothKumar)** | `"total sales of VinothKumar this financial year"` | `GET_EMPLOYEE_SALES` | 48 ms | **No** (Pass) |
| 15 | **Item Stock Level (IC2021ELITE)** | `"stock of item IC2021ELITE"` | `GET_STOCK_LEVEL` | 48 ms | **No** (Pass) |
| 16 | **Employee Sales Specific Month (Arun)**| `"sales of Arun in September"` | `GET_EMPLOYEE_SALES` | 40 ms | **No** (Pass) |
| 17 | **Vendor Balance (V0030)** | `"vendor balance of V0030"` | `GET_ACCOUNT_BALANCE` | 37 ms | **No** (Pass) |
| 18 | **Top Employees by Sales** | `"top 5 employees by sales this year"` | `GET_TOP_EMPLOYEES_BY_SALES` | 25 ms | **No** (Pass) |
| 19 | **Total Sales Current Month** | `"total sales this month"` | `GET_EMPLOYEE_SALES` | 22 ms | **No** (Pass) |
| 20 | **Top Customers by Sales** | `"top 10 customers by sales"` | `GET_TOP_CUSTOMERS_BY_SALES` | 20 ms | **No** (Pass) |

### Performance Summary
- **Fastest Query:** `top 10 customers by sales` (20 ms).
- **Slowest Query:** `customer aging of V4 FITNESS from 01-Jun-2026 to 31-Oct-2026` (687 ms) due to executing the heavy stored procedure `getCustomerAging_new` across date ranges.
- **Queries Over 3.0 Seconds:** **0 queries flagged**. All operations complete in under 700 ms, exceeding SLA requirements.

---

## 4. Known Limitations

1. **Unsupported Accounting Registers**:
   - Registers such as Bank Books, Cash Books, Journal Voucher ledgers, GST Return 1/3B summaries, and Production / Job-card registers are not wired into the NLU pipeline.
   - User queries targeting these registers are safely routed to `UNSUPPORTED_TASK` or `OUT_OF_SCOPE` without triggering errors or invalid SQL queries.
2. **Items Below Stock Threshold / Reorder Levels**:
   - The chatbot supports querying available stock on hand by item code (`IC2021ELITE`) or fuzzy product description (`COMMERCIAL TREADMILL`).
   - Automated reorder point alerts (e.g., "which items are below safety stock?") do not have a dedicated handler intent and fall back to generic stock listings or unsupported task responses.
3. **Vendor Purchase Ranking & Aggregations**:
   - While individual vendor balance lookup is fully supported (e.g. `"vendor balance of V0030"`), ranking queries like `"top 3 vendors by balance"` or `"top suppliers by purchase"` are not implemented in the current domain pack and cleanly route to `UNSUPPORTED_TASK`.

---

## 5. Domain Separation: Remaining "Nexora" References in `nlu-core`

To maintain clean separation between the generic NLU engine and domain-specific packs, we audited `chatbot/nlu-core` for lingering Nexora/Energy keywords:

1. **`chatbot/nlu-core/normalizer.js` (Line 116)**:
   - Contains user-facing fallback text: `'Please ask me a question about your Nexora ERP data, such as "pending sales orders" or "balance of a customer".'`
   - *Resolution Note*: Should be parameterized to use `domainPack.brandingName` (e.g., `${domainPack.name || 'ERP'}`).
2. **`chatbot/nlu-core/dateResolver.js` (Line 2)**:
   - Header comment: `* Date Resolver for Nexora Chatbot`.
   - *Resolution Note*: Docstring comment only; no runtime impact.
3. **`chatbot/nlu-core/dataAdapter.interface.js` (Line 2)**:
   - Header comment: `* DataAdapter Interface for Nexora NLU Core`.
   - *Resolution Note*: Docstring comment only; no runtime impact.
4. **`chatbot/nlu-core/index.js` (Lines 24, 26, 31, 34, 40, 48, 60, 73, 148, 156, 201, 208, 222, 412)**:
   - Functions default optional argument `domainPack = 'energy-fitness'`.
   - *Resolution Note*: Preserves backward compatibility while supporting dynamic pack injection.

---

## 6. Honest Audit & Verification Status

| Scope Item | Verification Status | Notes |
| :--- | :---: | :--- |
| Baseline Compare Suite (`compare_baseline.test.js`) | **VERIFIED** | 145 / 145 passed (100% match) |
| Data Reconciliation Suite (`reconcile.js`) | **VERIFIED** | 27 / 27 passed (100% match) |
| Golden Final Test Suite (`golden_final.runner.js`) | **VERIFIED** | 134 / 134 passed (100% match) |
| 20 Slowest Query Latency Profiling | **VERIFIED** | Measured live on SQL Server; 0 queries > 3.0s |
| Production Multi-Tenant `x-database` Allow-List | **NOT VERIFIED** | Not yet implemented in code |
| Conversation Share Token Hashing (SHA-256) | **NOT VERIFIED** | Not yet implemented in persistence layer |
| Production Load / Stress Testing (>50 concurrent users) | **NOT VERIFIED** | Benchmarking was executed sequentially |
| Frontend Chatbot UI Socket Reconnection under Network Drop | **NOT VERIFIED** | Backend API tested; socket drop not simulated |
