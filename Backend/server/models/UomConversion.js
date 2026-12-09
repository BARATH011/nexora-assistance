// models/Position.js
const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class UomConversion {
    static tableName = 'uom_conversion_factor';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .query(`SELECT A.*, 
                (SELECT name FROM uom_groups WHERE id = A.base_uom_id) as base_uom_name,
                (SELECT name FROM uom_groups WHERE id = A.additional_uom_id) as additional_uom_name
                
                FROM ${this.tableName} AS A`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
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
            throw new Error(`Error fetching position by ID: ${error.message}`);
        }
    }
 
    static async create(data, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('base_uom_id', sql.Int, data.base_uom_id)
                .input('additional_uom_id', sql.Int, data.additional_uom_id)
                .input('conversion_factor', sql.Float, data.conversion_factor)
                .input('round_up', sql.TinyInt, data.round_up)
                //.input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.userId)
                .query(`
                    INSERT INTO ${this.tableName} (base_uom_id, additional_uom_id, conversion_factor, round_up, created_by, created_at)
                    VALUES (@base_uom_id, @additional_uom_id, @conversion_factor, @round_up,  @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating branch: ${error.message}`);
        }
    }

    static async update(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('base_uom_id', sql.Int, data.base_uom_id)
                .input('additional_uom_id', sql.Int, data.additional_uom_id)
                .input('conversion_factor', sql.Float, data.conversion_factor)
                .input('round_up', sql.TinyInt, data.round_up)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('created_by', sql.Int, data.userId)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('updated_by', sql.Int, data.userId)
                .query(`
                    UPDATE ${this.tableName}
                    SET branch_name = @branch_name, branch_code = @branch_code, 
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating branch: ${error.message}`);
        }
    }


    static async insertOrUpdate(data, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();


            const request = transaction.request(req);
            await request
                .input('id', sql.Int, data.id || null)
                .input('base_uom_id', sql.Int, data.base_uom_id)
                .input('additional_uom_id', sql.Int, data.additional_uom_id)
                .input('conversion_factor', sql.Float, data.conversion_factor)
                .input('round_up', sql.TinyInt, data.round_up)
               
                .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                base_uom_id = @base_uom_id, 
                                additional_uom_id = @additional_uom_id, 
                                conversion_factor = @conversion_factor,
                                round_up = @round_up,
                                is_active = @is_active,
                                updated_by = @created_by,
                                updated_at = @created_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                base_uom_id, additional_uom_id, conversion_factor, round_up, is_active, created_by, created_at
                            ) VALUES (
                                @base_uom_id, @additional_uom_id, @conversion_factor, @round_up, @is_active, @created_by, @created_at
                            );
                    `);


            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating branch: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (base_uom_id = @base_uom_id and additional_uom_id = @additional_uom_id)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('base_uom_id', sql.Int, data.base_uom_id)
                .input('additional_uom_id', sql.Int, data.additional_uom_id)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = UomConversion;
 