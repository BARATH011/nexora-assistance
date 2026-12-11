const getConnection = require('../server');
const sql = require('mssql');

class ControlPlanParameters {
  static tablename = 'control_plan_parameters';

  static async getByControlPlanId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT 
          id, control_plan_id, operation_id, operation_desc, sequence,
          param_type, product_char, specifications, process_char,
          process_spec, first_article_qc, line_qc, in_process_qc,
          final_inward_qc, machine_setup, dimension_entry, mandatory,
          inspection_plan, unit, instrument_type, instrument_item,
          instrument_name, serial_no, ok_not_ok, normal_value,
          max_value, min_value, control_method, freq_type, freq_value,
          sample_qty, machine_no, reaction_plan, corr_action,
          reference_std, accepted_std, material_std, other_specification,
          operation_sequence
        FROM ${this.tablename}
        WHERE control_plan_id = @id
        ORDER BY sequence
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching control plan parameters: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(control_plan_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.operation_id) continue;

        const request = transaction ? new sql.Request(transaction) : pool.request();
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('control_plan_id', sql.Int, control_plan_id)
          .input('operation_id', sql.NVarChar, record.operation_id)
          .input('operation_desc', sql.NVarChar, record.operation_desc || null)
          .input('sequence', sql.NVarChar, record.sequence || null)
          .input('param_type', sql.NVarChar, record.param_type || null)
          .input('product_char', sql.NVarChar, record.product_char || null)
          .input('specifications', sql.NVarChar, record.specifications || null)
          .input('process_char', sql.NVarChar, record.process_char || null)
          .input('process_spec', sql.NVarChar, record.process_spec || null)
          .input('first_article_qc', sql.Bit, record.first_article_qc || false)
          .input('line_qc', sql.Bit, record.line_qc || false)
          .input('in_process_qc', sql.Bit, record.in_process_qc || false)
          .input('final_inward_qc', sql.Bit, record.final_inward_qc || false)
          .input('machine_setup', sql.Bit, record.machine_setup || false)
          .input('dimension_entry', sql.Bit, record.dimension_entry || false)
          .input('mandatory', sql.Bit, record.mandatory || false)
          .input('inspection_plan', sql.NVarChar, record.inspection_plan || null)
          .input('unit', sql.NVarChar, record.unit || null)
          .input('instrument_type', sql.NVarChar, record.instrument_type || null)
          .input('instrument_item', sql.NVarChar, record.instrument_item || null)
          .input('instrument_name', sql.NVarChar, record.instrument_name || null)
          .input('serial_no', sql.NVarChar, record.serial_no || null)
          .input('ok_not_ok', sql.Bit, record.ok_not_ok || false)
          .input('normal_value', sql.NVarChar, record.normal_value || null)
          .input('max_value', sql.NVarChar, record.max_value || null)
          .input('min_value', sql.NVarChar, record.min_value || null)
          .input('control_method', sql.NVarChar, record.control_method || null)
          .input('freq_type', sql.NVarChar, record.freq_type || null)
          .input('freq_value', sql.NVarChar, record.freq_value || null)
          .input('sample_qty', sql.Int, record.sample_qty || null)
          .input('machine_no', sql.NVarChar, record.machine_no || null)
          .input('reaction_plan', sql.NVarChar, record.reaction_plan || null)
          .input('corr_action', sql.NVarChar, record.corr_action || null)
          .input('reference_std', sql.NVarChar, record.reference_std || null)
          .input('accepted_std', sql.NVarChar, record.accepted_std || null)
          .input('material_std', sql.NVarChar, record.material_std || null)
          .input('other_specification', sql.NVarChar, record.other_specification || null)
          .input('operation_sequence', sql.NVarChar, record.operation_sequence || null)
          .input('created_by', sql.Int, userId || 1);

        if (exists && id) {
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                control_plan_id = @control_plan_id,
                operation_id = @operation_id,
                operation_desc = @operation_desc,
                sequence = @sequence,
                param_type = @param_type,
                product_char = @product_char,
                specifications = @specifications,
                process_char = @process_char,
                process_spec = @process_spec,
                first_article_qc = @first_article_qc,
                line_qc = @line_qc,
                in_process_qc = @in_process_qc,
                final_inward_qc = @final_inward_qc,
                machine_setup = @machine_setup,
                dimension_entry = @dimension_entry,
                mandatory = @mandatory,
                inspection_plan = @inspection_plan,
                unit = @unit,
                instrument_type = @instrument_type,
                instrument_item = @instrument_item,
                instrument_name = @instrument_name,
                serial_no = @serial_no,
                ok_not_ok = @ok_not_ok,
                normal_value = @normal_value,
                max_value = @max_value,
                min_value = @min_value,
                control_method = @control_method,
                freq_type = @freq_type,
                freq_value = @freq_value,
                sample_qty = @sample_qty,
                machine_no = @machine_no,
                reaction_plan = @reaction_plan,
                corr_action = @corr_action,
                reference_std = @reference_std,
                accepted_std = @accepted_std,
                material_std = @material_std,
                other_specification = @other_specification,
                operation_sequence = @operation_sequence,
                updated_by = @created_by
              WHERE id = @id;
            `);
          results.push({ id, action: 'updated' });
        } else {
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              control_plan_id, operation_id, operation_desc, sequence,
              param_type, product_char, specifications, process_char,
              process_spec, first_article_qc, line_qc, in_process_qc,
              final_inward_qc, machine_setup, dimension_entry, mandatory,
              inspection_plan, unit, instrument_type, instrument_item,
              instrument_name, serial_no, ok_not_ok, normal_value,
              max_value, min_value, control_method, freq_type, freq_value,
              sample_qty, machine_no, reaction_plan, corr_action,
              reference_std, accepted_std, material_std, other_specification,
              operation_sequence, created_by
            ) VALUES (
              @control_plan_id, @operation_id, @operation_desc, @sequence,
              @param_type, @product_char, @specifications, @process_char,
              @process_spec, @first_article_qc, @line_qc, @in_process_qc,
              @final_inward_qc, @machine_setup, @dimension_entry, @mandatory,
              @inspection_plan, @unit, @instrument_type, @instrument_item,
              @instrument_name, @serial_no, @ok_not_ok, @normal_value,
              @max_value, @min_value, @control_method, @freq_type, @freq_value,
              @sample_qty, @machine_no, @reaction_plan, @corr_action,
              @reference_std, @accepted_std, @material_std, @other_specification,
              @operation_sequence, @created_by
            )
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("Error in ControlPlanParameters.insertOrUpdateMultiple:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = ControlPlanParameters;