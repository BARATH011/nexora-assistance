/**
 * EFS Nexora ERP Domain Pack (Compatibility Facade)
 * 
 * Re-exports the extracted EFS ERP Domain Pack from efs-erp/
 * to maintain backward compatibility with Phase 5.4.1 imports.
 */

const { EFS_DOMAIN_PACK } = require('./efs-erp/index');

module.exports = {
  EFS_DOMAIN_PACK
};
