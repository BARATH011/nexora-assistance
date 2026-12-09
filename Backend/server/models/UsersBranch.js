const getConnection = require('../server');
const sql = require('mssql');

class UsersBranch {
    static tableName = 'users_branch';

    // Fetch all user branches
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all user branches: ${error.message}`);
        }
    }



    static async getByBranchId(branch_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('branch_id', sql.Int, branch_id)
                .query(`SELECT A.*,B.branch_code, B.branch_name,  C.company_name FROM ${this.tableName} AS A 
                        LEFT JOIN branch AS B ON A.branch_id=B.id 
                        LEFT JOIN company_details AS C ON B.company_id=C.id 
                        WHERE A.branch_id = @branch_id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Company by branch_id ID: ${error.message}`);
        }
    }

    // Fetch branches for a specific user
    static async getByUserId(userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`SELECT A.*,B.branch_code, B.branch_name FROM ${this.tableName} AS A 
                    LEFT JOIN branch AS B ON A.branch_id=B.id 
                    WHERE A.user_id = @user_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching branches by user ID: ${error.message}`);
        }
    }

    static async getDropdownByUserId(userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`SELECT A.branch_id AS id , CONCAT(B.branch_name, '-', C.company_name) as name, A.is_default, C.terms_condition FROM ${this.tableName} AS A 
                    LEFT JOIN branch AS B ON A.branch_id=B.id 
                    LEFT JOIN company_details AS C ON B.company_id=C.id 
                    WHERE A.user_id = @user_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching branches by user ID: ${error.message}`);
        }
    }

    // Insert or Update a single user branch
    static async insertOrUpdate(data, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            const request = transaction.request();

            await request
                .input('id', sql.Int, data.id || null)
                .input('user_id', sql.Int, data.user_id)
                .input('branch_id', sql.Int, data.branch_id)
                .input('is_default', sql.Bit, data.is_default ? 1 : 0)
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            user_id = @user_id,
                            branch_id = @branch_id,
                            is_default = @is_default
                    WHEN NOT MATCHED THEN
                        INSERT (user_id, branch_id, is_default)
                        VALUES (@user_id, @branch_id, @is_default);
                `);

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating user branch: ${error.message}`);
        }
    }

    // ✅ Insert or Update Multiple User Branches in One Transaction
    static async insertOrUpdateMultiple(user_id, usersBranches, req) {
        if (!usersBranches || usersBranches.length === 0) {
            throw new Error("No user branches provided for batch insert/update.");
        }

        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const branch of usersBranches) {
                if (branch.branch_id != '') {
                    const request = transaction.request(); // Create a new request for each loop iteration

                    await request
                        .input('id', sql.Int, branch.id || null)
                        .input('user_id', sql.Int, user_id)
                        .input('branch_id', sql.Int, branch.branch_id)
                        .input('is_default', sql.Bit, branch.is_default ? 1 : 0)
                        .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                user_id = @user_id,
                                branch_id = @branch_id,
                                is_default = @is_default
                        WHEN NOT MATCHED THEN
                            INSERT (user_id, branch_id, is_default)
                            VALUES (@user_id, @branch_id, @is_default);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating multiple user branches: ${error.message}`);
        }
    }

    // Delete a user branch by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting user branch: ${error.message}`);
        }
    }

    // Ensure only one branch is set as default per user
    static async setDefaultBranch(userId, branchId, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            // First, reset all branches for the user to `is_default = 0`
            await transaction.request()
                .input('user_id', sql.Int, userId)
                .query(`UPDATE ${this.tableName} SET is_default = 0 WHERE user_id = @user_id`);

            // Then, set the selected branch as default
            await transaction.request()
                .input('user_id', sql.Int, userId)
                .input('branch_id', sql.Int, branchId)
                .query(`UPDATE ${this.tableName} SET is_default = 1 WHERE user_id = @user_id AND branch_id = @branch_id`);

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error setting default branch: ${error.message}`);
        }
    }

    // Check if a branch already exists for a user
    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE user_id = @user_id AND branch_id = @branch_id`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('user_id', sql.Int, data.user_id)
                .input('branch_id', sql.Int, data.branch_id)
                .query(query);

            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error checking duplicate user branch: ${error.message}`);
        }
    }
}

module.exports = UsersBranch;
