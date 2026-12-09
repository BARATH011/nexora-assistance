const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class UserDeviceToken {
    static tablename = "users_device_token";

    static async create(costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()

                .input('user_id', sql.VarChar, costCenterData.user_id)

                //.input('is_active', sql.TinyInt, costCenterData.is_active)
                .input('fcm_token', sql.Int, costCenterData.token)

                .query(`INSERT INTO ${this.tablename} (  user_id,   fcm_token)
                        VALUES (  @user_id,  @fcm_token)`);
            return result;
        } catch (error) {
            throw new Error(`Error creating uom groups: ${error.message}`);
        }
    }

    static async getById(id,req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            // console.log('uom_groups',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching uom groups by ID: ${error.message}`);
        }
    }

    static async getByUserId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE user_id = @id order by id desc`);
            // console.log('uom_groups',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching uom groups by ID: ${error.message}`);
        }
    }

    static async getByUserIds(userIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request();

            const query = `SELECT fcm_token FROM ${this.tablename} WHERE user_id IN (${userIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            userIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching uom groups by ID: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all uom groupss: ${error.message}`);
        }
    }



    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM uom_groups WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error deleting uom groups: ${error.message}`);
        }
    }
}

module.exports = UserDeviceToken;
