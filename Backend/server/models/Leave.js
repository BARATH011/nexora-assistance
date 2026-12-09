const getConnection = require('../server');
const sql = require('mssql');

class Leave {
  static tablename = 'leaves';
  // Method to check for duplicates by code or name
  static async isDuplicate(code, name, id = null, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE (code = @code OR name = @name)`;
      if (id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const result = await pool.request()
        .input('code', sql.NVarChar, code)
        .input('name', sql.NVarChar, name)
        .input('id', sql.Int, id || null)
        .query(query);

      return result.recordset[0].count > 0; // Returns true if a duplicate exists
    } catch (error) {
      throw new Error(`Error checking for duplicates: ${error.message}`);
    }
  }

  // // Create Leave with duplicate check
  // static async create(data, req) {
  //   try {
  //     // Check if a duplicate Leave exists
  //     const isDuplicate = await Leave.isDuplicate(data.code, data.name, null, req);
  //     if (isDuplicate) {
  //       throw new Error('A Leave with the same code or name already exists.');
  //     }
      
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('code', sql.NVarChar, data.code)
  //       .input('name', sql.NVarChar, data.name)
  //       .input('total_leaves', sql.Int, data.total_leaves || null)
  //       .input('is_active', sql.TinyInt, data.is_active)
  //       .input('created_by', sql.Int, data.created_by)
  //       .input('created_at', sql.DateTime, new Date())
  //       .query(`
  //         INSERT INTO ${this.tablename} (code, name, total_leaves, is_active, created_by, created_at)
  //         VALUES (@code, @name, @total_leaves, @is_active, @created_by, @created_at);
  //         SELECT SCOPE_IDENTITY() AS id
  //       `);
  //     return result.recordset[0].id;
  //   } catch (error) {
  //     throw new Error(`${error.message}`);
  //   }
  // }

  // // Update Leave with duplicate check
  // static async update(id, data, req) {
  //   try {
  //     // Check if updating to a duplicate Leave (ignoring the current record's id)
  //     const isDuplicate = await Leave.isDuplicate(data.code, data.name, id, req);
  //     if (isDuplicate) {
  //       throw new Error('A Leave with the same code or name already exists.');
  //     }

  //     const pool = await getConnection(req);
  //     await pool.request()
  //       .input('id', sql.Int, id)
  //       .input('code', sql.NVarChar, data.code)
  //       .input('name', sql.NVarChar, data.name)
  //       .input('total_leaves', sql.Int, data.total_leaves || null)
  //       .input('is_active', sql.TinyInt, data.is_active)
  //       .input('updated_by', sql.Int, data.updated_by)
  //       .input('updated_at', sql.DateTime, new Date())
  //       .query(`
  //         UPDATE ${this.tablename} SET
  //           code = @code,
  //           name = @name,
  //           total_leaves = @total_leaves,
  //           is_active = @is_active,
  //           updated_by = @updated_by,
  //           updated_at = @updated_at
  //         WHERE id = @id
  //       `);
  //   } catch (error) {
  //     throw new Error(`Error updating Leave record: ${error.message}`);
  //   }
  // }


  static async create(data, req) {
  try {

    const isDuplicate = await Leave.isDuplicate(data.code, data.name, null, req);
    if (isDuplicate) {
      throw new Error('A Leave with the same code or name already exists.');
    }
    
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('code', sql.NVarChar, data.code)
      .input('name', sql.NVarChar, data.name)
      .input('total_leaves', sql.Int, data.total_leaves || null)
      .input('is_active', sql.TinyInt, data.is_active)
      .input('is_payable_leave', sql.Bit, data.is_payable_leave || 0)
      .input('remarks', sql.NVarChar, data.remarks || null)
      .input('max_monthly_apply', sql.Int, data.max_monthly_apply || null)
      .input('min_continuous', sql.Int, data.min_continuous || null)
      .input('max_continuous', sql.Int, data.max_continuous || null)
      .input('min_conti_dur_prob', sql.Int, data.min_conti_dur_prob || null)
      .input('max_conti_dur_prob', sql.Int, data.max_conti_dur_prob || null)
      .input('effective_from', sql.Date, data.effective_from ? new Date(data.effective_from) : null)
      .input('is_carry_fwd_nextyear', sql.Bit, data.is_carry_fwd_nextyear || 0)
      .input('max_leave_carry_fwd', sql.Int, data.max_leave_carry_fwd || null)
      .input('created_by', sql.Int, data.created_by)
      .input('created_at', sql.DateTime, new Date())
      .query(`
        INSERT INTO ${this.tablename} (
          code, name, total_leaves, is_active, is_payable_leave, remarks,
          max_monthly_apply, min_continuous, max_continuous, min_conti_dur_prob,
          max_conti_dur_prob, effective_from, is_carry_fwd_nextyear, max_leave_carry_fwd,
          created_by, created_at
        )
        VALUES (
          @code, @name, @total_leaves, @is_active, @is_payable_leave, @remarks,
          @max_monthly_apply, @min_continuous, @max_continuous, @min_conti_dur_prob,
          @max_conti_dur_prob, @effective_from, @is_carry_fwd_nextyear, @max_leave_carry_fwd,
          @created_by, @created_at
        );
        SELECT SCOPE_IDENTITY() AS id
      `);
    return result.recordset[0].id;
  } catch (error) {
    throw new Error(`${error.message}`);
  }
}


static async update(id, data, req) {
  try {
   
    const isDuplicate = await Leave.isDuplicate(data.code, data.name, id, req);
    if (isDuplicate) {
      throw new Error('A Leave with the same code or name already exists.');
    }
    
    const pool = await getConnection(req);
    await pool.request()
      .input('id', sql.Int, id)
      .input('code', sql.NVarChar, data.code)
      .input('name', sql.NVarChar, data.name)
      .input('total_leaves', sql.Int, data.total_leaves || null)
      .input('is_active', sql.TinyInt, data.is_active)
      .input('is_payable_leave', sql.Bit, data.is_payable_leave || 0)
      .input('remarks', sql.NVarChar, data.remarks || null)
      .input('max_monthly_apply', sql.Int, data.max_monthly_apply || null)
      .input('min_continuous', sql.Int, data.min_continuous || null)
      .input('max_continuous', sql.Int, data.max_continuous || null)
      .input('min_conti_dur_prob', sql.Int, data.min_conti_dur_prob || null)
      .input('max_conti_dur_prob', sql.Int, data.max_conti_dur_prob || null)
      .input('effective_from', sql.Date, data.effective_from ? new Date(data.effective_from) : null)
      .input('is_carry_fwd_nextyear', sql.Bit, data.is_carry_fwd_nextyear || 0)
      .input('max_leave_carry_fwd', sql.Int, data.max_leave_carry_fwd || null)
      .input('updated_by', sql.Int, data.updated_by)
      .input('updated_at', sql.DateTime, new Date())
      .query(`
        UPDATE ${this.tablename} SET
          code = @code,
          name = @name,
          total_leaves = @total_leaves,
          is_active = @is_active,
          is_payable_leave = @is_payable_leave,
          remarks = @remarks,
          max_monthly_apply = @max_monthly_apply,
          min_continuous = @min_continuous,
          max_continuous = @max_continuous,
          min_conti_dur_prob = @min_conti_dur_prob,
          max_conti_dur_prob = @max_conti_dur_prob,
          effective_from = @effective_from,
          is_carry_fwd_nextyear = @is_carry_fwd_nextyear,
          max_leave_carry_fwd = @max_leave_carry_fwd,
          updated_by = @updated_by,
          updated_at = @updated_at
        WHERE id = @id
      `);
    return id;
  } catch (error) {
    throw new Error(`${error.message}`);
  }
}

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT id, code, name, total_leaves, is_active,
        FORMAT(created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(updated_at, 'yyyy-MM-dd') as updated_at 
        FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching Leave records: ${error.message}`);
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
      throw new Error(`Error fetching Leave record: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting Leave record: ${error.message}`);
    }
  }
}

module.exports = Leave;
