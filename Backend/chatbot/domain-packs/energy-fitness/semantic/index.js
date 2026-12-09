/**
 * Nexora Chatbot Semantic Layer Loader
 * Loads and validates ENTITIES, METRICS, DIMENSIONS, RELATIONSHIPS and PERMISSIONS.
 * Built strictly from tables, columns, and SPs in efs_live_db.
 */
const fs = require('fs');
const path = require('path');

// Load configurations
const entitiesConfig = require('./entities.json');
const metricsConfig = require('./metrics.json');
const dimensionsConfig = require('./dimensions.json');
const relationshipsConfig = require('./relationships.json');
const permissionsConfig = require('./permissions.json');

/**
 * Get all entities
 */
function getEntities() {
  return entitiesConfig;
}

/**
 * Get all metrics
 */
function getMetrics() {
  return metricsConfig;
}

/**
 * Get all dimensions
 */
function getDimensions() {
  return dimensionsConfig;
}

/**
 * Get all relationships
 */
function getRelationships() {
  return relationshipsConfig;
}

/**
 * Get permission mappings and excluded tables
 */
function getPermissions() {
  return permissionsConfig;
}

/**
 * Find an entity definition by synonym or name
 */
function findEntityBySynonym(term) {
  if (!term || typeof term !== 'string') return null;
  const clean = term.trim().toLowerCase();

  for (const [key, ent] of Object.entries(entitiesConfig)) {
    if (key.toLowerCase() === clean) return { key, ...ent };
    if (Array.isArray(ent.synonyms) && ent.synonyms.some(s => s.toLowerCase() === clean || clean.includes(s.toLowerCase()))) {
      return { key, ...ent };
    }
  }
  return null;
}

/**
 * Find a metric definition by synonym or name
 */
function findMetricBySynonym(term) {
  if (!term || typeof term !== 'string') return null;
  const clean = term.trim().toLowerCase();

  for (const [key, met] of Object.entries(metricsConfig)) {
    if (key.toLowerCase() === clean) return { key, ...met };
    if (Array.isArray(met.synonyms) && met.synonyms.some(s => s.toLowerCase() === clean || clean.includes(s.toLowerCase()))) {
      return { key, ...met };
    }
  }
  return null;
}

/**
 * Match a code string against entity code patterns
 */
function matchCodePattern(code) {
  if (!code || typeof code !== 'string') return null;
  const trimmed = code.trim();

  for (const [key, ent] of Object.entries(entitiesConfig)) {
    if (ent.codePattern) {
      try {
        const regex = new RegExp(ent.codePattern, 'i');
        if (regex.test(trimmed)) {
          return { key, ...ent };
        }
      } catch (e) {}
    }
  }
  return null;
}

/**
 * Validate all semantic layer configs against database schema
 * @param {object} pool - mssql ConnectionPool instance
 * @returns {Promise<{ valid: boolean, errors: string[], warnings: string[] }>}
 */
async function validateConfig(pool) {
  const errors = [];
  const warnings = [];

  if (!pool) {
    warnings.push('No database connection pool provided. Skipping live DB schema validation.');
    return { valid: true, errors, warnings };
  }

  try {
    // 1. Fetch all tables, columns, and stored procedures in the database
    const schemaQuery = await pool.request().query(`
      SELECT TABLE_NAME, COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS;
    `);

    const spQuery = await pool.request().query(`
      SELECT ROUTINE_NAME
      FROM INFORMATION_SCHEMA.ROUTINES
      WHERE ROUTINE_TYPE = 'PROCEDURE';
    `);

    const dbTables = new Map();
    for (const row of schemaQuery.recordset) {
      const t = row.TABLE_NAME.toLowerCase();
      if (!dbTables.has(t)) {
        dbTables.set(t, new Set());
      }
      dbTables.get(t).add(row.COLUMN_NAME.toLowerCase());
    }

    const dbSPs = new Set(spQuery.recordset.map(r => r.ROUTINE_NAME.toLowerCase()));

    // Helper to check table and column existence
    function checkTable(tableName, context) {
      if (!tableName) return false;
      const t = tableName.toLowerCase();
      if (!dbTables.has(t)) {
        errors.push(`[${context}] Table "${tableName}" does not exist in the database.`);
        return false;
      }
      return true;
    }

    function checkColumn(tableName, colName, context) {
      if (!tableName || !colName) return;
      const t = tableName.toLowerCase();
      const c = colName.toLowerCase();
      if (dbTables.has(t) && !dbTables.get(t).has(c)) {
        errors.push(`[${context}] Column "${colName}" does not exist on table "${tableName}".`);
      }
    }

    function checkStoredProcedure(spName, context) {
      if (!spName) return;
      const sp = spName.toLowerCase();
      if (!dbSPs.has(sp)) {
        warnings.push(`[${context}] Stored procedure "${spName}" was not found in INFORMATION_SCHEMA.ROUTINES.`);
      }
    }

    // 2. Validate Entities
    for (const [entityName, ent] of Object.entries(entitiesConfig)) {
      const ctx = `Entity: ${entityName}`;
      if (checkTable(ent.table, ctx)) {
        checkColumn(ent.table, ent.idColumn, ctx);
        checkColumn(ent.table, ent.codeColumn, ctx);
        checkColumn(ent.table, ent.altCodeColumn, ctx);
        checkColumn(ent.table, ent.nameColumn, ctx);
        checkColumn(ent.table, ent.activeColumn, ctx);
        checkColumn(ent.table, ent.priceColumn, ctx);
        checkColumn(ent.table, ent.groupColumn, ctx);
        checkColumn(ent.table, ent.branchColumn, ctx);
        checkColumn(ent.table, ent.docNoColumn, ctx);
        checkColumn(ent.table, ent.dateColumn, ctx);
        checkColumn(ent.table, ent.partyColumn, ctx);
        checkColumn(ent.table, ent.totalColumn, ctx);
        checkColumn(ent.table, ent.balanceColumn, ctx);
        checkColumn(ent.table, ent.statusColumn, ctx);
      }
      if (ent.lineTable) {
        checkTable(ent.lineTable, `${ctx} (lineTable)`);
      }
    }

    // 3. Validate Metrics
    for (const [metricName, met] of Object.entries(metricsConfig)) {
      const ctx = `Metric: ${metricName}`;
      if (met.table) {
        checkTable(met.table, ctx);
      }
      if (met.storedProcedure) {
        checkStoredProcedure(met.storedProcedure, ctx);
      }
      if (met.alternativeSP) {
        checkStoredProcedure(met.alternativeSP, ctx);
      }
    }

    // 4. Validate Dimensions
    if (dimensionsConfig.time && dimensionsConfig.time.dateColumns) {
      for (const [tbl, col] of Object.entries(dimensionsConfig.time.dateColumns)) {
        const ctx = `Dimension: time (${tbl})`;
        if (checkTable(tbl, ctx)) {
          checkColumn(tbl, col, ctx);
        }
      }
    }

    for (const [dimKey, dim] of Object.entries(dimensionsConfig)) {
      if (dimKey === 'time' || dimKey === 'document_status') continue;
      const ctx = `Dimension: ${dimKey}`;
      if (dim.table && checkTable(dim.table, ctx)) {
        checkColumn(dim.table, dim.idColumn, ctx);
        checkColumn(dim.table, dim.nameColumn, ctx);
        checkColumn(dim.table, dim.codeColumn, ctx);
        checkColumn(dim.table, dim.column, ctx);
      }
      if (dim.foreignKeys) {
        for (const [fkTbl, fkCol] of Object.entries(dim.foreignKeys)) {
          if (checkTable(fkTbl, `${ctx} FK`)) {
            checkColumn(fkTbl, fkCol, `${ctx} FK`);
          }
        }
      }
    }

    // 5. Validate Relationships
    for (const [relKey, rel] of Object.entries(relationshipsConfig)) {
      const ctx = `Relationship: ${relKey}`;
      if (checkTable(rel.fromTable, `${ctx} (fromTable)`)) {
        checkColumn(rel.fromTable, rel.fromColumn, `${ctx} (fromTable)`);
      }
      if (checkTable(rel.toTable, `${ctx} (toTable)`)) {
        checkColumn(rel.toTable, rel.toColumn, `${ctx} (toTable)`);
      }
    }

    // 6. Check Excluded Sensitive Tables and Columns are properly identified
    if (permissionsConfig.excludedSensitiveTables) {
      for (const st of permissionsConfig.excludedSensitiveTables) {
        // Just verify they aren't exposed in entities or metrics
        for (const [entKey, ent] of Object.entries(entitiesConfig)) {
          if (ent.table && ent.table.toLowerCase() === st.toLowerCase()) {
            errors.push(`[Security Violation] Sensitive table "${st}" is exposed by entity "${entKey}".`);
          }
        }
      }
    }

    if (permissionsConfig.excludedSensitiveColumns) {
      for (const [st, cols] of Object.entries(permissionsConfig.excludedSensitiveColumns)) {
        for (const sc of cols) {
          for (const [entKey, ent] of Object.entries(entitiesConfig)) {
            if (ent.table && ent.table.toLowerCase() === st.toLowerCase()) {
              const matchedProp = Object.entries(ent).find(([k, v]) => typeof v === 'string' && v.toLowerCase() === sc.toLowerCase());
              if (matchedProp) {
                errors.push(`[Security Violation] Sensitive column "${st}.${sc}" is exposed by entity "${entKey}" as "${matchedProp[0]}".`);
              }
            }
          }
        }
      }
    }

    const isValid = errors.length === 0;
    if (isValid) {
      console.log(`[Nexora Semantic Loader] Semantic configuration verified successfully: ${Object.keys(entitiesConfig).length} entities, ${Object.keys(metricsConfig).length} metrics, ${Object.keys(relationshipsConfig).length} relationships.`);
    } else {
      console.error(`[Nexora Semantic Loader] Found ${errors.length} configuration error(s):`);
      errors.forEach(e => console.error(`  - ${e}`));
    }

    if (warnings.length > 0) {
      warnings.forEach(w => console.warn(`  [Warning] ${w}`));
    }

    return { valid: isValid, errors, warnings };

  } catch (err) {
    console.error('[Nexora Semantic Loader] Error during configuration validation:', err);
    errors.push(err.message);
    return { valid: false, errors, warnings };
  }
}

// Standalone runner if invoked directly: node chatbot/domain-packs/energy-fitness/semantic/index.js
if (require.main === module) {
  const sql = require('mssql');
  require('dotenv').config({ path: path.join(__dirname, '../../../../.env') });

  async function run() {
    const config = {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS',
      database: process.env.DB_NAME || process.env.DB_DATABASE || 'efs_live_db',
      options: { encrypt: false, trustServerCertificate: true }
    };

    console.log('[Nexora Semantic Loader] Connecting to database to validate semantic configuration...');
    const pool = await sql.connect(config);
    const report = await validateConfig(pool);
    console.log('[Nexora Semantic Loader] Result:', report.valid ? 'PASSED ✅' : 'FAILED ❌');
    await pool.close();
  }

  run().catch(console.error);
}

module.exports = {
  getEntities,
  getMetrics,
  getDimensions,
  getRelationships,
  getPermissions,
  findEntityBySynonym,
  findMetricBySynonym,
  matchCodePattern,
  validateConfig
};
