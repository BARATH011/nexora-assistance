const getConnection = require('../server'); // Assuming you have a utility for connecting to SQL Server
const sql = require('mssql');

class ComponentRoutingTools {
  static tablename = 'comp_routing_tools';

  // Method to get all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all ComponentRoutingTools records: ${error.message}`);
    }
  }

  // Method to get record by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ComponentRoutingTools record: ${error.message}`);
    }
  }

  // Method to get record by routing_id
  static async getByRoutingId(routing_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('routing_id', sql.Int, routing_id)
        .query(`
          SELECT * FROM ${this.tablename} WHERE routing_id = @routing_id
        `);
      return result.recordset || [];
    } catch (error) {
      throw new Error(`Error fetching ComponentRoutingTools records by routing_id: ${error.message}`);
    }
  }

  // Insert or update a single record
  static async insertOrUpdate(data, user_id, req) {
    try {
      const pool = await getConnection(req);
      const transaction = new sql.Transaction(pool);

      await transaction.begin();
      const request = new sql.Request(transaction);

      // Check if the record exists
      const checkResult = await request
        .input('id', sql.Int, data.id)
        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

      if (checkResult.recordset.length > 0) {
        // Update existing record
        await request
          .input('id', sql.Int, data.id)
          .input('routing_id', sql.Int, data.routing_id)
          .input('process_id', sql.Int, data.process_id)
          .input('machine_id', sql.Int, data.machine_id)
          .input('machine_no', sql.NVarChar(50), data.machine_no)
          .input('description', sql.NVarChar(sql.MAX), data.description)
          .input('total_life', sql.Int, data.total_life)
          .input('total_cost', sql.Float, data.total_cost)
          .input('std_strokes_qty', sql.Int, data.std_strokes_qty)
          .input('no_of_tools', sql.Int, data.no_of_tools)
          .input('activity_cost', sql.Float, data.activity_cost)
          .input('updated_by', sql.Int, user_id)
          .input('updated_at', sql.DateTime, new Date())
          .query(`
            UPDATE ${this.tablename} 
            SET routing_id = @routing_id, process_id = @process_id, machine_id = @machine_id, machine_no = @machine_no, 
                description = @description, total_life = @total_life, total_cost = @total_cost, std_strokes_qty = @std_strokes_qty,
                no_of_tools = @no_of_tools, activity_cost = @activity_cost, updated_by = @updated_by, updated_at = @updated_at
            WHERE id = @id
          `);
      } else {
        // Insert new record
        await request
          .input('routing_id', sql.Int, data.routing_id)
          .input('process_id', sql.Int, data.process_id)
          .input('machine_id', sql.Int, data.machine_id)
          .input('machine_no', sql.NVarChar(50), data.machine_no)
          .input('description', sql.NVarChar(sql.MAX), data.description)
          .input('total_life', sql.Int, data.total_life)
          .input('total_cost', sql.Float, data.total_cost)
          .input('std_strokes_qty', sql.Int, data.std_strokes_qty)
          .input('no_of_tools', sql.Int, data.no_of_tools)
          .input('activity_cost', sql.Float, data.activity_cost)
          .input('created_by', sql.Int, user_id)
          .input('created_at', sql.DateTime, new Date())
          .query(`
            INSERT INTO ${this.tablename} (routing_id, process_id, machine_id, machine_no, description, total_life, total_cost, 
              std_strokes_qty, no_of_tools, activity_cost, created_by, created_at)
            VALUES (@routing_id, @process_id, @machine_id, @machine_no, @description, @total_life, @total_cost, 
              @std_strokes_qty, @no_of_tools, @activity_cost, @created_by, @created_at)
          `);
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating ComponentRoutingTools record: ${error.message}`);
    }
  }

  // Insert or update multiple records
  static async insertOrUpdateMultiple(routing_id, records, user_id, req) {
    try {
      const pool = await getConnection(req);
      const transaction = new sql.Transaction(pool);

      await transaction.begin();

      for (const record of records) {
        const requestCheck = new sql.Request(transaction);
        const checkResult = await requestCheck
          .input('id', sql.Int, record.id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);
          
        const requestAction = new sql.Request(transaction);

        if (checkResult.recordset.length > 0) {
          // Update existing record
          await requestAction
            .input('id', sql.Int, record.id)
            .input('routing_id', sql.Int, routing_id)
            .input('process_id', sql.Int, record.process_id)
            .input('machine_id', sql.Int, record.machine_id)
            .input('machine_no', sql.NVarChar(50), record.machine_no)
            .input('description', sql.NVarChar(sql.MAX), record.description)
            .input('total_life', sql.Int, record.total_life)
            .input('total_cost', sql.Float, record.total_cost)
            .input('std_strokes_qty', sql.Int, record.std_strokes_qty)
            .input('no_of_tools', sql.Int, record.no_of_tools)
            .input('activity_cost', sql.Float, record.activity_cost)
            .input('updated_by', sql.Int, user_id)
            .input('updated_at', sql.DateTime, new Date())
            .query(`
              UPDATE ${this.tablename} 
              SET routing_id = @routing_id, process_id = @process_id, machine_id = @machine_id, machine_no = @machine_no, 
                  description = @description, total_life = @total_life, total_cost = @total_cost, std_strokes_qty = @std_strokes_qty,
                  no_of_tools = @no_of_tools, activity_cost = @activity_cost, updated_by = @updated_by, updated_at = @updated_at
              WHERE id = @id
            `);
        } else {
          // Insert new record
          await requestAction
            .input('routing_id', sql.Int, routing_id)
            .input('process_id', sql.Int, record.process_id)
            .input('machine_id', sql.Int, record.machine_id)
            .input('machine_no', sql.NVarChar(50), record.machine_no)
            .input('description', sql.NVarChar(sql.MAX), record.description)
            .input('total_life', sql.Int, record.total_life || null)
            .input('total_cost', sql.Float, record.total_cost  || null)
            .input('std_strokes_qty', sql.Int, record.std_strokes_qty  || null)
            .input('no_of_tools', sql.Int, record.no_of_tools  || null)
            .input('activity_cost', sql.Float, record.activity_cost  || null)
            .input('created_by', sql.Int, user_id)
            .input('created_at', sql.DateTime, new Date())
            .query(`
              INSERT INTO ${this.tablename} (routing_id, process_id, machine_id, machine_no, description, total_life, total_cost, 
                std_strokes_qty, no_of_tools, activity_cost, created_by, created_at)
              VALUES (@routing_id, @process_id, @machine_id, @machine_no, @description, @total_life, @total_cost, 
                @std_strokes_qty, @no_of_tools, @activity_cost, @created_by, @created_at)
            `);
        }
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating multiple ComponentRoutingTools records: ${error.message}`);
    }
  }

  // Delete record by ID
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting ComponentRoutingTools record: ${error.message}`);
    }
  }
}

module.exports = ComponentRoutingTools;
