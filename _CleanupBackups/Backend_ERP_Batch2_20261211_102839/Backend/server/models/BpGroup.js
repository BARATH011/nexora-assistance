const getConnection = require('../server');
const sql = require('mssql');

class BpGroup {
    static tableName = 'bp_group';
    
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        bg.*,
                        ar.account_no as ar_account_no,
                        ar.account_name as ar_account_name,
                        ar.account_type as ar_account_type,
                        dp.account_no as dp_account_no,
                        dp.account_name as dp_account_name,
                        dp.account_type as dp_account_type
                    FROM ${this.tableName} AS bg
                    LEFT JOIN chart_accounts AS ar ON bg.accounts_receivable_id = ar.id
                    LEFT JOIN chart_accounts AS dp ON bg.down_payment_clearing_account_id = dp.id
                    ORDER BY bg.group_name
                `);
                
            // Format the response to match your payload structure
            const formattedData = result.recordset.map(item => ({
                id: item.id,
                group_name: item.group_name,
                description: item.description,
                accounts_receivable_id: item.accounts_receivable_id,
                down_payment_clearing_account_id: item.down_payment_clearing_account_id,
                level: item.level,
                parent_id: item.parent_id,
                is_active: item.is_active,
                created_by: item.created_by,
                created_at: item.created_at,
                updated_by: item.updated_by,
                updated_at: item.updated_at,
                accounts_receivable: item.accounts_receivable_id ? {
                    id: item.accounts_receivable_id,
                    account_no: item.ar_account_no,
                    account_name: item.ar_account_name,
                    account_type: item.ar_account_type
                } : null,
                down_payment_clearing_account: item.down_payment_clearing_account_id ? {
                    id: item.down_payment_clearing_account_id,
                    account_no: item.dp_account_no,
                    account_name: item.dp_account_name,
                    account_type: item.dp_account_type
                } : null
            }));
            
            return formattedData;
        } catch (error) {
            throw new Error(`Error fetching all business partner groups: ${error.message}`);
        }
    }
    
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT id, group_name as name FROM ${this.tableName} WHERE is_active = 1 ORDER BY group_name`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all business partner groups for dropdown: ${error.message}`);
        }
    }
    
    static async getNameByIds(ids, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            
            let query = `SELECT group_name as name FROM ${this.tableName} WHERE id IN (${ids.map((id, index) => '@id' + index).join(', ')})`;
            
            ids.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });
            
            let result = await request.query(query);
            const groupNames = result.recordset;
            
            return groupNames.map((group) => group.name).join(', ');
        } catch (error) {
            throw new Error(`Error fetching business partner group names by IDs: ${error.message}`);
        }
    }
    
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        bg.*,
                        ar.account_no as ar_account_no,
                        ar.account_name as ar_account_name,
                        ar.account_type as ar_account_type,
                        dp.account_no as dp_account_no,
                        dp.account_name as dp_account_name,
                        dp.account_type as dp_account_type
                    FROM ${this.tableName} AS bg
                    LEFT JOIN chart_accounts AS ar ON bg.accounts_receivable_id = ar.id
                    LEFT JOIN chart_accounts AS dp ON bg.down_payment_clearing_account_id = dp.id
                    WHERE bg.id = @id
                `);
                
            if (result.recordset.length === 0) {
                return null;
            }
            
            const item = result.recordset[0];
            
            return {
                id: item.id,
                group_name: item.group_name,
                description: item.description,
                accounts_receivable_id: item.accounts_receivable_id,
                down_payment_clearing_account_id: item.down_payment_clearing_account_id,
                is_active: item.is_active,
                created_by: item.created_by,
                created_at: item.created_at,
                updated_by: item.updated_by,
                updated_at: item.updated_at,
                accounts_receivable: item.accounts_receivable_id ? {
                    id: item.accounts_receivable_id,
                    account_no: item.ar_account_no,
                    account_name: item.ar_account_name,
                    account_type: item.ar_account_type
                } : null,
                down_payment_clearing_account: item.down_payment_clearing_account_id ? {
                    id: item.down_payment_clearing_account_id,
                    account_no: item.dp_account_no,
                    account_name: item.dp_account_name,
                    account_type: item.dp_account_type
                } : null
            };
        } catch (error) {
            throw new Error(`Error fetching business partner group by ID: ${error.message}`);
        }
    }
    
    static async insertOrUpdate(data, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();
            
            const request = transaction.request(req);
            
            // Ensure is_active has a value
            const isActive = data.is_active !== undefined ? data.is_active : 1;

            const level = data.level ? parseInt(data.level) : 1;
           
            const parentId = data.parent_id && data.parent_id !== '' ? data.parent_id : null;
            
            await request
                .input('id', sql.Int, data.id || null)
                .input('group_name', sql.NVarChar, data.group_name)
                .input('description', sql.NVarChar, data.description || null)
                .input('accounts_receivable_id', sql.Int, data.accounts_receivable_id || null)
                .input('down_payment_clearing_account_id', sql.Int, data.down_payment_clearing_account_id || null)
                .input('level', sql.Int, level)
                .input('parent_id', sql.Int, parentId)
                .input('is_active', sql.TinyInt, isActive)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            group_name = @group_name,
                            description = @description,
                            accounts_receivable_id = @accounts_receivable_id,
                            level = @level,
                            parent_id = @parent_id,
                            down_payment_clearing_account_id = @down_payment_clearing_account_id,
                            is_active = @is_active,
                            updated_by = @created_by,
                            updated_at = @created_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            group_name,
                            description,
                            accounts_receivable_id,
                            level,
                            parent_id,
                            down_payment_clearing_account_id,
                            is_active,
                            created_by,
                            created_at
                        ) VALUES (
                            @group_name,
                            @description,
                            @accounts_receivable_id,
                            @level,
                            @parent_id,
                            @down_payment_clearing_account_id,
                            @is_active,
                            @created_by,
                            @created_at
                        );
                `);
            
            await transaction.commit();
            
            // Get the inserted/updated ID
            if (!data.id) {
                const idResult = await pool.request()
                    .query(`SELECT SCOPE_IDENTITY() as id`);
                return idResult.recordset[0].id;
            }
            
            return data.id;
        } catch (error) {
            throw new Error(`Error inserting/updating business partner group: ${error.message}`);
        }
    }
    
    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE group_name = @group_name`;
            
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }
            
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('group_name', sql.NVarChar, data.group_name)
                .query(query);
                
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking duplicate business partner group: ${error.message}`);
        }
    }
}

module.exports = BpGroup;