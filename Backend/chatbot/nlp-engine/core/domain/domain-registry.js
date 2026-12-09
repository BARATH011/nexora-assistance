/**
 * Reusable Domain Registry
 * 
 * Manages the registration, validation, storage, and lookup of pluggable ERP Domain Packs.
 * Provides complete domain isolation and immutability guarantees.
 * 
 * Principles:
 * 1. Fail Closed: Unregistered domains throw or return null; no silent fallback to random domains.
 * 2. Immutable Storage: Registered definitions are deeply frozen and/or deep-cloned to prevent mutation.
 * 3. Encapsulated State: Internal storage maps are private and never exposed.
 * 4. Deterministic: Lookup and registration order does not alter state.
 */

const { validateDomainPack } = require('./domain-pack-validator');

/**
 * Recursively deep-freeze an object to prevent any runtime mutation.
 * 
 * @param {object} obj - Object to freeze
 * @returns {object} Frozen object
 */
function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }
  Object.freeze(obj);
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== null && typeof val === 'object' && !Object.isFrozen(val)) {
      deepFreeze(val);
    }
  }
  return obj;
}

/**
 * Deep clone an object using standard JSON serialization.
 * 
 * @param {object} obj - Object to clone
 * @returns {object} Cloned object
 */
function deepClone(obj) {
  if (!obj) return null;
  return JSON.parse(JSON.stringify(obj));
}

class DomainRegistry {
  constructor(options = {}) {
    this._packs = new Map();
    this._defaultDomainId = options.defaultDomainId || 'efs-erp';
  }

  /**
   * Register a new DomainPackDefinition.
   * Validates the pack, rejects duplicates, and deeply freezes the registered definition.
   * 
   * @param {object} pack - Domain pack definition
   * @param {object} [options] - Registration options
   * @param {boolean} [options.override=false] - If true, permits overwriting an existing domain pack
   * @returns {{ success: boolean, domainId: string, version: string }}
   */
  registerDomainPack(pack, options = {}) {
    // 1. Strict Schema & Safety Validation
    const validation = validateDomainPack(pack);
    if (!validation.isValid) {
      const err = new Error(`ERR_DOMAIN_PACK_INVALID: Domain pack validation failed for "${pack?.id || 'unknown'}". Errors: ${validation.errors.join('; ')}`);
      err.code = 'ERR_DOMAIN_PACK_INVALID';
      err.validationErrors = validation.errors;
      throw err;
    }

    const domainId = pack.id;

    // 2. Duplicate Domain Check
    if (this._packs.has(domainId) && !options.override) {
      const err = new Error(`ERR_DOMAIN_ALREADY_REGISTERED: Domain pack with ID "${domainId}" is already registered.`);
      err.code = 'ERR_DOMAIN_ALREADY_REGISTERED';
      throw err;
    }

    // 3. Clone and Deep-Freeze to guarantee runtime immutability
    const safeClone = deepClone(pack);
    deepFreeze(safeClone);

    this._packs.set(domainId, safeClone);

    return {
      success: true,
      domainId,
      version: safeClone.version
    };
  }

  /**
   * Retrieve a registered domain pack by ID.
   * 
   * @param {string} domainId - Unique domain ID
   * @param {object} [options] - Retrieval options
   * @param {boolean} [options.clone=false] - If true, returns a mutable deep copy instead of frozen object
   * @returns {object|null} The registered DomainPackDefinition or null if not found
   */
  getDomainPack(domainId, options = {}) {
    if (!domainId || typeof domainId !== 'string') {
      return null;
    }
    const pack = this._packs.get(domainId);
    if (!pack) {
      return null;
    }
    return options.clone ? deepClone(pack) : pack;
  }

  /**
   * Check if a domain pack is registered.
   * 
   * @param {string} domainId 
   * @returns {boolean}
   */
  hasDomainPack(domainId) {
    if (!domainId || typeof domainId !== 'string') return false;
    return this._packs.has(domainId);
  }

  /**
   * List all registered domain identifiers.
   * 
   * @returns {string[]}
   */
  listDomainPacks() {
    return Array.from(this._packs.keys());
  }

  /**
   * Unregister an existing domain pack.
   * Safeguard: Refuses to unregister the active default domain pack unless explicitly forced.
   * 
   * @param {string} domainId 
   * @param {object} [options]
   * @param {boolean} [options.force=false]
   * @returns {boolean}
   */
  unregisterDomainPack(domainId, options = {}) {
    if (!domainId || typeof domainId !== 'string') return false;
    if (!this._packs.has(domainId)) return false;

    if (domainId === this._defaultDomainId && !options.force) {
      const err = new Error(`ERR_CANNOT_UNREGISTER_DEFAULT: Cannot unregister default domain "${domainId}" without force flag.`);
      err.code = 'ERR_CANNOT_UNREGISTER_DEFAULT';
      throw err;
    }

    return this._packs.delete(domainId);
  }

  /**
   * Set the active default domain identifier.
   * Must point to a registered domain.
   * 
   * @param {string} domainId 
   */
  setDefaultDomain(domainId) {
    if (!this.hasDomainPack(domainId)) {
      const err = new Error(`ERR_DOMAIN_NOT_FOUND: Cannot set default domain to unregistered ID "${domainId}".`);
      err.code = 'ERR_DOMAIN_NOT_FOUND';
      throw err;
    }
    this._defaultDomainId = domainId;
  }

  /**
   * Get the current default domain identifier.
   * 
   * @returns {string}
   */
  getDefaultDomainId() {
    return this._defaultDomainId;
  }

  /**
   * Get the current default domain pack.
   * 
   * @returns {object|null}
   */
  getDefaultDomainPack() {
    return this.getDomainPack(this._defaultDomainId);
  }

  /**
   * Validate a domain pack without registering it.
   * 
   * @param {object} pack 
   * @returns {{ isValid: boolean, errors: string[] }}
   */
  validateDomainPack(pack) {
    return validateDomainPack(pack);
  }

  /**
   * Clear all registered domains (primarily for isolated test fixtures).
   */
  clear() {
    this._packs.clear();
  }
}

// Global Singleton Registry
const defaultDomainRegistry = new DomainRegistry({ defaultDomainId: 'efs-erp' });

module.exports = {
  DomainRegistry,
  defaultDomainRegistry,
  deepFreeze,
  deepClone
};

