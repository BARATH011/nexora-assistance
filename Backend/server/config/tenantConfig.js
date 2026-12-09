/**
 * Tenant Configuration and Whitelist Validator
 * Workstream B: Secure multi-tenant database resolution and validation
 */

'use strict';

// Canonical list of authorized ERP tenant databases
const ALLOWED_TENANT_DATABASES = new Set([
  'efs_live_db',
  'nexora_assistance_db',
  'bps_db',
  'mazain_db',
  'energy_live_db',
  'cprofit_db',
  'haima_live_db',
  'efs_test_db'
]);

// Dynamically register environment configured databases if present
if (process.env.DB_NAME) {
  ALLOWED_TENANT_DATABASES.add(process.env.DB_NAME.trim().toLowerCase());
}
if (process.env.LIVE_DB) {
  ALLOWED_TENANT_DATABASES.add(process.env.LIVE_DB.trim().toLowerCase());
}
if (process.env.DEMO_DB) {
  ALLOWED_TENANT_DATABASES.add(process.env.DEMO_DB.trim().toLowerCase());
}

/**
 * Validate and canonicalize tenant/database identifier.
 * Rejects whitespace, injection patterns, path traversal, unknown databases, and malformed types.
 * @param {string} tenant - Database name or tenant identifier
 * @returns {string|null} Canonical lowercase database name if authorized; null if rejected.
 */
function getCanonicalTenant(tenant) {
  if (!tenant || typeof tenant !== 'string') {
    return null;
  }
  const clean = tenant.trim().toLowerCase();

  // Strict SQL identifier validation: alphanumeric + underscores only, max 64 chars
  if (!/^[a-z0-9_]{1,64}$/.test(clean)) {
    return null;
  }

  // Must exist in authorized tenant whitelist
  if (!ALLOWED_TENANT_DATABASES.has(clean)) {
    return null;
  }

  return clean;
}

/**
 * Check if a tenant identifier is valid and authorized
 * @param {string} tenant
 * @returns {boolean}
 */
function isValidTenant(tenant) {
  return getCanonicalTenant(tenant) !== null;
}

module.exports = {
  ALLOWED_TENANT_DATABASES,
  getCanonicalTenant,
  isValidTenant
};

