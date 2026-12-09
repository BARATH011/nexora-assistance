const getConnection = require('../server');
const sql = require('mssql');

class ItemLevelAccount {
    static tablename = 'item_lvl_acc';

    static async getByItemId(item_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('item_id', sql.Int, item_id)
                .query(`SELECT * FROM ${this.tablename} WHERE item_id = @item_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching item level accounts: ${error.message}`);
        }
    }

    
}

module.exports = ItemLevelAccount;
