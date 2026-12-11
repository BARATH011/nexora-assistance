const sql = require('mssql');
const getConnection = require('../server');

class MaterialTransferRequestItems {
  static tablename = 'material_transfer_request_items';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('parent_id', sql.Int, data.parent_id)
        .input('item_id', sql.Int, data.item_id)
        .input('item_no', sql.NVarChar(50), data.item_no)
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('total', sql.Float, data.total)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
        .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
        .input('remarks', sql.Text, data.remarks)
        .input('status', sql.NVarChar(50), data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('quotation_id', sql.Int, data.quotation_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .query(`
          INSERT INTO ${this.tablename} (
            parent_id, item_id, item_no, quantity, unit_price, total, uom_code, cost_center_id, from_warehouse_id, to_warehouse_id, remarks, status, remaining_qty, quotation_id, base_type, base_id, base_line_id, created_by, created_at, updated_by, updated_at, bp_project_id
          ) OUTPUT inserted.id VALUES (
            @parent_id, @item_id, @item_no, @quantity, @unit_price, @total, @uom_code, @cost_center_id, @from_warehouse_id, @to_warehouse_id, @remarks, @status, @remaining_qty, @quotation_id, @base_type, @base_id, @base_line_id, @created_by, @created_at, @updated_by, @updated_at, @bp_project_id

          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material transfer request item:', err);
      throw new Error('Error creating material transfer request item');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material transfer request items:', err);
      throw new Error('Error retrieving material transfer request items');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching material transfer request item by ID:', err);
      throw new Error('Error fetching material transfer request item by ID');
    }
  }

  static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
            .query(`SELECT * FROM ${this.tablename} WHERE parent_id = @id`);
            //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM purchase_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.invoice_id = @id');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching material transfer request by invoice_id ID:', err);
            throw new Error('Error fetching material transfer request by invoice_id ID');
        }
    }

    static async getBySelectedId(orderIds, req) {
      try {
          const pool = await getConnection(req);
          const request = pool.request();
  
        // Construct the query string with parameterized inputs
        let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, B.name as item_name, B.item_group_id FROM ${this.tablename} AS A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.parent_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
  console.log(query);
        // Bind the parameters dynamically
        orderIds.forEach((id, index) => {
          request.input('id' + index, sql.Int, id);
        });
  
        // Execute the query
        let result = await request.query(query);
  
        return result.recordset;
      } catch (err) {
        console.error('Error retrieving purchase order items:', err);
        throw new Error('Error retrieving purchase order items');
      }
    }


  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('parent_id', sql.Int, data.parent_id)
        .input('item_id', sql.Int, data.item_id)
        .input('item_no', sql.NVarChar(50), data.item_no)
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('total', sql.Float, data.total)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
        .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
        .input('remarks', sql.Text, data.remarks)
        .input('status', sql.NVarChar(50), data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('quotation_id', sql.Int, data.quotation_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .query(`
          UPDATE ${this.tablename} SET
            parent_id = @parent_id,
            item_id = @item_id,
            item_no = @item_no,
            quantity = @quantity,
            unit_price = @unit_price,
            total = @total,
            uom_code = @uom_code,
            cost_center_id = @cost_center_id,
            from_warehouse_id = @from_warehouse_id,
            to_warehouse_id = @to_warehouse_id,
            remarks = @remarks,
            status = @status,
            remaining_qty = @remaining_qty,
            quotation_id = @quotation_id,
            base_type = @base_type,
            base_id = @base_id,
            base_line_id = @base_line_id,
            updated_by = @updated_by,
            updated_at = @updated_at,
            bp_project_id = @bp_project_id
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material transfer request item:', err);
      throw new Error('Error updating material transfer request item');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting material transfer request item:', err);
      throw new Error('Error deleting material transfer request item');
    }
  }

  static async insertMultiple(parent_id, items, userId, req) {
    try {
      const pool = await getConnection(req);
      const transaction = pool.transaction();
      await transaction.begin();

      for (const item of items) {
        const checkResult = await pool.request()
          .input('id', sql.Int, item.id)
          .query(`
            SELECT id FROM ${this.tablename} WHERE id = @id
          `);

        const request = new sql.Request(transaction);
        await request
          .input('id', sql.Int, item.id)
          .input('parent_id', sql.Int, parent_id)
          .input('item_id', sql.Int, item.item_id)
          .input('item_no', sql.NVarChar(50), item.item_no)
          .input('quantity', sql.Float, item.quantity || null)
          .input('unit_price', sql.Float, item.unit_price || null)
          .input('total', sql.Float, item.total || null)
          .input('uom_code', sql.Int, item.uom_code)
          .input('cost_center_id', sql.Int, item.cost_center_id)
          .input('from_warehouse_id', sql.Int, item.from_warehouse_id)
          .input('to_warehouse_id', sql.Int, item.to_warehouse_id)
          .input('remarks', sql.Text, item.remarks)
          .input('status', sql.Int, item.status || 1)
          .input('remaining_qty', sql.Int, item.remaining_qty)
          .input('quotation_id', sql.Int, item.quotation_id)
          .input('base_type', sql.NVarChar(50), item.base_type)
          .input('base_id', sql.Int, item.base_id)
          .input('base_line_id', sql.Int, item.base_line_id)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at)
          .input('bp_project_id', sql.Int, item.bp_project_id);

        if (checkResult.recordset.length > 0 && item.item_id != "") {
          await request.query(`
            UPDATE ${this.tablename} SET
              parent_id = @parent_id,
              item_id = @item_id,
              item_no = @item_no,
              quantity = @quantity,
              unit_price = @unit_price,
              total = @total,
              uom_code = @uom_code,
              cost_center_id = @cost_center_id,
              from_warehouse_id = @from_warehouse_id,
              to_warehouse_id = @to_warehouse_id,
              remarks = @remarks,
              status = @status,
              remaining_qty = @remaining_qty,
              quotation_id = @quotation_id,
              base_type = @base_type,
              base_id = @base_id,
              base_line_id = @base_line_id,
              updated_by = @updated_by,
              updated_at = @updated_at,
              bp_project_id = @bp_project_id
            WHERE id = @id
          `);
        } else if (item.item_id != "") {
          await request.query(`
            INSERT INTO ${this.tablename} (
              parent_id, item_id, item_no, quantity, unit_price, total, uom_code, cost_center_id, from_warehouse_id, to_warehouse_id, remarks, status, remaining_qty, quotation_id, base_type, base_id, base_line_id, created_by, created_at, updated_by, updated_at, bp_project_id
            ) VALUES (
              @parent_id, @item_id, @item_no, @quantity, @unit_price, @total, @uom_code, @cost_center_id, @from_warehouse_id, @to_warehouse_id, @remarks, @status, @remaining_qty, @quotation_id, @base_type, @base_id, @base_line_id, @created_by, @created_at, @updated_by, @updated_at, @bp_project_id
            )
          `);
        }
      }

      await transaction.commit();
    } catch (err) {
      console.error('Error inserting multiple items:', err);
      throw new Error('Error inserting multiple items');
    }
  }
}

module.exports = MaterialTransferRequestItems;
