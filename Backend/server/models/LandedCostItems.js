const getConnection = require('../server');
const sql = require('mssql');

class LandedCostItems {
  static tablename = 'landcosts_items';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('landcost_id', sql.Int, data.landcost_id)
        .input('item_id', sql.Int, data.item_id || null)
        .input('item_no', sql.NVarChar, data.item_no || null)
        .input('item_name', sql.NVarChar, data.item_name || null)
        .input('quantity', sql.Float, data.quantity || null)
        .input('uom_code', sql.Int, data.uom_code || null)
        .input('unit_price', sql.Float, data.unit_price || null)
        .input('price_before_discount', sql.Float, data.price_before_discount || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('total_lc', sql.Float, data.total_lc || null)
        .input('tax_code', sql.Int, data.tax_code || null)
        .input('tax_value', sql.Float, data.tax_value || null)
        .input('alloc_costs_val', sql.Float, data.alloc_costs_val || null)
        .input('total_costs', sql.Float, data.total_costs || null)
        .input('warehouse_id', sql.Int, data.warehouse_id || null)
        .input('whse_price', sql.Float, data.whse_price || null)
        .input('base_type', sql.NVarChar, data.base_type || null)
        .input('base_id', sql.Int, data.base_id || null)
        .input('base_line_id', sql.Int, data.base_line_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('tax_amount', sql.Float, data.tax_amount || null)
        .input('created_by', sql.Int, data.created_by)

        .input('base_doc_value', sql.Float, data.base_doc_value || null)
        .input('expenditure', sql.Float, data.expenditure || null)

        .query(`INSERT INTO ${this.tablename} (
            landcost_id, item_id, item_no, item_name, quantity, uom_code,
            unit_price, price_before_discount, discount_percent, discount,
            total_lc, tax_code, tax_value, alloc_costs_val, total_costs,
            warehouse_id, whse_price, base_type, base_id, base_line_id,
            sub_total, tax_amount, created_by,base_doc_value,expenditure
          ) VALUES (
            @landcost_id, @item_id, @item_no, @item_name, @quantity, @uom_code,
            @unit_price, @price_before_discount, @discount_percent, @discount,
            @total_lc, @tax_code, @tax_value, @alloc_costs_val, @total_costs,
            @warehouse_id, @whse_price, @base_type, @base_id, @base_line_id,
            @sub_total, @tax_amount, @created_by,@base_doc_value,@expenditure
          ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating landcost item: ${error.message}`);
    }
  }

  static async insertMultiple(landcost_id, items, userId, req, transaction) {
    try {
      for (const item of items) {
        if (item.item_id || item.item_no) {
          item.landcost_id = landcost_id;
          item.created_by = userId;
          await this.create(item, req, transaction);
        }
      }
    } catch (error) {
      throw new Error(`Error inserting multiple landcost items: ${error.message}`);
    }
  }

  static async getByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
            A.id, A.landcost_id, A.item_id, A.item_no, A.item_name,
            A.quantity, A.uom_code, A.unit_price,
            A.price_before_discount, A.discount_percent, A.discount,
            A.total_lc, A.tax_code, A.tax_value,
            A.alloc_costs_val, A.total_costs,
            A.warehouse_id, A.whse_price,
            A.base_type, A.base_id, A.base_line_id,
            A.sub_total, A.tax_amount,
            A.created_by, A.created_at, A.updated_by, A.updated_at,
            B.name AS item_name_ref,
            C.name AS uom_name,
            D.warehouse_name, D.warehouse_code,
            TG.name AS tax_code_name, TG.rate_percentage AS tax_rate
            ,A.base_doc_value,A.expenditure
          FROM ${this.tablename} AS A
          LEFT JOIN items AS B ON B.id = A.item_id
          LEFT JOIN uom_groups AS C ON C.id = A.uom_code
          LEFT JOIN warehouses AS D ON D.id = A.warehouse_id
          LEFT JOIN tax_groups AS TG ON TG.id = A.tax_code
          WHERE A.landcost_id = @id AND A.is_active = 1
          ORDER BY A.id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching landcost items: ${error.message}`);
    }
  }

  static async deleteByParentId(landcost_id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('landcost_id', sql.Int, landcost_id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = GETDATE() WHERE landcost_id = @landcost_id`);
    } catch (error) {
      throw new Error(`Error deleting landcost items: ${error.message}`);
    }
  }

  static async deleteById(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting landcost item: ${error.message}`);
    }
  }
}

module.exports = LandedCostItems;