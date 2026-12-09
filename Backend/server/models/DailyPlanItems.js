const sql = require('mssql');
const getConnection = require('../server');

class DailyPlanItem {
    static tablename = 'daily_plan_items';


    static async create(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('daily_plan_id', sql.Int, data.daily_plan_id || null)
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
                .input('oper_code', sql.NVarChar(50), data.oper_code || null)
                .input('oper_name', sql.NVarChar(100), data.oper_name || null)
                .input('sequence', sql.NVarChar(50), data.sequence || null)
                .input('machine_code', sql.NVarChar(50), data.machine_code || null)
                .input('machine_name', sql.NVarChar(100), data.machine_name || null)
                .input('operator_code', sql.NVarChar(50), data.operator_code || null)
                .input('operator_name', sql.NVarChar(100), data.operator_name || null)
                .input('from_time', sql.Time, data.from_time || null)
                .input('to_time', sql.Time, data.to_time || null)
                .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                .input('created_by', sql.Int, data.created_by || null)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, data.updated_by || null)
                .input('updated_at', sql.DateTime, data.updated_at || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        daily_plan_id, wo_item_code, wo_item, wo_no, wo_line_id, wo_id,
                        process_id, process_name, item_no, item_id, item_name, base_qty,
                        wo_qty, plan_qty, oper_code, oper_name, sequence,
                        machine_code, machine_name, operator_code, operator_name,
                        from_time, to_time, remarks, created_by, created_at,
                        updated_by, updated_at
                    ) VALUES (
                        @daily_plan_id, @wo_item_code, @wo_item, @wo_no, @wo_line_id, @wo_id,
                        @process_id, @process_name, @item_no, @item_id, @item_name, @base_qty,
                        @wo_qty, @plan_qty, @oper_code, @oper_name, @sequence,
                        @machine_code, @machine_name, @operator_code, @operator_name,
                        @from_time, @to_time, @remarks, @created_by, @created_at,
                        @updated_by, @updated_at
                    )
                `);

            return result;
        } catch (error) {
            console.error('Error in create:', error);
            throw error;
        }
    }

    // Function to get all daily plan items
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
                LEFT JOIN daily_plan AS B ON A.daily_plan_id = B.id
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN operations AS D ON A.process_id = D.id
                WHERE B.status = 'Open'
            `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Daily Plan records: ${error.message}`);
        }
    }

    // Function to get daily plan item by ID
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

    // Function to get items by daily plan ID
    static async getByDailyPlanId(dailyPlanId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            request.input('dailyPlanId', sql.Int, dailyPlanId);

            const result = await request.query(`
                SELECT 
                    A.*,
                    B.wo_no AS work_order_no,
                    C.item_code,
                    C.name AS item_description,
                    D.description AS process_description,
                    E.first_name + ' ' + COALESCE(E.middle_name + ' ', '') + E.last_name AS operator_full_name
                FROM ${this.tablename} AS A
                LEFT JOIN work_orders AS B ON A.wo_id = B.id
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN operations AS D ON A.process_id = D.id
                LEFT JOIN employee AS E ON A.operator_code = E.emp_code
                WHERE A.daily_plan_id = @dailyPlanId
            `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Failed to retrieve records: ${error.message}`);
        }
    }

 
    static async insertOrUpdateMultiple(daily_plan_id, records, user_id, req, transaction = null) {
        let pool;
        let useExternalTransaction = false;
        
        if (transaction) {
            pool = transaction._pool;
            useExternalTransaction = true;
        } else {
            pool = await getConnection(req);
        }
        function toSqlTime(value) {
  if (!value) return null;

 
  if (value instanceof Date) return value;

  if (/^\d{2}:\d{2}$/.test(value)) {
    value += ":00";
  }

  const [hh, mm, ss] = value.split(":");
  const d = new Date();
  d.setHours(parseInt(hh, 10));
  d.setMinutes(parseInt(mm, 10));
  d.setSeconds(parseInt(ss || 0, 10));
  d.setMilliseconds(0);
  return d;
}
        
        const currentTransaction = useExternalTransaction ? transaction : new sql.Transaction(pool);
        
        try {
            if (!useExternalTransaction) {
                console.log("Starting transaction for daily_plan_id:", daily_plan_id);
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

                try {
                    await currentTransaction.request()
                        .input('id', sql.Int, id)
                        .input('daily_plan_id', sql.Int, daily_plan_id)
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
                        .input('oper_code', sql.NVarChar(50), String(item.oper_code || ''))

                        .input('oper_name', sql.NVarChar(100), item.oper_name || '')
                        .input('sequence', sql.NVarChar(50), item.sequence || '')
                        .input('machine_code', sql.NVarChar(50), item.machine_code || '')
                        .input('machine_name', sql.NVarChar(100), item.machine_name || '')
                        .input('operator_code', sql.NVarChar(50), item.operator_code || '')
                        .input('operator_name', sql.NVarChar(100), item.operator_name || '')
                        .input('from_time', sql.Time, toSqlTime( item.from_time) || null)
                        .input('to_time', sql.Time, toSqlTime(item.to_time )|| null)
                        .input('remarks', sql.NVarChar(sql.MAX), item.remarks || '')
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, item.created_at || currentDate)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, item.updated_at || currentDate)
                        .query(`
                            MERGE ${this.tablename} AS target
                            USING (SELECT 
                                @id as id, 
                                @daily_plan_id AS daily_plan_id, 
                                @wo_id AS wo_id,
                                @item_id AS item_id,
                                @process_id AS process_id
                            ) AS source
                            ON (target.id = source.id OR 
                               (target.daily_plan_id = source.daily_plan_id AND 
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
                                    oper_code = @oper_code,
                                    oper_name = @oper_name,
                                    sequence = @sequence,
                                    machine_code = @machine_code,
                                    machine_name = @machine_name,
                                    operator_code = @operator_code,
                                    operator_name = @operator_name,
                                    from_time = @from_time,
                                    to_time = @to_time,
                                    remarks = @remarks,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                            WHEN NOT MATCHED THEN
                                INSERT (
                                    daily_plan_id, wo_item_code, wo_item, wo_no, wo_line_id, wo_id,
                                    process_id, process_name, item_no, item_id, item_name, base_qty,
                                    wo_qty, plan_qty, oper_code, oper_name, sequence,
                                    machine_code, machine_name, operator_code, operator_name,
                                    from_time, to_time, remarks, created_by, created_at,
                                    updated_by, updated_at
                                )
                                VALUES (
                                    @daily_plan_id, @wo_item_code, @wo_item, @wo_no, @wo_line_id, @wo_id,
                                    @process_id, @process_name, @item_no, @item_id, @item_name, @base_qty,
                                    @wo_qty, @plan_qty, @oper_code, @oper_name, @sequence,
                                    @machine_code, @machine_name, @operator_code, @operator_name,
                                    @from_time, @to_time, @remarks, @created_by, @created_at,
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
            
            return { success: true, message: 'Daily Plan items inserted or updated successfully.' };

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

module.exports = DailyPlanItem;