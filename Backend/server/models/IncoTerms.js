// models/Position.js
const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Branch {
    static tableName = 'inco_terms';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT A.* FROM ${this.tableName} AS A `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT* FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
    // static async getNameByIds(ids, req){
    //     try {
    //         const pool = await getConnection(req);
    //         const request = pool.request();
    //       let query = `SELECT  branch_name as name FROM ${this.tableName} WHERE id IN (${ids.map((id, index) => '@id' + index).join(', ')})`;
    
    //       // Bind the parameters dynamically
    //       ids.forEach((id, index) => {
    //         request.input('id' + index, sql.Int, id);
    //       });
    
    //       // Execute the query
    //       let result = await request.query(query);
    //       const branchIds = result.recordset;
        
    //         return  branchIds.map((branch) => branch.name).join(', ');
    //     } catch (error) {
    //         throw new Error(`Error fetching position by ID: ${error.message}`);
    //     }
    // }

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
 
    static async create(positionData, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('inco_terms', sql.NVarChar, positionData.inco_terms)
                
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('created_by', sql.Int, positionData.userId)
                .query(`
                    INSERT INTO ${this.tableName} (inco_terms,created_by, created_at)
                    VALUES (@name, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating branch: ${error.message}`);
        }
    }

    static async update(positionData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, positionData.id)
                .input('inco_terms', sql.NVarChar, positionData.inco_terms)
                
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('updated_by', sql.Int, positionData.userId)
                .query(`
                    UPDATE ${this.tableName}
                    SET inco_terms = @inco_terms, 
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
               .input('inco_terms', sql.NVarChar, data.inco_terms)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                inco_terms = @inco_terms, 
                               
                                updated_by = @created_by,
                                updated_at = @created_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                inco_terms, created_by, created_at
                            ) VALUES (
                                @inco_terms, @created_by, @created_at
                            );
                    `);


            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating branch: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (inco_terms = @inco_terms)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('inco_terms', sql.VarChar(sql.MAX), data.inco_terms)
               
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = Branch;
 