const sql = require('mssql');
const getConnection = require('../server');

class MaterialTransferRequestItems {
  static tablename = 'material_transfer_items';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('parent_id', sql.Int, data.parent_id)
        .input('item_id', sql.Int, data.item_id)
        
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('total', sql.Float, data.total)
        .input('item_cost', sql.Float, data.item_cost)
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
            parent_id, item_id, quantity, unit_price, total,item_cost, uom_code, cost_center_id, from_warehouse_id, to_warehouse_id, remarks, status, remaining_qty, quotation_id, base_type, base_id, base_line_id, created_by, created_at, updated_by, updated_at, bp_project_id
          ) OUTPUT inserted.id VALUES (
            @parent_id, @item_id, @quantity, @unit_price, @total, @item_cost @uom_code, @cost_center_id, @from_warehouse_id, @to_warehouse_id, @remarks, @status, @remaining_qty, @quotation_id, @base_type, @base_id, @base_line_id, @created_by, @created_at, @updated_by, @updated_at, @bp_project_id
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material transfer  item:', err);
      throw new Error('Error creating material transfer  item');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material transfer  items:', err);
      throw new Error('Error retrieving material transfer  items');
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
      console.error('Error fetching material transfer  item by ID:', err);
      throw new Error('Error fetching material transfer  item by ID');
    }
  }

  static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
            .query(`SELECT A.*, B.item_no, B.name as item_name FROM ${this.tablename} as A LEFT JOIN items AS B ON A.item_id=B.id WHERE A.parent_id = @id`);
            //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM purchase_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.invoice_id = @id');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching material transfer  by invoice_id ID:', err);
            throw new Error('Error fetching material transfer  by invoice_id ID');
        }
    }
  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('parent_id', sql.Int, data.parent_id)
        .input('item_id', sql.Int, data.item_id)
        
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('total', sql.Float, data.total)
        .input('item_cost', sql.Float, data.item_cost)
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
           
            quantity = @quantity,
            unit_price = @unit_price,
            total = @total,
            item_cost = @item_cost,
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
      console.error('Error updating material transfer  item:', err);
      throw new Error('Error updating material transfer  item');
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
      console.error('Error deleting material transfer  item:', err);
      throw new Error('Error deleting material transfer  item');
    }
  }

  static async insertMultiple(parent_id, items, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      // const transaction = pool.transaction();
      // await transaction.begin();

      for (const item of items) {
        const checkResult = await pool.request()
          .input('id', sql.Int, item.id)
          .query(`
            SELECT id FROM ${this.tablename} WHERE id = @id
          `);

         let request = transaction ? new sql.Request(transaction) : pool.request();
              
         request
          .input('id', sql.Int, item.id)
          .input('parent_id', sql.Int, parent_id)
          .input('item_id', sql.Int, item.item_id)
          
          .input('quantity', sql.Float, item.quantity || null)
          .input('unit_price', sql.Float, item.unit_price || null)
          .input('total', sql.Float, item.total || null)
          .input('item_cost', sql.Float, item.item_cost || null)
          .input('uom_code', sql.Int, item.uom_code)
          .input('cost_center_id', sql.Int, item.cost_center_id)
          .input('from_warehouse_id', sql.Int, item.from_warehouse_id)
          .input('to_warehouse_id', sql.Int, item.to_warehouse_id)
          .input('inventory_account_id', sql.Int, item.inventory_account_id)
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
       
              quantity = @quantity,
              unit_price = @unit_price,
              total = @total,
              item_cost = @item_cost,
              uom_code = @uom_code,
              cost_center_id = @cost_center_id,
              from_warehouse_id = @from_warehouse_id,
              to_warehouse_id = @to_warehouse_id,
              inventory_account_id = @inventory_account_id,
              remarks = @remarks,
              status = @status,
              remaining_qty = @remaining_qty,
              quotation_id = @quotation_id,
              base_type = @base_type,
              base_id = @base_id,
              base_line_id = @base_line_id,
              updated_by = @updated_by,
              updated_at = @updated_at
            WHERE id = @id
          `);
        } else if (item.item_id != "") {
          await request.query(`
            INSERT INTO ${this.tablename} (
              parent_id, item_id,  quantity, unit_price, total, item_cost, uom_code, cost_center_id, from_warehouse_id, to_warehouse_id, inventory_account_id, remarks, status, remaining_qty, quotation_id, base_type, base_id, base_line_id, created_by, created_at, updated_by, updated_at
            ) VALUES (
              @parent_id, @item_id,  @quantity, @unit_price, @total, @item_cost, @uom_code, @cost_center_id, @from_warehouse_id, @to_warehouse_id, @inventory_account_id, @remarks, @status, @remaining_qty, @quotation_id, @base_type, @base_id, @base_line_id, @created_by, @created_at, @updated_by, @updated_at
            )
          `);
        }
      }

      //await transaction.commit();
    } catch (err) {
      console.error('Error inserting multiple items:', err);
      throw new Error('Error inserting multiple items');
    }
  }
}

module.exports = MaterialTransferRequestItems;
