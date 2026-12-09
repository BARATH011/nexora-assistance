//const { verifySignUp } = require("../middleware");
const express = require('express');
const controller = require("../controllers/auth.controller");
const getConnection = require('../server'); // Adjust the path as necessary
const path = require('path');
const fs = require('fs');

// const router = express.Router();

// router.post("/login", controller.login);
// router.post("/save-token", controller.updateToken);
// router.get("/logout", controller.logout);



//module.exports = router;

module.exports = function (app) {
  
  const router = express.Router();
  router.use(function (req, res, next) {
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, Content-Type, Accept"
    );
    next();
  });

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-based
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}_${month}_${day}`;
};



  // Backup Function
  async function backupDatabase() {
    try {
      // Connect to SQL Server
      const pool = await getConnection();
      const result = await pool.request()
      // SQL command to back up the database
      //const backupPath = process.env.BACKUP_PATH;

      const backupDir = path.join(__dirname, '../..', 'backups'); // Navigates to /backups folder
      //  const backupPath = path.join(__dirname, '..', 'backups', `${process.env.DB_NAME}_backup.bak`);

      // Get the current date
      const currentDate = formatDate(new Date());

      const backupPath = path.join(backupDir, `${process.env.DB_NAME}_backup_${currentDate}.bak`); // E.g., /backups/YourDatabase_backup.bak

      console.log(`Backup file path: ${backupPath}`);


      const query = `
      BACKUP DATABASE [${process.env.DB_NAME}]
      TO DISK = N'${backupPath}'
      WITH NOFORMAT, NOINIT, NAME = N'${process.env.DB_NAME}-Full Backup', SKIP, NOREWIND, NOUNLOAD, STATS = 10;
    `;

      // Execute the query
      await result.query(query);

      console.log(`Database backed up successfully to ${backupPath}`);
      return `Database backed up successfully to ${backupPath}`;
    } catch (err) {
      console.error('Error during database backup:', err);
      throw err;
    }
  }


  // Restore Function
  async function restoreDatabase() {
    try {
      // Connect to SQL Server
      const pool = await getConnection(); // Ensure you're using the connection pool here
  
      // SQL command to restore the database
      const backupDir = path.join(__dirname, '../..', 'backups');
      const backupPath = path.join(backupDir, `${process.env.DB_NAME}_backup.bak`);
      const restorePath = path.join(backupDir, `${process.env.DB_NAME}.mdf`);
      const logPath = path.join(backupDir, `${process.env.DB_NAME}_log.ldf`);

     
      
      // Ensure the paths are defined
      if (!restorePath || !logPath) {
        throw new Error('Restore path or log path is not set in environment variables.');
      }
     // const dbname = process.env.DB_NAME;
     const dbname = "login_db_new";
      const query = `
        RESTORE DATABASE [${dbname}]
        FROM DISK = N'${backupPath}'
        WITH MOVE '${process.env.DB_NAME}' TO N'${restorePath}',
        MOVE '${process.env.DB_NAME}_log' TO N'${logPath}',
        REPLACE, STATS = 10;
      `;
  
      // Execute the query
      await pool.request().query(query);
  
      console.log(`Database restored successfully from ${backupPath}`);
      return `Database restored successfully from ${backupPath}`;
    } catch (err) {
      console.error('Error during database restore:', err);
      throw err;
    }
  }


  router.post(
    "/signup",
    // [
    //   verifySignUp.checkDuplicateUsernameOrEmail,
    //   verifySignUp.checkRolesExisted
    // ],
    controller.signup
  );

  router.get(`/getDatabase`, controller.getDatabase);
  router.post(`/login`, controller.login);
  router.post(`/save-token`, controller.updateToken);
 // router.get(`/logout`, controller.logout);

 router.get("/logout", (req, res) => {
  console.log("Session before logout:", req.session);

  if (req.session) {
    req.session.destroy(err => {
      if (err) {
        console.error('Error destroying session:', err);
        return res.status(500).json({ status: 'error', message: 'Failed to logout' });
      }

      res.clearCookie('connect.sid'); // Default session cookie
      console.log("Session after logout:", req.session);
      res.status(200).json({ status: 'success', message: 'Logged out successfully' });
    });
  } else {
    res.status(200).json({ status: 'success', message: 'No active session found' });
  }
});

  router.get('/backup', async (req, res) => {
    try {
      const result = await backupDatabase();
      res.status(200).send(result);
    } catch (err) {
      res.status(500).send('Failed to back up database');
    }
  });

  // API endpoint to trigger the restore
  router.get('/restore', async (req, res) => {
    try {
      const result = await restoreDatabase();
      res.status(200).send(result);
    } catch (err) {
      res.status(500).send('Failed to restore database');
    }
  });
 

  app.use("/api", router);
};
