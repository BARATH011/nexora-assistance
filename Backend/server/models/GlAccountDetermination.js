const getConnection = require('../server');
const sql = require('mssql');

class GlAccountDetermination {
    static tablename = 'gl_account_determination';

    // Insert or update multiple rows
static async insertOrUpdateMultiple(dataModel, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await transaction.begin();
        console.log('Transaction started.');

        // Get the year from the model (top-level) instead of per item
        const year = dataModel.year;
        if (!year) throw new Error('Year is required in dataModel.');

        // List of tabs to process
        const tabs = ['sales', 'purchasing', 'general', 'inventory', 'resources', 'wipmapping'];

        for (const tab of tabs) {
            const items = dataModel[tab] || [];
            console.log(`Processing tab: ${tab}, items count: ${items.length}`);

            for (const item of items) {
                // Skip items without account_no or gl_account_id
                // if (!item.account_no || !item.gl_account_id) {
                //     console.log(`Skipping item in ${tab} due to missing account_no or gl_account_id:`, item);
                //     continue;
                // }

                // Check if row exists
                const existing = await pool.request()
                    .input('type_id', sql.Int, item.type_id)
                    .input('account_type_id', sql.Int, item.account_type_id)
                    .input('year', sql.Int, year)
                    .query(`SELECT id FROM ${this.tablename} WHERE type_id=@type_id AND account_type_id=@account_type_id AND year=@year`);

                if (existing.recordset.length > 0) {
                    // Update existing
                    console.log(`Updating item in ${tab}:`, item);
                    await pool.request()
                        .input('gl_account_id', sql.Int, item.gl_account_id)
                        .input('account_no', sql.NVarChar, item.account_no)
                        .input('account_name', sql.NVarChar, item.account_name)
                        .input('type_id', sql.Int, item.type_id)
                        .input('account_type_id', sql.Int, item.account_type_id)
                        .input('year', sql.Int, year)
                        .query(`
                            UPDATE ${this.tablename}
                            SET gl_account_id=@gl_account_id,
                                account_no=@account_no,
                                account_name=@account_name
                            WHERE type_id=@type_id AND account_type_id=@account_type_id AND year=@year
                        `);
                } else {
                    // Insert new
                    console.log(`Inserting new item in ${tab}:`, item);
                    await pool.request()
                        .input('type_id', sql.Int, item.type_id)
                        .input('account_type_id', sql.Int, item.account_type_id)
                        .input('gl_account_id', sql.Int, item.gl_account_id)
                        .input('account_no', sql.NVarChar, item.account_no)
                        .input('account_name', sql.NVarChar, item.account_name)
                        .input('year', sql.Int, year)
                        .query(`
                            INSERT INTO ${this.tablename} (type_id, account_type_id, gl_account_id, account_no, account_name, year)
                            VALUES (@type_id, @account_type_id, @gl_account_id, @account_no, @account_name, @year)
                        `);
                }
            }
        }

        await transaction.commit();
        console.log('Transaction committed successfully.');
        return { success: true };
    } catch (err) {
        await transaction.rollback();
        console.error('Error in insertOrUpdateMultiple, transaction rolled back:', err);
        throw err;
    }
}



        static async getAll(req) {
            try {
                const pool = await getConnection(req);
                let result = await pool.request().query(`select A.id as gl_account_determination_id,A.type_id,
A.account_type_id,A.year,
A.gl_account_id,A.account_no,A.account_name
,B.type_name,B.account_type

from ${this.tablename} AS A
LEFT JOIN account_type AS B ON B.type_id=A.type_id and B.id=A.account_type_id
LEFT JOIN chart_accounts AS C ON C.id=A.gl_account_id`);
                return result.recordset;
            } catch (err) {
                console.error('Error fetching journal entries:', err);
                throw new Error('Error fetching journal entries');
            }
        }
        static async getYear(req) {
            try {
                const pool = await getConnection(req);
                let result = await pool.request().query(`select distinct
A.year

from ${this.tablename} AS A
LEFT JOIN account_type AS B ON B.type_id=A.type_id and B.id=A.account_type_id
LEFT JOIN chart_accounts AS C ON C.id=A.gl_account_id`);
                return result.recordset;
            } catch (err) {
                console.error('Error fetching journal entries:', err);
                throw new Error('Error fetching journal entries');
            }
        }
    
}

module.exports = GlAccountDetermination;
