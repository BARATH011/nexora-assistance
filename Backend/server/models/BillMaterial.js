const getConnection = require('../server');
const sql = require('mssql');

class BillMaterial {
  static tablename = 'bom';

  // Get all BillMaterial records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching BillMaterial records: ${error.message}`);
    }
  }

  
  static async getByBomType(bom_type, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('bom_type', sql.NVarChar, bom_type)
        .query(`SELECT A.*, B.item_no, B.id as item_id, B.name as item_description, B.uom_group_id FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.product_id = B.id WHERE A.bom_type = @bom_type`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching BillMaterial record: ${error.message}`);
    }
  }

  static async getByCRMType(bom_type, req) {
    try {
        const pool = await getConnection(req);
        // // Log query and parameters
        // console.log("Executing SQL: getByCRMType");
        // console.log("Input @bom_type:", bom_type);

       

        const query = `
            SELECT A.*, B.item_no, B.id as item_id, B.name as item_description, B.uom_group_id, C.id as routing_id, C.routing_no, B.pr_rejection_norms
            FROM ${this.tablename} AS A 
            LEFT JOIN items AS B ON A.product_id = B.id 
            LEFT JOIN comp_routing AS C ON C.item_id=A.product_id
            WHERE C.item_id=A.product_id
            
        `;

        // Log the SQL query
        console.log("Generated Query:", query);

        const result = await pool.request()
            .input('bom_type', sql.NVarChar, bom_type)
            .query(query);

        return result.recordset;
    } catch (error) {
        console.error("❌ SQL Error:", error); // Show full error in logs
        throw new Error(`Error fetching BillMaterial record: ${error.message}`);
    }
}
  // Get a BillMaterial record by id
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching BillMaterial record: ${error.message}`);
    }
  }

  // Create a new BillMaterial record
  static async create(data, req, user_id) {
    try {
      const pool = await getConnection(req);
      const created_by = user_id;
      const result = await pool.request()
        .input('product_id', sql.Int, data.product_id)
        .input('qty', sql.Int, data.qty)
        .input('description', sql.NVarChar, data.description)
        .input('bom_type', sql.NVarChar, data.bom_type || null)
        .input('status', sql.NVarChar, data.status || null)
        //.input('production_std_cost', sql.Float, data.production_std_cost || null)
        .input('warehouse_id', sql.Int, data.warehouse_id || null)
        .input('price_list_id', sql.Int, data.price_list_id || null)
        //.input('distr_rule', sql.Int, data.distr_rule || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        //.input('planned_avg_prod_size', sql.Int, data.planned_avg_prod_size || null)
        .input('product_price', sql.Float, data.product_price)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`
          INSERT INTO ${this.tablename} (product_id, qty, description, bom_type, status, warehouse_id, price_list_id,  bp_project_id,  product_price, created_by, created_at)
          VALUES (@product_id, @qty, @description, @bom_type, @status, @warehouse_id, @price_list_id,  @bp_project_id,  @product_price, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating BillMaterial record: ${error.message}`);
    }
  }

  // Update a BillMaterial record by id
  static async update(id, data, req) {
    try {
      const pool = await getConnection(req, req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('product_id', sql.Int, data.product_id)
        .input('qty', sql.Int, data.qty)
        .input('description', sql.NVarChar, data.description)
        .input('bom_type', sql.NVarChar, data.bom_type || null)
         .input('status', sql.NVarChar, data.status || null)
        //.input('production_std_cost', sql.Float, data.production_std_cost || null)
        .input('warehouse_id', sql.Int, data.warehouse_id || null)
        .input('price_list_id', sql.Int, data.price_list_id || null)
        //.input('distr_rule', sql.Int, data.distr_rule || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        //.input('planned_avg_prod_size', sql.Int, data.planned_avg_prod_size || null)
        .input('product_price', sql.Float, data.product_price)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET product_id = @product_id, qty = @qty, description = @description, bom_type = @bom_type,status = @status, 
           warehouse_id = @warehouse_id, price_list_id = @price_list_id, 
           bp_project_id = @bp_project_id,  
          product_price = @product_price, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating BillMaterial record: ${error.message}`);
    }
  }

  // Delete a BillMaterial record by id
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting BillMaterial record: ${error.message}`);
    }
  }
}

module.exports = BillMaterial;
