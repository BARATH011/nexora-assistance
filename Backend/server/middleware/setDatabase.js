const setDbConnection = require('../server');

const setDatabase = async (req, res, next) => {
  try {
    let database;
    
    // Check session first (if already set)
    if (req.session && req.session.database) {
      database = req.session.database;
      console.log("Using session database:", database);
    } 
    // Otherwise check header (for initial login)
    else {
      const dbName = req.headers['x-database'];
      
      if (!dbName) {
        return res.status(400).json({ 
          message: 'Database name is required in X-Database header for initial request' 
        });
      }

      // Map header value to database name
      if (dbName === "mazain_db") {
        database = 'mazain_db';
      } else if (dbName === "demo") {
        database = 'bps_db';
      } else {
        return res.status(400).json({ 
          message: 'Invalid database selection. Use "live" or "demo"' 
        });
      }

      // Store in session for future requests
      if (req.session) {
        req.session.database = database;
        console.log("Database set in session:", database);
      }
    }
    
    console.log("Connecting to database:", database);
    req.db = await setDbConnection(req, database);
    next();
  } catch (error) {
    console.error('Database connection error:', error);
    res.status(500).json({ 
      message: 'Database connection error', 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error' 
    });
  }
};

module.exports = setDatabase;