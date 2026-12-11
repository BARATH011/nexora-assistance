const getConnection = require('../server');
const sql = require('mssql');

class JobOrderItems {
  static tablename = 'job_order_items';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
         SELECT 
    A.id AS id,
    A.job_order_id AS job_order_id,
    A.wo_id AS wo_id,
    A.wo_items_line_id AS wo_items_line_id,
    A.item_no AS item_no,
    A.item_name AS item_name,
    A.item_id AS item_id,
    A.process_id AS process_id,
    A.uom_id AS uom_id,
    A.warehouse_id AS warehouse_id,
    A.base_qty AS base_qty,
    A.plan_qty AS plan_qty,
    A.consumed_qty AS consumed_qty,
    A.issue_method AS issue_method,
    A.remarks AS remarks
FROM ${this.tablename} A
WHERE A.job_order_id = @id

        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order  items: ${error.message}`);
    }
  }

static async insertOrUpdateMultiple(job_order_id, records, userId, req, transaction) {
  let pool;
  try {
    pool = await getConnection(req);
    const results = [];
    console.log("▶ Starting Job Order Items insert/update for job_order_id:", job_order_id);

    for (const record of records) {
      

      const operationRequest = transaction
        ? new sql.Request(transaction)
        : pool.request();

      console.log("🔹 Processing Job Order Item:", {
        job_order_id,
        item_id: record.item_id,
        item_no: record.item_no,
        item_name: record.item_name,
        plan_qty: record.plan_qty,
      });

      operationRequest
        .input("job_order_id", sql.Int, job_order_id)
        .input("wo_id", sql.Int, record.wo_id || null)
        .input("wo_items_line_id", sql.Int, record.wo_items_line_id || null)
        .input("item_no", sql.NVarChar, record.item_no || null)
        .input("item_name", sql.NVarChar, record.item_name || null)
        .input("item_id", sql.Int, record.item_id)
        .input("process_id", sql.Int, record.process_id || null)
        .input("uom_id", sql.Int, record.uom_id || null)
        .input("warehouse_id", sql.Int, record.warehouse_id || null)
        .input("base_qty", sql.Float, parseFloat(record.base_qty) || 0)
        .input("plan_qty", sql.Float, parseFloat(record.plan_qty) || 0)
        .input("consumed_qty", sql.Float, parseFloat(record.consumed_qty) || 0)
        .input("issue_method", sql.NVarChar, record.issue_method || null)
        .input("remarks", sql.NVarChar, record.remarks || null)
        //.input("created_by", sql.Int, userId);

      const insertResult = await operationRequest.query(`
        INSERT INTO ${this.tablename} (
          job_order_id, wo_id, wo_items_line_id, item_no, item_name,
          item_id, process_id, uom_id, warehouse_id,
          base_qty, plan_qty, consumed_qty, issue_method, remarks
        ) VALUES (
          @job_order_id, @wo_id, @wo_items_line_id, @item_no, @item_name,
          @item_id, @process_id, @uom_id, @warehouse_id,
          @base_qty, @plan_qty, @consumed_qty, @issue_method, @remarks
        );
        SELECT SCOPE_IDENTITY() AS new_id;
      `);

      const newId = insertResult.recordset[0].new_id;
      results.push({ id: newId, action: "inserted" });
      console.log("✅ Successfully inserted Job Order Item ID:", newId);
    }

    return results.length > 0 ? results : true;
  } catch (error) {
    console.error("❌ Error in JobOrderItems.insertOrUpdateMultiple:", {
      message: error.message,
      stack: error.stack,
      records,
      job_order_id,
    });
    throw new Error(`Failed to process job order items: ${error.message}`);
  }
}

}

module.exports = JobOrderItems;