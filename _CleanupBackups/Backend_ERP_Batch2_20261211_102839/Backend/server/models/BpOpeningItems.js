const getConnection = require('../server');
const sql = require('mssql');

class BpOpeningItems {
    static tablename = 'bp_opening_items';

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        id,
                        bp_id,
                        bp_code,
                        bp_name,
                        opening_balance,
                        original_opening_balance,
                        invoice_no,
                          sales_emp_id,
                        branch_id,
                        FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date,
                        FORMAT(due_date, 'yyyy-MM-dd') as due_date,
                        supplier_ref,
                        remarks
                    FROM ${this.tablename} 
                    WHERE bp_opening_id = @id
                    ORDER BY id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching BP opening items:', err);
            throw new Error('Error fetching BP opening items');
        }
    }

    static async insertMultiple(bp_opening_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);

            // Capture existing original_opening_balance values BEFORE deleting,
            // keyed by bp_id, so edits to an existing entry don't wipe out the
            // frozen original amount.
            let preservedOriginals = {};
            let readRequest = transaction ? new sql.Request(transaction) : pool.request();
            const existingRows = await readRequest
                .input('bp_opening_id', sql.Int, bp_opening_id)
                .query(`SELECT bp_id, original_opening_balance FROM ${this.tablename} WHERE bp_opening_id = @bp_opening_id`);
            for (const row of existingRows.recordset) {
                if (row.bp_id != null && row.original_opening_balance != null) {
                    preservedOriginals[row.bp_id] = row.original_opening_balance;
                }
            }

            // First delete existing items if any
            let deleteRequest = transaction ? new sql.Request(transaction) : pool.request();
            await deleteRequest
                .input('bp_opening_id', sql.Int, bp_opening_id)
                .query(`DELETE FROM ${this.tablename} WHERE bp_opening_id = @bp_opening_id`);

            // Insert new items
            for (const item of items) {
                if (item.bp_id && item.bp_id !== '') {
                    const originalOpeningBalance = preservedOriginals[item.bp_id] !== undefined
                        ? preservedOriginals[item.bp_id]
                        : (item.opening_balance || 0);

                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    await request
                        .input('bp_opening_id', sql.Int, bp_opening_id)
                        .input('bp_id', sql.Int, item.bp_id)
                        .input('bp_code', sql.NVarChar, item.bp_code)
                        .input('bp_name', sql.NVarChar, item.bp_name)
                        .input('opening_balance', sql.Decimal(18, 2), item.opening_balance || 0)
                        .input('original_opening_balance', sql.Decimal(18, 2), originalOpeningBalance)
                        .input('invoice_no', sql.NVarChar, item.invoice_no || null)
                        .input('invoice_date', sql.Date, item.invoice_date || null)
                        .input('sales_emp_id', sql.Int, item.sales_emp_id || null)
                        .input('branch_id', sql.Int, item.branch_id || null)
                        .input('due_date', sql.Date, item.due_date || null)
                        .input('supplier_ref', sql.NVarChar, item.supplier_ref || null)
                        .input('remarks', sql.NVarChar, item.remarks || null)
                        .input('created_by', sql.Int, userId)
                        .query(`
                            INSERT INTO ${this.tablename} (
                                bp_opening_id, bp_id, bp_code, bp_name, opening_balance, original_opening_balance,
                                invoice_no, invoice_date, sales_emp_id, branch_id, due_date, supplier_ref, remarks, created_by
                            ) VALUES (
                                @bp_opening_id, @bp_id, @bp_code, @bp_name, @opening_balance, @original_opening_balance,
                                @invoice_no, @invoice_date, @sales_emp_id, @branch_id, @due_date, @supplier_ref, @remarks, @created_by
                            )
                        `);
                }
            }
            return true;
        } catch (err) {
            console.error('Error inserting BP opening items:', err);
            throw new Error(`Error inserting BP opening items: ${err.message}`);
        }
    }

    static async deleteByParentId(bp_opening_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('bp_opening_id', sql.Int, bp_opening_id)
                .query(`DELETE FROM ${this.tablename} WHERE bp_opening_id = @bp_opening_id`);
            return result;
        } catch (err) {
            console.error('Error deleting BP opening items:', err);
            throw new Error('Error deleting BP opening items');
        }
    }
}

module.exports = BpOpeningItems;