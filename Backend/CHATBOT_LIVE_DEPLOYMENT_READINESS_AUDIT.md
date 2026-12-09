# Chatbot Live Deployment Readiness Audit (Phase 5.6.3)

**Audit Date**: 2026-11-27  
**Scope**: EFS Nexora Backend (`Node.js + Express + MSSQL`) — Live Deployment Readiness of Chatbot & Security Hardening Changes  
**Audit Mode**: Strictly Read-Only Code & Configuration Inspection (Zero Git commands, zero DB migrations, zero package installs, zero runtime test execution)  
**Target Deployment Model**: Manual `git pull` on live server

---

## Executive Summary

The EFS Nexora backend contains two distinct chatbot tracks alongside shared backend security/infrastructure remediations and unrelated ERP module changes in the local working tree:

1. **Production Chatbot + Security Hardening (Phases 5.5.17–5.5.19 & Phase 6/7)**: Production chatbot pipeline (`chatbot/` + `server/controllers/chatbot.controller.js` + `server/routes/chatbot.routes.js` + `server/routes/nexoraai.routes.js`) plus three cross-cutting security workstreams (`permissionChecker.js`, JWT-to-tenant binding in `authJwt.js` / `tenantConfig.js` / `auth.controller.js`, and tenant-isolated MSSQL connection pooling in `server/server.js`).
2. **Experimental Multilingual NLP Engine (Phases 4.x–5.6.2)**: Isolated under `chatbot/nlp-engine/` (including candidate models `1.2.0-exp1` through `1.5.0-exp1`). Its runtime `shadowRunner` is **disabled in production** (`NODE_ENV === 'production'` or `CHATBOT_SHADOW_MODE_ENABLED !== 'true'`), so live chatbot traffic continues on the existing `nluCore` (`keywordFallback` / optional LLM / report catalog / handlers) path.

**Critical Finding**: Even when the experimental NLP engine is not activated, `server/controllers/chatbot.controller.js` (line 17) unconditionally imports `../../chatbot/nlp-engine/integration`, which synchronously initializes `defaultModelRegistry` (reading `chatbot/nlp-engine/models/intent-model.json`) and `canaryRunner` (creating/reading `chatbot/nlp-engine/storage/`). Deploying `chatbot.controller.js` without `chatbot/nlp-engine/` runtime files will crash the Express server on boot.

**Recommendation**: **CONDITIONALLY READY** (for a clean, scoped chatbot + security merge/deployment after resolving the blockers in Section 9); **NOT READY** to push/pull the current dirty local working tree directly via `git pull`.

---

## 1. Files Inspected and Classification

### Classification Key
- **A**: Existing production chatbot functionality
- **B**: New NLP engine
- **C**: Shared authentication/authorization
- **D**: Tenant/database infrastructure
- **E**: Experimental or diagnostic code
- **F**: Documentation/tests only
- **G**: Unrelated ERP functionality

### 1.1 Shared Backend & Entrypoint Files (Mandatory Inspection Set + Coupled Files)

| File Path | Class | Role & Observed Behavior |
| :--- | :---: | :--- |
| `server/server.js` | **D** | Tenant-isolated MSSQL `ConnectionPool` manager (`pools`, `pendingPools`), `getCanonicalTenant` validation, `req.pool`/`req.db` short-circuit, safe no-op `pool.close()` interception, `SIGTERM`/`SIGINT` `closeAllPools()`. Line 29 sets `encrypt: process.env.DB_ENCRYPT === 'true' || true`. |
| `server/app.js` | **D / G** | Registers Express middleware (`express-session`, `cors`, `body-parser`), all ERP routes, and mounts `./routes/nexoraai.routes` and `./routes/chatbot.routes` at lines 423–424. |
| `server/index.js` | **D / G** | Bootstraps Express server on `PORT`, logs env vars (including `process.env.DB_PASSWORD` at line 21), and calls `validateConfig(pool)` from `../chatbot/semantic` via `sql.connect()`. |
| `server/middleware/authJwt.js` | **C** | `verifyToken` & `authenticate`: validates JWT signature, IST `loginDate`, and requires `decoded.tenant || decoded.database` validated by `getCanonicalTenant()`. Rejects `x-database` mismatch with `403`. Used across ERP and chatbot routes. |
| `server/middleware/dbMiddleware.js` | **D** | Validates tenant via `getCanonicalTenant`, enforces cross-tenant check against `req.user.tenant`, attaches `req.db` and `req.pool` via `getConnection(req)`. |
| `server/config/tenantConfig.js` | **D** | Central `ALLOWED_TENANT_DATABASES` whitelist (`efs_live_db`, `bps_db`, `mazain_db`, `energy_live_db`, `cprofit_db`, `haima_live_db`, `efs_test_db`, plus env `DB_NAME`, `LIVE_DB`, `DEMO_DB`) and `getCanonicalTenant()` (`^[a-z0-9_]{1,64}$`). |
| `server/controllers/auth.controller.js` | **C / D** | Updated `signup`, `login`, `protect`, and `signToken(id, tenant)` to validate tenant via `getCanonicalTenant` and embed `tenant` in issued JWTs. |
| `server/controllers/authController.js` | **C / D** | Legacy auth controller synchronized with `getCanonicalTenant` and tenant-bound `signToken(id, tenant)`. |
| `server/routes/auth.routes.js` | **C / G** | Auth router (`/api/login`, `/api/signup`, `/api/getDatabase`, `/api/backup`, `/api/restore`). Uses `getConnection()`. |
| `server/middleware/setDatabase.js` | **D** | Legacy session-based DB middleware (currently commented out in `server/app.js` line 54); maps only `"mazain_db"` and `"demo"` -> `bps_db`. |
| `server/controllers/chatbot.controller.js` | **A** | Main `/api/chatbot/*` controller (`ask`, conversations CRUD, `editMessage`, `regenerateMessage`, `setActiveVersion`, shares, feedback, `getMessagePage`, `exportMessageTable`, `getSuggestions`, rate limit 30/min). Line 17 imports `shadowRunner` from `../../chatbot/nlp-engine/integration`. |
| `server/routes/chatbot.routes.js` | **A** | Mounts `/api/chatbot/*` and `/api/conversations*` / `/api/messages*` / `/api/shares*` behind `verifyToken` and `checkChatbotBodyLimit` (64 KB). |
| `server/controllers/nexoraai.controller.js` | **A** | Legacy/proxy AI controller (`/api/nexoraai/query`, `/api/nexoraai/ask`, `/api/nexoraai/modules`). Checks `req.user`, uses `getConnection(req)` / `reports.controller.js`. |
| `server/routes/nexoraai.routes.js` | **A** | Mounts `POST /api/nexoraai/query` and `POST /api/nexoraai/ask` behind `verifyToken`; `GET /api/nexoraai/modules` and `GET /api/nexoraai/health` remain unauthenticated. |
| `chatbot/permissionChecker.js` | **A / C** | Fail-closed `checkUserPermission(user, moduleName, pool)` against `VALID_ERP_MODULES` and `users_menu_access` + `menu_settings`. Superusers (`is_super_user` or ID `1`, `21`) allowed only for valid modules. |
| `server/models/User.js` | **C / G** | Shared ERP user model used by `chatbot.controller.js` (`User.getById(userId, req)`) and ERP controllers. |
| `server/models/JournalEntry.js`, `SalesInvoice.js`, `DashboardData.js`, `Target.js`, `server/controllers/reports.controller.js` | **G** | Shared ERP models/controllers invoked by both ERP screens and chatbot handlers/runners (`runner.js`, `customerAging.handler.js`, `outstandingSummary.handler.js`, `employeeTarget.handler.js`, `nexoraai.controller.js`). |

### 1.2 Production Chatbot Modules (`chatbot/` outside `nlp-engine/`)

| File / Directory | Class | Role |
| :--- | :---: | :--- |
| `chatbot/nlu-core/*` (`index.js`, `amountParser.js`, `dataAdapter.interface.js`, `dateResolver.js`, `formatters.js`, `normalizer.js`, `reportMatcher.js`, `reportRunner.js`) | **A** | Core NLU orchestration (`understand`), period/amount parsing, formatting, and report matching/running. |
| `chatbot/domain-packs/energy-fitness/*` (`index.js`, `config.js`, `adapter/mssqlAdapter.js`, `handlers/*.js` [22 handlers], `messages/outOfScope.json`, `registers/*`, `reports/catalog.json`, `reports/runner.js`, `semantic/*`) | **A** | Active EFS ERP domain pack: 22 parameterized MSSQL/SP handlers, semantic JSON configs (`entities.json`, `metrics.json`, `dimensions.json`, `relationships.json`, `permissions.json`, `synonyms.js`), 6 enabled catalog reports. |
| `chatbot/handlers/*`, `chatbot/semantic/*`, `chatbot/registers/*`, `chatbot/messages/outOfScope.json`, `chatbot/normalizer.js`, `chatbot/amountParser.js`, `chatbot/dateResolver.js`, `chatbot/formatters.js` | **A** | Backward-compatible re-export facades delegating to `chatbot/domain-packs/energy-fitness/*` (verified by `test_require_paths.test.js` inspection). |
| `chatbot/conversationStorage.js`, `chatbot/entityResolver.js`, `chatbot/fidelityGuard.js`, `chatbot/intentExtractor.js`, `chatbot/intentRegistry.js`, `chatbot/keywordFallback.js`, `chatbot/logger.js`, `chatbot/memory.js`, `chatbot/messageRouter.js`, `chatbot/outOfScopeManager.js`, `chatbot/prompt.js`, `chatbot/recentEntities.js`, `chatbot/semanticPrompt.js`, `chatbot/specCompiler.js`, `chatbot/specValidator.js`, `chatbot/suggestionEngine.js` | **A** | Conversation CRUD/versioning/shares in MSSQL, entity resolution, spec validation/compilation, fail-closed permission resolution (`specCompiler.js`), memory, out-of-scope refusal, and recent entity chips. |
| `chatbot/generic/*` (`catalog.json`, `genericQueryHandler.js`, `keywords.json`, `overrides.json`, `queryCompiler.js`, `queryParser.js`, `queryValidator.js`) | **A** | Deterministic read-only generic list/count/refusal handler gated behind `CHATBOT_GENERIC_QUERY_ENABLED === 'true'`. |
| `chatbot/generic/buildCatalog.js` | **E** | CLI catalog builder script (`package.json` script `chatbot:build-catalog`). |
| `chatbot/domain-packs/_sample-retail/*` | **E / F** | Sample retail test fixture domain pack with `fakeAdapter.js`. |
| `chatbot/golden_tests.json` | **F** | Golden test fixture JSON. |
| `chatbot/chatbot.log` | **E** | Local runtime diagnostic log output. |

### 1.3 New Multilingual NLP Engine (`chatbot/nlp-engine/`)

| File / Directory | Class | Role |
| :--- | :---: | :--- |
| `chatbot/nlp-engine/index.js`, `core/*` (`language-detector.js`, `text-normalizer.js`, `tamil-normalizer.js`, `tanglish-normalizer.js`, `unified-preprocessor.js`, `entity-preserver.js`, `feature-extractor.js`, `intent-classifier.js`, `confidence-manager.js`, `entity-extractor.js`, `date-slot-resolver.js`, `amount-slot-resolver.js`, `comparison-extractor.js`, `slot-resolver.js`, `slot-validator.js`, `ast-builder.js`, `intent-slot-schemas.js`, `core/classifier/*`, `core/context/*`, `core/domain/*`), `dictionaries/*`, `domain-packs/*` | **B** | Multilingual NLP engine (language detection, Tamil/Tanglish/English normalization, TF-IDF + logistic classifier, AST builder, multi-turn context, domain registry). |
| `chatbot/nlp-engine/models/intent-model.json` | **B** | Baseline `1.1.0` model loaded at startup by `defaultModelRegistry` (`model-registry.js`). |
| `chatbot/nlp-engine/integration/*` (`index.js`, `nlp-adapter.js`, `ast-to-spec-adapter.js`, `integration-contract.js`, `integration-errors.js`, `integration-validator.js`, `shadow-runner.js`, `non-production-executor.js`, `canary-runner.js`) | **B / E** | Integration layer. `shadow-runner.js` and `integration/index.js` are imported at top level by `chatbot.controller.js`. `non-production-executor.js` and `canary-runner.js` are non-production/staging runners. |
| `chatbot/nlp-engine/models/intent-model.phase3.json`, `models/experimental/efs-erp/1.2.0-exp1/`, `1.3.0-exp1/`, `1.4.0-exp1/`, `1.5.0-exp1/` | **E** | Experimental/historical trained model artifacts. (`1.4.0-exp1` is referenced by `shadow-runner.js` only when shadow mode is enabled outside production). |
| `chatbot/nlp-engine/core/datasets/*`, `datasets/*`, `training/*`, `evaluation/*`, `tools/canary-cli.js`, `scratch/*`, `storage/*` (`canary-*.json`, `canary-*.jsonl`) | **E** | Training pipelines, synthetic/red-team datasets, canary CLI/state files, and scratch scripts. |
| `chatbot/nlp-engine/tests/*`, `chatbot/nlp-engine/PHASE_*.md` | **F** | Automated NLP/security test suites and phase audit/implementation reports. |

### 1.4 Other Workspace Files Inspected

| File / Directory | Class | Role |
| :--- | :---: | :--- |
| `docs/chatbot/*` (specs, SQL scripts in `docs/chatbot/sql/`, `docs/chatbot/tests/*`, `docs/chatbot/tools/scan_reports.js`) | **F** | Chatbot DDL scripts (`create_all_chatbot_tables.sql`, `create_chatbot_phase7_tables.sql`, `create_chatbot_recent_entities.sql`), offline/DB tests, and documentation. |
| `PHASE_*.md` (root), `scratch/*`, `scratch_*.json`, `env.txt` | **E / F** | Phase reports, ad-hoc diagnostic scripts/outputs. |
| `server/controllers/*` & `server/models/*` & `server/routes/*` (ERP business modules modified in Oct/Nov 2026, e.g., `Stocks.js`, `SalesOrder*.js`, `Purchase*.js`, `Contra.js`, `ApprovalInbox.js`, `salesorder.controller.js`, `salesinvoice.controller.js`, `reports.controller.js`, `salescredit.controller.js`, `purchaseinvoice.controller.js`, `incomingpayments.controller.js`, `freightsetup.controller.js`, `dashboard.controller.js`, `contra.controller.js`, `approvalinbox.controller.js`, etc.) | **G** | Unrelated ERP business logic modifications present in the local working tree. |
| `backups/*.sql`, `uploads/*`, `server/uploads/*` | **G** | SQL backups/alter scripts and uploaded binary assets. |

---

## 2. Required Chatbot Deployment Files

To deploy chatbot functionality cleanly **without activating experimental NLP**, the following file sets are required:

### 2.1 Production Chatbot Runtime (Class A)
- `server/routes/chatbot.routes.js`
- `server/controllers/chatbot.controller.js`
- `server/routes/nexoraai.routes.js`
- `server/controllers/nexoraai.controller.js`
- `chatbot/permissionChecker.js`
- `chatbot/*.js` and `chatbot/golden_tests.json` (excluding `chatbot/chatbot.log`)
- `chatbot/nlu-core/*`
- `chatbot/domain-packs/energy-fitness/*`
- `chatbot/handlers/*`, `chatbot/semantic/*`, `chatbot/registers/*`, `chatbot/messages/*`
- `chatbot/generic/*` (except `buildCatalog.js`, which is CLI-only)

### 2.2 Transitive `nlp-engine` Runtime Required Due to Unconditional `require` (Class B)
Because `server/controllers/chatbot.controller.js` line 17 executes `require('../../chatbot/nlp-engine/integration')` at module load time:
- `chatbot/nlp-engine/index.js`
- `chatbot/nlp-engine/core/*` (runtime modules imported by `index.js`, `nlp-adapter.js`, `model-registry.js`, `efs-classifier-adapter.js`)
- `chatbot/nlp-engine/dictionaries/*` (imported by normalizers/extractors)
- `chatbot/nlp-engine/domain-packs/efs-compatibility-pack.js` & `chatbot/nlp-engine/domain-packs/efs-erp/*`
- `chatbot/nlp-engine/models/intent-model.json` (baseline `1.1.0` loaded synchronously by `defaultModelRegistry`)
- `chatbot/nlp-engine/integration/*` (`index.js`, `nlp-adapter.js`, `ast-to-spec-adapter.js`, `integration-contract.js`, `integration-errors.js`, `integration-validator.js`, `shadow-runner.js`, `non-production-executor.js`, `canary-runner.js`)
- `chatbot/nlp-engine/training/domain-training-config.js` (imported synchronously by `chatbot/nlp-engine/index.js` line 53)
- `chatbot/nlp-engine/core/datasets/dataset-contract.js`, `dataset-validator.js`, `dataset-registry.js`, `template-normalizer.js`, `duplicate-detector.js`, `grouped-splitter.js`, `dataset-reporter.js` (all imported synchronously by `chatbot/nlp-engine/index.js` lines 47–54)

*(Note: `chatbot/nlp-engine/storage/` is created automatically at runtime by `canary-runner.js` line 115 if absent, so runtime state files inside `storage/` should NOT be committed or deployed.)*

### 2.3 Required Shared Infrastructure Bundle (Classes C & D — Must Deploy Together)
The following files form an indivisible dependency unit across auth, tenant isolation, and connection pooling:
1. `server/config/tenantConfig.js`
2. `server/server.js` (requires `./config/tenantConfig`)
3. `server/middleware/authJwt.js` (requires `../config/tenantConfig`; enforces `decoded.tenant`)
4. `server/middleware/dbMiddleware.js` (requires `../server` and `../config/tenantConfig`)
5. `server/controllers/auth.controller.js` (requires `../server` and `../config/tenantConfig`; issues JWT with `tenant` claim)
6. `server/controllers/authController.js` (requires `../server` and `../config/tenantConfig`; legacy auth parity)
7. `server/app.js` (registers `./routes/nexoraai.routes` and `./routes/chatbot.routes`)
8. `server/index.js` (runs `validateConfig` from `../chatbot/semantic` on startup)

**Why these must deploy together**:
- Deploying `server.js`, `authJwt.js`, or `dbMiddleware.js` without `tenantConfig.js` causes immediate `MODULE_NOT_FOUND` startup/request failures.
- Deploying `authJwt.js` without `auth.controller.js` / `authController.js` breaks **all ERP logins**, because tokens minted without a `tenant` claim fail `verifyToken` (`401 Unauthorized: Token missing valid tenant binding`).
- Deploying `chatbot.controller.js` without `chatbot/nlp-engine/` crashes `server/app.js` on startup (`Cannot find module '../../chatbot/nlp-engine/integration'`).

---

## 3. Shared Dependencies Requiring Separate Review

1. **`server/server.js` (Global DB Pool Manager)**:
   - Used by virtually every ERP controller and model (`getConnection(req)`).
   - Now caches pools per tenant, intercepts `pool.close()` as a no-op, and sets `encrypt: process.env.DB_ENCRYPT === 'true' || true` (line 29).
   - **Review needed**: Verify whether live MSSQL accepts `encrypt: true` (with `trustServerCertificate: true`) and confirm shared pool reuse + no-op `close()` do not alter transaction or error behavior in existing ERP models.
2. **`server/middleware/authJwt.js` & `server/controllers/auth.controller.js` (Global ERP Auth)**:
   - `verifyToken` is imported by dozens of ERP controllers (e.g., `salesorder.controller.js`, `reports.controller.js`, `advpayment.controller.js`, `approvalinbox.controller.js`, etc.).
   - Enforces `decoded.tenant` and rejects `x-database` header mismatches with `403`.
   - **Review needed**: Confirm all live client apps send matching `x-database` headers and re-authenticate cleanly after deployment.
3. **`server/config/tenantConfig.js` (Tenant Allowlist)**:
   - Hardcodes 7 database names plus `DB_NAME`, `LIVE_DB`, `DEMO_DB`.
   - **Review needed**: Confirm **every** active tenant database used on the live server (e.g., `efs_live_db`, `energy_live_db`, `login_db` in `web.config`, etc.) is either in `ALLOWED_TENANT_DATABASES` or configured in `DB_NAME`/`LIVE_DB`/`DEMO_DB`. Any unlisted tenant will be rejected across ERP and chatbot APIs.
4. **`server/app.js` & `server/index.js` (App Entry & Route Mounting)**:
   - Shared across the entire ERP backend. `server/index.js` runs `validateConfig(pool)` against `DB_NAME || DB_DATABASE || 'efs_live_db'` at startup (non-blocking warning on failure).
5. **Shared ERP Models & Controllers Used by Chatbot**:
   - `server/controllers/reports.controller.js` (called by `nexoraai.controller.js`)
   - `server/models/User.js` (called by `chatbot.controller.js`)
   - `server/models/JournalEntry.js` (called by `chatbot/domain-packs/energy-fitness/reports/runner.js`)
   - `server/models/SalesInvoice.js` (called by `customerAging.handler.js`)
   - `server/models/DashboardData.js` (called by `outstandingSummary.handler.js`)
   - `server/models/Target.js` (called by `employeeTarget.handler.js`)

---

## 4. Unrelated Files That Must NOT Be Included

Do **not** include the following in a chatbot deployment commit/package:

1. **Unrelated ERP Working-Tree Changes (Class G)**:
   - Modified ERP models/controllers/routes in `server/models/`, `server/controllers/`, `server/routes/` (e.g., `Stocks.js`, `SalesOrderItems.js`, `PurchaseReceipt.js`, `PurchaseOrder.js`, `PurchaseInvoice.js`, `PaymentMeans.js`, `IncomingPayments.js`, `FreightSetup.js`, `DashboardData.js`, `Contra.js`, `ChartAccount.js`, `ApprovalInbox.js`, `SalesOrder.js`, `SalesDelivery.js`, `InternalReconciliation.js`, `SalesQuotation.js`, `ServicePMS.js`, `BusinessPartner.js`, `salesorder.controller.js`, `salesinvoice.controller.js`, `salescredit.controller.js`, `reports.controller.js`, `purchaseinvoice.controller.js`, `purchasecreditmemo.controller.js`, `incomingpayments.controller.js`, `freightsetup.controller.js`, `dashboard.controller.js`, `contra.controller.js`, `approvalinbox.controller.js`, `salesquotation.controller.js`, `outgoingpayments.controller.js`, `salesdelivery.controller.js`, `businesspartner.controller.js`, `reports.routes.js`, `incomingpayments.routes.js`, `contra.route.js`, `salesdelivery.routes.js`, etc.).
2. **Experimental Models, Datasets, & Training/Scratch Artifacts (Class E)**:
   - `chatbot/nlp-engine/models/experimental/` (`1.2.0-exp1`, `1.3.0-exp1`, `1.4.0-exp1`, `1.5.0-exp1`) and `models/intent-model.phase3.json` (unless shadow mode in non-prod staging explicitly tests `1.4.0-exp1`).
   - `chatbot/nlp-engine/datasets/` and `chatbot/nlp-engine/scratch/`
   - `chatbot/nlp-engine/storage/` (`canary-control.json*`, `canary-metrics*.jsonl`, `canary-session-state*.json`)
   - `chatbot/nlp-engine/tools/canary-cli.js`
   - `chatbot/domain-packs/_sample-retail/` and `chatbot/nlp-engine/domain-packs/fixtures/`
   - `chatbot/chatbot.log`
   - Root `scratch/`, `scratch_*.json`, `env.txt`, `backups/*.sql`, `uploads/`, `server/uploads/`
3. **Secrets & Environment Files**:
   - `.env` (already in `.gitignore` via `*.env`) and any credentials.
4. **Tests & Audit Reports (Class F — optional for repo, not needed on live runtime)**:
   - `chatbot/nlp-engine/tests/*`, `docs/chatbot/tests/*`, `PHASE_*.md`, `chatbot/nlp-engine/PHASE_*.md`.

---

## 5. Environment Configuration Requirements (Names Only)

Observed `process.env.*` references across `server/` and `chatbot/` (no values displayed):

### 5.1 Core ERP, Database & Authentication
- `NODE_ENV` (must be `production` on live)
- `PORT`
- `API_BASE`
- `TZ`
- `DB_USER`
- `DB_PASSWORD`
- `DB_SERVER`
- `DB_PORT`
- `DB_NAME`
- `DB_DATABASE` (fallback in `server/index.js`)
- `DB_USERNAME_TABLE`
- `DB_ENCRYPT`
- `DB_TRUST_SERVER_CERTIFICATE`
- `DB_POOL_MAX`, `DB_POOL_MIN`, `DB_POOL_IDLE_TIMEOUT`
- `DB_CONNECTION_TIMEOUT`, `DB_REQUEST_TIMEOUT`
- `LIVE_DB`, `DEMO_DB` (dynamically added to `ALLOWED_TENANT_DATABASES` in `tenantConfig.js`)
- `db_name` (lowercase lookup observed in `server/`)
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `JWT_COOKIE_EXPIRES_IN`

### 5.2 Production Chatbot Controls
- `CHATBOT_REPORTS_ENABLED` (`'true'` to enable the 6 financial/GL catalog reports in `nlu-core` & capability summary)
- `CHATBOT_GENERIC_QUERY_ENABLED` (`'true'` to enable deterministic generic list/count queries)
- `CHATBOT_ALLOW_RAW_SELECT` (**MUST be `'false'` or unset in production**; allows superusers to run validated raw `SELECT` queries)
- `CHATBOT_LLM_MODE` (`'off'`, `'fallback'` [default], or `'primary'`)
- `LLM_API_KEY` or `OPENAI_API_KEY` (optional; if unset, `parseSpecWithLlm` returns `null` and `keywordFallback` handles parsing offline)
- `LLM_MODEL` (optional; defaults to `'gpt-4o-mini'`)

### 5.3 Experimental NLP Shadow & Telemetry Controls
- `CHATBOT_SHADOW_MODE_ENABLED` (**keep `'false'` or unset in production**; also hard-gated by `NODE_ENV !== 'production'`)
- `CHATBOT_SHADOW_MAX_CONCURRENCY` (optional, default `10`)
- `CHATBOT_SHADOW_TIMEOUT_MS` (optional, default `500`)
- `CHATBOT_SHADOW_SAMPLING_RATE` (optional, default `1.0`)
- `CHATBOT_TELEMETRY_SALT` (required >= 16 chars if shadow tenant telemetry HMAC hashing is enabled; safe no-op `null` otherwise)

### 5.4 Other ERP Runtime Variables Referenced in `server/`
- `fileUrl`, `BACKUP_PATH`, `EMAIL_USER`, `MAILTRAP_HOST`, `MAILTRAP_PORT`, `MAILTRAP_USER`, `MAILTRAP_PASS`, `PLAYWRIGHT_BROWSERS_PATH`, `PUPPETEER_EXECUTABLE_PATH`

### 5.5 Runtime & Database Prerequisites
- **Node.js Runtime**: Requires Node.js supporting `crypto.randomUUID()` (Node >= 14.17 / 18+ LTS recommended; `node:test` for running test suites requires Node >= 18/20).
- **NPM Packages**: All `chatbot/` and `chatbot/nlp-engine/` runtime imports use Node built-ins plus `axios`, `dotenv`, `jsonwebtoken`, `mssql` — all already declared in `package.json`. No new npm packages required.
- **Filesystem Permissions**: Node process needs write permission for `chatbot/chatbot.log` and `chatbot/nlp-engine/storage/` (created by `CanaryRunner` constructor on import).
- **Database Schema Prerequisites (Separate from Code Deploy)**:
  - Run `docs/chatbot/sql/create_all_chatbot_tables.sql` (idempotent `IF NOT EXISTS`) on each active tenant DB to ensure:
    - `dbo.chatbot_conversations`
    - `dbo.chatbot_messages` (including `[payload]` column)
    - `dbo.chatbot_shares`
    - `dbo.chatbot_recent_entities`
  - Optional: `dbo.chatbot_logs` (queried/inserted by `chatbot/logger.js`; gracefully falls back to `chatbot/chatbot.log` if absent).
  - Existing ERP stored procedures/tables expected by handlers and semantic validation: `getCustomerAging_new`, `sp_GetGeneralLedgerReport`, `GetWarehouseStocksByItemId`, `users_menu_access`, `menu_settings`, `businesspartners`, `journal_entry`, `journal_entry_accounting`, `sales_orders`, `sales_orders_items`, `purchase_orders`, `sales_invoice`, `employee`, `items`, `stocks`, `warehouses`, `branch_details`, `chart_accounts`.

---

## 6. Compatibility, Remote Conflict, and Security Risks

### 6.1 Remote Conflict Risk (27 Commits Behind `origin/main` + `git pull` Workflow)
- **Inspection Limitation**: Git commands were strictly prohibited by audit rules, so the exact diff of the 27 remote commits on `origin/main` and exact `git status` of local files could **not** be inspected.
- **Evidence-Based Conflict Surface**: Because `git pull` on the live server pulls the entire repository history and the local tree holds both chatbot work and unrelated ERP changes (`07-11-2026` / `02-11-2026` timestamps), merging/pushing directly from this working tree risks conflicts or unintended overwrites in:
  - `server/app.js` (ERP route additions/reordering vs lines 423–424 chatbot mounts)
  - `server/server.js`, `server/middleware/authJwt.js`, `server/middleware/dbMiddleware.js`, `server/controllers/auth.controller.js`, `server/controllers/authController.js` (any remote ERP changes to DB pooling, login, or JWT handling)
  - `server/controllers/reports.controller.js` and `server/models/*` (`SalesInvoice.js`, `JournalEntry.js`, `DashboardData.js`, `Target.js`)
  - `package.json` / `package-lock.json`
- **Operational `git pull` Risk**: Untracked runtime artifacts (`chatbot/chatbot.log`, `chatbot/nlp-engine/storage/*`) or modified `package-lock.json` on the live server can block `git pull` if committed/tracked inconsistently.

### 6.2 Compatibility & Functional Risks
1. **Multi-Tenant `req` Context Omission in `chatbot.controller.js` (High Compatibility Risk for Multi-Tenant Deployments)**:
   - In `chatbot.controller.js` line 105 (`runChatbotPipeline`), `context` is `{ pool, user, startTime }` — `req` is **not** passed (unlike `getMessagePage` and `exportMessageTable` which pass `req`).
   - Downstream handlers/runners that call ERP models (`outstandingSummary.handler.js` -> `DashboardData.getCustomerOutstanding(req)`, `employeeTarget.handler.js` -> `Target.getTargetReport(..., req)`, `customerAging.handler.js` -> `SalesInvoice.getCustomerAging(..., effectiveReq)`, `reports/runner.js` -> `JournalEntry.*`) fall back to `process.env.DB_NAME || 'efs_live_db'` when `context.req` is absent.
   - Impact: Single-tenant deployments matching `DB_NAME` work; multi-tenant sessions on another tenant DB will query `DB_NAME`/`efs_live_db` for those specific intents/reports (or fail if `DB_NAME` is unset and `'efs_live_db'` is unavailable).
2. **JWT Breaking Change for Active Sessions**:
   - `authJwt.js` rejects any JWT missing `decoded.tenant`. Users already logged in prior to deployment will receive `401` and must log in again.
3. **`server/server.js` Forced TLS (`encrypt: true`)**:
   - Line 29 (`encrypt: process.env.DB_ENCRYPT === 'true' || true`) always evaluates to `true`, ignoring `DB_ENCRYPT=false`. Meanwhile `server/index.js` line 36 uses `encrypt: false`. Must be verified against live SQL Server before deploying `server/server.js`.
4. **`tenantConfig.js` Whitelist Coverage**:
   - If live uses a tenant DB name not in `ALLOWED_TENANT_DATABASES` and not equal to `DB_NAME`/`LIVE_DB`/`DEMO_DB` (e.g., `login_db` seen in `web.config`, or `EFCTEST0104`), `getCanonicalTenant` will return `null` and block connections.
5. **Can Experimental NLP Be Left Inactive Safely?**:
   - **Yes, behaviorally**: `shadowRunner` is disabled when `NODE_ENV === 'production'` or `CHATBOT_SHADOW_MODE_ENABLED !== 'true'`, and `nluCore.understand()` handles all production `/api/chatbot/ask` requests using the existing pipeline.
   - **With deployment coupling**: `chatbot/nlp-engine/` runtime files (Section 2.2) **must** still be deployed because `chatbot.controller.js` line 17 imports `../../chatbot/nlp-engine/integration` unconditionally at startup.

### 6.3 Security Risks
1. **Plaintext Password Logging in `server/index.js` (Line 21)**:
   - Existing `server/index.js` prints `process.env.DB_PASSWORD` (and `MAILTRAP_PASS`, `DB_USER`, `DB_SERVER`) to stdout on startup, and `server/app.js` line 86 exposes `NODE_ENV`, `API_BASE`, and `DB_USER` on `GET /`.
2. **Committed Secrets in `web.config` & `server/app.js`**:
   - `web.config` contains `<appSettings>` database/JWT/SMTP values and `server/app.js` line 21 has a hardcoded `express-session` secret placeholder.
3. **Unauthenticated `GET /api/nexoraai/modules` & Legacy SQL Interpolation in `auth.controller.js` / `authController.js`**:
   - `/api/nexoraai/modules` has no `verifyToken` (returns static module metadata only, no DB data).
   - Existing `auth.controller.js` lines 49, 89, 244, 283 still use string interpolation in SQL queries (pre-existing ERP code, not introduced by chatbot, but in a shared file).
4. **Raw SQL Admin Toggle (`CHATBOT_ALLOW_RAW_SELECT`)**:
   - If enabled in `.env`, allows admin users (`is_super_user === 1`, `role === 'admin'`, or IDs `1`/`21`) to run validated `SELECT` statements via `genericQueryHandler.js`. Must remain disabled (`false`/unset) in live production.

---

## 7. Staging Verification Checklist

*(Note: No automated or live tests were executed during this strictly read-only audit.)*

Before deploying to live, verify the following on a staging environment (e.g., `efs_test_db`) after merging chatbot changes onto a clean branch reconciled with `origin/main`:

1. **Startup & Boot Health**:
   - Start server with `NODE_ENV=production`, `CHATBOT_SHADOW_MODE_ENABLED=false`, `CHATBOT_ALLOW_RAW_SELECT=false`.
   - Confirm Express boots cleanly with zero `MODULE_NOT_FOUND` errors, `[Nexora Semantic Loader]` succeeds, and MSSQL connects with `server/server.js` TLS settings (`encrypt: true`, `trustServerCertificate: true`).
2. **Shared ERP Auth & Tenant Isolation Regression**:
   - Log in via `POST /api/login` with valid credentials and `x-database` matching staging DB; confirm JWT contains `tenant` claim.
   - Verify core ERP endpoints (Sales Order, Sales Invoice, Purchase Order, Reports, Company) work normally with the new token.
   - Verify cross-tenant tampering (`x-database: <other_db>` with Tenant A JWT) returns HTTP `403`.
   - Verify token without `tenant` claim returns HTTP `401`.
3. **Database Schema Verification (Non-Mutating)**:
   - Confirm `chatbot_conversations`, `chatbot_messages` (including `payload`), `chatbot_shares`, `chatbot_recent_entities` exist on staging DB (run `create_all_chatbot_tables.sql` on staging if missing).
4. **Production Chatbot Functional Parity**:
   - `POST /api/chatbot/ask`: test customer balance, vendor balance, customer aging (`getCustomerAging_new` parity with ERP report), ledger (`sp_GetGeneralLedgerReport`), pending sales/purchase orders, stock level, employee sales/targets, and enabled catalog reports (if `CHATBOT_REPORTS_ENABLED=true`).
   - Compare every numerical total returned by chatbot against the corresponding ERP screen/report for identical dates/inputs.
   - Test conversation CRUD (`GET/POST/PATCH/DELETE /api/chatbot/conversations`), `editMessage`, `regenerateMessage`, `setActiveVersion`, `createShare`/`getShare`/`revokeShare`, `saveFeedback`, `getMessagePage`, `exportMessageTable`.
5. **Fail-Closed Permission & Shadow Mode Verification**:
   - Test restricted user without `Accounts` or `Sales` menu access querying customer balance/sales -> verify `FORBIDDEN` response.
   - Test unauthenticated `POST /api/chatbot/ask` and `POST /api/nexoraai/ask` -> verify HTTP `401`.
   - Verify `shadowRunner.getStatus()` reports `enabled: false, status: 'DISABLED'` when `NODE_ENV=production`.
6. **Offline Automated Suites**:
   - Run `node --test chatbot/nlp-engine/tests/*.test.js` and `docs/chatbot/tests/*.test.js` (offline suites) on the merged staging branch and confirm 100% pass.

---

## 8. Rollback Procedure

No destructive database schema changes are introduced by this deployment (all chatbot tables are additive). Rollback is purely code + environment configuration:

### 8.1 Instant Zero-Code Feature Rollback (`.env` + Restart)
If a chatbot feature flag causes issues while core ERP and auth are healthy:
1. Set in `.env` on live server:
   - `CHATBOT_SHADOW_MODE_ENABLED=false`
   - `CHATBOT_GENERIC_QUERY_ENABLED=false`
   - `CHATBOT_REPORTS_ENABLED=false`
   - `CHATBOT_ALLOW_RAW_SELECT=false`
   - `CHATBOT_LLM_MODE=off`
2. Restart the Node.js / IIS `iisnode` application pool.

### 8.2 Full Git Code Rollback on Live Server
If any regression occurs in shared `server/` files (`server.js`, `authJwt.js`, `auth.controller.js`, `app.js`, `tenantConfig.js`) or chatbot routes:
1. Record the pre-deployment commit hash before running `git pull` on live (`git rev-parse HEAD`).
2. To roll back on live:
   - Preferred on `main`: revert the chatbot deployment merge commit in `origin/main` and run `git pull` on the live server, **OR**
   - Emergency local restore on live server: `git reset --hard <PRE_DEPLOY_COMMIT_SHA>` (only if no local uncommitted changes exist on live).
3. Restart Node.js / IIS (`iisnode`) worker process.
4. Confirm `/api/ping`, `/api/login`, and one core ERP report endpoint return HTTP `200` / `204`.
5. Note: Any JWTs issued during the brief new deployment remain valid or expire at midnight IST (if rolling back to pre-Phase-5.5.18 `authJwt.js`, tokens with `tenant` claim remain backward-compatible with `jwt.verify`).
6. No database table rollback is needed (`chatbot_*` tables are additive and unused by core ERP).

---

## 9. Final Deployment Recommendation

### Verdict: **CONDITIONALLY READY**
*(Ready once packaged on a clean chatbot+security branch reconciled with `origin/main` and verified in staging; **NOT READY** to deploy the current dirty working tree directly via `git pull`.)*

### Mandatory Conditions Before Live `git pull`
1. **Isolate from Dirty Working Tree & Reconcile 27 Remote Commits**: Create a clean commit/PR containing only Section 2 files (excluding Section 4 unrelated ERP edits, `scratch/`, `backups/`, `uploads/`, and experimental artifacts), merge/rebase cleanly against `origin/main`, and verify zero merge conflicts in `server/app.js`, `server/server.js`, `server/middleware/authJwt.js`, `server/controllers/auth.controller.js`, and `package.json`.
2. **Verify Live Tenant Whitelist & MSSQL Encryption**: Confirm all live database names are included in `server/config/tenantConfig.js` (or `DB_NAME`/`LIVE_DB`/`DEMO_DB`), and verify live SQL Server compatibility with `encrypt: true` in `server/server.js` line 29.
3. **Verify Chatbot Database Tables**: Ensure `docs/chatbot/sql/create_all_chatbot_tables.sql` has been applied to all live tenant databases using chatbot persistence/suggestions.
4. **Coordinate Session Re-Login**: Plan deployment off-hours or notify users that active sessions created prior to `authJwt.js` deployment will receive `401` and require re-login.
5. **Confirm Production `.env` Flags**: Ensure `NODE_ENV=production`, `CHATBOT_SHADOW_MODE_ENABLED=false`, and `CHATBOT_ALLOW_RAW_SELECT=false`.
6. **Multi-Tenant Handler Note**: If deploying for multiple simultaneous tenants on one backend instance, review/fix `context.req` propagation in `chatbot.controller.js` (`runChatbotPipeline` line 105) before enabling multi-tenant chatbot access for aging, outstanding summary, employee targets, and catalog reports.
7. **Complete Staging Checklist**: Execute Section 7 staging verification on `efs_test_db` and confirm ERP + chatbot parity before live `git pull`.
