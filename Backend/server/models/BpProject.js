const getConnection = require('../server');
const sql = require('mssql');
const DocumentNumbering = require('./DocumentNumbering');

class BpProject {
  static tablename = "bp_project";
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar, data.code)
        .input('name', sql.NVarChar, data.name)
        .input('valid_from', sql.Date, data.valid_from || null)
        .input('valid_to', sql.Date, data.valid_to || null)
        .input('purchase_tax_id', sql.Int, data.purchase_tax_id || null)
        .input('sales_tax_id', sql.Int, data.sales_tax_id || null)
        .input('location_id', sql.Int, data.location_id || null)
         .input('project_value', sql.Decimal(18, 2), data.project_value || null) 
        .input('scope_of_supply', sql.NVarChar(sql.MAX), data.scope_of_supply || null) 
        .input('created_by', sql.Int, data.created_by)

        .query(`INSERT INTO ${this.tablename} (
        code, name, valid_from, valid_to, purchase_tax_id, sales_tax_id,location_id,project_value, scope_of_supply, created_by
      ) VALUES (
        @code, @name, @valid_from, @valid_to, @purchase_tax_id, @sales_tax_id,@location_id, @project_value, @scope_of_supply, @created_by
      ); SELECT SCOPE_IDENTITY() AS id`);

      const result1 = result.recordset[0].id;
      await DocumentNumbering.updateNextNo(83, '', req)
      return result1;
    } catch (error) {
      throw new Error(`Error creating ${this.tablename}: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT 
    P.id,
    P.code,
    P.name,
    P.project_value,
    P.scope_of_supply,
    FORMAT(P.valid_from, 'yyyy-MM-dd') AS valid_from,
    FORMAT(P.valid_to, 'yyyy-MM-dd') AS valid_to,
    P.purchase_tax_id,
    P.sales_tax_id,
    P.location_id,
    ISNULL(SUM(O.total), 0) AS total_purchase_value,
    P.is_active
FROM ${this.tablename} AS P
LEFT JOIN purchase_orders AS O 
    ON O.bp_project_id = P.id
GROUP BY 
    P.id,
    P.code,
    P.name,
    P.project_value,
    P.scope_of_supply,
    P.valid_from,
    P.valid_to,
    P.purchase_tax_id,
    P.sales_tax_id,
    P.location_id,
    P.is_active
ORDER BY P.id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, name, code, scope_of_supply, project_value FROM ${this.tablename} where is_active=1`);
      //  console.log("contry:",result.recordset);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      console.log("data:", data)
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('code', sql.NVarChar, data.code)
        .input('name', sql.NVarChar, data.name)
        .input('valid_from', sql.Date, data.valid_from || null)
        .input('valid_to', sql.Date, data.valid_to || null)
        .input('purchase_tax_id', sql.Int, data.purchase_tax_id || null)
        .input('sales_tax_id', sql.Int, data.sales_tax_id || null)
        .input('location_id', sql.Int, data.location_id || null)
        .input('is_active', sql.TinyInt, data.is_active || 0)
        .input('project_value', sql.Decimal(18, 2), data.project_value || null)
        .input('scope_of_supply', sql.NVarChar(sql.MAX), data.scope_of_supply || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE ${this.tablename} SET
          code = @code, name = @name, is_active = @is_active,project_value = @project_value, scope_of_supply = @scope_of_supply,
          updated_by = @updated_by, valid_from = @valid_from, valid_to = @valid_to, 
          purchase_tax_id=@purchase_tax_id,sales_tax_id=@sales_tax_id,location_id=@location_id
        WHERE id = @id`);

    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting ${this.tablename}: ${error.message}`);
    }
  }

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (name = @name or code = @code)`;
      if (data.id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, data.id || null)
        .input('code', sql.VarChar(sql.MAX), data.code)
        .input('name', sql.VarChar(sql.MAX), data.name)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
    }
  }

  static async getAllProjectWithSaleOrder(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT A.id, A.code, A.name,
         FORMAT(A.valid_from, 'yyyy-MM-dd') as valid_from, 
         FORMAT(A.valid_to, 'yyyy-MM-dd') as valid_to,
         A.purchase_tax_id,
         A.sales_tax_id,
         A.is_active,
         B.id as sales_order_id FROM ${this.tablename} AS A 
         JOIN sales_orders AS B ON A.id=B.bp_project_id AND B.sales_type='Project' AND B.status='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


   static async getPurchaseValueByProjectId(req, project_id, po_id) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('project_id', sql.Int, project_id)
      .input('po_id', sql.Int, po_id)
      .query(`SELECT 
    P.id,
    P.code,
    P.name,
    P.project_value,
    P.scope_of_supply,
    FORMAT(P.valid_from, 'yyyy-MM-dd') AS valid_from,
    FORMAT(P.valid_to, 'yyyy-MM-dd') AS valid_to,
    P.purchase_tax_id,
    P.sales_tax_id,
    P.location_id,
    ISNULL(SUM(O.total), 0) AS total_purchase_value,
    P.is_active
FROM ${this.tablename} AS P
LEFT JOIN purchase_orders AS O 
    ON O.bp_project_id = P.id
     WHERE P.id= @project_id AND O.id != @po_id
GROUP BY 
    P.id,
    P.code,
    P.name,
    P.project_value,
    P.scope_of_supply,
    P.valid_from,
    P.valid_to,
    P.purchase_tax_id,
    P.sales_tax_id,
    P.location_id,
    P.is_active
ORDER BY P.id`);

      return result.recordset[0] || {};
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }
}

module.exports = BpProject;
