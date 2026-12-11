const getConnection = require('../server');
const sql = require('mssql');

class OperationsMachine {
    static tablename = 'operations_machines';

    // Get All Records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT id, operation_id, machine_id, remarks, 
        FORMAT(created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(updated_at, 'yyyy-MM-dd') as updated_at
        FROM ${this.tablename}
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records: ${error.message}`);
        }
    }

    // Get Record By ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching record by id: ${error.message}`);
        }
    }

    // Get Records By Operation ID (Parent ID)
    static async getByParentId(operation_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('operation_id', sql.Int, operation_id)
                .query(`SELECT A.*, B.description as machine_name, B.machine_no, B.type FROM ${this.tablename} AS A LEFT JOIN machines AS B ON A.machine_id = B.id WHERE operation_id = @operation_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records by operation_id: ${error.message}`);
        }
    }


    // Get Records By Operation ID (Parent ID)
    // static async getMachinesByParentId(operation_id, type, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('operation_id', sql.Int, operation_id)
    //             .input('type', sql.NVarChar, type)
    //             .query(`SELECT A.machine_id, A.operation_id as process_id, B.* FROM ${this.tablename} AS A LEFT JOIN machines AS B ON A.machine_id = B.id WHERE A.operation_id = @operation_id AND B.type = @type`);
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching records by operation_id: ${error.message}`);
    //     }
    // }
// Get Records By Operation ID (Parent ID)
static async getMachinesByParentId(operation_id, type, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
  
      if (type === 'Machine') {
        // Case 1: Load Machines related to an operation (with JOIN)
        request.input('operation_id', sql.Int, operation_id);
        request.input('type', sql.NVarChar, type);
  
        const result = await request.query(`
          SELECT 
            A.machine_id, 
            A.operation_id AS process_id, 
            B.* 
          FROM ${this.tablename} AS A 
          LEFT JOIN machines AS B ON A.machine_id = B.id 
          WHERE 
          A.operation_id = @operation_id AND 
          B.type = @type
        `);
  
        return result.recordset;
      }else if (type === 'OperationLink_Machine') {
        // Case 1: Load Machines related to an operation (with JOIN)
        request.input('operation_id', sql.Int, operation_id);
        request.input('type', sql.NVarChar, type);
  
        const result = await request.query(`
          SELECT 
            A.machine_id, 
            A.operation_id AS process_id, 
            B.* 
          FROM ${this.tablename} AS A 
          LEFT JOIN machines AS B ON A.machine_id = B.id 
          WHERE 
          A.operation_id = @operation_id  and B.id is not null
        `);
  
        return result.recordset;
      } else if (type === 'Tools') {
        request.input('type', sql.NVarChar, type);
        // Case 2: Load Tools directly from machines table
        const result = await request.query(`
          SELECT 
            A.id AS machine_id, 
            A.* 
          FROM machines A 
          WHERE A.type = @type
        `);
  
        return result.recordset;
      } else {
        // Optional fallback or error
        throw new Error(`Invalid type '${type}' provided.`);
      }
    } catch (error) {
      throw new Error(`Error fetching records by operation_id: ${error.message}`);
    }
  }
  

    // Insert or Update Multiple Records
    static async insertOrUpdateMultiple(operation_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            for (const record of records) {
                // Create a new request for each iteration to avoid parameter reuse
                const requestCheck = new sql.Request(transaction);

                // Check if record exists
                const checkResult = await requestCheck
                    .input('id', sql.Int, record.id)
                    .query(`
            SELECT id FROM ${this.tablename} 
            WHERE id = @id 
          `);

                const requestAction = new sql.Request(transaction);

                if (checkResult.recordset.length > 0) {
                    // Update existing record
                    await requestAction
                        .input('id', sql.Int, record.id)
                        .input('machine_id', sql.Int, record.machine_id)
                        .input('remarks', sql.Text, record.remarks || null)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
              UPDATE ${this.tablename} 
              SET machine_id = @machine_id, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at 
              WHERE id = @id
            `);
                } else {
                    // Insert new record
                    await requestAction
                        .input('operation_id', sql.Int, operation_id)
                        .input('machine_id', sql.Int, record.machine_id)
                        .input('remarks', sql.Text, record.remarks || null)
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, new Date())
                        .query(`
              INSERT INTO ${this.tablename} (operation_id, machine_id, remarks, created_by, created_at)
              VALUES (@operation_id, @machine_id, @remarks, @created_by, @created_at)
            `);
                }
            }

            await transaction.commit();
        } catch (error) {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.rollback(); // Rollback on error
            throw new Error(`Error inserting or updating multiple records: ${error.message}`);
        }
    }


}

module.exports = OperationsMachine;
