const getConnection = require('../server'); // Assuming you have a utility for connecting to SQL Server
const sql = require('mssql');

class ComponentRoutingMachines {
  static tablename = 'comp_routing_machines';

  // Method to get all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all CompRoutingMachines records: ${error.message}`);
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
      throw new Error(`Error fetching CompRoutingMachines record: ${error.message}`);
    }
  }

  // Method to get record by routing_id
  static async getByRoutingId(routing_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('routing_id', sql.Int, routing_id)
        .query(`SELECT A.* 
            ,[description]
            ,[location_id]
            ,[department_id]
            ,[item_group_id]
            ,[warehouse_id]
            ,[item_id]
            ,[machine_category_id]
            ,[name]
            ,[type]
            ,[serial_no]
            ,[manufactured_by]
            ,[purchased_from]
            ,[incharge_id]
            ,[ownership]
            ,[invoice_no]
            ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
            ,FORMAT(installation_date, 'yyyy-MM-dd') as [installation_date]
            ,[amc_warrenty_type]
            ,[amc_warrenty_vendor_id]
            ,FORMAT(start_date, 'yyyy-MM-dd') as [start_date]
            ,FORMAT(end_date, 'yyyy-MM-dd') as [end_date]
            ,[pm_check_list_no]
            ,[setup_time]
            ,[std_stokes]
            ,[recondition_freq]
            ,[setup_cost]
            ,[purchase_price]
            ,[acceptance_criteria]
            ,[model_no]
            ,[made_in]
            ,[weight]
            ,[availability_day]
            ,[life_type]
            ,[total_life]
            ,[rate_per_hour]
            ,[calibration_req]
            ,[calibration_freq]
            ,FORMAT(last_calibration_date, 'yyyy-MM-dd') as [last_calibration_date]
            ,[completed_strokes]
            ,[stroke_cmp_afet_recnd]
            ,[completed_life_cycle]
            ,FORMAT(last_recondition_date, 'yyyy-MM-dd') as [last_recondition_date]
            ,[other_cost_per_hour]
            ,[short_id]
            ,[capacity_in_wgt]
            ,[no_of_heats]
            ,[machine_no]
            ,[status]
            ,[remarks]
            ,[is_active] 
            ,[amort_life]
            ,[amort_life_comp]
            ,[amort_value]
            ,[amort_val_recover]
            ,[recond_qty1]
            ,[recond_qty2]
            ,[recond_qty3]
            ,[recond_qty4]
            ,[recond_qty5]
            ,[recond1_cmpltd_qty]
            ,[recond2_cmpltd_qty]
            ,[recond3_cmpltd_qty]
            ,[recond4_cmpltd_qty]
            ,[recond5_cmpltd_qty]
             FROM ${this.tablename} AS A LEFT JOIN machines AS B ON A.machine_id = B.id WHERE A.routing_id = @routing_id`);
      return result.recordset || [];
    } catch (error) {
      throw new Error(`Error fetching CompRoutingMachines records by routing_id: ${error.message}`);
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
          .input('machine_id', sql.Int, data.machine_id)
          .input('updated_by', sql.Int, user_id)
          .input('updated_at', sql.DateTime, new Date())
          .query(`
            UPDATE ${this.tablename} 
            SET routing_id = @routing_id, machine_id = @machine_id, updated_by = @updated_by, updated_at = @updated_at 
            WHERE id = @id
          `);
      } else {
        // Insert new record
        await request
          .input('routing_id', sql.Int, data.routing_id)
          .input('machine_id', sql.Int, data.machine_id)
          .input('created_by', sql.Int, user_id)
          .input('created_at', sql.DateTime, new Date())
          .query(`
            INSERT INTO ${this.tablename} (routing_id, machine_id, created_by, created_at)
            VALUES (@routing_id, @machine_id, @created_by, @created_at)
          `);
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating CompRoutingMachines record: ${error.message}`);
    }
  }

  // Insert or update multiple records
  static async insertOrUpdateMultiple(routing_id, records, user_id, req) {
    try {
      const pool = await getConnection(req);
      const transaction = new sql.Transaction(pool);

      await transaction.begin();

      const request = new sql.Request(transaction);

      for (const record of records) {
        // Check if the record exists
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
            .input('updated_by', sql.Int, user_id)
            .input('updated_at', sql.DateTime, new Date())
            .query(`
              UPDATE ${this.tablename} 
              SET routing_id = @routing_id, process_id=@process_id, machine_id = @machine_id, updated_by = @updated_by, updated_at = @updated_at 
              WHERE id = @id
            `);
        } else {
          // Insert new record
          await requestAction
            .input('routing_id', sql.Int, routing_id)
            .input('process_id', sql.Int, record.process_id)
            .input('machine_id', sql.Int, record.machine_id)
            .input('created_by', sql.Int, user_id)
            .input('created_at', sql.DateTime, new Date())
            .query(`
              INSERT INTO ${this.tablename} (routing_id, process_id, machine_id, created_by, created_at)
              VALUES (@routing_id, @process_id, @machine_id, @created_by, @created_at)
            `);
        }
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating multiple CompRoutingMachines records: ${error.message}`);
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
      throw new Error(`Error deleting CompRoutingMachines record: ${error.message}`);
    }
  }
}

module.exports = ComponentRoutingMachines;
