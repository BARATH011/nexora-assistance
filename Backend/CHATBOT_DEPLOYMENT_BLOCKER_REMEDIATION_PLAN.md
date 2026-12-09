# Chatbot Deployment Blocker Remediation Plan (Phase 5.6.4)

**Investigation Date**: 2026-11-27  
**Mode**: Strictly Read-Only Code Investigation (Zero source edits, zero Git commands, zero DB mutations, zero package changes, zero test execution)  
**Reference**: [CHATBOT_LIVE_DEPLOYMENT_READINESS_AUDIT.md](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/CHATBOT_LIVE_DEPLOYMENT_READINESS_AUDIT.md)

---

## Executive Summary

Source-level investigation of the five deployment blockers and four runtime/dependency areas confirms **three code/config fixes required before live deployment (Category A)**, **four environment/staging verifications required before `git pull` (Category B)**, **two low-risk optional hardening improvements (Category C)**, and **several unrelated pre-existing ERP/experimental issues that must stay excluded from this deployment (Category D)**.

No database schema or data changes are executed by this plan. For tenant databases that do not yet have chatbot persistence tables, the existing idempotent DDL script (`docs/chatbot/sql/create_all_chatbot_tables.sql`) is identified separately for manual execution by a DBA.

---

## Category A — Must Fix Before Live Deployment

### A1. Missing `req` Propagation in `chatbot.controller.js` & Hardcoded `DB_NAME` Override in `reports/runner.js` and `customerAging.handler.js`

- **Exact Files & Functions**:
  - `server/controllers/chatbot.controller.js`: `runChatbotPipeline()` (lines 60–196), `exports.ask()` (lines 284–294), `exports.editMessage()` (lines 562–568, 610–616), `exports.regenerateMessage()` (lines 686–692, 725–731)
  - `chatbot/nlu-core/index.js`: `understand()` (lines 224–528, specifically report calls at lines 358–361 & 432–435)
  - `chatbot/domain-packs/energy-fitness/handlers/customerAging.handler.js`: `handleCustomerAging()` (lines 47–151)
  - `chatbot/domain-packs/energy-fitness/reports/runner.js`: `runReport()` (lines 20–283)
  - `chatbot/domain-packs/energy-fitness/handlers/outstandingSummary.handler.js`: `handleOutstandingSummary()` (lines 8–11)
  - `chatbot/domain-packs/energy-fitness/handlers/employeeTarget.handler.js`: `handleEmployeeTarget()` (lines 10–42)
- **Current Implementation & Line Numbers**:
  - `chatbot.controller.js`:
    - `runChatbotPipeline` (line 60) accepts `{ pool, user, userId, convId, cleanMessage, isEntityChoice, choiceEntity, choiceCode, choicePendingSpec }` — `req` is omitted.
    - Line 86 calls `nluCore.understand(cleanMessage, 'energy-fitness', { pool, user, userId, convId, ... })` without `req`.
    - Line 105 creates `const context = { pool, user, startTime };` and passes it to `compileAndExecuteSpec(spec, context)` (line 110) without `req`.
    - By contrast, `getMessagePage` (line 965) and `exportMessageTable` (line 1036) **do** pass `req` in `context`.
  - `customerAging.handler.js` (lines 143–151): constructs `effectiveReq` using `req?.headers?.['x-database'] || process.env.DB_NAME || 'efs_live_db'` and calls `SalesInvoice.getCustomerAging(filters, effectiveReq)`.
  - `reports/runner.js` (lines 20–26): ignores `context.req` entirely, hardcodes `const dbName = process.env.DB_NAME;`, and passes `{ headers: { 'x-database': dbName }, user: user || { id: 1, name: 'Admin', is_super_user: 1 } }` to `JournalEntry.getTrialBalance` / `getProfitLossStatement` / `getBalanceSheet` / `getExpenditureConsolidate` / `getExpenditureConsolidateBranchwise`.
- **Root Cause**:
  1. `runChatbotPipeline` drops `req` before calling `nluCore.understand` and `compileAndExecuteSpec`, leaving `context.req === undefined` on `ask`, `editMessage`, and `regenerateMessage`.
  2. `reports/runner.js` constructs a synthetic `req` from `process.env.DB_NAME` instead of forwarding `context.req` (or `context.pool` / `req.tenant`).
- **Actual Impact on Existing ERP & Multi-Tenant Chatbot**:
  - Existing non-chatbot ERP routes are unaffected.
  - **In multi-tenant chatbot deployments** (or whenever `DB_NAME` is unset or differs from the user's JWT tenant):
    - `customerAging.handler.js` executes `bp_opening_items` against `context.pool` (user's authenticated tenant) while `SalesInvoice.getCustomerAging()` executes `getCustomerAging_new` against `process.env.DB_NAME || 'efs_live_db'` — causing **cross-tenant data mismatch** on `ask`/`edit`/`regenerate`.
    - All 5 `JournalEntry`-backed catalog reports in `runner.js` (`balance_sheet`, `trial_balance`, `profit_and_loss_statement`, `expenditure_consolidate_report`, `expenditure_branch_wise_consolidate_report`) either throw `"Database name is missing in headers."` (if `DB_NAME` is unset) or read `process.env.DB_NAME` instead of the authenticated user's `req.tenant`.
    - Direct invocations of `outstandingSummary.handler.js` (`DashboardData.getCustomerOutstanding(req)`) or `employeeTarget.handler.js` (`Target.getTargetReport(..., req)`) without `context.req` fall back to `process.env.DB_NAME || 'efs_live_db'` in `server.js` line 73 and skip user department filtering (`req?.user?.id` is `undefined`).
- **Minimum Safe Correction**:
  1. Pass `req` into `runChatbotPipeline({ req, pool, user, ... })` in `chatbot.controller.js` (`ask` line 284, `editMessage` lines 562 & 610, `regenerateMessage` lines 686 & 725), pass `req` into `nluCore.understand(...)` (line 86), and include `req` in `context` at line 105 (`{ pool, user, req, startTime }`).
  2. In `chatbot/domain-packs/energy-fitness/reports/runner.js` lines 20–26, derive `req` from `context.req` first (`const tenantDb = req?.tenant || req?.dbName || req?.headers?.['x-database'] || process.env.DB_NAME;`) and attach `pool: context.pool` / `tenant: tenantDb` (preserving `req.user` from `context.user || context.req?.user`), so `JournalEntry.*` reuses the already-authenticated tenant pool via `getConnection(req)`.
  3. In `customerAging.handler.js` lines 143–149, preserve `pool`, `tenant`, and `dbName` on `effectiveReq` (`pool: req?.pool || pool`, `tenant: req?.tenant || req?.dbName`, `'x-database': req?.tenant || req?.headers?.['x-database'] || process.env.DB_NAME || 'efs_live_db'`).
- **Other Files Requiring Modification**: None beyond the 3 files above (`server/controllers/chatbot.controller.js`, `chatbot/domain-packs/energy-fitness/reports/runner.js`, `chatbot/domain-packs/energy-fitness/handlers/customerAging.handler.js`).
- **Regression Tests Required**:
  - Multi-tenant isolation test verifying `ask()` for `GET_CUSTOMER_AGING` and the 5 `JournalEntry` catalog reports routes `getConnection(req)` strictly to the JWT-bound tenant (`efs_test_db` vs `cprofit_db`) and never falls back to `DB_NAME` when `req.tenant` is present.
  - Existing offline tests (`offline_mode.test.js`, `reports_catalog.test.js`, `phase5518-tenant-isolation.test.js`).
- **Staging / Live Verification Required**: Yes — verify on staging with a secondary tenant JWT and unset/different `DB_NAME`.

---

### A2. Forced MSSQL Encryption (`|| true`) in `server/server.js`

- **Exact File & Function**:
  - `server/server.js`: `getSqlSettings(database)` (lines 16–35)
- **Current Implementation & Line Numbers**:
  ```js
  // server/server.js lines 28-31
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true' || true, // Required for Azure
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false', // Set true for local dev
  },
  ```
- **Root Cause**:
  - The expression `process.env.DB_ENCRYPT === 'true' || true` is a boolean tautology: it **always** evaluates to `true` even when `DB_ENCRYPT=false` or `DB_ENCRYPT` is unset.
  - By contrast, `server/index.js` line 36 (`validateConfig` startup connection) and `server/models/lowStockAlertJob.js` line 28 both configure `options: { encrypt: false, trustServerCertificate: true }`, and `.env` does not define `DB_ENCRYPT`.
- **Actual Impact on Existing ERP Functionality**:
  - **CRITICAL GLOBAL IMPACT**: `getConnection(req)` in `server/server.js` is used by every ERP controller and model.
  - If the live MSSQL server has encryption disabled, lacks TLS 1.2 support compatible with `mssql@8.0.2` (`tedious`), or rejects encrypted TDS handshakes, deploying `server/server.js` with `|| true` will cause **all ERP and chatbot database connections to fail**.
- **Minimum Safe Correction**:
  - Replace line 29 in `server/server.js` with env-controlled behavior matching existing ERP defaults:
    - `encrypt: process.env.DB_ENCRYPT === 'true',` (defaults to `false` when `DB_ENCRYPT` is unset, matching `server/index.js:36` and `lowStockAlertJob.js:28`, while enabling `DB_ENCRYPT=true` when connecting to Azure SQL).
  - Also update `server/index.js` line 36 (`sqlSettings`) to read `encrypt: process.env.DB_ENCRYPT === 'true'` and `trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false'` (or reuse `getSqlSettings` from `./server`) so startup validation and runtime pools match.
- **Other Files Requiring Modification**: `server/server.js` (required); `server/index.js` (recommended for consistency).
- **Regression Tests Required**:
  - Update/run `chatbot/nlp-engine/tests/phase5519-connection-pool.test.js` (check `getSqlSettings()` default and `DB_ENCRYPT=true` override).
- **Staging / Live Verification Required**: **Mandatory** — test `getConnection()` against both staging SQL Server and confirm live SQL Server TLS configuration (`DB_ENCRYPT` setting in live `.env`).

---

### A3. Plaintext Sensitive Environment-Variable Logging in `server/index.js`

- **Exact File & Function**:
  - `server/index.js`: `app.listen(PORT, () => { ... })` startup callback (lines 8–43)
- **Current Implementation & Line Numbers**:
  - Line 14: `console.log("DB_USERNAME_TABLE:", process.env.DB_USERNAME_TABLE)`
  - Lines 15–18: logs `MAILTRAP_HOST`, `MAILTRAP_PORT`, `MAILTRAP_USER`, and **`process.env.MAILTRAP_PASS`** (line 18)
  - Lines 19–21: logs `process.env.DB_USER`, `process.env.DB_SERVER`, and **`process.env.DB_PASSWORD`** (line 21)
- **Root Cause**:
  - Legacy developer debug `console.log` statements were left in `server/index.js` (which was also edited for chatbot semantic startup validation at lines 28–42).
- **Actual Impact on Existing ERP Functionality**:
  - Does not break runtime execution, **but** writes the live MSSQL password (`DB_PASSWORD`) and SMTP password (`MAILTRAP_PASS`) in plaintext into Windows/PM2/`iisnode` stdout log files on every server boot/restart.
- **Minimum Safe Correction**:
  - Remove lines 18 (`MAILTRAP_PASS`) and 21 (`DB_PASSWORD`) — and optionally redact `MAILTRAP_USER` / `DB_USER` — in `server/index.js` (replacing with presence boolean if needed, e.g. `Boolean(process.env.DB_PASSWORD)`).
- **Other Files Requiring Modification**: None for startup logging (`server/index.js` only). *(See Category D for pre-existing token/password logs in unrelated ERP endpoints.)*
- **Regression Tests Required**:
  - Boot-smoke check confirming server starts cleanly and stdout contains zero secret values.
- **Staging / Live Verification Required**: Verify startup logs on staging (`iisnode` / console) contain no credentials.

---

## Category B — Must Verify on Staging (Before Live `git pull`)

### B1. JWT Tenant Claim Enforcement & Compatibility With Existing ERP Sessions

- **Exact Files & Functions**:
  - `server/middleware/authJwt.js`: `verifyToken()` (lines 16–61), `authenticate()` (lines 64–66)
  - `server/controllers/auth.controller.js`: `signup()` (lines 16–62), `login()` (lines 64–175), `protect()` (lines 180–268), `signToken()` (lines 348–358), `createSendToken()` (lines 360–425)
  - `server/controllers/authController.js`: `signup()` (lines 10–45), `login()` (lines 47–77), `protect()` (lines 79–131), `signToken()` (lines 148–157), `createSendToken()` (lines 159–187)
- **Current Implementation & Line Numbers**:
  - `authJwt.js` lines 36–39 require `getCanonicalTenant(decoded.tenant || decoded.database)` to be non-null; lines 42–50 reject differing `x-database` headers with `403`.
  - `auth.controller.js` `signToken(id, tenant)` (line 352) embeds `{ id, tenant: canonicalTenant, loginDate }`.
  - `authController.js` `signToken(id, tenant)` (line 150) embeds `{ id, tenant: canonicalTenant }`, **but** `authController.js` `login`/`signup` still call `getConnection()` without `req` (lines 21, 54) and `createSendToken(user, res)` without `req` (lines 37, 69), while its `protect()` (lines 79–131) lacks tenant claim validation.
- **Root Cause**:
  - Phase 5.5.18 added cryptographic JWT-to-tenant binding to `authJwt.js` and `auth.controller.js` (and `signToken` in `authController.js`).
- **Actual Impact on Existing ERP Functionality**:
  1. **Active Sessions**: Any JWT issued **before** deployment lacks `decoded.tenant`/`decoded.database` and will immediately fail `verifyToken` with `401 Unauthorized: Token missing valid tenant binding.`, forcing active users to re-login. (Existing `auth.controller.js` tokens already expire daily at midnight IST via `loginDate`).
  2. **Atomic Bundle Requirement**: `authJwt.js`, `auth.controller.js`, `authController.js`, and `tenantConfig.js` MUST deploy together; deploying `authJwt.js` without `auth.controller.js` locks out all new logins.
  3. **Frontend Header Compatibility**: If any ERP client omits `x-database` (safe — `verifyToken` uses `decoded.tenant`) vs sends an alias like `demo` or a different DB than the login token, `verifyToken` rejects with `403`.
- **Minimum Safe Correction**:
  - Deploy `authJwt.js` + `auth.controller.js` + `authController.js` + `tenantConfig.js` together during an off-hours maintenance window (or after midnight IST).
  - Verify whether `authController.js` is imported anywhere in live routes (search showed only `auth.routes.js` imports `./auth.controller`); if unused, keep synchronized or leave `authController.js` updated.
- **Regression Tests Required**:
  - `chatbot/nlp-engine/tests/phase5518-tenant-isolation.test.js` + staging ERP login + ERP CRUD smoke tests (`salesorder`, `reports`, `company`).
- **Staging / Live Verification Required**: **Mandatory** — test ERP login flow, `x-database` headers sent by live frontend, and token claims on staging.

---

### B2. Production Tenant Database Whitelist Completeness (`server/config/tenantConfig.js`)

- **Exact File & Function**:
  - `server/config/tenantConfig.js`: `ALLOWED_TENANT_DATABASES` (lines 9–28), `getCanonicalTenant()` (lines 36–53)
- **Current Implementation & Line Numbers**:
  - Hardcodes 7 names (`efs_live_db`, `bps_db`, `mazain_db`, `energy_live_db`, `cprofit_db`, `haima_live_db`, `efs_test_db`) plus `process.env.DB_NAME`, `process.env.LIVE_DB`, `process.env.DEMO_DB` (lines 9–28).
  - Enforces `/^[a-z0-9_]{1,64}$/` on lowercased trimmed input (lines 40–45).
- **Other Database Identifiers Observed in Codebase**:
  - `process.env.DB_DATABASE` fallback in `server/index.js` line 34 (not added in `tenantConfig.js`).
  - `login_db` in `web.config` line 23 (`DB_NAME` under IIS `appSettings`).
  - `demo` alias in legacy `server/middleware/setDatabase.js` line 25 (maps `demo` -> `bps_db`; middleware is commented out in `app.js` line 54).
  - `EFCTEST0104` commented out in `auth.controller.js` line 430.
  - `login_db_new` in `server/routes/auth.routes.js` line 95 (`RESTORE DATABASE` target, not routed through `getCanonicalTenant`).
- **Actual Impact on Existing ERP Functionality**:
  - If any live tenant database name (or `DB_DATABASE` if used instead of `DB_NAME`) is missing from `ALLOWED_TENANT_DATABASES`, **all logins, ERP APIs, and chatbot queries for that tenant fail** with `400`/`401`/`403`.
- **Minimum Safe Correction**:
  - Before live deployment, query `sys.databases` on the live SQL Server (read-only) and inspect live `.env` / `web.config` `DB_NAME` values to confirm 100% of active tenant DB names are in `ALLOWED_TENANT_DATABASES` (and add `process.env.DB_DATABASE` / comma-separated `ALLOWED_TENANTS` support in `tenantConfig.js` if multiple dynamic tenants exist).
- **Regression Tests Required**:
  - `phase5518-tenant-isolation.test.js` (validates whitelist + injection rejection).
- **Staging / Live Verification Required**: **Mandatory** — verify against live SQL Server database list and frontend tenant selector.

---

### B3. Unconditional NLP Integration Imports During Chatbot Controller Startup

- **Exact Files & Functions**:
  - `server/app.js` (line 424) -> `server/routes/chatbot.routes.js` (line 7) -> `server/controllers/chatbot.controller.js` (line 17)
  - `chatbot/nlp-engine/integration/index.js` (lines 8–12)
  - `chatbot/nlp-engine/core/classifier/model-registry.js` (lines 247–256)
  - `chatbot/nlp-engine/integration/canary-runner.js` (lines 113–121, 980)
- **Current Implementation & Line Numbers**:
  - `chatbot.controller.js` line 17 executes `const { shadowRunner } = require('../../chatbot/nlp-engine/integration');` unconditionally at top level.
  - `integration/index.js` eagerly loads `nlp-adapter.js` (-> `nlp-engine/index.js` -> `defaultModelRegistry` -> synchronous `fs.readFileSync` of `chatbot/nlp-engine/models/intent-model.json` [`1.1.0`] + `core/datasets/*` + `training/domain-training-config.js`) AND `canary-runner.js` (which calls `new CanaryRunner()` at module load time, synchronously creating `chatbot/nlp-engine/storage/` and reading `canary-session-state.json` if present) AND `non-production-executor.js` (which requires `../../../server/config/tenantConfig`, `../../specCompiler`, `../../permissionChecker`).
  - Meanwhile, `shadowRunner.dispatch()` (lines 149–153 of `shadow-runner.js`) is a no-op when `NODE_ENV === 'production'` or `CHATBOT_SHADOW_MODE_ENABLED !== 'true'`.
- **Actual Impact on Existing ERP Functionality**:
  - If `chatbot/nlp-engine/` files are omitted from deployment (or `models/intent-model.json` is missing, or `chatbot/nlp-engine/storage/` is not writable), **the entire Express server fails to start** (`MODULE_NOT_FOUND` / `ENOENT` / `EACCES` at `app.js` line 424), taking down the ERP!
- **Minimum Safe Correction**:
  - Either:
    - **Option 1 (Zero code change)**: Deploy the required `chatbot/nlp-engine/` runtime files (listed in Section "Runtime Dependency Matrix" below) and verify write permissions on `chatbot/nlp-engine/storage/` during staging; **OR**
    - **Option 2 (Cleaner isolation — Recommended)**: In `chatbot.controller.js` line 17 & lines 312–326, lazy-load `../../chatbot/nlp-engine/integration` ONLY when `process.env.CHATBOT_SHADOW_MODE_ENABLED === 'true' && process.env.NODE_ENV !== 'production'`, avoiding `intent-model.json` loading and `canaryRunner` filesystem side effects completely in production.
- **Regression Tests Required**:
  - Boot Express app with `NODE_ENV=production` and `CHATBOT_SHADOW_MODE_ENABLED=false`; run `phase5523-shadow-mode.test.js` and `offline_mode.test.js`.
- **Staging / Live Verification Required**: **Mandatory** — verify boot behavior and filesystem permissions on staging.

---

### B4. Chatbot Database Table Prerequisites & Per-Tenant Provisioning

- **Exact Files & Functions**:
  - `docs/chatbot/sql/create_all_chatbot_tables.sql` (lines 1–177)
  - `chatbot/conversationStorage.js` (`ensureConversation`, `saveMessage`, `getUserConversations`, `getConversationById`, `setActiveMessageVersion`, `createConversation`, `updateConversation`, `deleteConversation`, `getLastTurnFromDb`, `saveFeedback`, `createShare`, `getShareByToken`, `revokeShare`)
  - `chatbot/recentEntities.js` (`recordEntityUsage`, `getRecentOrSuggestedChips`)
  - `chatbot/outOfScopeManager.js` (lines 172–178)
  - `chatbot/logger.js` (lines 13–23, 66–80, 106–116)
- **Current Implementation & Prerequisites**:
  - Four tables are **hard prerequisites** for `/api/chatbot/*` features in `create_all_chatbot_tables.sql`:
    1. `dbo.chatbot_conversations`
    2. `dbo.chatbot_messages` (including `[payload] NVARCHAR(MAX) NULL` added by `ALTER` check at lines 78–86)
    3. `dbo.chatbot_shares`
    4. `dbo.chatbot_recent_entities`
  - One table is **optional** (`chatbot/logger.js`):
    5. `dbo.chatbot_logs` (if absent, `logger.js` silently catches the SQL error and logs to `chatbot/chatbot.log`).
  - **Which tenant databases require them**:
    - **Every tenant database whose users access `/api/chatbot/*`** (e.g., `efs_live_db`, `efs_test_db`, and any other live tenant DB enabled for chatbot). Because `getConnection(req)` isolates each tenant database, tables created only in `efs_live_db` will NOT exist in `energy_live_db`, `cprofit_db`, etc.
    - Existing ERP modules do **not** read or write any `chatbot_*` tables.
- **SQL For Manual DBA Execution (Only If Tables Are Missing on a Target Tenant DB)**:
  - Use the existing idempotent script `docs/chatbot/sql/create_all_chatbot_tables.sql` (which creates `chatbot_conversations`, `chatbot_messages` + `payload` column, `chatbot_shares`, `chatbot_recent_entities`, and indexes with `IF NOT EXISTS` guards).
  - *(Note: No database schema or data changes were executed during this audit.)*
- **Staging / Live Verification Required**: **Mandatory** — run read-only check (`SELECT name FROM sys.tables WHERE name LIKE 'chatbot_%'`) on staging (`efs_test_db`) and target live tenant DBs before cutover.

---

## Category C — Optional Improvements (Safe, Low Risk)

### C1. Redundant / Exposed Info on `GET /` & Weak Hardcoded `express-session` Secret in `server/app.js`
- **File & Lines**: `server/app.js` lines 20–25 (`secret: 'your_secret_key'`), lines 80–87 (`DB_PASSWORD` unused local variable at line 83; `app.get('/')` at lines 85–87 sends `NODE_ENV`, `API_BASE`, and `DB_USER` publicly and shadows the second `app.get('/')` at line 91).
- **Root Cause**: Legacy scaffolding left in `server/app.js`.
- **Actual ERP Impact**: `GET /` exposes `DB_USER` (`sa` or DB username) and `API_BASE`; `express-session` secret is static. (Note: JWT auth is used by ERP/chatbot APIs; `express-session` is only referenced in `auth.routes.js` `/logout` and commented `setDatabase.js`).
- **Minimum Safe Correction**: Move `session` secret to `process.env.SESSION_SECRET` (with fallback only in dev) and remove `DB_USER` from `GET /` response (after verifying no health monitor parses that exact string).

### C2. Eager Handler Imports in `chatbot/intentRegistry.js` & `Target.ensureTable()` Side Effect
- **File & Lines**: `chatbot/intentRegistry.js` lines 6–27 (requires all 22 handlers even though `specCompiler.js` only invokes 4 of them directly); `chatbot/domain-packs/energy-fitness/handlers/employeeTarget.handler.js` -> `server/models/Target.js` line 487 (`await this.ensureTable(req)` executes `CREATE TABLE` / `INSERT INTO menu_settings` if table missing).
- **Actual ERP Impact**: Minimal (`outOfScopeManager.js` only reads `INTENT_REGISTRY` metadata); `employeeTarget.handler.js` is not invoked by `specCompiler.js` currently.
- **Minimum Safe Correction**: No immediate change needed; if `employeeTarget.handler.js` is wired into `specCompiler.js` later, use a read-only query instead of `Target.ensureTable` or ensure `employee_targets` already exists.

---

## Category D — Unrelated Issues That Must NOT Be Included in This Deployment

1. **Unrelated ERP Module Modifications in Local Working Tree** (`server/models/Stocks.js`, `SalesOrder*.js`, `Purchase*.js`, `PaymentMeans.js`, `IncomingPayments.js`, `FreightSetup.js`, `DashboardData.js`, `Contra.js`, `ChartAccount.js`, `ApprovalInbox.js`, `SalesDelivery.js`, `InternalReconciliation.js`, `SalesQuotation.js`, `ServicePMS.js`, `BusinessPartner.js`, and corresponding `server/controllers/*.js` / `server/routes/*.js` modified on `07-11-2026` / `02-11-2026` / `30-10-2026`): **Exclude completely** to avoid breaking live ERP workflows or colliding with the 27 commits on `origin/main`.
2. **Pre-Existing Password/Token Console Logging in Unrelated ERP Code**:
   - `server/controllers/users.controller.js` lines 288, 319, 324 (`console.log(password)`, `console.log('getPassword:', getPassword)`)
   - `server/models/User.js` line 203 (`console.log(\`SELECT * FROM users WHERE password = ...\`)`)
   - `server/controllers/auth.controller.js` lines 190, 194, 215 (`protect` logs `req.headers.authorization` / `token` / `decoded`) and `authController.js` lines 89, 93 (`protect` logs `token`). *(Flag for separate ERP security cleanup; do not mix unrequested `users.controller.js` / `User.js` / `protect` refactoring into this chatbot deployment unless explicitly scheduled.)*
3. **Pre-Existing SQL Interpolation in `auth.controller.js` / `authController.js`** (lines 49, 89, 244, 283 in `auth.controller.js`; lines 32, 60, 109 in `authController.js`) and **Committed Secrets in `web.config`** (lines 21–35): Pre-existing ERP technical debt; handle in a dedicated ERP security/infra task.
4. **Hardcoded `'efs_live_db'` in ERP Background Schedulers**:
   - `server/models/salesEnquiryNotifications.js` line 9 (`'x-database': 'efs_live_db'`, started in `server/app.js` line 77) and `server/models/testnotification.js` line 7. Unrelated to chatbot.
5. **Experimental NLP Models, Datasets, & Canary Tooling**:
   - `chatbot/nlp-engine/models/experimental/*` (`1.2.0-exp1`..`1.5.0-exp1`), `datasets/`, `training/`, `scratch/`, `storage/`, `tools/canary-cli.js`, `chatbot/domain-packs/_sample-retail/`, and `chatbot/generic/buildCatalog.js`. Must remain inactive/excluded from production routing.

---

## Runtime Dependency & Handler/Report Coupling Summary

### 1. Exact Production Chatbot Runtime Dependencies
- **NPM Packages** (all present in `package.json`): `express`, `mssql`, `jsonwebtoken`, `axios`, `dotenv`.
- **Node.js Built-ins**: `crypto` (`randomUUID`, `randomBytes`, `createHmac`, `createHash`), `fs`, `path`, `util` (`promisify`), `perf_hooks` (only via `canary-runner.js` if `integration/index.js` remains eagerly imported).
- **Files Required on Disk**:
  - Shared security/DB bundle: `server/config/tenantConfig.js`, `server/server.js`, `server/middleware/authJwt.js`, `server/middleware/dbMiddleware.js`, `server/controllers/auth.controller.js`, `server/controllers/authController.js`, `server/app.js`, `server/index.js`.
  - Chatbot controllers/routes: `server/routes/chatbot.routes.js`, `server/controllers/chatbot.controller.js`, `server/routes/nexoraai.routes.js`, `server/controllers/nexoraai.controller.js`.
  - Core chatbot (`chatbot/`): `permissionChecker.js`, `specCompiler.js`, `specValidator.js`, `fidelityGuard.js`, `entityResolver.js`, `conversationStorage.js`, `memory.js`, `messageRouter.js`, `outOfScopeManager.js`, `recentEntities.js`, `suggestionEngine.js`, `logger.js`, `keywordFallback.js`, `intentExtractor.js`, `intentRegistry.js`, `prompt.js`, `semanticPrompt.js`, `normalizer.js`, `amountParser.js`, `dateResolver.js`, `formatters.js`, `nlu-core/*`, `domain-packs/energy-fitness/*`, `handlers/*`, `semantic/*`, `registers/*`, `messages/*`, `generic/*` (except `buildCatalog.js`).
  - Transitive `chatbot/nlp-engine/` runtime (unless Category B3 Option 2 lazy-require is applied): `index.js`, `core/*` (including `core/datasets/*`), `dictionaries/*`, `domain-packs/efs-compatibility-pack.js`, `domain-packs/efs-erp/*`, `models/intent-model.json` (`1.1.0`), `training/domain-training-config.js`, `integration/*`.

### 2. Coupling of the 6 Enabled Catalog Reports to Shared ERP Models/Controllers
From `chatbot/domain-packs/energy-fitness/reports/catalog.json` (`"enabled": true`) and `reports/runner.js`:
1. `balance_sheet` -> `server/models/JournalEntry.js` (`JournalEntry.getBalanceSheet`)
2. `trial_balance` -> `server/models/JournalEntry.js` (`JournalEntry.getTrialBalance`)
3. `profit_and_loss_statement` -> `server/models/JournalEntry.js` (`JournalEntry.getProfitLossStatement`)
4. `expenditure_consolidate_report` -> `server/models/JournalEntry.js` (`JournalEntry.getExpenditureConsolidate`)
5. `expenditure_branch_wise_consolidate_report` -> `server/models/JournalEntry.js` (`JournalEntry.getExpenditureConsolidateBranchwise`)
6. `general_ledger` -> Direct `pool.request().execute('sp_GetGeneralLedgerReport')` in `runner.js` (uses ERP stored procedure, no ERP JS model/controller import).

*(None of the 6 catalog reports call `server/controllers/reports.controller.js`. Separate legacy `/api/nexoraai/query` & `/api/nexoraai/ask` in `nexoraai.controller.js` DO call `reports.controller.js` directly.)*

### 3. Coupling of the 22 Chatbot Handlers to Shared ERP Models/Controllers
- **3 handlers import shared ERP models**:
  - `customerAging.handler.js` -> `server/models/SalesInvoice.js` (`SalesInvoice.getCustomerAging`, SP `getCustomerAging_new`) — **actively called** by `specCompiler.js:389`.
  - `outstandingSummary.handler.js` -> `server/models/DashboardData.js` (`DashboardData.getCustomerOutstanding`) — registered in `intentRegistry.js` & `domain-packs/energy-fitness/index.js` (`specCompiler.js` runs inline SQL on `pool` instead).
  - `employeeTarget.handler.js` -> `server/models/Target.js` (`Target.getTargetReport`) — registered in `intentRegistry.js` & `domain-packs/energy-fitness/index.js` (not directly called by `specCompiler.js`).
- **19 handlers have zero shared ERP model/controller imports** (all execute parameterized queries or `sp_GetGeneralLedgerReport` directly on `context.pool`):
  - `accountBalance.handler.js`, `bpDetails.handler.js`, `bpHistory.handler.js`, `documentStatus.handler.js`, `employeeSales.handler.js`, `enquiryCount.handler.js`, `fallback.handler.js`, `invoiceCount.handler.js`, `ledger.handler.js` (calls SP `sp_GetGeneralLedgerReport`), `orderCount.handler.js`, `paymentsTotal.handler.js`, `pendingOrders.handler.js`, `pendingPurchaseOrders.handler.js`, `purchaseTotal.handler.js`, `quotationCount.handler.js`, `receiptsTotal.handler.js`, `salesTotal.handler.js`, `stockLevel.handler.js`, `vendorBalance.handler.js`.

---

## Mandatory Audit Disclosures

### Files Inspected
- `CHATBOT_LIVE_DEPLOYMENT_READINESS_AUDIT.md`
- `server/server.js`, `server/app.js`, `server/index.js`, `server/Dataconfig.js`, `server/config/tenantConfig.js`
- `server/middleware/authJwt.js`, `server/middleware/dbMiddleware.js`, `server/middleware/setDatabase.js`
- `server/controllers/auth.controller.js`, `server/controllers/authController.js`, `server/controllers/chatbot.controller.js`, `server/controllers/nexoraai.controller.js`, `server/controllers/reports.controller.js`, `server/controllers/users.controller.js`, `server/controllers/settings.controller.js`, `server/controllers/dashboard.controller.js`, `server/controllers/schedule.controller.js`
- `server/routes/auth.routes.js`, `server/routes/chatbot.routes.js`, `server/routes/nexoraai.routes.js`
- `server/models/User.js`, `server/models/SalesInvoice.js`, `server/models/JournalEntry.js`, `server/models/DashboardData.js`, `server/models/Target.js`, `server/models/lowStockAlertJob.js`, `server/models/salesEnquiryNotifications.js`, `server/models/testnotification.js`, `server/models/SalesEnquiryNotificationService.js`
- `server/config/firebaseService.js`
- `chatbot/specCompiler.js`, `chatbot/permissionChecker.js`, `chatbot/intentRegistry.js`, `chatbot/logger.js`, `chatbot/conversationStorage.js`, `chatbot/recentEntities.js`, `chatbot/outOfScopeManager.js`, `chatbot/nlu-core/index.js`, `chatbot/nlu-core/reportRunner.js`, `chatbot/generic/queryCompiler.js`
- `chatbot/domain-packs/energy-fitness/index.js`, `chatbot/domain-packs/energy-fitness/reports/catalog.json`, `chatbot/domain-packs/energy-fitness/reports/runner.js`, and all 22 handlers in `chatbot/domain-packs/energy-fitness/handlers/*.js`
- `chatbot/nlp-engine/integration/index.js`, `shadow-runner.js`, `canary-runner.js`, `non-production-executor.js`, `nlp-adapter.js`, `core/classifier/model-registry.js`
- `docs/chatbot/sql/create_all_chatbot_tables.sql`

### Files Modified
- **None** (zero existing source, configuration, test, or documentation files were modified; only this new plan document `CHATBOT_DEPLOYMENT_BLOCKER_REMEDIATION_PLAN.md` was created).

### Tests Actually Run
- **None** (strictly read-only investigation; no automated or manual tests were executed).

### Database Changes
- **None.** No database schema or data changes are required (for target tenant databases lacking chatbot persistence tables, manual execution of `docs/chatbot/sql/create_all_chatbot_tables.sql` by a DBA is documented separately above).
