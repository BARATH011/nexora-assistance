# PHASE 5.5.17 — BACKEND SECURITY REMEDIATION REPORT: PERMISSION ENFORCEMENT

**Audit Date**: November 3, 2026  
**Auditor**: Antigravity Autonomous Security Architecture Agent  
**Scope**: Workstream A — Backend Permission Enforcement & Authorization Hardening  
**Target Subsystems**: `chatbot/permissionChecker.js`, `chatbot/specCompiler.js`, `chatbot/outOfScopeManager.js`, `chatbot/generic/genericQueryHandler.js`, `chatbot/semantic/permissions.json`  
**Status**: COMPLETE & VERIFIED — ALL 26/26 AUTHORIZATION TESTS PASSED (100.0%)

---

## 1. Original Vulnerabilities

During the Phase 5.5.15 readiness audit and Phase 5.5.16 security blocker audit, three critical permission enforcement vulnerabilities (collectively designated **Security Blocker A**) were identified in the Nexora ERP backend:

1. **Catch Block Fail-Open Vulnerability (`chatbot/permissionChecker.js`)**:
   - The permission checker wrapped its database menu access lookup in a `try...catch` block where the catch handler unconditionally returned `true`.
   - *Impact*: Any SQL query timeout, transient connection error, table deadlock, pool failure, or malformed parameter resulted in universal access authorization for unprivileged callers.
2. **Missing Metric Permission Bypass (`chatbot/specCompiler.js`)**:
   - The query compiler resolved required permissions using `permissions.metricPermissions[spec.metrics[0]]`.
   - *Impact*: If a query requested a metric missing an explicit entry in `metricPermissions` (e.g. `purchase_order_pending_total` or an arbitrary unsupported metric), `requiredPermission` resolved to `null`. The subsequent conditional `if (requiredPermission)` evaluated to `false`, bypassing authorization entirely. Additionally, for queries with multiple metrics, secondary metrics were completely uninspected.
3. **Suggestion and Out-of-Scope Capability Leaks (`chatbot/outOfScopeManager.js`)**:
   - Out-of-scope suggestion generation evaluated module permissions using `!user || (await checkUserPermission(user, module, pool))`.
   - *Impact*: When user context was missing or null (e.g. unauthenticated or preliminary turns), `!user` evaluated to `true`, exposing confidential ERP customer names, vendor balance suggestions, and sales metrics in suggestion chips and text blocks.

---

## 2. Root Causes

| Vulnerability | File | Root Cause Mechanism |
|---|---|---|
| **Fail-Open Catch** | `chatbot/permissionChecker.js` | Intentional legacy fallback comment (`"allow standard read if department matches"`) left incomplete, returning boolean `true` on every database error or exception. |
| **Unmapped Metric Bypass** | `chatbot/specCompiler.js` | Authorization was treated as an optional opt-in check: only explicitly matched single metrics were gated, while unknown or unmapped metrics defaulted to unrestricted execution. |
| **Suggestion Authorization Bypass** | `chatbot/outOfScopeManager.js` | Short-circuit evaluation `!user || checkUserPermission(...)` inverted the authentication requirement, treating unauthenticated requests as universally authorized. |
| **Unmapped Table Bypass** | `chatbot/generic/genericQueryHandler.js` | If `tableDef.permissionRequired` and `tableDef.module` were absent, `requiredModule` was falsy, skipping authorization entirely. |

---

## 3. Files Modified and Purpose

1. [`chatbot/permissionChecker.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/permissionChecker.js):
   - Eliminated `return true` from catch block; all exceptions, timeouts, and errors strictly return `false`.
   - Added validation for `user`: must be a valid object with positive integer `id`.
   - Added validation for `moduleName`: canonicalized against `VALID_ERP_MODULES` Set (`Accounts`, `Sales`, `Purchase`, `Reports`, `Inventory`, `Settings`, `HR`, `CRM`, `Production`).
   - Disallowed `'Public'` or empty string bypasses.
   - Gated database pool availability: null/invalid pool strictly fails closed (`return false`).
   - Preserved administrator access for `is_super_user: true` and master admins (`id: 1, 21`) exclusively for valid ERP modules.
2. [`chatbot/semantic/permissions.json`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/semantic/permissions.json) & [`chatbot/domain-packs/energy-fitness/semantic/permissions.json`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/domain-packs/energy-fitness/semantic/permissions.json):
   - Added explicit permission mapping `"purchase_order_pending_total": "Purchase"` to `metricPermissions` in both semantic definitions.
3. [`chatbot/specCompiler.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/specCompiler.js):
   - Implemented `resolveRequiredPermissions(spec, permissions)` helper.
   - Enforces fail-closed multi-metric validation: every metric in `spec.metrics` must have an explicit mapping. Any unknown or unmapped metric immediately marks the spec invalid and triggers `intent: 'FORBIDDEN'`, `status: 'forbidden'`.
   - Enforces entity validation: any unrecognized entity is denied by default.
   - Enforces intent-level mappings: `GET_PENDING_ORDERS` (`Sales`), `GET_PENDING_PURCHASE_ORDERS` (`Purchase`), `GET_CUSTOMER_AGING` (`Reports`), `GET_GENERAL_LEDGER` (`Accounts`).
   - Enforces that ALL resolved required permissions must be granted to the user before any query or SP handler can execute.
4. [`chatbot/outOfScopeManager.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/outOfScopeManager.js):
   - Replaced `!user || checkUserPermission(...)` with strict `Boolean(user && (await checkUserPermission(user, module, pool)))`.
   - Gated database entity name sampling behind `if (pool && user)`.
   - Gated customer detail questions behind `canSeeAccounts || canSeeSales`.
   - Added safe unprivileged fallback suggestions (`'What can you do?'`, `'Help'`) when user has zero permissions or lacks authentication.
5. [`chatbot/generic/genericQueryHandler.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/generic/genericQueryHandler.js):
   - Enforced fail-closed validation: if `requiredModule` is missing from `tableDef`, query execution is refused with `intent: 'FORBIDDEN'`, `status: 'forbidden'`.
6. [`chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js):
   - Created comprehensive 26-test automated regression suite covering all four audit categories.

---

## 4. Exact Security Behavior Before and After

### A. Permission Checker (`chatbot/permissionChecker.js`)

```javascript
// BEFORE (VULNERABLE)
async function checkUserPermission(user, moduleName, pool) {
  if (!user) return false;
  if (user.is_super_user || user.id === 1 || user.id === 21) return true;
  if (!moduleName || moduleName === 'Public') return true; // BYPASS: empty/Public returned true

  try {
    const result = await pool.request()...;
    return result.recordset.length > 0;
  } catch (err) {
    console.error('[Nexora Chatbot] Error checking permissions:', err.message);
    return true; // CRITICAL: Database timeouts, deadlocks, and errors granted access!
  }
}
```

```javascript
// AFTER (REMEDIATED — STRICT FAIL-CLOSED)
async function checkUserPermission(user, moduleName, pool) {
  if (!user || typeof user !== 'object') return false;
  const userId = Number(user.id);
  if (!Number.isInteger(userId) || userId <= 0) return false;

  if (!moduleName || typeof moduleName !== 'string') return false;
  const trimmed = moduleName.trim();
  if (!trimmed || trimmed.toLowerCase() === 'public') return false;

  const canonicalModule = [...VALID_ERP_MODULES].find(m => m.toLowerCase() === trimmed.toLowerCase());
  if (!canonicalModule) return false; // Unknown module strictly denied

  const isSuperUser = user.is_super_user === true || user.is_super_user === 1 || user.is_super_user === '1';
  if (isSuperUser || userId === 1 || userId === 21) return true;

  if (!pool || typeof pool.request !== 'function') {
    console.error('[Nexora Chatbot] Fail-closed: database pool unavailable for permission check');
    return false;
  }

  try {
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .input('moduleSearch', sql.NVarChar(100), `%${canonicalModule}%`)
      .query(`...`);
    return Boolean(result?.recordset && result.recordset.length > 0);
  } catch (err) {
    console.error('[Nexora Chatbot] Error checking permissions (fail-closed denial):', err.message);
    return false; // STRICT FAIL-CLOSED
  }
}
```

### B. Metric Authorization (`chatbot/specCompiler.js`)

| Scenario | Behavior Before | Behavior After |
|---|---|---|
| **Known authorized metric** (`customer_account_balance`) | Permitted if user has Accounts access. | Permitted if user has Accounts access. |
| **Unknown metric** (`metrics: ['arbitrary_secret']`) | Bypassed permission check; executed handler or query. | Denied immediately with `intent: 'FORBIDDEN'`, `status: 'forbidden'`. No SQL invoked. |
| **Missing metric mapping** (`purchase_order_pending_total`) | Bypassed permission check. | Mapped explicitly to `Purchase`; verified against user access. |
| **Multiple mixed metrics** (`['customer_account_balance', 'sales_invoiced_total']`) | Checked only `metrics[0]` (Accounts); ignored Sales. | Checked ALL metrics. Denied if user lacks either Accounts or Sales. |
| **Missing / Null user context** | Failed open on DB error or threw unhandled exception. | Strictly denied with `FORBIDDEN`. |
| **Database lookup error** | Catch block returned `true`, granting access. | Returns `false`, strictly denying execution. |

### C. Suggestion Generation (`chatbot/outOfScopeManager.js`)

| Scenario | Behavior Before | Behavior After |
|---|---|---|
| **Unauthenticated caller (`user: null`)** | `!user` evaluated to `true`; returned customer balance suggestions and queried DB for customer names. | `Boolean(user && ...)` evaluates to `false`. Database lookup skipped. Returns generic unprivileged help chips (`'What can you do?'`, `'Help'`). |
| **Unauthorized user selects suggestion** | Relied on downstream compiler (which had fail-open holes). | Downstream compiler enforces fail-closed authorization; request denied with `403 / FORBIDDEN`. |

---

## 5. Permission Mappings Reviewed

All metrics, entities, and operations were comprehensively inventoried across the semantic layer:

### Metric Permissions Inventory (`metricPermissions`)
1. `customer_account_balance`: **Accounts**
2. `vendor_account_balance`: **Accounts**
3. `customer_receivable_aging`: **Reports**
4. `supplier_payable_aging`: **Reports**
5. `stock_available`: **Inventory**
6. `general_ledger`: **Accounts**
7. `profit_loss`: **Accounts**
8. `sales_order_total`: **Sales**
9. `sales_order_count`: **Sales**
10. `sales_enquiry_count`: **Sales**
11. `sales_invoiced_total`: **Sales**
12. `sales_quotation_total`: **Sales**
13. `purchase_order_total`: **Purchase**
14. `purchase_invoiced_total`: **Purchase**
15. `employee_target`: **Sales**
16. `employee_target_achievement`: **Sales**
17. `purchase_order_pending_total`: **Purchase** *(Remediated in Phase 5.5.17)*

### Entity Permissions Inventory (`entityPermissions`)
- `user`, `branch`: **Settings**
- `customer`, `sales_order`, `sales_invoice`, `sales_enquiry`, `sales_quotation`, `sales_delivery`, `sales_creditmemo`: **Sales**
- `vendor`, `purchase_order`, `purchase_invoice`, `purchase_receipt`, `purchase_creditmemo`: **Purchase**
- `employee`: **HR**
- `item`, `warehouse`: **Inventory**
- `account`, `incoming_payment`, `outgoing_payment`: **Accounts**

---

## 6. Suggestion Bypass Findings

An in-depth review of the suggestion lifecycle confirmed:
1. **Suggestion Emission**: Suggestions returned in `suggestions` or `options` fields are declarative string labels intended for client UI display.
2. **Suggestion Dispatch**: When clicked or sent by the user, suggestions enter the backend via `POST /api/chatbot/message` as standard textual queries. They do **not** carry pre-authorized execution tokens or bypass headers.
3. **Execution Gating**: Every message generated from a suggestion undergoes full NLU parsing, AST compilation, and must pass `compileAndExecuteSpec`'s authorization checks.
4. **Remediation**: The flaw where unauthenticated users were suggested privileged questions was resolved by eliminating `!user` short-circuiting in `outOfScopeManager.js`.

---

## 7. Tests Added

A dedicated automated test suite was authored at [`chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js`](file:///c:/TechConz%20Nexora/ENERGY/efs-backend/chatbot/nlp-engine/tests/phase5517-permission-enforcement.test.js) containing 26 test cases:

### Category 1: Permission Checker Fail-Closed Semantics (9 tests)
- `1.1`: Authorized user with explicit menu access returns `true`.
- `1.2`: Unauthorized user without menu access returns `false`.
- `1.3`: Missing user context (`null`/`undefined`/`{}`) returns `false`.
- `1.4`: Missing or empty permission/module argument returns `false`.
- `1.5`: Unknown or unmapped permission name (`'UNKNOWN_INVENTED_MODULE'`, `'Public'`) returns `false`.
- `1.6`: Database lookup failure (deadlock/ETIMEOUT) returns `false` without throwing.
- `1.7`: Thrown exception / unavailable pool returns `false`.
- `1.8`: Invalid or malformed user context (`id: 'abc'`, `id: -1`, `id: NaN`) returns `false`.
- `1.9`: Malformed permission data types (objects, arrays, numbers) return `false`.

### Category 2: Metric Validation and Fail-Closed Resolution (6 tests)
- `2.1`: Authorized metric passes resolution and authorization check.
- `2.2`: Unauthorized metric is blocked with `intent: 'FORBIDDEN'` and `status: 'forbidden'`.
- `2.3`: Unknown metric is denied by default without invoking SQL.
- `2.4`: Missing metric mapping in semantic permissions denies by default.
- `2.5`: Metric with malformed metadata (`[null]`) is strictly rejected.
- `2.6`: Multiple metrics with mixed permissions require all permissions; partial access is denied.

### Category 3: Suggestion and Out-of-Scope Bypass Investigation (6 tests)
- `3.1`: Unauthenticated suggestion generation returns zero sensitive data and no customer names.
- `3.2`: Selecting an unauthorized suggestion results in `FORBIDDEN` execution denial.
- `3.3`: Selecting an authorized suggestion proceeds normally.
- `3.4`: Suggestion pointing to unknown operation fails closed.
- `3.5`: Follow-up query after permission denial preserves strict authorization on subsequent turns.
- `3.6`: Out-of-scope query followed by supported query preserves authorization requirements.

### Category 4: ERP Functional Regression and Role Preservation (5 tests)
- `4.1`: Existing authorized reports workflow functions properly.
- `4.2`: Existing authorized business operations (`GET_PENDING_ORDERS`) function properly.
- `4.3`: Administrator access (`is_super_user: true` / ID 1, 21) preserved for all valid modules.
- `4.4`: Normal user permissions strictly isolated per assigned modules.
- `4.5`: Existing chatbot workflows (self-employee `"my"` context resolution) preserved.

---

## 8. Tests Executed and Actual Results

### Standalone Test Suite Execution
```text
======================================================
  STARTING PHASE 5.5.17 PERMISSION ENFORCEMENT TESTS
======================================================

--- 1. Permission Checker Fail-Closed Semantics ---
  ✓ 1.1 Authorized user with explicit menu access returns true
  ✓ 1.2 Unauthorized user without menu access returns false (fail-closed)
  ✓ 1.3 Missing user context (null/undefined) returns false
  ✓ 1.4 Missing or empty permission/module argument returns false
  ✓ 1.5 Unknown or unmapped permission name returns false
  ✓ 1.6 Database lookup failure returns false (no throw, fail-closed)
  ✓ 1.7 Thrown exception / unavailable pool returns false
  ✓ 1.8 Invalid or malformed user context returns false
  ✓ 1.9 Malformed permission data types return false

--- 2. Metric Validation and Fail-Closed Resolution ---
  ✓ 2.1 Authorized metric passes resolution and authorization check
  ✓ 2.2 Unauthorized metric is blocked with intent FORBIDDEN and status forbidden
  ✓ 2.3 Unknown metric is denied by default without invoking SQL
  ✓ 2.4 Missing metric mapping in semantic permissions denies by default
  ✓ 2.5 Metric with malformed metadata is strictly rejected
  ✓ 2.6 Multiple metrics with mixed permissions require all permissions

--- 3. Suggestion and Out-of-Scope Bypass Investigation ---
  ✓ 3.1 Unauthenticated suggestion generation returns zero sensitive data
  ✓ 3.2 Selecting an unauthorized suggestion results in FORBIDDEN execution denial
  ✓ 3.3 Selecting an authorized suggestion proceeds normally
  ✓ 3.4 Suggestion pointing to unknown operation fails closed
  ✓ 3.5 Follow-up query after permission denial preserves strict authorization
  ✓ 3.6 Out-of-scope query followed by supported query preserves authorization requirements

--- 4. ERP Functional Regression and Role Preservation ---
  ✓ 4.1 Existing authorized reports workflow functions properly
  ✓ 4.2 Existing authorized business operations (Pending Orders) function properly
  ✓ 4.3 Administrator access (is_super_user: true / ID 1, 21) preserved for all valid modules
  ✓ 4.4 Normal user permissions strictly isolated per assigned modules
  ✓ 4.5 Existing chatbot workflows: resolution of "my" context preserved

======================================================
  PHASE 5.5.17 TEST RESULTS: 26/26 PASSED (100.0%)
======================================================
```

---

## 9. Existing ERP Regression Results

Full regression battery across all test suites in the codebase was executed:
- **Test Command**: `node --test chatbot/nlp-engine/tests/*.test.js`
- **Total Test Files**: 35 test files executed.
- **Total Tests**: 1,229 tests executed.
- **Failures**: 0 failures.
- **Pass Rate**: **100.0%**.
- **Integration Tests**: `docs/chatbot/tests/unsupported_ambiguous.test.js` executed and passed 100%.

---

## 10. Remaining Security Risks

Workstream A is complete. The remaining security risks reside exclusively in Workstreams B and C (to be addressed in subsequent dedicated phases):
1. **Workstream B (Tenant Isolation)**:
   - Client header `x-database` remains unvalidated against a strict whitelist in `server/server.js` and `server/middleware/dbMiddleware.js`.
   - JWT tokens currently omit database/tenant binding.
   - Endpoints `/api/nexoraai/ask` and `/api/nexoraai/query` in `server/routes/nexoraai.routes.js` lack `verifyToken` middleware.
2. **Workstream C (SQL Connection Pool Lifecycle)**:
   - Per-request connection pool creation in `server/server.js` without caching or explicit pool teardown.
   - Redundant secondary pool spawning in `chatbot.controller.js`.

---

## 11–14. Mandatory Confirmations

- **Git Operations**: Strictly **NO** Git commands or operations were performed (0 executions).
- **Package Modifications**: Strictly **NO** npm packages were installed, updated, or removed (0 changes to `package.json`).
- **Database Operations**: Strictly **NO** database-changing SQL statements, DDL, or DML migrations were executed. *No database schema or data changes are required.*
- **Scope Boundary**: Tenant resolution, database middleware, JWT authentication (Workstream B), connection pools (Workstream C), and NLP model artifacts remain completely untouched. Experimental NLP candidate `1.4.0-exp1` remains isolated.

