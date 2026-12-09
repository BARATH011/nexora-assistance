const getConnection = require('../server');
const sql = require('mssql');

class JobOrderDCItems {
  static tablename = 'job_order_dc_routings';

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
    wo_routings_line_id,
    production_code,
    production_name,
    process_id,
    process_description,
    sequence_no,
    uom_code,
    warehouse_id,
    pending_order_qty,
    rate,
    rate_category,
    sub_total_amount,
    tax_code,
    tax_rate,
    total_amount,
    job_order_qty,
    job_order_dc_qty
        FROM ${this.tablename}
        WHERE job_order_id = @id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order DC items: ${error.message}`);
    }
  }

  static async getBySelectedId(orderIds, jtype, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      let query = `SELECT A.*
            FROM ${this.tablename} as A
            WHERE A.job_order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

      if (jtype == "receipt") {
        query += ` AND A.receipt_status = 1`;
      }
      else if (jtype == "delivery") {
        query += ` AND A.delivery_status = 1`;
      }

      orderIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving job order DC items:', err);
      throw new Error('Error retrieving job order DC items');
    }
  }

static async insertOrUpdateMultiple(job_order_id, records, userId, req, transaction) {
  let pool;
  try {
    pool = await getConnection(req);
    const results = [];

    for (const record of records) {
      if (!record.id) continue;

      const request = transaction ? new sql.Request(transaction) : pool.request();
      const id = record.id || null;

      // ✅ Check if record already exists
      const checkResult = await request
        .input('id', sql.Int, id)
        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

      const exists = checkResult.recordset.length > 0;
      const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

      // ✅ Input parameters mapping to table fields
      operationRequest
        .input('job_order_id', sql.Int, job_order_id)
        .input('wo_id', sql.Int, record.wo_id || null)
        .input('wo_routings_line_id', sql.Int, record.wo_routings_line_id || null)
        .input('production_code', sql.NVarChar(10), record.production_code || null)
        .input('production_name', sql.NVarChar(sql.MAX), record.production_name || null)
        .input('process_id', sql.Int, record.process_id || null)
        .input('process_description', sql.NVarChar(sql.MAX), record.process_description || null)
        .input('sequence_no', sql.Int, record.sequence_no || null)
        .input('uom_code', sql.Int, record.uom_code || null)
        .input('warehouse_id', sql.Int, record.warehouse_id || null)
        .input('pending_order_qty', sql.Float, record.pending_order_qty || 0)
        .input('rate', sql.Float, record.rate || 0)
        .input('rate_category', sql.NVarChar(10), record.rate_category || null)
        .input('sub_total_amount', sql.Float, record.sub_total_amount || 0)
        .input('tax_code', sql.Int, record.tax_code || null)
        .input('tax_rate', sql.Float, record.tax_rate || 0)
        .input('total_amount', sql.Float, record.total_amount || 0)
        .input('job_order_qty', sql.Float, record.job_order_qty || 0)
        .input('job_order_dc_qty', sql.Float, record.job_order_dc_qty || 0)
        //.input('created_by', sql.Int, userId || 1);

      if (exists && id) {
        // ✅ Update existing record
        await operationRequest
          .input('id', sql.Int, id)
          .query(`
            UPDATE ${this.tablename}
            SET 
              job_order_id = @job_order_id,
              wo_id = @wo_id,
              wo_routings_line_id = @wo_routings_line_id,
              production_code = @production_code,
              production_name = @production_name,
              process_id = @process_id,
              process_description = @process_description,
              sequence_no = @sequence_no,
              uom_code = @uom_code,
              warehouse_id = @warehouse_id,
              pending_order_qty = @pending_order_qty,
              rate = @rate,
              rate_category = @rate_category,
              sub_total_amount = @sub_total_amount,
              tax_code = @tax_code,
              tax_rate = @tax_rate,
              total_amount = @total_amount,
              job_order_qty = @job_order_qty,
              job_order_dc_qty = @job_order_dc_qty
              
            WHERE id = @id;
          `);

        results.push({ id, action: 'updated' });
      } else {
        // ✅ Insert new record
        const insertResult = await operationRequest.query(`
          INSERT INTO ${this.tablename} (
            job_order_id, wo_id, wo_routings_line_id, production_code, production_name,
            process_id, process_description, sequence_no, uom_code, warehouse_id,
            pending_order_qty, rate, rate_category, sub_total_amount, tax_code, tax_rate,
            total_amount, job_order_qty, job_order_dc_qty
          )
          VALUES (
            @job_order_id, @wo_id, @wo_routings_line_id, @production_code, @production_name,
            @process_id, @process_description, @sequence_no, @uom_code, @warehouse_id,
            @pending_order_qty, @rate, @rate_category, @sub_total_amount, @tax_code, @tax_rate,
            @total_amount, @job_order_qty, @job_order_dc_qty
          )
          SELECT SCOPE_IDENTITY() AS new_id;
        `);

        const newId = insertResult.recordset[0].new_id;
        results.push({ id: newId, action: 'inserted' });
      }
    }

    return results.length > 0 ? results : true;
  } catch (error) {
    console.error("Error in JobOrderDCRoutings.insertOrUpdateMultiple:", error);
    throw new Error(`Database operation failed: ${error.message}`);
  }
}


  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching job order DC item by ID:', err);
      throw new Error('Error fetching job order DC item by ID');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting job order DC items: ${error.message}`);
    }
  }
}

module.exports = JobOrderDCItems;