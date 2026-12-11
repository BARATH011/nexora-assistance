const getConnection = require('../server');
const sql = require('mssql');

class JobOrderBomItems {
  static tablename = 'job_order_bom_items';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, order_id, item_id, process_id, item_no, description,
            uom_group_id, quantity, warehouse_id, issue_method,
            last_purchase_price, remarks, selected
          FROM ${this.tablename}
          WHERE order_id = @id AND selected = 1
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order BOM items: ${error.message}`);
    }
  }

static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
  let pool;
  try {
    pool = await getConnection(req);
    const results = [];
    console.log('Starting BOM items insert/update for order:', order_id); 

    for (const record of records) {
     
      if (!record.item_id || !record.selected) {
        console.log('Skipping BOM item - missing ID or not selected:', record); 
        continue;
      }

      const operationRequest = transaction ? new sql.Request(transaction) : pool.request();
      
    
      console.log('Processing BOM item:', {
        order_id,
        item_id: record.item_id,
        item_no: record.item_no,
        quantity: record.quantity
      });

      operationRequest
        .input('order_id', sql.Int, order_id)
        .input('item_id', sql.Int, record.item_id)
        .input('process_id', sql.Int, record.process_id || null)
        .input('item_no', sql.NVarChar, record.item_no || null)
        .input('description', sql.NVarChar, record.description || null)
        .input('uom_group_id', sql.NVarChar, record.uom_group_id || null)
        .input('quantity', sql.Float, parseFloat(record.quantity) || 0) 
        .input('warehouse_id', sql.Int, record.warehouse_id || null)
        .input('issue_method', sql.NVarChar, record.issue_method || null)
        .input('last_purchase_price', sql.Float, parseFloat(record.last_purchase_price) || 0)
        .input('remarks', sql.NVarChar, record.remarks || null)
        .input('selected', sql.Bit, record.selected ? 1 : 0)
        .input('created_by', sql.Int, userId);

    
      const insertResult = await operationRequest.query(`
        INSERT INTO ${this.tablename} (
          order_id, item_id, process_id, item_no, description,
          uom_group_id, quantity, warehouse_id, issue_method,
          last_purchase_price, remarks, selected, created_by
        ) VALUES (
          @order_id, @item_id, @process_id, @item_no, @description,
          @uom_group_id, @quantity, @warehouse_id, @issue_method,
          @last_purchase_price, @remarks, @selected, @created_by
        );
        SELECT SCOPE_IDENTITY() AS new_id;
      `);
      
      const newId = insertResult.recordset[0].new_id;
      results.push({ id: newId, action: 'inserted' });
      console.log('Successfully inserted BOM item ID:', newId); 
    }

    return results.length > 0 ? results : true;
  } catch (error) {
    console.error("❌ Detailed Error in JobOrderBomItems:", {
      message: error.message,
      stack: error.stack,
      records: records, 
      order_id: order_id
    });
    throw new Error(`Failed to process job order BOM items: ${error.message}`);
  }
}
}

module.exports = JobOrderBomItems;