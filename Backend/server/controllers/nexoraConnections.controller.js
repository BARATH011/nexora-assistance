/**
 * Nexora Multi-DB Connections Controller
 * Manages external/target SQL Server database connections for Nexora Assistance
 * so users can query multiple databases from a single login.
 */
const sql = require('mssql');
const getConnection = require('../server');
const { getCanonicalTenant } = require('../config/tenantConfig');

const externalPools = new Map();

async function resolvePrimaryPool(req) {
  const rawTenant = req.tenant || req.dbName || req.user?.tenant || req.user?.database;
  const dbName = rawTenant ? getCanonicalTenant(rawTenant) : null;
  if (!dbName) return null;
  const verifiedReq = {
    ...req,
    tenant: dbName,
    dbName,
    headers: {
      ...(req.headers || {}),
      'x-database': dbName
    }
  };
  return req.pool || req.db || await getConnection(verifiedReq);
}

function buildConnectionConfig(row) {
  let server = (row.db_server || process.env.DB_SERVER || 'localhost\\SQLEXPRESS').trim();
  let port = parseInt(row.db_port, 10) || parseInt(process.env.DB_PORT, 10) || 1433;
  // Strip protocol prefix (e.g. sqlserver://) and trailing :port if user pasted a URL
  server = server.replace(/^sqlserver:\/\//i, '').replace(/;.*$/, '').trim();
  const hostPortMatch = server.match(/^([^:]+):(\d+)$/);
  if (hostPortMatch) {
    server = hostPortMatch[1].trim();
    port = parseInt(hostPortMatch[2], 10) || port;
  }
  // When an explicit TCP port (e.g. 1433) is provided for a remote host\instance,
  // tedious ignores port or hangs on UDP 1434 Browser lookup if \instance stays in server.
  if (port && server.includes('\\') && !/^(localhost|127\.0\.0\.1|\.)\\/i.test(server)) {
    server = server.split('\\')[0];
  }
  return {
    user: row.db_user || process.env.DB_USER || 'sa',
    password: row.db_password !== undefined && row.db_password !== null && row.db_password !== ''
      ? row.db_password
      : (process.env.DB_PASSWORD || ''),
    database: row.db_name,
    server,
    port,
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    },
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true' || true,
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false'
    },
    connectionTimeout: 15000,
    requestTimeout: 60000
  };
}

/**
 * Resolve a target mssql.ConnectionPool for a given connectionId.
 * Falls back to primaryPool if connectionId is omitted or not found.
 */
async function getTargetPool(primaryPool, connectionId) {
  if (!connectionId || !primaryPool) return primaryPool;
  const idNum = Number(connectionId);
  if (!Number.isInteger(idNum) || idNum <= 0) return primaryPool;

  try {
    const res = await primaryPool.request()
      .input('id', sql.Int, idNum)
      .query(`
        SELECT TOP 1 id, connection_name, db_server, db_port, db_name, db_user, db_password, domain_pack
        FROM nexora_db_connections
        WHERE id = @id AND is_active = 1
      `);

    const row = res?.recordset?.[0];
    if (!row) return primaryPool;

    // If no explicit password is stored and db_name is a registered local tenant,
    // reuse the primary server's .env credentials via getConnection(db_name).
    const canonicalLocal = getCanonicalTenant(row.db_name);
    if ((!row.db_password || row.db_password === '') && canonicalLocal) {
      return await getConnection(canonicalLocal);
    }

    const cacheKey = `${row.id}:${row.db_server}:${row.db_port}:${row.db_name}:${row.db_user}`;
    if (externalPools.has(cacheKey)) {
      const existing = externalPools.get(cacheKey);
      if (existing.connected) return existing;
      externalPools.delete(cacheKey);
    }

    const pool = new sql.ConnectionPool(buildConnectionConfig(row));
    await pool.connect();
    externalPools.set(cacheKey, pool);
    return pool;
  } catch (err) {
    console.error('[Nexora Connections] Failed to acquire target pool:', err.message);
    return primaryPool;
  }
}

/**
 * Verify that a connectionId is a valid, active registered connection in nexora_db_connections
 * for an authenticated user. Fails closed on invalid/missing/inactive connections.
 */
async function verifyConnectionAccess(primaryPool, connectionId, user) {
  if (!user || typeof user !== 'object' || !Number.isInteger(Number(user.id)) || Number(user.id) <= 0) {
    return { allowed: false, reason: 'UNAUTHORIZED_USER' };
  }
  if (!connectionId || !primaryPool || typeof primaryPool.request !== 'function') {
    return { allowed: false, reason: 'INVALID_CONNECTION' };
  }
  const idNum = Number(connectionId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    return { allowed: false, reason: 'INVALID_CONNECTION' };
  }

  try {
    const res = await primaryPool.request()
      .input('id', sql.Int, idNum)
      .query(`
        SELECT TOP 1 id, connection_name, db_name, domain_pack, is_active
        FROM nexora_db_connections
        WHERE id = @id
      `);

    const row = res?.recordset?.[0];
    if (!row) {
      return { allowed: false, reason: 'CONNECTION_NOT_FOUND' };
    }
    if (row.is_active !== true && row.is_active !== 1) {
      return { allowed: false, reason: 'CONNECTION_INACTIVE' };
    }
    return { allowed: true, connection: row };
  } catch (err) {
    console.warn('[Nexora Connections] Connection verification failed (fail closed):', err.message);
    return { allowed: false, reason: 'VERIFICATION_ERROR' };
  }
}

exports.verifyConnectionAccess = verifyConnectionAccess;
exports.getTargetPool = getTargetPool;

exports.listConnections = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    // Ensure nexora_db_connections table exists
    await pool.request().query(`
      IF OBJECT_ID(N'[dbo].[nexora_db_connections]', N'U') IS NULL
      BEGIN
        CREATE TABLE [dbo].[nexora_db_connections] (
          [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
          [connection_name] NVARCHAR(150) NOT NULL,
          [db_server] NVARCHAR(200) NOT NULL,
          [db_port] INT NOT NULL DEFAULT 1433,
          [db_name] NVARCHAR(100) NOT NULL,
          [db_user] NVARCHAR(100) NOT NULL,
          [db_password] NVARCHAR(255) NOT NULL DEFAULT '',
          [domain_pack] NVARCHAR(100) NOT NULL DEFAULT 'energy-fitness',
          [is_default] BIT NOT NULL DEFAULT 0,
          [is_active] BIT NOT NULL DEFAULT 1,
          [created_by] INT NULL,
          [created_at] DATETIME NOT NULL DEFAULT GETDATE()
        );
      END
    `);

    // Auto-discover local SQL Server user databases (excluding system DBs & nexora_assistance_db)
    try {
      const localDbsRes = await pool.request().query(`
        SELECT name
        FROM sys.databases
        WHERE database_id > 4
          AND state_desc = 'ONLINE'
          AND LOWER(name) <> 'nexora_assistance_db'
        ORDER BY name ASC
      `);
      const localDbs = localDbsRes?.recordset || [];
      const defaultServer = process.env.DB_SERVER || 'localhost\\SQLEXPRESS';
      const defaultPort = parseInt(process.env.DB_PORT, 10) || 1433;
      const defaultUser = process.env.DB_USER || 'sa';

      for (const dbRow of localDbs) {
        const dbName = dbRow.name;
        const isDef = dbName.toLowerCase() === 'efs_live_db' ? 1 : 0;
        await pool.request()
          .input('connection_name', sql.NVarChar(150), dbName)
          .input('db_server', sql.NVarChar(200), defaultServer)
          .input('db_port', sql.Int, defaultPort)
          .input('db_name', sql.NVarChar(100), dbName)
          .input('db_user', sql.NVarChar(100), defaultUser)
          .input('is_default', sql.Bit, isDef)
          .query(`
            IF NOT EXISTS (SELECT 1 FROM nexora_db_connections WHERE LOWER(db_name) = LOWER(@db_name))
            BEGIN
              INSERT INTO nexora_db_connections
                (connection_name, db_server, db_port, db_name, db_user, db_password, domain_pack, is_default, is_active, created_by)
              VALUES
                (@connection_name, @db_server, @db_port, @db_name, @db_user, '', 'energy-fitness', @is_default, 1, 1);
            END
          `);
      }
    } catch (discoverErr) {
      console.warn('[Nexora Connections] Local DB discovery warning:', discoverErr.message);
    }

    const result = await pool.request().query(`
      SELECT id, connection_name, db_server, db_port, db_name, db_user, domain_pack, is_default, is_active, created_at
      FROM nexora_db_connections
      WHERE is_active = 1
      ORDER BY is_default DESC, connection_name ASC
    `);
    return res.json({ success: true, connections: result.recordset || [] });
  } catch (err) {
    console.error('[Nexora Connections] listConnections error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to load DB connections' });
  }
};

exports.createConnection = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    const {
      connection_name,
      db_server,
      db_port = 1433,
      db_name,
      db_user,
      db_password = '',
      domain_pack = 'energy-fitness',
      is_default = false
    } = req.body || {};

    if (!connection_name || !db_server || !db_name || !db_user) {
      return res.status(400).json({
        success: false,
        message: 'connection_name, db_server, db_name, and db_user are required.'
      });
    }

    if (is_default) {
      await pool.request().query(`UPDATE nexora_db_connections SET is_default = 0`);
    }

    const result = await pool.request()
      .input('connection_name', sql.NVarChar(150), String(connection_name).trim())
      .input('db_server', sql.NVarChar(200), String(db_server).trim())
      .input('db_port', sql.Int, Number(db_port) || 1433)
      .input('db_name', sql.NVarChar(100), String(db_name).trim())
      .input('db_user', sql.NVarChar(100), String(db_user).trim())
      .input('db_password', sql.NVarChar(255), String(db_password || ''))
      .input('domain_pack', sql.NVarChar(100), String(domain_pack || 'energy-fitness').trim())
      .input('is_default', sql.Bit, is_default ? 1 : 0)
      .input('created_by', sql.Int, Number(req.user?.id) || 1)
      .query(`
        INSERT INTO nexora_db_connections
          (connection_name, db_server, db_port, db_name, db_user, db_password, domain_pack, is_default, is_active, created_by)
        OUTPUT INSERTED.id, INSERTED.connection_name, INSERTED.db_server, INSERTED.db_port, INSERTED.db_name, INSERTED.db_user, INSERTED.domain_pack, INSERTED.is_default
        VALUES
          (@connection_name, @db_server, @db_port, @db_name, @db_user, @db_password, @domain_pack, @is_default, 1, @created_by)
      `);

    const createdConn = result.recordset?.[0] || null;
    let indexedCount = 0;
    if (createdConn && createdConn.id) {
      try {
        const indexedObjs = await indexConnectionSchemaInternal(pool, createdConn.id);
        indexedCount = indexedObjs.length;
      } catch (idxErr) {
        console.warn('[Nexora Connections] Auto-index on create warning:', idxErr.message);
      }
    }

    return res.status(201).json({
      success: true,
      connection: createdConn,
      indexedCount
    });
  } catch (err) {
    console.error('[Nexora Connections] createConnection error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to create DB connection' });
  }
};

exports.testConnection = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    const id = Number(req.params.id);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT TOP 1 * FROM nexora_db_connections WHERE id = @id AND is_active = 1`);

    const row = result.recordset?.[0];
    if (!row) {
      return res.status(404).json({ success: false, message: 'Connection not found' });
    }

    const canonicalLocal = getCanonicalTenant(row.db_name);
    if ((!row.db_password || row.db_password === '') && canonicalLocal) {
      const localPool = await getConnection(canonicalLocal);
      await localPool.request().query('SELECT 1 AS ok');
      return res.json({ success: true, message: `Connected to ${row.db_name} successfully` });
    }

    const testPool = new sql.ConnectionPool(buildConnectionConfig(row));
    await testPool.connect();
    await testPool.request().query('SELECT 1 AS ok');
    await testPool.close();

    return res.json({ success: true, message: `Connected to ${row.db_name} successfully` });
  } catch (err) {
    return res.status(400).json({ success: false, message: `Connection failed: ${err.message}` });
  }
};

exports.deleteConnection = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }

    const id = Number(req.params.id);
    await pool.request()
      .input('id', sql.Int, id)
      .query(`UPDATE nexora_db_connections SET is_active = 0 WHERE id = @id`);

    return res.json({ success: true, message: 'Connection removed' });
  } catch (err) {
    console.error('[Nexora Connections] deleteConnection error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to remove DB connection' });
  }
};

function classifyTableMetadata(tableName, tableType) {
  const lower = (tableName || '').toLowerCase();
  let domain = 'General';
  let process = 'Master & Reference';
  let role = tableType === 'VIEW' ? 'FACT' : 'DIMENSION';

  if (/sales|quotation|enquiry|delivery|credit_?memo|ar_invoice|customer/.test(lower)) {
    domain = 'Sales';
    process = 'Order to Cash';
    if (/order|invoice|quotation|enquiry|delivery|credit/.test(lower)) role = 'FACT';
  } else if (/purchase|po_|grn|goods_receipt|ap_invoice|indent|supplier|vendor/.test(lower)) {
    domain = 'Purchase';
    process = 'Procure to Pay';
    if (/order|invoice|receipt|indent/.test(lower)) role = 'FACT';
  } else if (/stock|item|warehouse|inventory|bom|batch/.test(lower)) {
    domain = 'Inventory';
    process = 'Inventory & Warehouse Management';
    if (/stock|ledger|movement|transaction/.test(lower)) role = 'FACT';
  } else if (/journal|account|gl_|ledger|payment|bank|tax|currency/.test(lower)) {
    domain = 'Finance';
    process = 'Record to Report';
    if (/journal|payment|ledger|entry/.test(lower)) role = 'FACT';
  } else if (/user|emp|department|branch|approval|role|setting|menu/.test(lower)) {
    domain = 'Administration';
    process = 'Governance & Security';
  }
  return { domain, process, role };
}

async function ensureObjectsTable(primaryPool) {
  await primaryPool.request().query(`
    IF OBJECT_ID(N'[dbo].[nexora_db_objects]', N'U') IS NULL
    BEGIN
      CREATE TABLE [dbo].[nexora_db_objects] (
        [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [connection_id] INT NOT NULL,
        [object_name] NVARCHAR(200) NOT NULL,
        [schema_name] NVARCHAR(100) NOT NULL DEFAULT 'dbo',
        [object_type] NVARCHAR(30) NOT NULL DEFAULT 'TABLE',
        [domain] NVARCHAR(100) NOT NULL DEFAULT 'General',
        [process] NVARCHAR(150) NOT NULL DEFAULT 'Operations',
        [role] NVARCHAR(40) NOT NULL DEFAULT 'DIMENSION',
        [columns_json] NVARCHAR(MAX) NULL,
        [column_count] INT NOT NULL DEFAULT 0,
        [indexed_status] NVARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
        [indexed_at] DATETIME NOT NULL DEFAULT GETDATE()
      );
    END
  `);
}

async function indexConnectionSchemaInternal(primaryPool, connectionId) {
  await ensureObjectsTable(primaryPool);
  const targetPool = await getTargetPool(primaryPool, connectionId);

  const tablesRes = await targetPool.request().query(`
    SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_NAME NOT LIKE 'sys%'
      AND TABLE_NAME <> '_prisma_migrations'
    ORDER BY TABLE_NAME ASC
  `);

  const colsRes = await targetPool.request().query(`
    SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, DATA_TYPE, IS_NULLABLE
    FROM INFORMATION_SCHEMA.COLUMNS
    ORDER BY TABLE_NAME, ORDINAL_POSITION
  `);

  const colsByTable = new Map();
  for (const c of (colsRes.recordset || [])) {
    const key = `${c.TABLE_SCHEMA}.${c.TABLE_NAME}`;
    if (!colsByTable.has(key)) colsByTable.set(key, []);
    colsByTable.get(key).push({
      name: c.COLUMN_NAME,
      type: c.DATA_TYPE,
      nullable: c.IS_NULLABLE === 'YES'
    });
  }

  await primaryPool.request()
    .input('connection_id', sql.Int, Number(connectionId))
    .query(`DELETE FROM [dbo].[nexora_db_objects] WHERE [connection_id] = @connection_id`);

  const tables = tablesRes.recordset || [];
  for (const t of tables) {
    const key = `${t.TABLE_SCHEMA}.${t.TABLE_NAME}`;
    const cols = colsByTable.get(key) || [];
    const objType = t.TABLE_TYPE === 'VIEW' ? 'VIEW' : 'TABLE';
    const meta = classifyTableMetadata(t.TABLE_NAME, objType);

    await primaryPool.request()
      .input('connection_id', sql.Int, Number(connectionId))
      .input('object_name', sql.NVarChar(200), t.TABLE_NAME)
      .input('schema_name', sql.NVarChar(100), t.TABLE_SCHEMA || 'dbo')
      .input('object_type', sql.NVarChar(30), objType)
      .input('domain', sql.NVarChar(100), meta.domain)
      .input('process', sql.NVarChar(150), meta.process)
      .input('role', sql.NVarChar(40), meta.role)
      .input('columns_json', sql.NVarChar(sql.MAX), JSON.stringify(cols))
      .input('column_count', sql.Int, cols.length)
      .query(`
        INSERT INTO [dbo].[nexora_db_objects]
          (connection_id, object_name, schema_name, object_type, domain, process, role, columns_json, column_count, indexed_status, indexed_at)
        VALUES
          (@connection_id, @object_name, @schema_name, @object_type, @domain, @process, @role, @columns_json, @column_count, 'COMPLETED', GETDATE())
      `);
  }

  const saved = await primaryPool.request()
    .input('connection_id', sql.Int, Number(connectionId))
    .query(`
      SELECT id, connection_id, object_name, schema_name, object_type, domain, process, role, columns_json, column_count, indexed_status, indexed_at
      FROM [dbo].[nexora_db_objects]
      WHERE [connection_id] = @connection_id
      ORDER BY object_name ASC
    `);
  return saved.recordset || [];
}

exports.indexConnectionSchemaInternal = indexConnectionSchemaInternal;

exports.indexConnectionSchema = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }
    const id = Number(req.params.id);
    const objects = await indexConnectionSchemaInternal(pool, id);
    return res.json({ success: true, count: objects.length, objects });
  } catch (err) {
    console.error('[Nexora Connections] indexConnectionSchema error:', err.message);
    return res.status(500).json({ success: false, message: `Failed to index database schema: ${err.message}` });
  }
};

exports.getConnectionObjects = async (req, res) => {
  try {
    const pool = await resolvePrimaryPool(req);
    if (!pool) {
      return res.status(401).json({ success: false, message: 'Authenticated tenant context is required' });
    }
    await ensureObjectsTable(pool);
    const id = Number(req.params.id);
    const result = await pool.request()
      .input('connection_id', sql.Int, id)
      .query(`
        SELECT id, connection_id, object_name, schema_name, object_type, domain, process, role, columns_json, column_count, indexed_status, indexed_at
        FROM [dbo].[nexora_db_objects]
        WHERE [connection_id] = @connection_id
        ORDER BY object_name ASC
      `);
    let objects = result.recordset || [];
    if (objects.length === 0 && id > 0) {
      try {
        objects = await indexConnectionSchemaInternal(pool, id);
      } catch (autoIdxErr) {
        console.warn('[Nexora Connections] Auto-index on load warning:', autoIdxErr.message);
      }
    }
    return res.json({ success: true, objects });
  } catch (err) {
    console.error('[Nexora Connections] getConnectionObjects error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to load indexed schema objects' });
  }
};
