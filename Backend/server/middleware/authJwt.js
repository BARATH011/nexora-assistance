const jwt = require("jsonwebtoken");
const { promisify } = require("util");
const { getCanonicalTenant } = require("../config/tenantConfig");

// DAILY LOGIN EXPIRY: Helper to get today's date in IST (YYYY-MM-DD)
const getTodayIST = () => {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Middleware function for token verification and tenant isolation
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.toLowerCase().startsWith('bearer ')) {
      return res.status(401).json({ message: "Unauthorized: Missing or malformed authorization token." });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: "Unauthorized: Token missing." });
    }

    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);

    // DAILY LOGIN EXPIRY: Check if loginDate is present and differs from today's IST date
    if (decoded && decoded.loginDate && decoded.loginDate !== getTodayIST()) {
      return res.status(401).json({ message: "Session expired. Please login again." });
    }

    // TENANT ISOLATION: Validate and enforce cryptographic JWT-to-Tenant binding
    const tokenTenant = getCanonicalTenant(decoded.tenant || decoded.database);
    if (!tokenTenant) {
      return res.status(401).json({ message: "Unauthorized: Token missing valid tenant binding." });
    }

    // Cross-tenant verification: If client supplied x-database header, verify exact match
    const clientHeaderDb = req.headers['x-database'];
    if (clientHeaderDb) {
      const canonicalHeaderTenant = getCanonicalTenant(clientHeaderDb);
      if (!canonicalHeaderTenant || canonicalHeaderTenant !== tokenTenant) {
        return res.status(403).json({
          message: "Forbidden: Cross-tenant access denied. Requested database does not match authenticated tenant."
        });
      }
    }

    // Establish immutable request-scoped tenant context
    req.user = decoded;
    req.tenant = tokenTenant;
    req.dbName = tokenTenant;
    req.headers['x-database'] = tokenTenant; // Overwrite header with authenticated tenant
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // `next` here is each controller's own async business-logic callback
  // (`await verifyToken(req, res, async () => { ... })`). It must run, and be
  // awaited, OUTSIDE the try/catch above: otherwise a controller error (a) is
  // never awaited, becoming an unhandled promise rejection that crashes the
  // whole Node process, and (b) if it ever threw synchronously, would be
  // wrongly reported back as "Unauthorized" instead of its real error.
  await next();
};

// Wrapper function to call verifyToken middleware
const authenticate = async (req, res, next) => {
  await verifyToken(req, res, next);
};

// Example controller function that requires authentication
const secureControllerFunction = async (req, res) => {
  const userId = req.user.id;
  res.status(200).json({ message: "Authenticated", userId });
};

module.exports = {
  verifyToken,
  authenticate,
  getTodayIST
};
