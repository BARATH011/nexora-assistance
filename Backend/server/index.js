require('dotenv').config();
const app = require('./app');
const moment = require('moment-timezone');
//console.log("app:", app)
// 3001 is the server in the proxy of the react-app
const PORT = process.env.PORT || 3000;
const baseApi = process.env.API_BASE || "/api";
app.listen(PORT, () => {
  
moment.tz.setDefault( process.env.TZ);

const now = moment().format(); // The date will be in 'America/New_York' timezone
console.log(now);
console.log(baseApi);
console.log(`App running on port ${PORT}`);

  console.log('Connected to DB:', process.env.DB_NAME);

  // Validate Chatbot Semantic Layer against database
  const { validateConfig } = require('../chatbot/semantic');
  const sql = require('mssql');
  const sqlSettings = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || process.env.DB_DATABASE || 'efs_live_db',
    server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS',
    options: { encrypt: false, trustServerCertificate: true }
  };
  sql.connect(sqlSettings).then(pool => {
    return validateConfig(pool).finally(() => pool.close());
  }).catch(err => {
    console.warn('[Nexora Semantic Loader] Startup validation deferred:', err.message);
  });
});
