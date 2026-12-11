const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class BankReconciliationItems {
    static tablename = 'bank_reconciliation_items';

    // Retrieve all Reconciliation items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Reconciliation items: ${error.message}`);
        }
    }

    // Retrieve a single Reconciliation item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Reconciliation item by ID: ${error.message}`);
        }
    }




    // Delete an Reconciliation item record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting Reconciliation item: ${error.message}`);
        }
    }

    // Insert or update multiple records
 static async insertOrUpdateMultiple(parent_id, items, req, transaction) {
    const pool = await getConnection(req);
    const insertedItems = []; // ✅ Add this array to return items

    try {
        for (const item of items) {
            let request = (transaction ? new sql.Request(transaction) : pool.request());

            request
                .input('id', sql.Int, item.id || null)
                .input('parent_id', sql.Int, parent_id)
                .input('document_id', sql.Int, item.document_id || null)
                .input('document_no', sql.NVarChar, item.document_no?.toString() || null)
                .input('name', sql.NVarChar, item.name || null)
                .input('memo', sql.NVarChar, item.memo?.toString() || null)
                .input('document_type', sql.NVarChar, item.document_type || null)
                .input('document_date', sql.Date, item.document_date || null)
                .input('cleared_date', sql.Date, item.cleared_date || null)
                .input('amount', sql.Decimal(18, 2), item.amount || null);

            const result = await request.query(`
                IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
                BEGIN
                    UPDATE ${this.tablename} SET
                        parent_id = @parent_id,
                        document_id = @document_id,
                        document_no = @document_no,
                        document_type = @document_type,
                        document_date = @document_date,
                        name = @name,
                        memo = @memo,
                        cleared_date = @cleared_date,
                        amount = @amount
                    WHERE id = @id;

                    SELECT @document_id AS document_id, @document_type AS document_type, @cleared_date AS cleared_date;
                END
                ELSE
                BEGIN
                    INSERT INTO ${this.tablename}
                    (parent_id, document_id, document_no, document_type, document_date, name, memo, cleared_date, amount)
                    VALUES
                    (@parent_id, @document_id, @document_no, @document_type, @document_date, @name, @memo, @cleared_date, @amount);

                    SELECT @document_id AS document_id, @document_type AS document_type, @cleared_date AS cleared_date;
                END
            `);

            // ✅ Push inserted/updated values
            insertedItems.push(result.recordset[0]);
        }

        return insertedItems; // ✅ return array for next function

    } catch (error) {
        await transaction.rollback();
        throw new Error(`Error inserting or updating multiple Reconciliation items: ${error.message}`);
    }
}


    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT *, amount as total FROM ${this.tablename} WHERE parent_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching Reconciliation ID:', err);
            throw new Error('Error fetching Reconciliation ID');
        }
    }
}

module.exports = BankReconciliationItems;
