const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');


class MaintenanceCarriedOutManHours {
  
    static tablename = "maintenance_carriedout_manhours";
   

  // Fetch all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all records: ${error.message}`);
    }
  }

  // Fetch record by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching record by ID: ${error.message}`);
    }
  }

  // Fetch records by Parent ID (mcarriedout_id)
  static async getByParentId(parentId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("mcarriedout_id", sql.Int, parentId)
        .query(`SELECT A.*,  CONCAT(B.last_name, ' ', B.first_name) AS employee_name FROM ${this.tablename} AS A LEFT JOIN employee AS B ON A.employee_id=B.id WHERE A.mcarriedout_id = @mcarriedout_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching records by Parent ID: ${error.message}`);
    }
  }

  // Insert or update multiple records
  static async insertOrUpdateMultiple(mcarriedout_id, records, userId, req) {
    try {
      const pool = await getConnection(req);

      for (const record of records) {
        if(record.employee_id !="" && record.employee_id != null)
            {
        await pool
          .request()
          .input("id", sql.Int, record.id || null)
          .input("mcarriedout_id", sql.Int, mcarriedout_id || null)
          .input("employee_id", sql.Int, record.employee_id || null)
          .input("manhours_spent", sql.Int, record.manhours_spent || null)
          .input("cost_hrs", sql.Float, record.cost_hrs || null)
          .input("total_cost", sql.Float, record.total_cost || null)
          .input("remarks", sql.Text, record.remarks || null)
          .input("created_by", sql.Int, record.id ? null : userId)
          .input("created_at", sql.DateTime, record.id ? null : new Date())
          .input("updated_by", sql.Int, record.id ? userId : null)
          .input("updated_at", sql.DateTime, record.id ? new Date() : null)
          .query(`
            MERGE ${this.tablename} AS target
            USING (SELECT @id AS id) AS source
            ON target.id = source.id
            WHEN MATCHED THEN
                UPDATE SET
                    mcarriedout_id = @mcarriedout_id,
                    employee_id = @employee_id,
                    manhours_spent = @manhours_spent,
                    cost_hrs = @cost_hrs,
                    total_cost = @total_cost,
                    remarks = @remarks,
                    updated_by = @updated_by,
                    updated_at = @updated_at
            WHEN NOT MATCHED THEN
                INSERT (
                    mcarriedout_id, employee_id, manhours_spent, cost_hrs, total_cost, remarks, created_by, created_at
                )
                VALUES (
                    @mcarriedout_id, @employee_id, @manhours_spent, @cost_hrs, @total_cost, @remarks, @created_by, @created_at
                );
          `);
            }
      }

      return true;
    } catch (error) {
      throw new Error(`Error inserting or updating records: ${error.message}`);
    }
  }

  // Delete a record by ID
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (error) {
      throw new Error(`Error deleting record: ${error.message}`);
    }
  }
}

module.exports =  MaintenanceCarriedOutManHours;
