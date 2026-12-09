const getConnection = require('../server');
const sql = require('mssql');

class JobWorkDeliveryBomItems {
  static tablename = 'job_work_delivery_bom_items';

  static async insertMultiple(delivery_id, bomItems, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      
      for (const item of bomItems) {
        if (item.item_no) {
          let request = transaction ? new sql.Request(transaction) : pool.request();
          
          await request
            .input('delivery_id', sql.Int, delivery_id)
            .input('item_id', sql.NVarChar, item.item_id || null)
            .input('item_no', sql.NVarChar, item.item_no || null)
            .input('description', sql.NVarChar, item.description || null)
            .input('process_id', sql.NVarChar, item.process_id || null)
            .input('uom_group_id', sql.NVarChar, item.uom_group_id || null)
            .input('quantity', sql.Decimal(18, 2), item.quantity || 0)
            .input('warehouse_id', sql.NVarChar, item.warehouse_id || null)
            .input('remarks', sql.NVarChar, item.remarks || null)
            .input('created_by', sql.Int, userId || 1)
            .query(`INSERT INTO ${this.tablename} (
              delivery_id, item_id, item_no, description, process_id, uom_group_id,
              quantity, warehouse_id, remarks, created_by
            ) VALUES (
              @delivery_id, @item_id, @item_no, @description, @process_id, @uom_group_id,
              @quantity, @warehouse_id, @remarks, @created_by
            )`);
        }
      }
      return true;
    } catch (error) {
      throw new Error(`Error creating job work delivery BOM items: ${error.message}`);
    }
  }
}

module.exports = JobWorkDeliveryBomItems;