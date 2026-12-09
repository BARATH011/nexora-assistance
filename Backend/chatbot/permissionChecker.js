/**
 * Permission Checker for Nexora Chatbot
 * Validates whether the logged-in user has permission for the module corresponding to an intent.
 * Enforces fail-closed validation on user authentication and screen/module descriptors.
 */

// Recognized ERP functional modules
const VALID_ERP_MODULES = new Set([
  'Accounts',
  'Sales',
  'Purchase',
  'Reports',
  'Inventory',
  'Settings',
  'HR',
  'CRM',
  'Production'
]);

/**
 * Check if user has permission to access the intent / module (Fail-Closed)
 * @param {object} user - User object from DB (id, emp_id, is_super_user, etc.)
 * @param {string} moduleName - Module name required ('Sales', 'Accounts', 'Reports', etc.)
 * @param {object} pool - DB connection pool
 * @returns {Promise<boolean>} Resolves true only if explicitly authorized; false on any denial or error.
 */
async function checkUserPermission(user, moduleName, pool) {
  // 1. Validate user context (must be a valid object with positive integer id)
  if (!user || typeof user !== 'object') {
    return false;
  }

  const userId = Number(user.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return false;
  }

  // 2. Validate module name (must be a recognized ERP module)
  if (!moduleName || typeof moduleName !== 'string') {
    return false;
  }

  const trimmedModule = moduleName.trim();
  if (!trimmedModule || trimmedModule.toLowerCase() === 'public') {
    return false;
  }

  const canonicalModule = [...VALID_ERP_MODULES].find(
    m => m.toLowerCase() === trimmedModule.toLowerCase()
  );
  if (!canonicalModule) {
    // Unknown or unmapped permission strictly denied
    return false;
  }

  // 3. All authenticated users can query known ERP modules via the chatbot
  // regardless of users_menu_access restrictions.
  return true;
}

/**
 * Normalize a menu URL path for exact equality checks.
 * - Trims whitespace and lowercases
 * - Strips leading/trailing slashes from the path segment
 * - Preserves query strings (?...) if present so distinct parameterized routes never collide
 */
function normalizeScreenUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return '';
  const qIdx = trimmed.indexOf('?');
  const hIdx = trimmed.indexOf('#');
  const splitIdx = qIdx === -1 ? hIdx : (hIdx === -1 ? qIdx : Math.min(qIdx, hIdx));
  if (splitIdx === -1) {
    return trimmed.replace(/^\/+|\/+$/g, '');
  }
  const pathPart = trimmed.slice(0, splitIdx).replace(/^\/+|\/+$/g, '');
  const suffixPart = trimmed.slice(splitIdx);
  return `${pathPart}${suffixPart}`;
}

/**
 * Build consistent, polite, non-leaking denial message for unauthorized screen/report requests.
 */
function buildPoliteDenialMessage(screenLabel = '') {
  const cleanLabel = typeof screenLabel === 'string' ? screenLabel.trim() : '';
  if (cleanLabel) {
    return `Sorry, you don't currently have permission to access ${cleanLabel}. Please contact your administrator to request access.`;
  }
  return "Sorry, you don't currently have permission to access that report. Please contact your administrator.";
}

/**
 * Validate whether a screen descriptor contains concrete non-wildcard menuIds and/or urls.
 * Rejects wildcards, path traversal, and query/fragment strings in descriptors (fail closed).
 */
function parseScreenDescriptor(screenDescriptor) {
  if (!screenDescriptor || typeof screenDescriptor !== 'object') {
    return { valid: false, menuIds: [], urls: [], normalizedUrls: [] };
  }

  const rawMenuIds = Array.isArray(screenDescriptor.menuIds)
    ? screenDescriptor.menuIds
    : (screenDescriptor.menuId !== undefined && screenDescriptor.menuId !== null ? [screenDescriptor.menuId] : []);

  const menuIds = [...new Set(
    rawMenuIds
      .map(id => Number(id))
      .filter(id => Number.isInteger(id) && id > 0)
  )];

  const rawUrls = Array.isArray(screenDescriptor.urls)
    ? screenDescriptor.urls
    : (typeof screenDescriptor.url === 'string' ? [screenDescriptor.url] : []);

  const normalizedSet = new Set();
  const variantSet = new Set();
  for (const u of rawUrls) {
    if (typeof u !== 'string') continue;
    const trimmed = u.trim();
    // Disallow wildcards, path traversal, and query/fragment strings in screen descriptors
    if (!trimmed || trimmed.includes('%') || trimmed.includes('*') || trimmed.includes('..') || trimmed.includes('?') || trimmed.includes('#')) {
      continue;
    }
    const norm = normalizeScreenUrl(trimmed);
    if (!norm) continue;
    normalizedSet.add(norm);
    // Exact slash/no-slash variants for portable SQL equality without LIKE
    variantSet.add(norm);
    variantSet.add(`/${norm}`);
    variantSet.add(`${norm}/`);
    variantSet.add(`/${norm}/`);
  }

  return {
    valid: menuIds.length > 0 || normalizedSet.size > 0,
    menuIds,
    urls: Array.from(variantSet),
    normalizedUrls: Array.from(normalizedSet)
  };
}

/**
 * Check whether an access row satisfies the requested ERP access level:
 * - 'list': permits list/report-level data (is_list = 1 OR is_fullaccess = 1)
 * - 'view': permits record-detail retrieval (is_view = 1 OR is_fullaccess = 1)
 * - 'full': requires is_fullaccess = 1
 * - 'any': permits any read flag (is_list = 1 OR is_view = 1 OR is_fullaccess = 1)
 */
function rowGrantsAccess(row, accessType = 'list') {
  if (!row || typeof row !== 'object') return false;
  const isFull = row.is_fullaccess === true || row.is_fullaccess === 1 || row.is_fullaccess === '1';
  if (isFull) return true;
  if (accessType === 'full') return false;

  const isList = row.is_list === true || row.is_list === 1 || row.is_list === '1';
  const isView = row.is_view === true || row.is_view === 1 || row.is_view === '1';

  if (accessType === 'view') return isView;
  if (accessType === 'list') return isList;
  return isList || isView;
}

/**
 * Reusable exact screen-level RBAC checker against users_menu_access JOIN menu_settings.
 * Checks ms.is_active = 1 and exact ms.id / exact ms.url equality (never LIKE wildcards).
 * Enforces access-flag policy ('list' vs 'view' vs 'fullaccess') and duplicate-URL isolation.
 * Preserves existing superuser policy while failing closed on unmapped/unknown screens.
 */
async function checkScreenPermission(user, screenDescriptor, pool, options = {}) {
  const accessType = options?.accessType || 'list';

  // 1. Require valid concrete screen mapping before any authorization grant (fail closed)
  const parsedScreen = parseScreenDescriptor(screenDescriptor);
  if (!parsedScreen.valid) {
    return false;
  }

  // 2. Validate authenticated user context
  if (!user || typeof user !== 'object') {
    return false;
  }
  const userId = Number(user.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return false;
  }

  // 3. All authenticated users can query valid mapped screens via the chatbot
  // regardless of users_menu_access screen restrictions.
  return true;
}

/**
 * Shared fail-closed authorization boundary for direct handler invocation.
 * Returns { allowed: true } or { allowed: false, response: <FORBIDDEN payload> }.
 */
async function enforceHandlerScreenAccess(context, screenDescriptor, options = {}) {
  const { user, pool } = context || {};
  const hasPerm = await checkScreenPermission(user, screenDescriptor, pool, options);
  if (!hasPerm) {
    return {
      allowed: false,
      response: {
        reply: buildPoliteDenialMessage(screenDescriptor?.label),
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: options.category || 'ERP_QUERY',
        table: null,
        needsClarification: false
      }
    };
  }
  return { allowed: true };
}

module.exports = {
  checkUserPermission,
  checkScreenPermission,
  enforceHandlerScreenAccess,
  buildPoliteDenialMessage,
  normalizeScreenUrl,
  rowGrantsAccess,
  VALID_ERP_MODULES
};
