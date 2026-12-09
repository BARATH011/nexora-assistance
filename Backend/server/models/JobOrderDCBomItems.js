const getConnection = require('../server');
const sql = require('mssql');

class JobOrderDCBomItems {
  static tablename = 'job_order_dc_items';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT
    id,
    job_order_id,
    wo_id,
    wo_items_line_id,
    item_no,
    item_name,
    item_id,
    process_id,
    uom_id,
    warehouse_id,
    base_qty,
    plan_qty,
    plan_dc_qty,
    consumed_qty,
    issue_method,
    remarks
        FROM ${this.tablename}
        WHERE job_order_id = @id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order DC BOM items: ${error.message}`);
    }
  }

static async insertOrUpdateMultiple(job_order_id, records, userId, req, transaction) {
  let pool;
  try {
    pool = await getConnection(req);
    const results = [];

    for (const record of records) {
      if (!record.item_id) continue; // skip if no item_id

      const request = transaction ? new sql.Request(transaction) : pool.request();
      const id = record.id || null;

      // ✅ Check if record exists
      const checkResult = await request
        .input('id', sql.Int, id)
        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

      const exists = checkResult.recordset.length > 0;
      const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

      // ✅ Map inputs to table fields
      operationRequest
        .input('job_order_id', sql.Int, job_order_id)
        .input('wo_id', sql.Int, record.wo_id || null)
        .input('wo_items_line_id', sql.Int, record.wo_items_line_id || null)
        .input('item_no', sql.NVarChar(10), record.item_no || null)
        .input('item_name', sql.NVarChar(sql.MAX), record.item_name || null)
        .input('item_id', sql.Int, record.item_id || null)
        .input('process_id', sql.Int, record.process_id || null)
        .input('uom_id', sql.Int, record.uom_id || null)
        .input('warehouse_id', sql.Int, record.warehouse_id || null)
        .input('base_qty', sql.Float, record.base_qty || 0)
        .input('plan_qty', sql.Float, record.plan_qty || 0)
        .input('plan_dc_qty', sql.Float, record.plan_dc_qty || 0)
        .input('consumed_qty', sql.Float, record.consumed_qty || 0)
        .input('issue_method', sql.NVarChar(sql.MAX), record.issue_method || null)
        .input('remarks', sql.NVarChar(sql.MAX), record.remarks || null)
        //.input('created_by', sql.Int, userId || 1);

      if (exists && id) {
        // ✅ Update existing
        await operationRequest
          .input('id', sql.Int, id)
          .query(`
            UPDATE ${this.tablename}
            SET 
              job_order_id = @job_order_id,
              wo_id = @wo_id,
              wo_items_line_id = @wo_items_line_id,
              item_no = @item_no,
              item_name = @item_name,
              item_id = @item_id,
              process_id = @process_id,
              uom_id = @uom_id,
              warehouse_id = @warehouse_id,
              base_qty = @base_qty,
              plan_qty = @plan_qty,
              plan_dc_qty = @plan_dc_qty,
              consumed_qty = @consumed_qty,
              issue_method = @issue_method,
              remarks = @remarks
            WHERE id = @id;
          `);

        results.push({ id, action: 'updated' });
      } else {
        // ✅ Insert new
        const insertResult = await operationRequest.query(`
          INSERT INTO ${this.tablename} (
            job_order_id, wo_id, wo_items_line_id, item_no, item_name,
            item_id, process_id, uom_id, warehouse_id, base_qty,
            plan_qty, plan_dc_qty, consumed_qty, issue_method, remarks
          )
          VALUES (
            @job_order_id, @wo_id, @wo_items_line_id, @item_no, @item_name,
            @item_id, @process_id, @uom_id, @warehouse_id, @base_qty,
            @plan_qty, @plan_dc_qty, @consumed_qty, @issue_method, @remarks
          )
          SELECT SCOPE_IDENTITY() AS new_id;
        `);

        const newId = insertResult.recordset[0].new_id;
        results.push({ id: newId, action: 'inserted' });
      }
    }

    return results.length > 0 ? results : true;
  } catch (error) {
    console.error("Error in JobOrderDCItems.insertOrUpdateMultiple:", error);
    throw new Error(`Database operation failed: ${error.message}`);
  }
}

}

module.exports = JobOrderDCBomItems;