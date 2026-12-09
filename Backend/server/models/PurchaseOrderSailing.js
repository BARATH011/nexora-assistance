const sql = require('mssql');
const getConnection = require('../server');

class PurchaseOrderSailing {
  static tablename = 'purchase_order_sailing';

  static async ensureTable(pool) {
    try {
      await pool.request().query(`
        IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'purchase_order_sailing')
        BEGIN
          CREATE TABLE purchase_order_sailing (
            id INT IDENTITY(1,1) PRIMARY KEY,
            order_id INT NOT NULL,
            item_id INT NOT NULL,
            item_no NVARCHAR(100) NULL,
            container_no NVARCHAR(150) NOT NULL,
            arrival_date DATE NULL,
            sailing_qty FLOAT NOT NULL DEFAULT 0,
            warehouse_id INT NULL,
            remarks NVARCHAR(500) NULL,
            created_by INT NULL,
            created_at DATETIME DEFAULT GETDATE(),
            updated_by INT NULL,
            updated_at DATETIME DEFAULT GETDATE()
          );
          CREATE INDEX IX_purchase_order_sailing_order ON purchase_order_sailing(order_id);
        END
      `);
    } catch (err) {
      console.warn('Warning ensuring purchase_order_sailing table:', err.message);
    }
  }

  static async getByOrderId(order_id, req) {
    try {
      const pool = await getConnection(req);
      await this.ensureTable(pool);
      const result = await pool.request()
        .input('order_id', sql.Int, order_id)
        .query(`
          SELECT id, order_id, item_id, item_no, container_no,
                 FORMAT(arrival_date, 'yyyy-MM-dd') AS arrival_date,
                 sailing_qty, warehouse_id, remarks, created_at, updated_at
          FROM purchase_order_sailing
          WHERE order_id = @order_id
          ORDER BY id ASC
        `);
      return result.recordset || [];
    } catch (err) {
      console.error('Error fetching purchase order sailing items:', err.message);
      return [];
    }
  }

  static async saveForOrder(order_id, sailingItems, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      await this.ensureTable(pool);
      const requestDel = transaction ? new sql.Request(transaction) : pool.request();
      await requestDel
        .input('order_id', sql.Int, order_id)
        .query('DELETE FROM purchase_order_sailing WHERE order_id = @order_id');

      if (!Array.isArray(sailingItems) || sailingItems.length === 0) {
        return true;
      }

      for (const item of sailingItems) {
        if (!item.item_id || !item.container_no || !parseFloat(item.sailing_qty)) {
          continue;
        }
        const request = transaction ? new sql.Request(transaction) : pool.request();
        let arrivalDate = item.arrival_date ? new Date(item.arrival_date) : null;
        if (arrivalDate && isNaN(arrivalDate.getTime())) {
          arrivalDate = null;
        }
        request
          .input('order_id', sql.Int, order_id)
          .input('item_id', sql.Int, item.item_id)
          .input('item_no', sql.NVarChar(100), item.item_no || null)
          .input('container_no', sql.NVarChar(150), (item.container_no || '').trim())
          .input('arrival_date', sql.Date, arrivalDate)
          .input('sailing_qty', sql.Float, parseFloat(item.sailing_qty) || 0)
          .input('warehouse_id', sql.Int, item.warehouse_id || null)
          .input('remarks', sql.NVarChar(500), item.remarks || null)
          .input('created_by', sql.Int, userId || null)
          .input('updated_by', sql.Int, userId || null);

        await request.query(`
          INSERT INTO purchase_order_sailing (
            order_id, item_id, item_no, container_no, arrival_date,
            sailing_qty, warehouse_id, remarks, created_by, updated_by
          ) VALUES (
            @order_id, @item_id, @item_no, @container_no, @arrival_date,
            @sailing_qty, @warehouse_id, @remarks, @created_by, @updated_by
          )
        `);
      }
      return true;
    } catch (err) {
      console.error('Error saving purchase order sailing items:', err.message);
      return false;
    }
  }

  static async syncOrderItemSailing(order_id, item_id, sailingQty1, sailingQty2, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      await this.ensureTable(pool);
      const readReq = transaction ? new sql.Request(transaction) : pool.request();
      const existingRes = await readReq
        .input('order_id', sql.Int, order_id)
        .input('item_id', sql.Int, item_id)
        .query(`
          SELECT id, container_no, sailing_qty
          FROM purchase_order_sailing
          WHERE order_id = @order_id AND item_id = @item_id
          ORDER BY id ASC
        `);

      const rows = existingRes.recordset || [];
      if (!rows.length) return true;

      const s1 = Math.max(0, parseFloat(sailingQty1) || 0);
      const s2 = Math.max(0, parseFloat(sailingQty2) || 0);
      const targetTotal = s1 + s2;

      const hasStandardContainers = rows.some((r) => {
        const name = (r.container_no || '').trim().toLowerCase();
        return name === 'container 1' || name === 'container 2';
      });

      if (hasStandardContainers) {
        for (const row of rows) {
          const name = (row.container_no || '').trim().toLowerCase();
          if (name !== 'container 1' && name !== 'container 2') continue;
          const nextQty = name === 'container 1' ? s1 : s2;
          const updReq = transaction ? new sql.Request(transaction) : pool.request();
          if (nextQty <= 0) {
            await updReq.input('id', sql.Int, row.id).query('DELETE FROM purchase_order_sailing WHERE id = @id');
          } else {
            await updReq
              .input('id', sql.Int, row.id)
              .input('sailing_qty', sql.Float, nextQty)
              .input('updated_by', sql.Int, userId || null)
              .query('UPDATE purchase_order_sailing SET sailing_qty = @sailing_qty, updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id');
          }
        }
        return true;
      }

      // Custom container rows: trim excess starting from earliest rows
      const currentTotal = rows.reduce((sum, r) => sum + (parseFloat(r.sailing_qty) || 0), 0);
      let excess = Math.max(0, currentTotal - targetTotal);
      if (excess <= 0) return true;

      for (const row of rows) {
        if (excess <= 0) break;
        const curQty = parseFloat(row.sailing_qty) || 0;
        const nextQty = Math.max(0, curQty - excess);
        excess = Math.max(0, excess - curQty);
        const updReq = transaction ? new sql.Request(transaction) : pool.request();
        if (nextQty <= 0) {
          await updReq.input('id', sql.Int, row.id).query('DELETE FROM purchase_order_sailing WHERE id = @id');
        } else {
          await updReq
            .input('id', sql.Int, row.id)
            .input('sailing_qty', sql.Float, nextQty)
            .input('updated_by', sql.Int, userId || null)
            .query('UPDATE purchase_order_sailing SET sailing_qty = @sailing_qty, updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id');
        }
      }
      return true;
    } catch (err) {
      console.error('Error syncing purchase order sailing item:', err.message);
      return false;
    }
  }
}

module.exports = PurchaseOrderSailing;
