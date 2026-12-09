const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobTransmittalItems {
    static tablename = "job_transmittal_items";

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all items: ${error.message}`);
        }
    }

    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching item by ID: ${error.message}`);
        }
    }

    // Get records by parent ID (jts_id)
static async getByParentId(jts_id, revision_id, req) {
  try {
    const pool = await getConnection(req);
    
    // Define query string
    const query = `
      SELECT A.*, B.code AS division_code, B.name as division_name 
      FROM ${this.tablename} AS A 
      LEFT JOIN divisions AS B ON A.division_id = B.id 
      WHERE A.jts_id = @jts_id 
    `;
//AND A.revision_id = @revision_id
    // Log the query with parameters for debugging
    console.log("Executing SQL:");
    console.log(query);
    console.log("➡️ Parameters:");
    console.log("jts_id:", jts_id);
    console.log("revision_id:", revision_id);

    const result = await pool.request()
      .input("jts_id", sql.Int, jts_id)
      .input("revision_id", sql.Int, revision_id)
      .query(query);

    return result.recordset;
  } catch (error) {
    throw new Error(`Error fetching items by parent ID: ${error.message}`);
  }
}


    // Insert or update multiple records
    static async insertOrUpdateMultiple(jts_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);

            for (const item of items) {
                const checkResult = await pool.request()
                    .input('id', sql.Int, item.id)
                    .input('revision_id', sql.Int, item.revision_id)
                    .query(` SELECT id FROM ${this.tablename} WHERE id = @id AND revision_id = @revision_id
                                    `);

                if (item.division_id != "" && item.division_id != null) {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //const request = pool.request()
                    request.input("id", sql.Int, item.id || null)
                        .input("jts_id", sql.Int, jts_id)
                        .input("division_id", sql.Int, item.division_id || null)
                        .input("department_id", sql.Int, item.department_id || null)
                        .input("contract_value", sql.Float, item.contract_value || null)
                        .input("estimate_value", sql.Float, item.estimate_value || null)
                        .input("remarks", sql.Text, item.remarks || null)
                        .input('revision_id', sql.Int, item.revision_id || 0)
                         .input("revised_contract_value", sql.Float, item.revised_contract_value || null)
                        .input("created_by", sql.Int,  userId)
                        .input("created_at", sql.DateTime,  new Date())
                        .input("updated_by", sql.Int,   userId  )
                        .input("updated_at", sql.DateTime,   new Date() );

                    const query = `
                    MERGE INTO ${this.tablename} AS Target
                    USING (SELECT @id AS id, @revision_id as revision_id ) AS Source
                    ON Target.id = Source.id AND Target.revision_id = Source.revision_id
                    WHEN MATCHED THEN 
                        UPDATE SET
                            jts_id = @jts_id,
                            division_id = @division_id,
                            department_id = @department_id,
                            contract_value = @contract_value,
                            estimate_value = @estimate_value,
                            remarks = @remarks,
                            revision_id = @revision_id,
                            revised_contract_value = @revised_contract_value,
                            updated_by = @updated_by,
                            updated_at = GETDATE()
                    WHEN NOT MATCHED THEN 
                        INSERT (
                            jts_id, division_id, department_id, contract_value,
                            estimate_value, remarks, created_by, created_at, revision_id, revised_contract_value
                        ) VALUES (
                            @jts_id, @division_id, @department_id, @contract_value,
                            @estimate_value, @remarks, @created_by, GETDATE(), revision_id, @revised_contract_value
                        );
                `;

                    await request.query(query);
                }
            }

            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating items: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input("id", sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting item: ${error.message}`);
        }
    }

     static async getPreviousApprovedRevision(document_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(`SELECT TOP 1 revision_id 
                    FROM ${this.tablename} WHERE jts_id =@document_id AND revision_status = 'Approved' ORDER By revision_id DESC
	            `);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales order item by ID:', err);
            throw new Error('Error fetching sales order item by ID');
        }

    }

    
    static async updateRevisionStatus(document_id, revision_status, userId, req, transaction) {
        try {

            const pool = await getConnection(req);
            // Check if contact person exists
            const checkResult = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(`SELECT revision_id FROM job_transmittal WHERE id = @document_id`);
            if (checkResult.recordset.length > 0) {
                const salesorder = checkResult.recordset[0];
                let revision_id = salesorder?.revision_id;
                console.log("revision_id:", revision_id)
                let request = transaction ? new sql.Request(transaction) : pool.request();
                //let  request = await pool.request();
                request.input('document_id', sql.Int, document_id)
                request.input('revision_id', sql.Int, revision_id)
                request.input('revision_status', sql.NVarChar, revision_status)
                request.input('updated_by', sql.Int, userId);
                request.input('updated_at', sql.DateTime, new Date());

                // If contact person exists, update the record
                let query = `
                    UPDATE ${this.tablename} SET
                        revision_status = @revision_status,
                            updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE jts_id = @document_id and revision_id = @revision_id 
                `;
                await request.query(query);

            }


            return true;
        } catch (err) {
            console.error(`Error creating ${this.tablename} update status:`, err);
            throw new Error(`Error creating  ${this.tablename} update status`);
        }
    }

}

module.exports = JobTransmittalItems;
