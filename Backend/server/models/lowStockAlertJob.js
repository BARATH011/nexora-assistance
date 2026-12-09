/**
 * lowStockAlertJob.js
 * ---------------------------------------------------------------
 * Standalone daily job: if an item's Available qty (per warehouse)
 * is below LOW_STOCK_THRESHOLD, notify NOTIFY_USER_ID every day
 * until Available climbs back above the threshold.
 *
 * This file is intentionally SEPARATE from your existing
 * "next follow-up" telecaller notification job/module.
 * Wire it up as its own cron.schedule(...) call in your app's
 * bootstrap/scheduler file — do not merge it into the follow-up
 * job's function. That's what keeps the existing logic untouched.
 * ---------------------------------------------------------------
 */

const cron = require('node-cron');
const sql = require('mssql');

const LOW_STOCK_THRESHOLD = 5;
const NOTIFY_USER_ID = 21; // TODO: move to config/env if this can vary
const DB_CONFIG = {
  // TODO: reuse your existing shared pool/config instead of duplicating,
  // e.g. require('../config/db') if you already have one.
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  options: { encrypt: false, trustServerCertificate: true },
};

/**
 * Adjust the table/column names below to match your real schema.
 * Based on the grid you shared: Whse Code / Whse Name / Available.
 */
async function getLowStockRows(pool) {
  const result = await pool.request().query(`
    SELECT
      iw.ItemId,
      iw.WarehouseId,
      w.WarehouseName,
      i.ItemName,
      iw.Available
    FROM ItemWarehouse iw
    INNER JOIN Warehouse w ON w.Id = iw.WarehouseId
    INNER JOIN Item i ON i.Id = iw.ItemId
    WHERE iw.Available < @threshold
  `.replace('@threshold', LOW_STOCK_THRESHOLD));

  return result.recordset;
}

async function alreadyNotifiedToday(pool, itemId, warehouseId) {
  const result = await pool.request()
    .input('itemId', sql.Int, itemId)
    .input('warehouseId', sql.Int, warehouseId)
    .query(`
      SELECT 1 FROM StockAlertLog
      WHERE ItemId = @itemId
        AND WarehouseId = @warehouseId
        AND AlertDate = CAST(GETDATE() AS DATE)
    `);
  return result.recordset.length > 0;
}

async function logAlertSent(pool, itemId, warehouseId, availableQty) {
  await pool.request()
    .input('itemId', sql.Int, itemId)
    .input('warehouseId', sql.Int, warehouseId)
    .input('availableQty', sql.Decimal(18, 2), availableQty)
    .input('userId', sql.Int, NOTIFY_USER_ID)
    .query(`
      INSERT INTO StockAlertLog (ItemId, WarehouseId, AvailableQty, NotifiedUserId)
      VALUES (@itemId, @warehouseId, @availableQty, @userId)
    `);
}

/**
 * TODO: point this at whatever your existing notification
 * mechanism is (DB "Notifications" table insert, push, email, etc).
 * Below assumes a generic Notifications table — swap this out for
 * your real notification service/insert if you already have one,
 * so both features stay consistent in how users see alerts.
 */
async function pushNotification(pool, { itemName, warehouseName, available }) {
  await pool.request()
    .input('userId', sql.Int, NOTIFY_USER_ID)
    .input('message', sql.NVarChar,
      `Low stock: "${itemName}" at ${warehouseName} is at ${available} (below ${LOW_STOCK_THRESHOLD}).`)
    .query(`
      INSERT INTO Notifications (UserId, Message, IsRead, CreatedAt)
      VALUES (@userId, @message, 0, GETDATE())
    `);
}

async function runLowStockCheck() {
  const pool = await sql.connect(DB_CONFIG);
  try {
    const rows = await getLowStockRows(pool);

    for (const row of rows) {
      const already = await alreadyNotifiedToday(pool, row.ItemId, row.WarehouseId);
      if (already) continue; // don't double-notify same item/warehouse today

      await pushNotification(pool, {
        itemName: row.ItemName,
        warehouseName: row.WarehouseName,
        available: row.Available,
      });

      await logAlertSent(pool, row.ItemId, row.WarehouseId, row.Available);
    }

    console.log(`[lowStockAlertJob] checked ${rows.length} low-stock rows, ` +
      `notified user ${NOTIFY_USER_ID} for new/still-low ones.`);
  } catch (err) {
    console.error('[lowStockAlertJob] failed:', err);
  } finally {
    await pool.close();
  }
}

/**
 * Runs once a day at 9:00 AM server time.
 * Change the cron expression as needed — this is independent
 * of whatever schedule your follow-up job uses.
 */
function startLowStockAlertJob() {
  cron.schedule('0 9 * * *', runLowStockCheck);
  console.log('[lowStockAlertJob] scheduled daily at 09:00');
}

module.exports = { startLowStockAlertJob, runLowStockCheck };