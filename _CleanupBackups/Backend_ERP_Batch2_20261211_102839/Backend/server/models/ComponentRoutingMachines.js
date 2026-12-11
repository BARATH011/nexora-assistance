const getConnection = require('../server'); // Assuming you have a utility for connecting to SQL Server
const sql = require('mssql');

class ComponentRoutingMachine {
  static tablename = 'comp_routing_machines';

  // Method to get all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all ComponentRoutingMachine records: ${error.message}`);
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
      throw new Error(`Error fetching ComponentRoutingMachine record: ${error.message}`);
    }
  }

  // Method to get record by routing_id
  static async getByRoutingId(routing_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('routing_id', sql.Int, routing_id)
        .query(`
          SELECT A.*, B.description, B.machine_no  FROM ${this.tablename} AS A 
          LEFT JOIN machines AS B ON A.machine_id = B.id 
        
          WHERE A.routing_id = @routing_id
        `);
      return result.recordset || [];
    } catch (error) {
      throw new Error(`Error fetching ComponentRoutingMachine records by routing_id: ${error.message}`);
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
          .input('qty', sql.Float, data.qty)
          .input('setup_time_min_qty', sql.Float, data.setup_time_min_qty)
          .input('setup_time_measr_min_qty', sql.Float, data.setup_time_measr_min_qty)
          .input('setup_time', sql.Float, data.setup_time)
          .input('setup_time_measr', sql.Float, data.setup_time_measr)
          .input('alt_setup_time', sql.Float, data.alt_setup_time)
          .input('alt_setup_time_measr', sql.Float, data.alt_setup_time_measr)
          .input('setup_time2', sql.Float, data.setup_time2)
          .input('setup_time2_measr', sql.Float, data.setup_time2_measr)
          .input('setup_time3', sql.Float, data.setup_time3)
          .input('setup_time3_measr', sql.Float, data.setup_time3_measr)
          .input('machine_process_time', sql.Float, data.machine_process_time)
          .input('machine_process_time_measr', sql.Float, data.machine_process_time_measr)
          .input('handling_time', sql.Float, data.handling_time)
          .input('handling_time_measr', sql.Float, data.handling_time_measr)
          .input('qty_per_hr', sql.Float, data.qty_per_hr)
          .input('mc_hr_rate', sql.Float, data.mc_hr_rate)
          .input('activity_cost', sql.Float, data.activity_cost)
          .input('labour_qty', sql.Float, data.labour_qty)
          .input('labour_type', sql.Int, data.labour_type)
          .input('labour_rate_per_hour', sql.Float, data.labour_rate_per_hour)
          .input('activity_labour_cost', sql.Float, data.activity_labour_cost)
          .input('consumable_cost', sql.Float, data.consumable_cost)
          .input('total', sql.Float, data.total)
          .input('updated_by', sql.Int, user_id)
          .input('updated_at', sql.DateTime, new Date())
          .query(`
            UPDATE ${this.tablename} 
            SET routing_id = @routing_id, process_id = @process_id, machine_id = @machine_id, qty = @qty,
                setup_time_min_qty = @setup_time_min_qty, setup_time_measr_min_qty = @setup_time_measr_min_qty, 
                setup_time = @setup_time, setup_time_measr = @setup_time_measr, alt_setup_time = @alt_setup_time, 
                alt_setup_time_measr = @alt_setup_time_measr, setup_time2 = @setup_time2, setup_time2_measr = @setup_time2_measr,
                setup_time3 = @setup_time3, setup_time3_measr = @setup_time3_measr, machine_process_time = @machine_process_time,
                machine_process_time_measr = @machine_process_time_measr, handling_time = @handling_time, handling_time_measr = @handling_time_measr,
                qty_per_hr = @qty_per_hr, mc_hr_rate = @mc_hr_rate, activity_cost = @activity_cost, labour_qty = @labour_qty,
                labour_type = @labour_type, labour_rate_per_hour = @labour_rate_per_hour, activity_labour_cost = @activity_labour_cost,
                consumable_cost = @consumable_cost, total = @total, updated_by = @updated_by, updated_at = @updated_at
            WHERE id = @id
          `);
      } else {
        // Insert new record
        await request
          .input('routing_id', sql.Int, data.routing_id)
          .input('process_id', sql.Int, data.process_id)
          .input('machine_id', sql.Int, data.machine_id)
          .input('qty', sql.Float, data.qty)
          .input('setup_time_min_qty', sql.Float, data.setup_time_min_qty)
          .input('setup_time_measr_min_qty', sql.Float, data.setup_time_measr_min_qty)
          .input('setup_time', sql.Float, data.setup_time)
          .input('setup_time_measr', sql.Float, data.setup_time_measr)
          .input('alt_setup_time', sql.Float, data.alt_setup_time)
          .input('alt_setup_time_measr', sql.Float, data.alt_setup_time_measr)
          .input('setup_time2', sql.Float, data.setup_time2)
          .input('setup_time2_measr', sql.Float, data.setup_time2_measr)
          .input('setup_time3', sql.Float, data.setup_time3)
          .input('setup_time3_measr', sql.Float, data.setup_time3_measr)
          .input('machine_process_time', sql.Float, data.machine_process_time)
          .input('machine_process_time_measr', sql.Float, data.machine_process_time_measr)
          .input('handling_time', sql.Float, data.handling_time)
          .input('handling_time_measr', sql.Float, data.handling_time_measr)
          .input('qty_per_hr', sql.Float, data.qty_per_hr)
          .input('mc_hr_rate', sql.Float, data.mc_hr_rate)
          .input('activity_cost', sql.Float, data.activity_cost)
          .input('labour_qty', sql.Float, data.labour_qty)
          .input('labour_type', sql.Int, data.labour_type)
          .input('labour_rate_per_hour', sql.Float, data.labour_rate_per_hour)
          .input('activity_labour_cost', sql.Float, data.activity_labour_cost)
          .input('consumable_cost', sql.Float, data.consumable_cost)
          .input('total', sql.Float, data.total)
          .input('created_by', sql.Int, user_id)
          .input('created_at', sql.DateTime, new Date())
          .query(`
            INSERT INTO ${this.tablename} (routing_id, process_id, machine_id, qty, setup_time_min_qty, setup_time_measr_min_qty,
              setup_time, setup_time_measr, alt_setup_time, alt_setup_time_measr, setup_time2, setup_time2_measr, setup_time3, 
              setup_time3_measr, machine_process_time, machine_process_time_measr, handling_time, handling_time_measr, qty_per_hr, 
              mc_hr_rate, activity_cost, labour_qty, labour_type, labour_rate_per_hour, activity_labour_cost, consumable_cost, total,
              created_by, created_at)
            VALUES (@routing_id, @process_id, @machine_id, @qty, @setup_time_min_qty, @setup_time_measr_min_qty, @setup_time, @setup_time_measr,
              @alt_setup_time, @alt_setup_time_measr, @setup_time2, @setup_time2_measr, @setup_time3, @setup_time3_measr, @machine_process_time, 
              @machine_process_time_measr, @handling_time, @handling_time_measr, @qty_per_hr, @mc_hr_rate, @activity_cost, @labour_qty, @labour_type, 
              @labour_rate_per_hour, @activity_labour_cost, @consumable_cost, @total, @created_by, @created_at)
          `);
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating ComponentRoutingMachine record: ${error.message}`);
    }
  }

  // Insert or update multiple records
  static async insertOrUpdateMultiple(routing_id, records, user_id, req) {
    try {
      const pool = await getConnection(req);
      const transaction = new sql.Transaction(pool);

      await transaction.begin();

      for (const record of records) {
        const request = new sql.Request(transaction);

        // Check if the record exists
        const checkResult = await request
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
            .input('qty', sql.Float, record.qty)
            .input('setup_time_min_qty', sql.Float, record.setup_time_min_qty)
            .input('setup_time_measr_min_qty', sql.Float, record.setup_time_measr_min_qty)
            .input('setup_time', sql.Float, record.setup_time)
            .input('setup_time_measr', sql.Float, record.setup_time_measr)
            .input('alt_setup_time', sql.Float, record.alt_setup_time)
            .input('alt_setup_time_measr', sql.Float, record.alt_setup_time_measr)
            .input('setup_time2', sql.Float, record.setup_time2)
            .input('setup_time2_measr', sql.Float, record.setup_time2_measr)
            .input('setup_time3', sql.Float, record.setup_time3)
            .input('setup_time3_measr', sql.Float, record.setup_time3_measr)
            .input('machine_process_time', sql.Float, record.machine_process_time)
            .input('machine_process_time_measr', sql.Float, record.machine_process_time_measr)
            .input('handling_time', sql.Float, record.handling_time)
            .input('handling_time_measr', sql.Float, record.handling_time_measr)
            .input('qty_per_hr', sql.Float, record.qty_per_hr)
            .input('mc_hr_rate', sql.Float, record.mc_hr_rate)
            .input('activity_cost', sql.Float, record.activity_cost)
            .input('labour_qty', sql.Float, record.labour_qty)
            .input('labour_type', sql.Int, record.labour_type)
            .input('labour_rate_per_hour', sql.Float, record.labour_rate_per_hour)
            .input('activity_labour_cost', sql.Float, record.activity_labour_cost)
            .input('consumable_cost', sql.Float, record.consumable_cost)
            .input('total', sql.Float, record.total)
            .input('updated_by', sql.Int, user_id)
            .input('updated_at', sql.DateTime, new Date())
            .query(`
              UPDATE ${this.tablename} 
              SET routing_id = @routing_id, process_id = @process_id, machine_id = @machine_id, qty = @qty,
                  setup_time_min_qty = @setup_time_min_qty, setup_time_measr_min_qty = @setup_time_measr_min_qty, 
                  setup_time = @setup_time, setup_time_measr = @setup_time_measr, alt_setup_time = @alt_setup_time, 
                  alt_setup_time_measr = @alt_setup_time_measr, setup_time2 = @setup_time2, setup_time2_measr = @setup_time2_measr,
                  setup_time3 = @setup_time3, setup_time3_measr = @setup_time3_measr, machine_process_time = @machine_process_time,
                  machine_process_time_measr = @machine_process_time_measr, handling_time = @handling_time, handling_time_measr = @handling_time_measr,
                  qty_per_hr = @qty_per_hr, mc_hr_rate = @mc_hr_rate, activity_cost = @activity_cost, labour_qty = @labour_qty,
                  labour_type = @labour_type, labour_rate_per_hour = @labour_rate_per_hour, activity_labour_cost = @activity_labour_cost,
                  consumable_cost = @consumable_cost, total = @total, updated_by = @updated_by, updated_at = @updated_at
              WHERE id = @id
            `);
        } else {
          // Insert new record
          await requestAction
            .input('routing_id', sql.Int, routing_id)
            .input('process_id', sql.Int, record.process_id)
            .input('machine_id', sql.Int, record.machine_id)
            .input('qty', sql.Float, record.qty)
            .input('setup_time_min_qty', sql.Float, record.setup_time_min_qty)
            .input('setup_time_measr_min_qty', sql.Float, record.setup_time_measr_min_qty)
            .input('setup_time', sql.Float, record.setup_time)
            .input('setup_time_measr', sql.Float, record.setup_time_measr)
            .input('alt_setup_time', sql.Float, record.alt_setup_time)
            .input('alt_setup_time_measr', sql.Float, record.alt_setup_time_measr)
            .input('setup_time2', sql.Float, record.setup_time2)
            .input('setup_time2_measr', sql.Float, record.setup_time2_measr)
            .input('setup_time3', sql.Float, record.setup_time3)
            .input('setup_time3_measr', sql.Float, record.setup_time3_measr)
            .input('machine_process_time', sql.Float, record.machine_process_time)
            .input('machine_process_time_measr', sql.Float, record.machine_process_time_measr)
            .input('handling_time', sql.Float, record.handling_time)
            .input('handling_time_measr', sql.Float, record.handling_time_measr)
            .input('qty_per_hr', sql.Float, record.qty_per_hr)
            .input('mc_hr_rate', sql.Float, record.mc_hr_rate)
            .input('activity_cost', sql.Float, record.activity_cost)
            .input('labour_qty', sql.Float, record.labour_qty)
            .input('labour_type', sql.Int, record.labour_type)
            .input('labour_rate_per_hour', sql.Float, record.labour_rate_per_hour)
            .input('activity_labour_cost', sql.Float, record.activity_labour_cost)
            .input('consumable_cost', sql.Float, record.consumable_cost)
            .input('total', sql.Float, record.total)
            .input('created_by', sql.Int, user_id)
            .input('created_at', sql.DateTime, new Date())
            .query(`
              INSERT INTO ${this.tablename} (routing_id, process_id, machine_id, qty, setup_time_min_qty, setup_time_measr_min_qty,
                setup_time, setup_time_measr, alt_setup_time, alt_setup_time_measr, setup_time2, setup_time2_measr, setup_time3, 
                setup_time3_measr, machine_process_time, machine_process_time_measr, handling_time, handling_time_measr, qty_per_hr, 
                mc_hr_rate, activity_cost, labour_qty, labour_type, labour_rate_per_hour, activity_labour_cost, consumable_cost, total,
                created_by, created_at)
              VALUES (@routing_id, @process_id, @machine_id, @qty, @setup_time_min_qty, @setup_time_measr_min_qty, @setup_time, @setup_time_measr,
                @alt_setup_time, @alt_setup_time_measr, @setup_time2, @setup_time2_measr, @setup_time3, @setup_time3_measr, @machine_process_time, 
                @machine_process_time_measr, @handling_time, @handling_time_measr, @qty_per_hr, @mc_hr_rate, @activity_cost, @labour_qty, @labour_type, 
                @labour_rate_per_hour, @activity_labour_cost, @consumable_cost, @total, @created_by, @created_at)
            `);
        }
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating multiple ComponentRoutingMachine records: ${error.message}`);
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
      throw new Error(`Error deleting ComponentRoutingMachine record: ${error.message}`);
    }
  }
}

module.exports = ComponentRoutingMachine;
