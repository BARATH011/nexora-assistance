const getConnection = require('../server');
const sql = require('mssql');

class InspectionObservation {
  static tablename = 'inspection_observations';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, param_type, parameter, specification,
            process_char, process_spec, ok_status, normal_value,
            min_value, max_value, freq_type, freq_value, sample_qty,
            inspected_by_code, inspected_by_name, instrument_name,
            full_inspection, observ1, observ2, observ3, observ4,
            observ5, observ6, observ7, observ8, observ9, observ10
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inspection observations: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, observations, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const operationResults = [];

      for (const observation of observations) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if observation exists
        const id = observation.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('param_type', sql.NVarChar, observation.param_type || 'Dimensional')
          .input('parameter', sql.NVarChar, observation.parameter || '')
          .input('specification', sql.NVarChar, observation.specification || '')
          .input('process_char', sql.NVarChar, observation.process_char || '')
          .input('process_spec', sql.NVarChar, observation.process_spec || '')
          .input('ok_status', sql.Bit, observation.ok_status || 1)
          .input('normal_value', sql.Float, observation.normal_value || 0)
          .input('min_value', sql.Float, observation.min_value || 0)
          .input('max_value', sql.Float, observation.max_value || 0)
          .input('freq_type', sql.NVarChar, observation.freq_type || 'Hourly')
          .input('freq_value', sql.Int, observation.freq_value || 0)
          .input('sample_qty', sql.Int, observation.sample_qty || 0)
          .input('inspected_by_code', sql.NVarChar, observation.inspected_by_code || '')
          .input('inspected_by_name', sql.NVarChar, observation.inspected_by_name || '')
          .input('instrument_name', sql.NVarChar, observation.instrument_name || '')
          .input('full_inspection', sql.Bit, observation.full_inspection || 0)
          .input('observ1', sql.NVarChar, observation.observ1 || '')
          .input('observ2', sql.NVarChar, observation.observ2 || '')
          .input('observ3', sql.NVarChar, observation.observ3 || '')
          .input('observ4', sql.NVarChar, observation.observ4 || '')
          .input('observ5', sql.NVarChar, observation.observ5 || '')
          .input('observ6', sql.NVarChar, observation.observ6 || '')
          .input('observ7', sql.NVarChar, observation.observ7 || '')
          .input('observ8', sql.NVarChar, observation.observ8 || '')
          .input('observ9', sql.NVarChar, observation.observ9 || '')
          .input('observ10', sql.NVarChar, observation.observ10 || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing observation
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                param_type = @param_type,
                parameter = @parameter,
                specification = @specification,
                process_char = @process_char,
                process_spec = @process_spec,
                ok_status = @ok_status,
                normal_value = @normal_value,
                min_value = @min_value,
                max_value = @max_value,
                freq_type = @freq_type,
                freq_value = @freq_value,
                sample_qty = @sample_qty,
                inspected_by_code = @inspected_by_code,
                inspected_by_name = @inspected_by_name,
                instrument_name = @instrument_name,
                full_inspection = @full_inspection,
                observ1 = @observ1,
                observ2 = @observ2,
                observ3 = @observ3,
                observ4 = @observ4,
                observ5 = @observ5,
                observ6 = @observ6,
                observ7 = @observ7,
                observ8 = @observ8,
                observ9 = @observ9,
                observ10 = @observ10,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          operationResults.push({ id, action: 'updated' });
        } else {
          // Insert new observation
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, param_type, parameter, specification, process_char,
              process_spec, ok_status, normal_value, min_value, max_value,
              freq_type, freq_value, sample_qty, inspected_by_code, inspected_by_name,
              instrument_name, full_inspection, observ1, observ2, observ3,
              observ4, observ5, observ6, observ7, observ8, observ9, observ10,
              created_by
            ) VALUES (
              @inspection_id, @param_type, @parameter, @specification, @process_char,
              @process_spec, @ok_status, @normal_value, @min_value, @max_value,
              @freq_type, @freq_value, @sample_qty, @inspected_by_code, @inspected_by_name,
              @instrument_name, @full_inspection, @observ1, @observ2, @observ3,
              @observ4, @observ5, @observ6, @observ7, @observ8, @observ9, @observ10,
              @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          operationResults.push({ id: newId, action: 'inserted' });
        }
      }

      return operationResults;
    } catch (error) {
      console.error("Error in inspection observations operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InspectionObservation;