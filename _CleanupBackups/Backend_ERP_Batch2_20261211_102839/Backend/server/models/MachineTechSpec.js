const getConnection = require('../server');
const sql = require('mssql');

class MachineTechSpec {
  static tablename = 'machine_tech_specs';


  // Method to check if a specific record exists by machine_id and spec_id
  static async exists(machine_id, spec_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('machine_id', sql.Int, machine_id)
        .input('spec_id', sql.Int, spec_id)
        .query(`SELECT id FROM ${this.tablename} WHERE machine_id = @machine_id AND spec_id = @spec_id`);

      return result.recordset.length > 0 ? result.recordset[0].id : null;
    } catch (error) {
      throw new Error(`Error checking if record exists: ${error.message}`);
    }
  }

  // Insert or Update MachineTechSpec based on machine_id and spec_id
  static async insertOrUpdate(data, user_id, req) {
    try {
      // Check if the record already exists
      const existingId = await MachineTechSpec.exists(data.machine_id, data.spec_id, req);

      if (existingId && (data.spec_id != '' || data.spec_id != 0)) {
        // If it exists, update the record
        data.updated_by = user_id;
        return await this.update(existingId, data, req);
      } else {
        // Otherwise, create a new record
        data.created_by = user_id;
        return await this.create(data, req);
      }
    } catch (error) {
      throw new Error(`Error in insertOrUpdate operation: ${error.message}`);
    }
  }

  // Insert or Update Multiple MachineTechSpec records
  static async insertOrUpdateMultiple(machine_id, records, user_id, req) {
    try {
      const results = [];

      for (const record of records) {
        record.machine_id = machine_id;
        if (record.spec_id != '') {
          const result = await this.insertOrUpdate(record, user_id, req);
          results.push(result);
        }
      }

      return results; // Return array of results (either ids for new records or updated record ids)
    } catch (error) {
      throw new Error(`Error in insertOrUpdateMultiple operation: ${error.message}`);
    }
  }

  // Create MachineTechSpec with duplicate check
  static async create(data, req) {
    try {
      // Check if a duplicate MachineTechSpec exists


      const pool = await getConnection(req);
      const result = await pool.request()
        .input('machine_id', sql.Int, data.machine_id)
        .input('spec_id', sql.Int, data.spec_id)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`
          INSERT INTO ${this.tablename} (machine_id, spec_id, created_by, created_at)
          VALUES (@machine_id, @spec_id, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`${error.message}`);
    }
  }

  // Update MachineTechSpec with duplicate check
  static async update(id, data, req) {
    try {

      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('machine_id', sql.Int, data.machine_id)
        .input('spec_id', sql.Int, data.spec_id)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            machine_id = @machine_id,
            spec_id = @spec_id,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
      return id;
    } catch (error) {
      throw new Error(`Error updating MachineTechSpec record: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT id, machine_id, spec_id,
        FORMAT(created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(updated_at, 'yyyy-MM-dd') as updated_at 
        FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching MachineTechSpec records: ${error.message}`);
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
      throw new Error(`Error fetching MachineTechSpec record: ${error.message}`);
    }
  }

  static async getByParentId(machine_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('machine_id', sql.Int, machine_id)
        .query(`SELECT A.*, B.code As spec_no, B.description as spec_name 
          FROM ${this.tablename} AS A 
          LEFT JOIN technical_specification AS B 
          ON A.spec_id=B.id WHERE A.machine_id = @machine_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching MachineTechSpec record: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting MachineTechSpec record: ${error.message}`);
    }
  }
}

module.exports = MachineTechSpec;
