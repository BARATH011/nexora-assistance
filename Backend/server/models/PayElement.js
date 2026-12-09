const getConnection = require('../server');
const sql = require('mssql');

class PayElement {
  static tablename = 'pay_elements';
  // Method to check for duplicates by code or name
  static async isDuplicate(code, name, id = null, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE (code = @code OR name = @name)`;
      if (id) {
        query += ` AND id != @id`;
      }

      const result = await pool.request()
        .input('code', sql.NVarChar, code.toString())
        .input('name', sql.NVarChar, name)
        .input('id', sql.Int, id || null)
        .query(query);

      return result.recordset[0].count > 0; // Returns true if a duplicate exists
    } catch (error) {
      throw new Error(`Error checking for duplicates: ${error.message}`);
    }
  }

  // Create PayElement with duplicate check
  static async create(data, req) {
    try {
      // Check if a duplicate PayElement exists
      const isDuplicate = await PayElement.isDuplicate(data.code, data.name, null, req);
      if (isDuplicate) {
        throw new Error('A PayElement with the same code or name already exists.');
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar, data.code.toString())
        .input('name', sql.NVarChar, data.name)
        .input('type', sql.NVarChar, data.type || null)
        .input('paid_category_id', sql.NVarChar, data.paid_category_id || null)
        .input('staff_account_id', sql.Int, data.staff_account_id || null)
        .input('labour_account_id', sql.Int, data.labour_account_id || null)
        .input('pay_element', sql.NVarChar, data.pay_element || null)
        .input('is_fixed', sql.Bit, data.is_fixed || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`
          INSERT INTO ${this.tablename} (code, name, type, paid_category_id, staff_account_id, labour_account_id, pay_element, is_fixed, is_active, created_by, created_at)
          VALUES (@code, @name, @type, @paid_category_id, @staff_account_id, @labour_account_id, @pay_element, @is_fixed, @is_active, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  // Update PayElement with duplicate check
  static async update(id, data, req) {
    try {
      // Check if updating to a duplicate PayElement (ignoring the current record's id)
      const isDuplicate = await PayElement.isDuplicate(data.code, data.name, id, req);
      if (isDuplicate) {
        throw new Error('A PayElement with the same code or name already exists.');
      }

      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('code', sql.NVarChar, data.code)
        .input('name', sql.NVarChar, data.name)
        .input('type', sql.NVarChar, data.type || null)
        .input('paid_category_id', sql.NVarChar, data.paid_category_id || null)
        .input('staff_account_id', sql.Int, data.staff_account_id || null)
        .input('labour_account_id', sql.Int, data.labour_account_id || null)
        .input('pay_element', sql.NVarChar, data.pay_element || null)
        .input('is_fixed', sql.Bit, data.is_fixed || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            code = @code,
            name = @name,
            type = @type,
            paid_category_id = @paid_category_id,
            staff_account_id = @staff_account_id,
            labour_account_id = @labour_account_id,
            pay_element = @pay_element,
            is_fixed = @is_fixed,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT id, code, name, type, paid_category_id, staff_account_id, labour_account_id, pay_element, is_fixed, is_active,
        FORMAT(created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(updated_at, 'yyyy-MM-dd') as updated_at 
        FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching PayElement records: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT A.*, 
            (SELECT account_no FROM chart_accounts WHERE id = A.staff_account_id) as staff_account_no,
            (SELECT account_no FROM chart_accounts WHERE id = A.labour_account_id) as labour_account_no
          FROM ${this.tablename} AS A WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching PayElement record: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting PayElement record: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT code FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase order: ${error.message}`);
    }
  }

  static async getExistsElements(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT DISTINCT pay_element FROM ${this.tablename}  WHERE is_active = 1 `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase order: ${error.message}`);
    }
  }

   static async getAllDropDown(type, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
             .input('type', sql.NVarChar, type)
            .query(`SELECT id as pay_element_id, pay_element as name, name as pay_element_name, '' as account_id, '' as account_no, '' as account_name from  ${this.tablename} as a where  is_active=1 and type=@type`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

}

module.exports = PayElement;
