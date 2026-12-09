# PHASE 5.5.18 — BACKEND SECURITY REMEDIATION REPORT: TENANT ISOLATION AND JWT BINDING

**Audit Date**: November 3, 2026  
**Auditor**: Antigravity Autonomous Security Architecture Agent  
**Scope**: Workstream B — Tenant Isolation, JWT-to-Tenant Binding & Chatbot Endpoint Hardening  
**Target Subsystems**: `server/server.js`, `server/config/tenantConfig.js`, `server/middleware/authJwt.js`, `server/middleware/dbMiddleware.js`, `server/controllers/auth.controller.js`, `server/controllers/authController.js`, `server/routes/nexoraai.routes.js`, `server/controllers/nexoraai.controller.js`  
**Final Audit Verdict**: **PASS — Tenant isolation verified**  
**Test Results**: 30/30 Automated Tenant Isolation Tests Passed (100.0%) | 26/26 Phase 5.5.17 Permission Tests Passed (100.0%) | 1,259 Total Regression Tests Passed (100.0%)

---

## 1. Original Findings from Phase 5.5.16

During Phase 5.5.15 and the Phase 5.5.16 security audit, three severe tenant isolation and authentication vulnerabilities (**Security Blocker B**) were confirmed in the Nexora ERP backend:

1. **Untrusted `x-database` Client Header Injection (`server/server.js`)**:
   - `getConnection(req)` extracted `dbName = req?.headers['x-database']` and connected directly to whichever database name the client supplied without authentication or whitelist validation.
   - *Impact*: Any client could inject arbitrary database names or manipulate SQL connection properties.
2. **Decoupled JWT Authentication (`server/controllers/auth.controller.js` & `server/middleware/authJwt.js`)**:
   - `signToken(id)` signed only `{ id, loginDate }`. The user's authenticated tenant context was completely absent from the token.
   - *Impact*: A user legitimately authenticated on Tenant A (`efs_live_db`) could send their valid JWT alongside `x-database: cprofit_db` (Tenant B). The server accepted the token as valid and connected to Tenant B, resulting in cross-tenant data access and account takeover where matching user IDs existed.
3. **Unprotected Public AI Chatbot Endpoints (`server/routes/nexoraai.routes.js`)**:
   - `/api/nexoraai/query` and `/api/nexoraai/ask` lacked the `verifyToken` middleware entirely.
   - *Impact*: Unauthenticated anonymous callers could submit natural language or structured queries with `x-database: <any_tenant>`, executing SQL and returning confidential financial balances, customer accounts, and invoice data.

---

## 2. Root Causes

| Vulnerability | Subsystem | Root Cause |
|---|---|---|
| **Arbitrary Database Selection** | `server/server.js` | `getConnection(req)` trusted raw client header input with no server-side whitelist verification. |
| **Cross-Tenant JWT Reuse** | `server/controllers/auth.controller.js` | JWT claims omitted tenant context. Tokens were stateless across tenant boundaries. |
| **Missing Tenant Gating in Middleware** | `server/middleware/authJwt.js` | `verifyToken` validated signature and date but performed zero verification on the requested database target. |
| **Unauthenticated Route Exposure** | `server/routes/nexoraai.routes.js` | Endpoints were registered without authentication middleware to simplify legacy proxy callers. |

---

## 3. Exact Files Modified

1. [`server/config/tenantConfig.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/config/tenantConfig.js) *(Created)*:
   - Centralized tenant whitelist registry: `ALLOWED_TENANT_DATABASES` (`efs_live_db`, `bps_db`, `mazain_db`, `energy_live_db`, `cprofit_db`, `haima_live_db`, `efs_test_db`, plus dynamic env variables `DB_NAME`, `LIVE_DB`, `DEMO_DB`).
   - Implemented `getCanonicalTenant(tenant)` and `isValidTenant(tenant)` with strict SQL identifier validation (`^[a-z0-9_]{1,64}$`).
2. [`server/server.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/server.js):
   - Refactored `getConnection(req)`: prioritizes `req.tenant` or `req.user.tenant` over untrusted headers.
   - Enforces `getCanonicalTenant`: throws immediate error on missing, malformed, or unwhitelisted database selections.
   - Connection pool lifecycle (`new sql.ConnectionPool`) left untouched, preserving Workstream C boundary.
3. [`server/middleware/authJwt.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/middleware/authJwt.js):
   - Enforces cryptographic JWT-to-Tenant binding: extracts `decoded.tenant` and rejects tokens missing valid tenant claims (401).
   - Enforces cross-tenant protection: if client transmits `x-database`, it must match `decoded.tenant`; mismatches return `403 Forbidden`.
   - Establishes immutable request-scoped tenant context: sets `req.tenant` and overrides `req.headers['x-database']`.
4. [`server/middleware/dbMiddleware.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/middleware/dbMiddleware.js):
   - Eliminated dead unreachable code.
   - Validates `rawDb` against `getCanonicalTenant` and verifies match with authenticated `req.user.tenant`.
5. [`server/controllers/auth.controller.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/controllers/auth.controller.js):
   - Validates initial tenant selection during `login` and `signup` before opening DB connections.
   - Updates `signToken(id, tenant)`: embeds cryptographically signed `tenant` claim in all issued JWTs.
   - Hardens `protect` middleware to reject tenant mismatches with `403 Forbidden`.
6. [`server/controllers/authController.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/controllers/authController.js):
   - Synchronized legacy auth controller with `getCanonicalTenant` and tenant-bound token generation.
7. [`server/routes/nexoraai.routes.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/routes/nexoraai.routes.js):
   - Attached `verifyToken` middleware to `/api/nexoraai/query` and `/api/nexoraai/ask`.
   - Retained public access strictly for `/api/nexoraai/health` (which exposes no business data).
8. [`server/controllers/nexoraai.controller.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/server/controllers/nexoraai.controller.js):
   - Gated `processQuery` and `askAi` behind explicit `req.user` check (401).
   - Replaced raw client header with authenticated `req.tenant || req.user.tenant`.
9. [`chatbot/nlp-engine/tests/phase5518-tenant-isolation.test.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/tests/phase5518-tenant-isolation.test.js) *(Created)*:
   - Authored 30-scenario automated security test suite.

---

## 4. Before-and-After Request Lifecycle

### Before (Vulnerable Lifecycle)
```
1. Client sends HTTP request with arbitrary `x-database: tenant_b_db` and JWT for tenant_a_db.
2. `verifyToken` verifies JWT signature and date ONLY; ignores `x-database`.
3. Handler calls `getConnection(req)`.
4. `getConnection(req)` reads raw `x-database: tenant_b_db`.
5. Server connects to Tenant B and executes queries using User A's ID.
   ==> CRITICAL: CROSS-TENANT DATA BREACH
```

### After (Secure Remediated Lifecycle)
```
1. Client sends HTTP request.
2. `verifyToken` validates JWT signature, IST expiry date, and extracts signed `decoded.tenant`.
3. Token lacking valid tenant binding is immediately rejected with 401 Unauthorized.
4. If client sent `x-database`, server compares canonical header tenant with `decoded.tenant`.
   - If mismatch -> Immediately rejected with 403 Forbidden (Cross-Tenant Access Denied).
5. Immutable request-scoped context established:
   `req.user = decoded;`
   `req.tenant = decoded.tenant;`
   `req.headers['x-database'] = decoded.tenant;` (untrusted header overwritten).
6. Downstream `getConnection(req)` retrieves `req.tenant`, validates against whitelist, and connects only to authorized tenant.
7. Phase 5.5.17 fail-closed permission checks execute.
8. Business handler executes; response returned safely without cross-tenant exposure.
```

---

## 5. JWT-to-Tenant Binding Behavior

- Every JWT generated by `server/controllers/auth.controller.js` contains:
  ```json
  {
    "id": 10,
    "tenant": "efs_live_db",
    "loginDate": "2026-11-03",
    "iat": 1793776800,
    "exp": 1793818200
  }
  ```
- Any token missing `tenant` fails closed with:
  `401 Unauthorized: Token missing valid tenant binding.`
- Master administrators (`id: 1, 21` / `is_super_user: true`) select their target tenant at login; their token is explicitly bound to that tenant. Switching tenants requires acquiring a new token for the target tenant with valid credentials.

---

## 6. `x-database` Validation Behavior

- Canonicalization enforces lowercase normalization and whitespace trimming.
- Syntax validation requires `^[a-z0-9_]{1,64}$`. SQL injection fragments (quotes, semicolons, dashes), path traversal sequences (`../`), and special characters are rejected immediately.
- Whitelist matching verifies the database against `ALLOWED_TENANT_DATABASES`. Unknown databases return null and trigger 400/403 errors.
- Query parameters (`?x-database=...`) and body fields (`{ db_name: ... }`) are ignored; `req.tenant` cannot be overridden by client input.

---

## 7. Public Chatbot Endpoint Security

| Endpoint | Method | Authentication | Access Policy |
|---|---|---|---|
| `/api/nexoraai/health` | GET | Public | Permitted. Returns status and timestamp only. Zero database queries. |
| `/api/nexoraai/modules` | GET | Public | Permitted. Returns declarative UI module definitions. Zero tenant data. |
| `/api/nexoraai/query` | POST | Required (`verifyToken`) | Strictly authenticated & tenant-bound. Missing auth -> 401. Header mismatch -> 403. |
| `/api/nexoraai/ask` | POST | Required (`verifyToken`) | Strictly authenticated & tenant-bound. Missing auth -> 401. Header mismatch -> 403. |

---

## 8. Cross-Tenant Test Results

The dedicated test suite [`chatbot/nlp-engine/tests/phase5518-tenant-isolation.test.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/tests/phase5518-tenant-isolation.test.js) was executed standalone:

```text
======================================================
  STARTING PHASE 5.5.18 TENANT ISOLATION & JWT TESTS
======================================================

--- 1. Authentication & JWT Validation ---
  ✓ 1.1 Valid authenticated user with bound tenant passes verifyToken
  ✓ 1.2 Missing Authorization header returns 401 Unauthorized
  ✓ 1.3 Expired JWT returns 401 Unauthorized
  ✓ 1.4 Invalid JWT signature returns 401 Unauthorized
  ✓ 1.5 Malformed JWT string returns 401 Unauthorized
  ✓ 1.6 User identity mismatch / non-Bearer scheme returns 401
  ✓ 1.7 Missing tenant context in token fails closed with 401

--- 2. Tenant Selection & Header Validation ---
  ✓ 2.1 Valid authorized tenant resolves canonical name
  ✓ 2.2 Invalid tenant name with punctuation or spaces is rejected
  ✓ 2.3 Unauthorized tenant not in whitelist is strictly rejected
  ✓ 2.4 Missing x-database header safely falls back to token tenant
  ✓ 2.5 Forged x-database with SQL injection is rejected with 403
  ✓ 2.6 Header tenant differing from authenticated tenant is blocked with 403
  ✓ 2.7 Query parameter attempts to override tenant are ignored
  ✓ 2.8 Request body attempts to override tenant are ignored
  ✓ 2.9 Malformed tenant identifiers (objects, numbers) fail closed
  ✓ 2.10 Attempting tenant switching during a session returns 403

--- 3. Cross-Tenant Isolation Guarantees ---
  ✓ 3.1 Tenant A user cannot access Tenant B database
  ✓ 3.2 Tenant B user cannot access Tenant A database
  ✓ 3.3 Concurrent Tenant A and Tenant B requests maintain isolated contexts
  ✓ 3.4 Chatbot follow-up turn preserves original authorized tenant
  ✓ 3.5 Conversation IDs cannot be used across different tenants
  ✓ 3.6 NLP engine output cannot alter request-scoped tenant context

--- 4. Chatbot Endpoints Security (/api/nexoraai) ---
  ✓ 4.1 Unauthenticated POST /api/nexoraai/ask is blocked with 401
  ✓ 4.2 Unauthenticated POST /api/nexoraai/query is blocked with 401
  ✓ 4.3 Authenticated query to /api/nexoraai/ask establishes trusted tenant
  ✓ 4.4 Authenticated query with cross-tenant header mismatch is blocked with 403
  ✓ 4.5 Public health check /api/nexoraai/health returns zero business data
  ✓ 4.6 Suggestion selection after authentication maintains tenant context
  ✓ 4.7 Follow-up after tenant mismatch succeeds with matching credentials

======================================================
  PHASE 5.5.18 TEST RESULTS: 30/30 PASSED (100.0%)
======================================================
```

---

## 9. Phase 5.5.17 Regression Results

The Phase 5.5.17 permission enforcement regression battery was executed:
- **Suite**: [`chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js)
- **Result**: **26 / 26 passed (100.0%)**.
- Full test runner (`node --test chatbot/nlp-engine/tests/*.test.js`):
  - **36 test files** executed.
  - **1,259 tests** passed, **0 failed** (100.0% pass rate).
- Integration test `docs/chatbot/tests/unsupported_ambiguous.test.js`: **PASSED**.

---

## 10. Remaining Security Risks

Workstream B is complete and verified. The remaining risk in the backend is **Workstream C (SQL Connection Pool Lifecycle)**:
- `server/server.js` continues to instantiate a new `sql.ConnectionPool` per request (`// Force a new connection for each request`).
- `chatbot.controller.js` spawns a redundant secondary pool for user lookups.
- Under high concurrent load, this risks SQL connection socket exhaustion. This is scheduled for remediation in Workstream C.

---

## 11. Compatibility and Deployment Considerations

- Existing frontend clients pass `x-database` matching their selected login tenant; these continue to function transparently with no client code changes.
- Old JWTs issued prior to Phase 5.5.18 will expire naturally at midnight IST. If used before expiry, users will be prompted with `401: Token missing valid tenant binding. Please log in again.` to re-authenticate and receive a tenant-bound token.
- Background maintenance jobs (e.g. database backup/restore in `auth.routes.js`) safely default to `process.env.DB_NAME`.

---

## 12. Rollback Strategy

Should any regression occur:
1. All changes are confined to Workstream B files (`tenantConfig.js`, `server.js`, `authJwt.js`, `dbMiddleware.js`, `auth.controller.js`, `nexoraai.routes.js`, `nexoraai.controller.js`).
2. No database migrations, tables, columns, or stored procedures were altered. Rollback requires only reverting the application source files.

---

## 13–17. Mandatory Confirmations

- **Git Operations**: Strictly **NO** Git commands or operations were performed (0 executions).
- **Package Modifications**: Strictly **NO** npm packages were installed, updated, or removed (0 changes).
- **Database Status**: Strictly **NO** database-changing SQL statements, DDL, or DML migrations were executed. *No database schema or data changes are required.*
- **Workstream C Isolation**: Connection pool lifecycle instantiation in `server/server.js` remains untouched.
- **NLP Engine Isolation**: Candidate `1.4.0-exp1` remains experimental and isolated; production baseline `1.1.0` and model routing remain completely unchanged.

