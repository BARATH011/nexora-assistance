const getConnection = require('../server');
const sql = require('mssql');

class WorkInProgressOperation {
    static tableName = 'work_inprogress_operation';

    // Fetch all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all records: ${error.message}`);
        }
    }

    // Fetch a record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching record by ID: ${error.message}`);
        }
    }


    // Insert or Update multiple records
    static async insertOrUpdateMultiple(Inprogress_id, records, created_by, req, request = null) {
        let transaction;
        try {
            const poolOrRequest = request || await getConnection(req);
            const pool = request ? request.parent : poolOrRequest;

            transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const data of records) {
                const checkResult = await new sql.Request(transaction)
                    .input('id', sql.Int, data.id)
                    .query(`SELECT id FROM ${this.tableName} WHERE id = @id`);

                const requestAction = new sql.Request(transaction);
                if (data.item_id !== "") {
                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        await requestAction

                            .input('id', sql.Int, checkResult.recordset[0].id)
                            .input('Inprogress_id', sql.Int, Inprogress_id)

                            .input('process_id', sql.Int, data.process_id || null)
                            .input('process_description', sql.VarChar(50), data.process_description || null)
                            .input('work_center', sql.VarChar(50), data.work_center || null)
                            .input('sequence_no', sql.Int, data.sequence_no || 0) // ✅ Required

                            .input('item_no', sql.VarChar(50), data.item_no || null)
                            .input('item_name', sql.VarChar(50), data.item_name || null)
                            .input('wo_id', sql.Int, data.wo_id || null)
                            .input('wo_line_id', sql.Int, data.wo_line_id || null)
                            .input('setup_time', sql.Decimal(18, 2), data.setup_time || 0)
                            .input('barcode', sql.VarChar(50), data.barcode || null)
                            .input('drawing_no', sql.VarChar(50), data.drawing_no || null)
                            .input('revision_no', sql.VarChar(50), data.revision_no || null)
                            .input('setup_time_measer', sql.VarChar(50), data.setup_time_measer || null)
                            .input('new_sequence_no', sql.Int, data.new_sequence_no || null)
                            .input('sup_process_id', sql.Int, data.sup_process_id || null)
                            .input('sup_process_name', sql.VarChar(50), data.sup_process_name || null)
                            .input('sup_seq', sql.Int, data.sup_seq || null)
                            .input('cycle_time', sql.VarChar(50), data.cycle_time || null)
                            .input('new_sup_seq', sql.Int, data.new_sup_seq || null)
                            .input('parallel_process', sql.VarChar(50), data.parallel_process || null)
                            .input('process_less_percent', sql.VarChar(50), data.process_less_percent || null)
                            .input('bom_details', sql.VarChar(50), data.bom_details || null)
                            .input('cycle_time_measr', sql.VarChar(50), data.cycle_time_measr || null)
                            .input('by_product_details', sql.VarChar(50), data.by_product_details || null)
                            .input('component_details', sql.VarChar(50), data.component_details || null)
                            .input('serial_batch_details', sql.VarChar(50), data.serial_batch_details || null)
                            .input('size_color_details', sql.VarChar(50), data.size_color_details || null)
                            .input('size_color_component_details', sql.VarChar(50), data.size_color_component_details || null)
                            .input('start_date', sql.Date, data.start_date || null)
                            .input('end_date', sql.Date, data.end_date || null)
                            .input('transfer_planned_rate', sql.VarChar(50), data.transfer_planned_rate || null)
                            .input('wo_qty', sql.Int, data.wo_qty || null)
                            .input('produce_qty', sql.Int, data.produce_qty || null)
                            .input('accept_qty', sql.Int, data.accept_qty || null)
                            .input('reject_qty', sql.Int, data.reject_qty || null)
                            .input('rework_qty', sql.Int, data.rework_qty || null)
                            .input('scrap_item', sql.VarChar(50), data.scrap_item || null)
                            .input('scrap_uom', sql.VarChar(50), data.scrap_uom || null)
                            .input('created_by', sql.Int, created_by)
                            .input('created_at', sql.DateTime, new Date())


                            .query(`
                                    UPDATE ${this.tableName}
                                    SET
                                        Inprogress_id = @Inprogress_id,
                                        process_id = @process_id,
                                        process_description = @process_description,
                                        work_center = @work_center,
                                        sequence_no_ = @sequence_no,
                                        item_no = @item_no,
                                        item_name = @item_name,
                                        wo_id = @wo_id,
                                        wo_line_id = @wo_line_id,
                                        setup_time = @setup_time,
                                        barcode = @barcode,
                                        drawing_no = @drawing_no,
                                        revision_no = @revision_no,
                                        setup_time_measer = @setup_time_measer,
                                        new_sequence_no = @new_sequence_no,
                                        sup_process_id = @sup_process_id,
                                        sup_process_name = @sup_process_name,
                                        sup_seq = @sup_seq,
                                        cycle_time = @cycle_time,
                                        new_sup_seq = @new_sup_seq,
                                        parallel_process = @parallel_process,
                                        process_less_percent = @process_less_percent,
                                        bom_details = @bom_details,
                                        cycle_time_measr = @cycle_time_measr,
                                        by_product_details = @by_product_details,
                                        component_details = @component_details,
                                        serial_batch_details = @serial_batch_details,
                                        size_color_details = @size_color_details,
                                        size_color_component_details = @size_color_component_details,
                                        start_date = @start_date,
                                        end_date = @end_date,
                                        transfer_planned_rate = @transfer_planned_rate,
                                        wo_qty = @wo_qty,
                                        produce_qty = @produce_qty,
                                        accept_qty = @accept_qty,
                                        reject_qty = @reject_qty,
                                        rework_qty = @rework_qty,
                                        scrap_item = @scrap_item,
                                        scrap_uom = @scrap_uom,
                                        updated_by = @created_by,
                                        updated_at = GETDATE()
                                    WHERE id = @id;

                                                `);

                        await transaction.request()
                            .input('produce_qty', sql.Float, parseFloat(data.produce_qty) || 0)
                            .input('accept_qty', sql.Float, parseInt(data.accept_qty))
                            .input('reject_qty', sql.Float, parseInt(data.reject_qty))
                            .input('rework_qty', sql.Float, parseInt(data.rework_qty))
                            .input('id', sql.Int, parseInt(data.wo_line_id))
                            .query(`
                                       UPDATE work_orders_routings
                                       SET 
                                       produce_qty = isnull(produce_qty,0) + ${data.produce_qty},
                                       accept_qty = isnull(accept_qty,0) + ${data.accept_qty},
                                       reject_qty = isnull(reject_qty,0) + ${data.reject_qty},
                                       rework_qty = isnull(rework_qty,0) + ${data.rework_qty},
                                       WHERE id =${data.wo_line_id};
               `);




                    } else {
                        // Insert new record
                        await requestAction

                            .input('Inprogress_id', sql.Int, Inprogress_id)

                            .input('process_id', sql.Int, data.process_id || null)
                            .input('process_description', sql.VarChar(50), data.process_description || null)
                            .input('work_center', sql.VarChar(50), data.work_center || null)
                            .input('sequence_no', sql.Int, data.sequence_no || 0) // ✅ Required

                            .input('item_no', sql.VarChar(50), data.item_no || null)
                            .input('item_name', sql.VarChar(50), data.item_name || null)
                            .input('wo_id', sql.Int, data.wo_id || null)
                            .input('wo_line_id', sql.Int, data.wo_line_id || null)
                            .input('setup_time', sql.Decimal(18, 2), data.setup_time || 0)

                            .input('barcode', sql.VarChar(50), data.barcode || null)
                            .input('drawing_no', sql.VarChar(50), data.drawing_no || null)
                            .input('revision_no', sql.VarChar(50), data.revision_no || null)
                            .input('setup_time_measer', sql.VarChar(50), data.setup_time_measer || null)
                            .input('new_sequence_no', sql.Int, data.new_sequence_no || null)
                            .input('sup_process_id', sql.Int, data.sup_process_id || null)
                            .input('sup_process_name', sql.VarChar(50), data.sup_process_name || null)
                            .input('sup_seq', sql.Int, data.sup_seq || null)
                            .input('cycle_time', sql.VarChar(50), data.cycle_time || null)
                            .input('new_sup_seq', sql.Int, data.new_sup_seq || null)
                            .input('parallel_process', sql.VarChar(50), data.parallel_process || null)
                            .input('process_less_percent', sql.VarChar(50), data.process_less_percent || null)
                            .input('bom_details', sql.VarChar(50), data.bom_details || null)
                            .input('cycle_time_measr', sql.VarChar(50), data.cycle_time_measr || null)
                            .input('by_product_details', sql.VarChar(50), data.by_product_details || null)
                            .input('component_details', sql.VarChar(50), data.component_details || null)
                            .input('serial_batch_details', sql.VarChar(50), data.serial_batch_details || null)
                            .input('size_color_details', sql.VarChar(50), data.size_color_details || null)
                            .input('size_color_component_details', sql.VarChar(50), data.size_color_component_details || null)
                            .input('start_date', sql.Date, data.start_date || null)
                            .input('end_date', sql.Date, data.end_date || null)
                            .input('transfer_planned_rate', sql.VarChar(50), data.transfer_planned_rate || null)
                            .input('wo_qty', sql.Int, data.wo_qty || null)
                            .input('produce_qty', sql.Int, data.produce_qty || null)
                            .input('accept_qty', sql.Int, data.accept_qty || null)
                            .input('reject_qty', sql.Int, data.reject_qty || null)
                            .input('rework_qty', sql.Int, data.rework_qty || null)
                            .input('scrap_item', sql.VarChar(50), data.scrap_item || null)
                            .input('scrap_uom', sql.VarChar(50), data.scrap_uom || null)
                            .input('created_at', sql.DateTime, new Date())
                            .input('created_by', sql.Int, created_by)



                            .query(`
                            INSERT INTO ${this.tableName} (
                                Inprogress_id,
                                process_id,
                                process_description,
                                work_center,
                                sequence_no_,
                                item_no,
                                item_name,
                                wo_id,
                                wo_line_id,
                                setup_time_,
                                barcode,
                                drawing_no,
                                revision_no,
                                setup_time_measer,
                                new_sequence_no,
                                sup_process_id,
                                sup_process_name,
                                sup_seq,
                                cycle_time,
                                new_sup_seq,
                                parallel_process,
                                process_less_percent,
                                bom_details,
                                cycle_time_measr,
                                by_product_details,
                                component_details,
                                serial_batch_details,
                                size_color_details,
                                size_color_component_details,
                                start_date,
                                end_date,
                                transfer_planned_rate,
                                wo_qty,
                                produce_qty,
                                accept_qty,
                                reject_qty,
                                rework_qty,
                                scrap_item,
                                scrap_uom,
                                created_at,
                                created_by
                            )
                            VALUES (
                                @Inprogress_id,
                                @process_id,
                                @process_description,
                                @work_center,
                                @sequence_no,
                                @item_no,
                                @item_name,
                                @wo_id,
                                @wo_line_id,
                                @setup_time,
                                @barcode,
                                @drawing_no,
                                @revision_no,
                                @setup_time_measer,
                                @new_sequence_no,
                                @sup_process_id,
                                @sup_process_name,
                                @sup_seq,
                                @cycle_time,
                                @new_sup_seq,
                                @parallel_process,
                                @process_less_percent,
                                @bom_details,
                                @cycle_time_measr,
                                @by_product_details,
                                @component_details,
                                @serial_batch_details,
                                @size_color_details,
                                @size_color_component_details,
                                @start_date,
                                @end_date,
                                @transfer_planned_rate,
                                @wo_qty,
                                @produce_qty,
                                @accept_qty,
                                @reject_qty,
                                @rework_qty,
                                @scrap_item,
                                @scrap_uom,
                                @created_at,
                                @created_by
                            );
                         `);

                        await transaction.request()
                            .input('produce_qty', sql.Float, parseFloat(data.produce_qty) || 0)
                            .input('accept_qty', sql.Float, parseInt(data.accept_qty) || 0)
                            .input('reject_qty', sql.Float, parseInt(data.reject_qty) || 0)
                            .input('rework_qty', sql.Float, parseInt(data.rework_qty) || 0)
                            .input('id', sql.Int, parseInt(data.wo_line_id))
                            .query(`
                             UPDATE work_orders_routings
                             SET 
                             produce_qty = isnull(produce_qty,0) + ${data.produce_qty},
                             accept_qty = isnull(accept_qty,0) + ${data.accept_qty},
                             reject_qty = isnull(reject_qty,0) + ${data.reject_qty},
                             rework_qty = isnull(rework_qty,0) + ${data.rework_qty}
                             WHERE id =${data.wo_line_id};
            `);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            if (transaction) {
                await transaction.rollback();
            }
            throw new Error(`Error inserting or updating multiple WorkInprogressOperation records: ${error.message}`);
        }
    }

    // Fetch records by WIP ID
    static async getByWipId(Inprogress_id, req) {
        try {
            // const query = `
            //     SELECT A.* 
            //     FROM ${this.tableName} AS A
            //     LEFT JOIN comp_routing_items AS B ON A.process_id = B.process_id 
            //     WHERE A.Inprogress_id = @Inprogress_id`;

            const query = `SELECT A.*
                    FROM ${this.tableName} AS A
                    
                    WHERE A.Inprogress_id = @Inprogress_id`;



            // Log the query and parameter
            console.log('Executing SQL Query:');
            console.log(query.trim());
            console.log('With Parameters:');
            console.log({ Inprogress_id });

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('Inprogress_id', sql.Int, Inprogress_id)
                .query(query);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records by WIP ID: ${error.message}`);
        }
    }


    // Delete a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error deleting record: ${error.message}`);
        }
    }
}

module.exports = WorkInProgressOperation;
