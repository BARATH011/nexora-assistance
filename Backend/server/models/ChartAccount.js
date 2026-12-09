const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ChartAccount {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM chart_accounts');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts: ${error.message}`);
        }
    }

    //  static async getAllActive(req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request().query('SELECT * FROM chart_accounts where category_type = 2');
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching chart accounts: ${error.message}`);
    //     }
    // }

    static async getAllActive(req, accountType = null) {
        try {
            const pool = await getConnection(req);
            let query = 'SELECT * FROM chart_accounts WHERE category_type = 2';

            if (accountType) {

                query += ` AND account_type LIKE '%${accountType}%'`;
            }

            const result = await pool.request().query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts: ${error.message}`);
        }
    }



    static async getExpenseAcc(req) {
        try {
            const pool = await getConnection(req);
            let query = 'SELECT * FROM chart_accounts WHERE parent_id = 2173 and id <> 2275';
            const result = await pool.request().query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts: ${error.message}`);
        }
    }
    // static async getByParentId(parentId, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('parentId', sql.Int, parentId)
    //             .query('SELECT *, 1 as showChildren FROM chart_accounts WHERE parent_id = @parentId');
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching chart accounts by parent ID: ${error.message}`);
    //     }
    // }
    static async getByParentId(parentId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parentId', sql.Int, parentId)
                .query(`
                SELECT 
                    ca.*,
                    1 as showChildren,
                    ISNULL(SUM(jea.debit), 0) as total_debit,
                    ISNULL(SUM(jea.credit), 0) as total_credit,
                    ISNULL(SUM(jea.debit), 0) - ISNULL(SUM(jea.credit), 0) as balance
                FROM chart_accounts ca
                LEFT JOIN journal_entry_accounting jea ON ca.id = jea.gl_account_id
                    AND (jea.control_account_id IS NULL OR jea.control_account_id = jea.gl_account_id)
                WHERE ca.parent_id = @parentId
                GROUP BY 
                    ca.id, 
                    ca.account_name, 
                    ca.account_no,
                    ca.parent_id,
                    ca.account_type,
                    ca.currency_id,
                    ca.level,
                    ca.category_type,
                    ca.is_active,
                    ca.created_at,
                    ca.updated_at,
                    ca.created_by,
                    ca.updated_by
                ORDER BY ca.account_no
            `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts by parent ID: ${error.message}`);
        }
    }
    static async getByLevelId(levelId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('levelId', sql.Int, levelId)
                .query('SELECT id, account_name as name FROM chart_accounts WHERE level = @levelId');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts by level ID: ${error.message}`);
        }
    }
    // static async getByLevelId(levelId, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('levelId', sql.Int, levelId)
    //             .query(`
    //                 SELECT 
    //                     ca.id, 
    //                     ca.account_name as name,
    //                     ca.account_no,
    //                     ISNULL(SUM(jea.debit), 0) as total_debit,
    //                     ISNULL(SUM(jea.credit), 0) as total_credit,
    //                     ISNULL(SUM(jea.debit), 0) - ISNULL(SUM(jea.credit), 0) as balance
    //                 FROM chart_accounts ca
    //                 LEFT JOIN journal_entry_accounting jea ON ca.id = jea.gl_account_id
    //                 WHERE ca.level = @levelId AND ca.is_active = 1
    //                 GROUP BY ca.id, ca.account_name, ca.account_no
    //                 ORDER BY ca.account_no
    //             `);
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching chart accounts by level ID: ${error.message}`);
    //     }
    // }

    // Lightweight lookup (no journal balance). Returns Map(String(id) -> {id, account_no, account_name})
    static async getBasicByIds(ids, req) {
        const map = new Map();
        const list = [...new Set((ids || []).map(Number).filter(Number.isInteger))];
        if (!list.length) return map;
        const pool = await getConnection(req);
        for (let i = 0; i < list.length; i += 1000) {
            const chunk = list.slice(i, i + 1000);
            const result = await pool.request()
                .query(`SELECT id, account_no, account_name FROM chart_accounts WHERE id IN (${chunk.join(',')})`);
            for (const row of result.recordset) map.set(String(row.id), row);
        }
        return map;
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);

            // First, get the chart account details
            const accountResult = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM chart_accounts WHERE id = @id');

            const chartAccount = accountResult.recordset[0];
            if (!chartAccount) {
                return null;
            }

            // Get the balance from journal entries
            const balanceResult = await pool.request()
                .input('accountId', sql.Int, id)
                .query(`
                SELECT 
                    ISNULL(SUM(debit), 0) as total_debit,
                    ISNULL(SUM(credit), 0) as total_credit
                FROM journal_entry_accounting 
                WHERE gl_account_id = @accountId
                AND (control_account_id IS NULL OR control_account_id = gl_account_id)
            `);

            const balance = balanceResult.recordset[0] || { total_debit: 0, total_credit: 0 };

            // Calculate balance (debit - credit for asset accounts, credit - debit for liability/equity accounts)
            // For most accounts, balance = total_debit - total_credit
            // But this depends on your accounting logic
            const balanceAmount = balance.total_debit - balance.total_credit;

            // Return the account with balance information
            return {
                ...chartAccount,
                total_debit: balance.total_debit,
                total_credit: balance.total_credit,
                balance: balanceAmount
            };

        } catch (error) {
            throw new Error(`Error fetching chart account by ID: ${error.message}`);
        }
    }

    static async getTreeById(parentIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            let query = "";
            // Convert the array of parentIds into a comma-separated string
            if (parentIds.length == 0) {
                query = `SELECT *, 1 as showChildren FROM chart_accounts WHERE 1=1;`;
            }
            else {
                const parentIdString = parentIds.join(',');
                query = `SELECT *, 1 as showChildren FROM chart_accounts WHERE id IN (${parentIdString});`;
            }

            // Construct dynamic SQL query

            console.log("query", query)
            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching chart accounts by parent IDs: ${error.message}`);
        }
    }


    static async insert(chartAccountData, userId, req) {
        try {
            let accountTypeValue = chartAccountData.account_type;
            if (Array.isArray(accountTypeValue)) {
                accountTypeValue = accountTypeValue.join(',');
            }
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('account_no', sql.NVarChar, chartAccountData.account_no)
                .input('account_name', sql.NVarChar, chartAccountData.account_name)
                .input('level', sql.Int, chartAccountData.level)
                .input('category_type', sql.Int, chartAccountData.category_type)
                .input('parent_id', sql.Int, chartAccountData.parent_id)
                .input('account_type', sql.NVarChar, accountTypeValue)
                .input('currency_id', sql.Int, chartAccountData.currency_id)
                .input('created_by', sql.Int, userId)
                // Add other input parameters as needed
                .query('INSERT INTO chart_accounts (account_no, account_name, level, category_type, parent_id, account_type, currency_id, created_by) VALUES (@account_no, @account_name, @level, @category_type, @parent_id, @account_type, @currency_id, @created_by)');
            return result;
        } catch (error) {
            throw new Error(`Error inserting chart account: ${error.message}`);
        }
    }
    static async update(chartAccountData, userId, req) {
        try {
            let accountTypeValue = chartAccountData.account_type;
            if (Array.isArray(accountTypeValue)) {
                accountTypeValue = accountTypeValue.join(',');
            }
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, chartAccountData.id)
                .input('account_no', sql.NVarChar, chartAccountData.account_no)
                .input('account_name', sql.NVarChar, chartAccountData.account_name)
                .input('level', sql.Int, chartAccountData.level)
                .input('category_type', sql.Int, chartAccountData.category_type)
                .input('parent_id', sql.Int, chartAccountData.parent_id)
                .input('account_type', sql.NVarChar, accountTypeValue)
                .input('currency_id', sql.Int, chartAccountData.currency_id)
                .input('updated_by', sql.Int, userId)
                // Add other input parameters as needed
                .query('UPDATE chart_accounts SET account_no = @account_no, account_name = @account_name, level = @level, category_type = @category_type, parent_id = @parent_id, account_type = @account_type, currency_id = @currency_id, updated_by = @updated_by  WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error updating chart account: ${error.message}`);
        }
    }

    static async getLedgerById(accountId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('accountId', sql.Int, accountId)
                .query(`WITH ParentCTE AS (
                        SELECT id, parent_id, level,  account_name, account_no
                        FROM chart_accounts
                        WHERE id = @accountId
                        UNION ALL
                        SELECT ca.id, ca.parent_id, ca.level,  ca.account_name, ca.account_no
                        FROM chart_accounts ca
                        INNER JOIN ParentCTE p ON ca.id = p.parent_id
                    )
                    SELECT *
                    FROM ParentCTE WHERE parent_id = 0;`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching chart accounts by level ID: ${error.message}`);
        }
    }
}

module.exports = ChartAccount;
