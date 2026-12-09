/**
 * Server-Side Domain Resolution Boundary Interface
 * 
 * Defines the trusted interface between the host application's authenticated tenant
 * context and the NLP Engine's Domain Registry.
 * 
 * Strict Security Principles:
 * 1. Client Untrusted: A client-provided domainId parameter is NEVER accepted as proof of authorization.
 * 2. Authenticated Authority: Domain selection is driven strictly by verified server-side tenant metadata.
 * 3. Fail Closed: If tenant context is invalid, missing, or references an unregistered domain, resolution fails closed.
 * 4. Isolation: Does not execute authentication/authorization logic itself; receives pre-verified identity context.
 */

const { defaultDomainRegistry } = require('./domain-registry');

/**
 * Resolve the authorized domain pack for an authenticated request context.
 * 
 * @param {object} params
 * @param {object} params.trustedContext - Authenticated server-side context
 * @param {string} params.trustedContext.tenantId - Verified tenant identifier
 * @param {string} [params.trustedContext.tenantDomainId] - Tenant's configured domain (e.g. 'efs-erp', 'retail-erp')
 * @param {string} [params.clientSuppliedDomainId] - Untrusted client hint (optional, strictly validated against whitelist)
 * @param {DomainRegistry} [params.registry] - Domain registry instance (defaults to global singleton)
 * @returns {{
 *   authorizedDomainId: string,
 *   domainPack: object,
 *   isDefault: boolean
 * }}
 */
function resolveAuthorizedDomain({
  trustedContext,
  clientSuppliedDomainId = null,
  registry = defaultDomainRegistry
}) {
  // 1. Mandatory Server-Side Context Check
  if (!trustedContext || typeof trustedContext !== 'object') {
    const err = new Error('ERR_TRUSTED_CONTEXT_REQUIRED: Domain resolution requires an authenticated server-side context.');
    err.code = 'ERR_TRUSTED_CONTEXT_REQUIRED';
    throw err;
  }

  if (!trustedContext.tenantId || typeof trustedContext.tenantId !== 'string') {
    const err = new Error('ERR_TENANT_ID_REQUIRED: Authenticated context must specify a non-empty tenantId string.');
    err.code = 'ERR_TENANT_ID_REQUIRED';
    throw err;
  }

  // 2. Authoritative Domain Determination
  // Tenant's server-side configuration is the sole authority
  let resolvedDomainId = trustedContext.tenantDomainId || registry.getDefaultDomainId();

  // 3. Client Hint Guard: If client sent a hint, it must match or be permitted by tenant whitelist
  if (clientSuppliedDomainId && typeof clientSuppliedDomainId === 'string') {
    const allowedDomains = Array.isArray(trustedContext.allowedDomains) 
      ? trustedContext.allowedDomains 
      : [resolvedDomainId];

    if (!allowedDomains.includes(clientSuppliedDomainId)) {
      const err = new Error(`ERR_DOMAIN_AUTHORIZATION_FAILED: Client requested domain "${clientSuppliedDomainId}" which is not permitted for tenant "${trustedContext.tenantId}".`);
      err.code = 'ERR_DOMAIN_AUTHORIZATION_FAILED';
      throw err;
    }

    resolvedDomainId = clientSuppliedDomainId;
  }

  // 4. Registry Lookup & Fail-Closed Enforcement
  const domainPack = registry.getDomainPack(resolvedDomainId);
  if (!domainPack) {
    const err = new Error(`ERR_AUTHORIZED_DOMAIN_NOT_FOUND: The authorized domain "${resolvedDomainId}" for tenant "${trustedContext.tenantId}" is not registered in the Domain Registry.`);
    err.code = 'ERR_AUTHORIZED_DOMAIN_NOT_FOUND';
    err.domainId = resolvedDomainId;
    throw err;
  }

  return {
    authorizedDomainId: resolvedDomainId,
    domainPack,
    isDefault: resolvedDomainId === registry.getDefaultDomainId()
  };
}

module.exports = {
  resolveAuthorizedDomain
};

