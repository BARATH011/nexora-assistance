const getConnection = require('../server'); // Adjust the path as necessary
const sql = require('mssql');

class ItemGroupsAccounting {
    static tablename = 'item_groups_accounting';
    // constructor() {
    //     this.tablename = 'item_groups_accounting';
    // }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('item_group_id', sql.Int, data.item_group_id)
                .input('account_id', sql.Int, data.account_id)
                .input('ca_account_id', sql.Int, data.ca_account_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        item_group_id, account_id, ca_account_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @item_group_id, @account_id, @ca_account_id, @created_by, @created_at, @updated_by, @updated_at
                    ); SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating item group accounting: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching item group accountings: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
        }
    }

    // static async getByGroupId(id,req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('id', sql.Int, id)
    //             .query(`select 
    //             B.id, A.name,A.sort_order, B.account_id, B.ca_account_id, c.account_no, c.account_name from 
    //             accounting AS A LEFT JOIN 
    //             item_groups_accounting AS B ON A.id=B.account_id LEFT JOIN 
    //             chart_accounts AS C ON B.ca_account_id=c.id 
    //             where 
    //             B.item_group_id = @id`);
                
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
    //     }
    // }

static async getByGroupId(id, req) {
    try {
        const pool = await getConnection(req);
        
        await pool.request()
            .input('item_group_id', sql.Int, id)
            .query(`
                INSERT INTO item_groups_accounting (item_group_id, account_id, created_by, created_at)
                SELECT @item_group_id, A.id, 1, GETDATE()
                FROM accounting A
                WHERE A.is_active = 1
                AND NOT EXISTS (
                    SELECT 1 
                    FROM item_groups_accounting B 
                    WHERE B.item_group_id = @item_group_id 
                    AND B.account_id = A.id
                )
            `);
        
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`
                WITH ranked_accounts AS (
                    SELECT 
                        A.id, 
                        A.name, 
                        A.sort_order,
                        A.id as mapping_id,     
                        B.account_id, 
                        B.ca_account_id, 
                        C.account_no, 
                        C.account_name,
                        ROW_NUMBER() OVER (PARTITION BY A.name ORDER BY A.sort_order, A.id) as rn
                    FROM accounting AS A 
                    LEFT JOIN item_groups_accounting AS B 
                        ON A.id = B.account_id AND B.item_group_id = @id
                    LEFT JOIN chart_accounts AS C 
                        ON B.ca_account_id = C.id
                    WHERE A.is_active = 1  
                )
                SELECT 
                    id, name, sort_order, mapping_id, account_id, 
                    ca_account_id, account_no, account_name
                FROM ranked_accounts
                WHERE rn = 1
                ORDER BY sort_order, name
            `);
        
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
    }
}

    static async getCAByGroupId(item_group_id, account_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('item_group_id', sql.Int, item_group_id)
                .input('account_id', sql.Int, account_id)
                .query(`select 
                B.id, A.name, B.account_id, B.ca_account_id, c.account_no, c.account_name from 
                accounting AS A LEFT JOIN 
                item_groups_accounting AS B ON A.id=B.account_id LEFT JOIN 
                chart_accounts AS C ON B.ca_account_id=c.id 
                where 
                B.item_group_id = @item_group_id AND B.account_id = @account_id`);
                
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
        }
    }

    static async getCAByGroupIds(groupIds, account_id, req) {
        if (!groupIds || groupIds.length === 0) return [];
    
        try {
            const pool = await getConnection(req);
            const request = pool.request();
    
            // Convert group IDs to a comma-separated string for SQL IN clause
            const groupIdList = groupIds.join(',');
    
            let result = await request.query(`
                SELECT 
                    B.id, A.name, B.account_id, B.ca_account_id, C.account_no, C.account_name, B.item_group_id 
                FROM accounting AS A 
                LEFT JOIN item_groups_accounting AS B ON A.id = B.account_id 
                LEFT JOIN chart_accounts AS C ON B.ca_account_id = C.id 
                WHERE B.item_group_id IN (${groupIdList}) 
                AND B.account_id = ${account_id}
            `);
    
            return result.recordset;
    
        } catch (error) {
            throw new Error(`Error fetching item group accounting by group IDs: ${error.message}`);
        }
    }
    

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('item_group_id', sql.Int, data.item_group_id)
                .input('account_id', sql.Int, data.account_id)
                .input('ca_account_id', sql.Int, data.ca_account_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE ${this.tablename} SET
                        item_group_id = @item_group_id,
                        account_id = @account_id,
                        ca_account_id = @ca_account_id,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating item group accounting: ${error.message}`);
        }
    }

    // static async insertMultiple(item_group_id, quotationItems, userId, req) {
    //     const pool = await getConnection(req);
    //     const transaction = new sql.Transaction(pool);

    //     try {
    //         await transaction.begin();

    //         for (const data of quotationItems) {
    //             if (data.account_id) {
    //                 const request = new sql.Request(transaction);
                    
    //                 const checkResult = await request
    //                     .input('id', sql.Int, data.id)
    //                     .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

    //                 const commonInputs = request
    //                     .input('item_group_id', sql.Int, item_group_id)
    //                     .input('account_id', sql.Int, data.account_id)
    //                     .input('ca_account_id', sql.Int, data.ca_account_id || null)
    //                     .input('created_by', sql.Int, userId)
    //                     .input('updated_by', sql.Int, userId)
    //                     .input('updated_at', sql.DateTime, data.updated_at || new Date());

    //                 if (checkResult.recordset.length > 0) {
    //                     await commonInputs.query(`
    //                         UPDATE ${this.tablename} SET
    //                             item_group_id = @item_group_id,
    //                             account_id = @account_id,
    //                             ca_account_id = @ca_account_id,
    //                             updated_by = @updated_by,
    //                             updated_at = @updated_at
    //                         WHERE id = @id
    //                     `);
    //                 } else {
    //                     await commonInputs.query(`
    //                         INSERT INTO ${this.tablename} (
    //                             item_group_id, account_id, ca_account_id, created_by
    //                             ) VALUES (
    //                             @item_group_id, @account_id, @ca_account_id, @created_by
    //                         )
    //                     `);
    //                 }
    //             }
    //         }

    //         await transaction.commit();
    //         return true;
    //     } catch (err) {
    //         await transaction.rollback();
    //         console.error('Error creating item group accounting:', err);
    //         throw new Error('Error creating item group accounting');
    //     }
    // }
static async insertMultiple(item_group_id, quotationItems, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await transaction.begin();

        for (const data of quotationItems) {
            if (data.account_id) {
                const request = new sql.Request(transaction);
                
                // FIXED: Use correct column names in WHERE clause
                const checkResult = await request
                    .input('item_group_id', sql.Int, item_group_id)
                    .input('account_id', sql.Int, data.account_id)
                    .query(`SELECT id FROM ${this.tablename} WHERE item_group_id = @item_group_id AND account_id = @account_id`);

                const operationRequest = new sql.Request(transaction);
                
                if (checkResult.recordset.length > 0) {
                    // UPDATE existing record
                    const existingId = checkResult.recordset[0].id;
                    console.log(`Updating record id: ${existingId} for account_id: ${data.account_id}`);
                    
                    await operationRequest
                        .input('id', sql.Int, existingId)
                        .input('ca_account_id', sql.Int, data.ca_account_id || null)
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                            UPDATE ${this.tablename} SET
                                ca_account_id = @ca_account_id,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        `);
                } else {
                    // INSERT new record
                    console.log(`Inserting new record for account_id: ${data.account_id}`);
                    
                    await operationRequest
                        .input('item_group_id', sql.Int, item_group_id)
                        .input('account_id', sql.Int, data.account_id)
                        .input('ca_account_id', sql.Int, data.ca_account_id || null)
                        .input('created_by', sql.Int, userId)
                        .query(`
                            INSERT INTO ${this.tablename} (
                                item_group_id, account_id, ca_account_id, created_by
                            ) VALUES (
                                @item_group_id, @account_id, @ca_account_id, @created_by
                            )
                        `);
                }
            }
        }

        // Clean up duplicates and NULL entries for the same item_group_id and account_id
        const cleanupRequest = new sql.Request(transaction);
        await cleanupRequest
            .input('item_group_id', sql.Int, item_group_id)
            .query(`
                -- Keep only the latest record for each account_id (the one with updated_at or highest id)
                DELETE FROM ${this.tablename}
                WHERE item_group_id = @item_group_id
                AND id NOT IN (
                    SELECT MIN(id) 
                    FROM ${this.tablename}
                    WHERE item_group_id = @item_group_id
                    GROUP BY account_id
                )
            `);

        await transaction.commit();
        return true;
    } catch (err) {
        await transaction.rollback();
        console.error('Error creating item group accounting:', err);
        throw new Error('Error creating item group accounting');
    }
}

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting item group accounting: ${error.message}`);
        }
    }
}

module.exports = ItemGroupsAccounting;
