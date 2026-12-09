const sql = require('mssql');
const getConnection = require('../server');

class MaterialIssueItems {
  static tablename = 'material_issue_items';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('parent_id', sql.Int, data.parent_id)
        .input('item_id', sql.Int, data.item_id)
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('total', sql.Float, data.total)
        .input('inventory_account_id', sql.Int, data.inventory_account_id)
        .input('item_cost', sql.Float, data.item_cost)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('remarks', sql.Text, data.remarks)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .input('status', sql.Int, data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('order_id', sql.Int, data.order_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .query(`
          INSERT INTO ${this.tablename} (
            parent_id, item_id, quantity, unit_price, total, inventory_account_id, item_cost, uom_code, cost_center_id, remarks, created_by, created_at, updated_by, updated_at, status, remaining_qty, order_id, base_type, base_id, base_line_id, bp_project_id
          ) OUTPUT inserted.id VALUES (
            @parent_id, @item_id, @quantity, @unit_price, @total, @inventory_account_id, @item_cost, @uom_code, @cost_center_id, @remarks, @created_by, @created_at, @updated_by, @updated_at, @status, @remaining_qty, @order_id, @base_type, @base_id, @base_line_id, @bp_project_id
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material issue item:', err);
      throw new Error('Error creating material issue item');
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
        if (item.item_no != "") {
           let request = transaction ? new sql.Request(transaction) : pool.request();
            request
            .input('id', sql.Int, item.id)
            .input('parent_id', sql.Int, parent_id)
            .input('item_id', sql.Int, item.item_id || null)
            .input('quantity', sql.Float, item.quantity || null)
            .input('unit_price', sql.Float, item.unit_price || null)
            .input('total', sql.Float, item.total || null)
            .input('warehouse_id', sql.Int, item.warehouse_id || null)
            .input('inventory_account_id', sql.Int, item.inventory_account_id || null)
            .input('item_cost', sql.Float, item.item_cost || null)
            .input('uom_code', sql.Int, item.uom_code || null)
            .input('cost_center_id', sql.Int, item.cost_center_id || null)
            .input('remarks', sql.Text, item.remarks || null)
            .input('created_by', sql.Int, userId)
            .input('created_at', sql.DateTime, new Date())
            .input('updated_by', sql.Int, item.updated_by)
            .input('updated_at', sql.DateTime, item.updated_at)
            .input('status', sql.Int, item.status)
            .input('remaining_qty', sql.Int, item.remaining_qty)
            .input('order_id', sql.Int, item.order_id)
            .input('base_type', sql.NVarChar(50), item.base_type)
            .input('base_id', sql.Int, item.base_id)
            .input('base_line_id', sql.Int, item.base_line_id)
            .input('bp_project_id', sql.Int, item.bp_project_id);
          if (checkResult.recordset.length > 0 && item.item_id != "") {
            await request.query(` UPDATE ${this.tablename} SET
            parent_id = @parent_id,
            item_id = @item_id,
            quantity = @quantity,
            unit_price = @unit_price,
            total = @total,
            warehouse_id = @warehouse_id,
            inventory_account_id = @inventory_account_id,
            item_cost = @item_cost,
            uom_code = @uom_code,
            cost_center_id = @cost_center_id,
            remarks = @remarks,
            updated_by = @updated_by,
            updated_at = @updated_at,
            status = @status,
            remaining_qty = @remaining_qty,
            order_id = @order_id,
            base_type = @base_type,
            base_id = @base_id,
            base_line_id = @base_line_id,
            bp_project_id = @bp_project_id
          WHERE id = @id 
          `);
          }
          else {
            await request.query(`
            INSERT INTO ${this.tablename} (
              parent_id, item_id, quantity, unit_price, total, warehouse_id, inventory_account_id, item_cost, uom_code, cost_center_id, remarks, created_by, created_at, updated_by, updated_at, status, remaining_qty, order_id, base_type, base_id, base_line_id, bp_project_id
            ) VALUES (
              @parent_id, @item_id, @quantity, @unit_price, @total, @warehouse_id, @inventory_account_id, @item_cost, @uom_code, @cost_center_id, @remarks, @created_by, @created_at, @updated_by, @updated_at, @status, @remaining_qty, @order_id, @base_type, @base_id, @base_line_id, @bp_project_id
            )
          `);
          }
        }
      }
      // await transaction.commit();
      return true;
    } catch (err) {
      console.error('Error inserting multiple material issue items:', err);
      throw new Error('Error inserting multiple material issue items');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material issue items:', err);
      throw new Error('Error retrieving material issue items');
    }
  }
  static async getByInvoiceId(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT A.*,B.name as item_name, B.item_no,C.name AS projcet_name 
                FROM ${this.tablename}  As A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN bp_project AS C ON C.id=A.bp_project_id
                WHERE parent_id = @id`);
      //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM purchase_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.invoice_id = @id');
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase invoice item by invoice_id ID:', err);
      throw new Error('Error fetching purchase invoice item by invoice_id ID');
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
        .input('inventory_account_id', sql.Int, data.inventory_account_id)
        .input('item_cost', sql.Float, data.item_cost)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('remarks', sql.Text, data.remarks)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .input('status', sql.Int, data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('order_id', sql.Int, data.order_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .query(`
          UPDATE ${this.tablename} SET
            parent_id = @parent_id,
            item_id = @item_id,
            quantity = @quantity,
            unit_price = @unit_price,
            total = @total,
            inventory_account_id = @inventory_account_id,
            item_cost = @item_cost,
            uom_code = @uom_code,
            cost_center_id = @cost_center_id,
            remarks = @remarks,
            updated_by = @updated_by,
            updated_at = @updated_at,
            status = @status,
            remaining_qty = @remaining_qty,
            order_id = @order_id,
            base_type = @base_type,
            base_id = @base_id,
            base_line_id = @base_line_id,
            bp_project_id = @bp_project_id
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material issue item:', err);
      throw new Error('Error updating material issue item');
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
      console.error('Error deleting material issue item:', err);
      throw new Error('Error deleting material issue item');
    }
  }
}

module.exports = MaterialIssueItems;