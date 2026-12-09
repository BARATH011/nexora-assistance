// models/Position.js
const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PaymentTerm {
    static tableName = 'payment_terms';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tableName} : ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, code, name, no_of_days, due_date_based_on, payment_term_type FROM ${this.tableName} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tableName}: ${error}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} by ID: ${error.message}`);
        }
    }
 
    static async create(positionData, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, positionData.name)
                .input('description', sql.Text, positionData.description)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('created_by', sql.Int, positionData.userId)
                .query(`
                    INSERT INTO ${this.tableName} (name, code, created_by, created_at)
                    VALUES (@name, @description, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating ${this.tableName}: ${error.message}`);
        }
    }

    static async update(positionData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, positionData.id)
                .input('name', sql.NVarChar, positionData.branch_name)
                .input('branch_code', sql.Text, positionData.branch_code)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('updated_by', sql.Int, positionData.userId)
                .query(`
                    UPDATE ${this.tableName}
                    SET branch_name = @name, branch_code = @branch_code, 
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tableName}: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
          let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (name = @name or code = @code)`;
          if (data.id) {
            query += ` AND id != @id`; // Exclude current record in case of update
          }
    
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('id', sql.Int, data.id || null)
            .input('code', sql.VarChar(sql.MAX), data.code)
            .input('name', sql.VarChar(sql.MAX), data.name)
            .query(query);
          return result.recordset[0].count;
        } catch (error) {
          throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
        }
      }
}

module.exports = PaymentTerm;
 