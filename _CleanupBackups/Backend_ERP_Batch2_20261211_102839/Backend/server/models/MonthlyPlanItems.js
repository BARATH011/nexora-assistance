const sql = require('mssql');
const getConnection = require('../server'); // Assuming this file provides the database connection

class MonthlyPlanItem {
    static tablename = 'monthly_plan_items';

    // Function to create a new monthly plan item
    static async create(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('monthly_plan_id', sql.Int, data.monthly_plan_id || null)
                .input('wo_item_code', sql.NVarChar(50), data.wo_item_code || null)
                .input('wo_item', sql.NVarChar(sql.MAX), data.wo_item || null)
                .input('wo_no', sql.Int, data.wo_no || null)
                .input('wo_line_id', sql.Int, data.wo_line_id || null)
                .input('wo_id', sql.Int, data.wo_id || null)
                .input('process_id', sql.Int, data.process_id || null)
                .input('process_name', sql.NVarChar(100), data.process_name || null)
                .input('item_no', sql.NVarChar(50), data.item_no || null)
                .input('item_id', sql.Int, data.item_id || null)
                .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
                .input('base_qty', sql.Float, data.base_qty || 0)
                .input('wo_qty', sql.Float, data.wo_qty || 0)
                .input('plan_qty', sql.Float, data.plan_qty || 0)
                .input('sequence_no', sql.NVarChar(50), data.sequence_no || null)
                .input('warehouse_code', sql.NVarChar(50), data.warehouse_code || null)
                .input('issue_warehouse', sql.Int, data.issue_warehouse || 0)
                .input('week1_qty', sql.Float, data.week1_qty || 0)
                .input('week2_qty', sql.Float, data.week2_qty || 0)
                .input('week3_qty', sql.Float, data.week3_qty || 0)
                .input('week4_qty', sql.Float, data.week4_qty || 0)
                .input('week5_qty', sql.Float, data.week5_qty || 0)
                .input('engg_code', sql.NVarChar(50), data.engg_code || null)
                .input('engg_name', sql.NVarChar(100), data.engg_name || null)
                .input('engg_id', sql.Int, data.engg_id || null)
                .input('tax_amount', sql.Float, data.tax_amount || 0)
                .input('total', sql.Float, data.total || 0)
                .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                .input('created_by', sql.Int, data.created_by || null)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, data.updated_by || null)
                .input('updated_at', sql.DateTime, data.updated_at || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        monthly_plan_id, wo_item_code, wo_item, wo_no, wo_line_id, wo_id,
                        process_id, process_name, item_no, item_id, item_name, base_qty,
                        wo_qty, plan_qty, sequence_no, warehouse_code, issue_warehouse,
                        week1_qty, week2_qty, week3_qty, week4_qty, week5_qty, engg_code,
                        engg_name, engg_id, tax_amount, total, remarks, created_by, created_at,
                        updated_by, updated_at
                    ) VALUES (
                        @monthly_plan_id, @wo_item_code, @wo_item, @wo_no, @wo_line_id, @wo_id,
                        @process_id, @process_name, @item_no, @item_id, @item_name, @base_qty,
                        @wo_qty, @plan_qty, @sequence_no, @warehouse_code, @issue_warehouse,
                        @week1_qty, @week2_qty, @week3_qty, @week4_qty, @week5_qty, @engg_code,
                        @engg_name, @engg_id, @tax_amount, @total, @remarks, @created_by, @created_at,
                        @updated_by, @updated_at
                    )
                `);

            return result;
        } catch (error) {
            console.error('Error in create:', error);
            throw error;
        }
    }

    // Function to get all monthly plan items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT 
                    A.*,
                    B.document_no,
                    B.document_date,
                    C.item_code AS product_code,
                    C.name AS product_name,
                    D.name AS operation_name
                FROM ${this.tablename} AS A
                LEFT JOIN monthly_plans AS B ON A.monthly_plan_id = B.id
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN operations AS D ON A.process_id = D.id
                WHERE B.status = 'Open'
            `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Monthly Plan records: ${error.message}`);
        }
    }

    // Function to get monthly plan item by ID
    static async getById(id, req) {
        try {
            if (!id || isNaN(id)) {
                throw new Error('Invalid ID provided to getById');
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);

            return result.recordset[0] || null;
        } catch (error) {
            console.error('Error in getById:', error.message);
            throw new Error(`Failed to fetch record by ID: ${error.message}`);
        }
    }

    // Function to get items by monthly plan ID
    static async getByMonthlyPlanId(monthlyPlanId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            request.input('monthlyPlanId', sql.Int, monthlyPlanId);

            const result = await request.query(`
                SELECT 
                    A.*,
                    B.wo_no AS work_order_no,
                    C.item_code,
                    C.name AS item_description,
                    D.description AS process_description,
                    E.first_name + ' ' + COALESCE(E.middle_name + ' ', '') + E.last_name AS engg_name
                FROM ${this.tablename} AS A
                LEFT JOIN work_orders AS B ON A.wo_id = B.id
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN operations AS D ON A.process_id = D.id
                LEFT JOIN employee AS E ON A.engg_id = E.id
                WHERE A.monthly_plan_id = @monthlyPlanId
            `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Failed to retrieve records: ${error.message}`);
        }
    }

    // Function to insert or update multiple monthly plan items
    static async insertOrUpdateMultiple(monthly_plan_id, records, user_id, req, transaction = null) {
        let pool;
        let useExternalTransaction = false;
        
        if (transaction) {
            pool = transaction._pool;
            useExternalTransaction = true;
        } else {
            pool = await getConnection(req);
        }
        
        const currentTransaction = useExternalTransaction ? transaction : new sql.Transaction(pool);
        
        try {
            if (!useExternalTransaction) {
                console.log("Starting transaction for monthly_plan_id:", monthly_plan_id);
                await currentTransaction.begin();
            }

            for (const item of records) {
                console.log("Processing item:", item.item_no || item.wo_item_code);
                
                const id = item.id || 0;
                const currentDate = new Date();

                // Convert all numeric fields properly
                const base_qty = parseFloat(item.base_qty) || 0;
                const wo_qty = parseFloat(item.wo_qty) || 0;
                const plan_qty = parseFloat(item.plan_qty) || 0;
                const week1_qty = parseFloat(item.week1_qty) || 0;
                const week2_qty = parseFloat(item.week2_qty) || 0;
                const week3_qty = parseFloat(item.week3_qty) || 0;
                const week4_qty = parseFloat(item.week4_qty) || 0;
                const week5_qty = parseFloat(item.week5_qty) || 0;
                const tax_amount = parseFloat(item.tax_amount) || 0;
                const total = parseFloat(item.total) || 0;

                try {
                    await currentTransaction.request()
                        .input('id', sql.Int, id)
                        .input('monthly_plan_id', sql.Int, monthly_plan_id)
                        .input('wo_item_code', sql.NVarChar(50), item.wo_item_code || '')
                        .input('wo_item', sql.NVarChar(sql.MAX), item.wo_item || '')
                        .input('wo_no', sql.Int, parseInt(item.wo_no) || 0)
                        .input('wo_line_id', sql.Int, parseInt(item.wo_line_id) || 0)
                        .input('wo_id', sql.Int, parseInt(item.wo_id) || 0)
                        .input('process_id', sql.Int, parseInt(item.process_id) || 0)
                        .input('process_name', sql.NVarChar(100), item.process_name || '')
                        .input('item_no', sql.NVarChar(50), item.item_no || '')
                        .input('item_id', sql.Int, parseInt(item.item_id) || 0)
                        .input('item_name', sql.NVarChar(sql.MAX), item.item_name || '')
                        .input('base_qty', sql.Float, base_qty)
                        .input('wo_qty', sql.Float, wo_qty)
                        .input('plan_qty', sql.Float, plan_qty)
                        .input('sequence_no', sql.NVarChar(50), item.sequence_no || '')
                        .input('warehouse_code', sql.NVarChar(50), item.warehouse_code || '')
                        .input('issue_warehouse', sql.Int, parseInt(item.issue_warehouse) || 0)
                        .input('week1_qty', sql.Float, week1_qty)
                        .input('week2_qty', sql.Float, week2_qty)
                        .input('week3_qty', sql.Float, week3_qty)
                        .input('week4_qty', sql.Float, week4_qty)
                        .input('week5_qty', sql.Float, week5_qty)
                        .input('engg_code', sql.NVarChar(50), item.engg_code || '')
                        .input('engg_name', sql.NVarChar(100), item.engg_name || '')
                        .input('engg_id', sql.Int, parseInt(item.engg_id) || 0)
                        .input('tax_amount', sql.Float, tax_amount)
                        .input('total', sql.Float, total)
                        .input('remarks', sql.NVarChar(sql.MAX), item.remarks || '')
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, item.created_at || currentDate)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, item.updated_at || currentDate)
                        .query(`
                            MERGE ${this.tablename} AS target
                            USING (SELECT 
                                @id as id, 
                                @monthly_plan_id AS monthly_plan_id, 
                                @wo_id AS wo_id,
                                @item_id AS item_id,
                                @process_id AS process_id
                            ) AS source
                            ON (target.id = source.id OR 
                               (target.monthly_plan_id = source.monthly_plan_id AND 
                                target.wo_id = source.wo_id AND 
                                target.item_id = source.item_id AND
                                target.process_id = source.process_id))
                            WHEN MATCHED THEN
                                UPDATE SET
                                    wo_item_code = @wo_item_code,
                                    wo_item = @wo_item,
                                    wo_no = @wo_no,
                                    wo_line_id = @wo_line_id,
                                    process_name = @process_name,
                                    item_no = @item_no,
                                    item_name = @item_name,
                                    base_qty = @base_qty,
                                    wo_qty = @wo_qty,
                                    plan_qty = @plan_qty,
                                    sequence_no = @sequence_no,
                                    warehouse_code = @warehouse_code,
                                    issue_warehouse = @issue_warehouse,
                                    week1_qty = @week1_qty,
                                    week2_qty = @week2_qty,
                                    week3_qty = @week3_qty,
                                    week4_qty = @week4_qty,
                                    week5_qty = @week5_qty,
                                    engg_code = @engg_code,
                                    engg_name = @engg_name,
                                    engg_id = @engg_id,
                                    tax_amount = @tax_amount,
                                    total = @total,
                                    remarks = @remarks,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                            WHEN NOT MATCHED THEN
                                INSERT (
                                    monthly_plan_id, wo_item_code, wo_item, wo_no, wo_line_id, wo_id,
                                    process_id, process_name, item_no, item_id, item_name, base_qty,
                                    wo_qty, plan_qty, sequence_no, warehouse_code, issue_warehouse,
                                    week1_qty, week2_qty, week3_qty, week4_qty, week5_qty, engg_code,
                                    engg_name, engg_id, tax_amount, total, remarks, created_by, created_at,
                                    updated_by, updated_at
                                )
                                VALUES (
                                    @monthly_plan_id, @wo_item_code, @wo_item, @wo_no, @wo_line_id, @wo_id,
                                    @process_id, @process_name, @item_no, @item_id, @item_name, @base_qty,
                                    @wo_qty, @plan_qty, @sequence_no, @warehouse_code, @issue_warehouse,
                                    @week1_qty, @week2_qty, @week3_qty, @week4_qty, @week5_qty, @engg_code,
                                    @engg_name, @engg_id, @tax_amount, @total, @remarks, @created_by, @created_at,
                                    @updated_by, @updated_at
                                );
                        `);

                } catch (itemError) {
                    console.error(`Error processing item ${item.item_no || item.wo_item_code}:`, {
                        error: itemError.message,
                        item: JSON.stringify(item, null, 2)
                    });
                    throw itemError;
                }
            }

            if (!useExternalTransaction) {
                await currentTransaction.commit();
                console.log("Transaction completed successfully");
            }
            
            return { success: true, message: 'Monthly Plan items inserted or updated successfully.' };

        } catch (error) {
            console.error("Transaction error:", error.message);
            if (!useExternalTransaction && currentTransaction) {
                try {
                    await currentTransaction.rollback();
                    console.log("Transaction rolled back");
                } catch (rollbackError) {
                    console.error("Rollback failed:", rollbackError.message);
                }
            }
            throw new Error(`Transaction failed: ${error.message}`);
        }
    }
}

module.exports = MonthlyPlanItem;