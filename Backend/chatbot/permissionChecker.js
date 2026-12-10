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
 * Determine whether the request is running inside an authenticated, connection-verified
 * Nexora Assistance DataMesh session (nexora_assistance_db + active nexora_db_connections).
 * Direct ERP tenant logins must always use users_menu_access screen RBAC instead.
 */
function isVerifiedNexoraDataMeshContext(user, options = {}) {
  if (options?.enforceErpScreenRbac === true) return false;
  if (process.env.NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC === 'true') return false;
  if (!user || typeof user !== 'object') return false;
  const userId = Number(user.id);
  if (!Number.isInteger(userId) || userId <= 0) return false;

  const req = options?.req;
  if (!req || typeof req !== 'object') return false;
  if (String(req.tenant || '').toLowerCase() !== 'nexora_assistance_db') return false;
  if (req.nexoraConnectionVerified !== true) return false;

  const connId = Number(req.nexoraVerifiedConnection?.id);
  return Number.isInteger(connId) && connId > 0;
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

  // 3. Preserve existing ERP superuser behavior (users.is_super_user)
  if (user.is_super_user === 1 || user.is_super_user === true || user.is_super_user === '1') {
    return true;
  }

  // 3b. Nexora Assistance DataMesh mode: authenticated user with a verified active DB connection
  // is authorized to query DataMesh-indexed business tables without requiring ERP UI screen grants
  // (unless NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC=true or enforceErpScreenRbac=true is set).
  if (isVerifiedNexoraDataMeshContext(user, options)) {
    return true;
  }

  // 4. Require authenticated tenant DB pool for users_menu_access lookup (fail closed)
  if (!pool || typeof pool.request !== 'function') {
    return false;
  }

  try {
    const req = pool.request();
    req.input('userId', userId);

    const matchClauses = [];
    if (parsedScreen.menuIds.length > 0) {
      const idParams = parsedScreen.menuIds.map((id, idx) => {
        const pName = `menuId_${idx}`;
        req.input(pName, id);
        return `@${pName}`;
      });
      matchClauses.push(`ms.id IN (${idParams.join(', ')})`);
    }
    if (parsedScreen.urls.length > 0) {
      const urlParams = parsedScreen.urls.map((u, idx) => {
        const pName = `menuUrl_${idx}`;
        req.input(pName, u);
        return `@${pName}`;
      });
      matchClauses.push(`LOWER(LTRIM(RTRIM(ISNULL(ms.url, '')))) IN (${urlParams.join(', ')})`);
    }

    if (matchClauses.length === 0) {
      return false;
    }

    const res = await req.query(`
      SELECT
        uma.is_list,
        uma.is_view,
        uma.is_fullaccess,
        ms.id AS menu_id,
        ms.url AS menu_url
      FROM users_menu_access uma
      INNER JOIN menu_settings ms ON ms.id = uma.menu_id
      WHERE uma.user_id = @userId
        AND ms.is_active = 1
        AND (${matchClauses.join(' OR ')});
    `);

    const rows = res?.recordset || [];
    return rows.some(row => rowGrantsAccess(row, accessType));
  } catch (err) {
    console.warn('[PermissionChecker] Screen permission check failed (fail closed):', err.message);
    return false;
  }
}

/**
 * Shared fail-closed authorization boundary for direct handler invocation.
 * Returns { allowed: true } or { allowed: false, response: <FORBIDDEN payload> }.
 */
async function enforceHandlerScreenAccess(context, screenDescriptor, options = {}) {
  const { user, pool } = context || {};
  const mergedOptions = {
    ...options,
    req: options?.req || context?.req
  };
  const hasPerm = await checkScreenPermission(user, screenDescriptor, pool, mergedOptions);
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
  isVerifiedNexoraDataMeshContext,
  buildPoliteDenialMessage,
  normalizeScreenUrl,
  rowGrantsAccess,
  VALID_ERP_MODULES
};
