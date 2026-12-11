const getConnection = require('../server');
const sql = require('mssql');
const ServiceContract = require('./ServiceContract')

class ServiceCoverage {
    static tablename = 'service_contract_coverage';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE service_contract_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service coverage: ${error.message}`);
        }
    }

    static async insertOrUpdate(contract_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, contract_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE service_contract_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('service_contract_id', sql.Int, contract_id)
                .input('no_of_visits', sql.Int, data.no_of_visits || 0)
                .input('visits_allowed', sql.Int, data.visits_allowed || 0)
                .input('response_time_hours', sql.NVarChar, data.response_time_hours || null)
                .input('resolution_time_hours', sql.NVarChar, data.resolution_time_hours || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date());

            if (checkResult.recordset.length > 0) {
                const id = checkResult.recordset[0].id;
                await request
                    .input('id', sql.Int, id)
                    .query(`
                        UPDATE ${this.tablename} SET
                            no_of_visits = @no_of_visits,
                            visits_allowed = @visits_allowed,
                            response_time_hours = @response_time_hours,
                            resolution_time_hours = @resolution_time_hours,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        service_contract_id, no_of_visits, visits_allowed,
                        response_time_hours, resolution_time_hours,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @service_contract_id, @no_of_visits, @visits_allowed,
                        @response_time_hours, @resolution_time_hours,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating service coverage:', error);
            throw new Error(`Error inserting/updating service coverage: ${error.message}`);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting service coverage: ${error.message}`);
        }
    }

    // static async UpdateCount(id, req, transaction = null) {
    //     try {
    //         const pool = await getConnection(req);
    //         const request = transaction ? transaction.request() : pool.request();

    //        const result = await request
    //             .input('id', sql.Int, id)
    //             .query(`
    //                 UPDATE ${this.tablename} 
    //                 SET no_of_visits = no_of_visits + 1 
    //                 WHERE service_contract_id = @id
    //             `);
    //              console.log('UpdateCount rows affected:', result.rowsAffected);
    //               if (!result.rowsAffected[0]) {
    //         console.warn(`No row updated for id=${id} in ${this.tablename}`);
    //     }

    //     return result.rowsAffected[0];
    //     } catch (error) {
    //         throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
    //     }
    // }
     static async UpdateCount(id, userId, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            const result = await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET no_of_visits = no_of_visits + 1 
                    WHERE service_contract_id = @id
                `);
            console.log('UpdateCount rows affected:', result.rowsAffected);
            if (!result.rowsAffected[0]) {
                console.warn(`No row updated for id=${id} in ${this.tablename}`);
            }
            const checkRequest = transaction ? transaction.request() : pool.request();
            const checkResult = await checkRequest
                .input('id', sql.Int, id)
                .query(`
                    SELECT no_of_visits, visits_allowed
                    FROM ${this.tablename}
                    WHERE service_contract_id = @id
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            if (checkResult.recordset.length > 0) {
                const { no_of_visits, visits_allowed } = checkResult.recordset[0];
                if (visits_allowed > 0 && no_of_visits >= visits_allowed) {
                    await ServiceContract.updateParentStatus(id, 'Closed', userId, req, transaction);
                    console.log(`Service contract ${id} auto-closed: visits completed (${no_of_visits}/${visits_allowed}).`);
                }
            }

            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
        }
    }


     

    static async deleteByParentId(parent_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE service_contract_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting service coverage by parent ID: ${error.message}`);
        }
    }
}

module.exports = ServiceCoverage;