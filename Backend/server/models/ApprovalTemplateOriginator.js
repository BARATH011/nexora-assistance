const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path as needed

class ApprovalTemplateOriginator {
  static tablename = 'approval_template_originator';

  // Get all approval template originators
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all approval template originators: ${error.message}`);
    }
  }

  // Get an approval template originator by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching approval template originator by ID: ${error.message}`);
    }
  }

  static async getByTemplateId(templateId, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('templateId', sql.Int, templateId)
            .query(`SELECT A.*, B.name as user_name  FROM ${this.tablename} AS A LEFT JOIN users AS B ON A.user_id=B.id  WHERE template_id = @templateId`);
          
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching orginator by templateId ID: ${error.message}`);
    }
}

  // Create a new approval template originator
  static async create(originatorData, createdBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('template_id', sql.Int, originatorData.template_id)
        .input('user_id', sql.Int, originatorData.user_id)
        .input('department_id', sql.Int, originatorData.department_id)
        .input('created_by', sql.Int, createdBy)
        .query(`
          INSERT INTO ${this.tablename} (template_id, user_id, department_id, created_by, created_at)
          VALUES (@template_id, @user_id, @department_id, @created_by, CURRENT_TIMESTAMP);
        `);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error creating approval template originator: ${error.message}`);
    }
  }

  // Update an existing approval template originator
  static async update(originatorData, updatedBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, originatorData.id)
        .input('template_id', sql.Int, originatorData.template_id)
        .input('user_id', sql.Int, originatorData.user_id)
        .input('department_id', sql.Int, originatorData.department_id)
        .input('updated_by', sql.Int, updatedBy)
        .query(`
          UPDATE ${this.tablename}
          SET template_id = @template_id,
              user_id = @user_id,
              department_id = @department_id,
              updated_by = @updated_by,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = @id;
        `);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error updating approval template originator: ${error.message}`);
    }
  }

  // Delete an approval template originator
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error deleting approval template originator: ${error.message}`);
    }
  }

  // Insert or update multiple records
  static async insertOrUpdateMultiple(templateId, records, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      for (const [index, record] of records.entries()) {
        const request = new sql.Request(transaction);
        if (record.user_id != "") {
        // Use unique parameter names for each record
        request
          .input(`id_${index}`, sql.Int, record.id || null)
          .input(`template_id_${index}`, sql.Int, templateId)
          .input(`user_id_${index}`, sql.Int, record.user_id)
          .input(`department_id_${index}`, sql.Int, record.department_id)
          .input(`created_by_${index}`, sql.Int, userId)
          .input(`updated_by_${index}`, sql.Int, userId);

        await request.query(`
          IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id_${index})
          BEGIN
            UPDATE ${this.tablename}
            SET template_id = @template_id_${index},
                user_id = @user_id_${index},
                department_id = @department_id_${index},
                updated_by = @updated_by_${index},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = @id_${index};
          END
          ELSE
          BEGIN
            INSERT INTO ${this.tablename} (template_id, user_id, department_id, created_by, created_at)
            VALUES (@template_id_${index}, @user_id_${index}, @department_id_${index}, @created_by_${index}, CURRENT_TIMESTAMP);
          END
        `);
      }
    }
      await transaction.commit();
      return { message: 'Records inserted or updated successfully.' };
    } catch (error) {
      try {
        // Rollback the transaction if an error occurs
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Error rolling back transaction:', rollbackError);
      }
      throw new Error(`Error inserting or updating multiple approval template originators: ${error.message}`);
    }
  }
}

module.exports = ApprovalTemplateOriginator;
