const getConnection = require('../server');
const { getCanonicalTenant } = require('../config/tenantConfig');

const dbMiddleware = async (req, res, next) => {
  try {
    let rawDb = req.tenant || req.user?.tenant || req.headers['x-database'];
    if (!rawDb) {
      return res.status(400).json({ message: 'Database name is required' });
    }

    const canonicalDb = getCanonicalTenant(rawDb);
    if (!canonicalDb) {
      return res.status(400).json({ message: 'Invalid or unauthorized database selection' });
    }

    // Cross-tenant check: If authenticated user context is present, enforce strict match
    if (req.user?.tenant) {
      const userTenant = getCanonicalTenant(req.user.tenant);
      if (userTenant && userTenant !== canonicalDb) {
        return res.status(403).json({
          message: 'Cross-tenant access forbidden. Token tenant does not match requested database.'
        });
      }
    }

    req.tenant = canonicalDb;
    req.dbName = canonicalDb;
    req.headers['x-database'] = canonicalDb;
    req.db = await getConnection(req);
    req.pool = req.db;
    next();
  } catch (err) {
    console.error('dbMiddleware connection error:', err.message);
    return res.status(500).json({ message: 'Database connection error', error: err.message });
  }
};

module.exports = { dbMiddleware };
