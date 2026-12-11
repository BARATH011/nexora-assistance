const getConnection = require('../server'); // Assuming you have a utility for connecting to SQL Server
const sql = require('mssql');

class ComponentRoutingItems {
    static tablename = 'comp_routing_items';

    // Method to get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ComponentRoutingItems records: ${error.message}`);
        }
    }

    // Method to get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ComponentRoutingItems record: ${error.message}`);
        }
    }

    // Method to get record by routing_id
    static async getByRoutingId(routing_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('routing_id', sql.Int, routing_id)
                .query(`
          SELECT * FROM ${this.tablename} WHERE routing_id = @routing_id
        `);
            return result.recordset || [];
        } catch (error) {
            throw new Error(`Error fetching ComponentRoutingItems records by routing_id: ${error.message}`);
        }
    }

    // Insert or update a single record
    static async insertOrUpdate(data, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();
            const request = new sql.Request(transaction);

            // Check if the record exists
            const checkResult = await request
                .input('id', sql.Int, data.id)
                .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

            if (checkResult.recordset.length > 0) {
                // Update existing record
                await request
                    .input('id', sql.Int, data.id)
                    .input('routing_id', sql.Int, data.routing_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
            UPDATE ${this.tablename} 
            SET routing_id = @routing_id, item_id = @item_id, updated_by = @updated_by, updated_at = @updated_at 
            WHERE id = @id
          `);
            } else {
                // Insert new record
                await request
                    .input('routing_id', sql.Int, data.routing_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('created_by', sql.Int, user_id)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
            INSERT INTO ${this.tablename} (routing_id, item_id, created_by, created_at)
            VALUES (@routing_id, @item_id, @created_by, @created_at)
          `);
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating ComponentRoutingItems record: ${error.message}`);
        }
    }

    // Insert or update multiple records
    static async insertOrUpdateMultiple(routing_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            const request = new sql.Request(transaction);

            for (const item of records) {
                // Check if the item exists
                const requestCheck = new sql.Request(transaction);
                const checkResult = await requestCheck
                    .input('id', sql.Int, item.id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);
                const requestAction = new sql.Request(transaction);
                if (item.process_id != "" || item.process_id != 0) {
                    if (checkResult.recordset.length > 0) {
                        // Update existing item
                        await requestAction
                            .input('id', sql.Int, item.id)
                            .input('routing_id', sql.Int, routing_id)
                            .input('process_id', sql.Int, item.process_id)
                            .input('process_description', sql.NVarChar, item.process_description || null)
                            .input('sequence_no', sql.Int, item.sequence_no || null)
                            .input('work_place', sql.NVarChar, item.work_place || null)
                            .input('work_center', sql.NVarChar, item.work_center || null)
                            .input('inventory_type', sql.Bit, item.inventory_type || null)
                            .input('item_id', sql.Int, item.item_id || null)
                            .input('item_no', sql.NVarChar, item.item_no || null)
                            .input('item_name', sql.NVarChar, item.item_name || null)
                            .input('specification', sql.NVarChar, item.specification || null)
                            .input('drawing_no', sql.NVarChar, item.drawing_no || null)
                            .input('revision_no', sql.NVarChar, item.revision_no || null)
                            .input('inprocess_qc', sql.Bit, item.inprocess_qc || null)
                            .input('final_qc', sql.Bit, item.final_qc || null)
                            .input('serial_batch_creation', sql.Bit, item.serial_batch_creation || null)
                            .input('scrap_item_id', sql.Int, item.scrap_item_id || null)
                            .input('scrap_item_no', sql.NVarChar, item.scrap_item_no || null)
                            .input('scrap_item_name', sql.NVarChar, item.scrap_item_name || null)
                            .input('scrap_item_uom', sql.NVarChar, item.scrap_item_uom || null)
                            .input('scrap_qty', sql.Int, item.scrap_qty || null)
                            .input('setup_time', sql.NVarChar, item.setup_time || null)
                            .input('setup_time_measer', sql.NVarChar, item.setup_time_measer || null)
                            .input('cycle_time', sql.NVarChar, item.cycle_time || null)
                            .input('cycle_time_measer', sql.NVarChar, item.cycle_time_measer || null)
                            .input('lead_time', sql.NVarChar, item.lead_time || null)
                            .input('inspection_time', sql.NVarChar, item.inspection_time || null)
                            .input('inspection_time_measer', sql.NVarChar, item.inspection_time_measer || null)
                            .input('qty_per_hr', sql.Float, item.qty_per_hr || null)
                            .input('mc_expense_acct', sql.NVarChar, item.mc_expense_acct || null)
                            .input('tool_expense_acct', sql.NVarChar, item.tool_expense_acct || null)
                            .input('labour_expense_acct', sql.NVarChar, item.labour_expense_acct || null)
                            .input('conversion_cost', sql.Float, item.conversion_cost || null)
                            .input('subcontract_cost', sql.Float, item.subcontract_cost || null)
                            .input('consumable_cost', sql.Float, item.consumable_cost || null)
                            .input('labour_cost', sql.Float, item.labour_cost || null)
                            .input('tool_cost', sql.Float, item.tool_cost || null)
                            .input('unit_cost', sql.Float, item.unit_cost || null)
                            .input('remarks', sql.Text, item.remarks || null)
                            .input('material_cost', sql.Float, item.material_cost || null)
                            .input('vendor_id', sql.Int, item.vendor_id || null)
                            .input('vendor_code', sql.NVarChar, item.vendor_code || null)
                            .input('vendor_name', sql.NVarChar, item.vendor_name || null)
                            .input('updated_by', sql.Int, user_id)
                            .input('updated_at', sql.DateTime, new Date())
                            .query(`
                            UPDATE ${this.tablename}
                            SET routing_id = @routing_id,
                                process_id = @process_id,
                                process_description = @process_description,
                                sequence_no = @sequence_no,
                                work_place = @work_place,
                                work_center = @work_center,
                                inventory_type = @inventory_type,
                                item_id = @item_id,
                                item_no = @item_no,
                                item_name = @item_name,
                                specification = @specification,
                                drawing_no = @drawing_no,
                                revision_no = @revision_no,
                                inprocess_qc = @inprocess_qc,
                                final_qc = @final_qc,
                                serial_batch_creation = @serial_batch_creation,
                                scrap_item_id = @scrap_item_id,
                                scrap_item_no = @scrap_item_no,
                                scrap_item_name = @scrap_item_name,
                                scrap_item_uom = @scrap_item_uom,
                                scrap_qty = @scrap_qty,
                                setup_time = @setup_time,
                                setup_time_measer = @setup_time_measer,
                                cycle_time = @cycle_time,
                                cycle_time_measer = @cycle_time_measer,
                                lead_time = @lead_time,
                                inspection_time = @inspection_time,
                                inspection_time_measer = @inspection_time_measer,
                                qty_per_hr = @qty_per_hr,
                                mc_expense_acct = @mc_expense_acct,
                                tool_expense_acct = @tool_expense_acct,
                                labour_expense_acct = @labour_expense_acct,
                                conversion_cost = @conversion_cost,
                                subcontract_cost = @subcontract_cost,
                                consumable_cost = @consumable_cost,
                                labour_cost = @labour_cost,
                                tool_cost = @tool_cost,
                                unit_cost = @unit_cost,
                                remarks = @remarks,
                                material_cost = @material_cost,
                                vendor_id = @vendor_id,
                                vendor_code = @vendor_code,
                                vendor_name = @vendor_name,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        `);
                    } else {
                        // Insert new item
                        await requestAction
                            .input('routing_id', sql.Int, routing_id)
                            .input('process_id', sql.Int, item.process_id)
                            .input('process_description', sql.NVarChar, item.process_description || null)
                            .input('sequence_no', sql.Int, item.sequence_no || null)
                            .input('work_place', sql.NVarChar, item.work_place.toString() || null)
                            .input('work_center', sql.NVarChar, item.work_center.toString() || null)
                            .input('inventory_type', sql.Bit, item.inventory_type || null)
                            .input('item_id', sql.Int, item.item_id || null)
                            .input('item_no', sql.NVarChar, item.item_no || null)
                            .input('item_name', sql.NVarChar, item.item_name || null)
                            .input('specification', sql.NVarChar, item.specification || null)
                            .input('drawing_no', sql.NVarChar, item.drawing_no || null)
                            .input('revision_no', sql.NVarChar, item.revision_no || null)
                            .input('inprocess_qc', sql.Bit, item.inprocess_qc || null)
                            .input('final_qc', sql.Bit, item.final_qc || null)
                            .input('serial_batch_creation', sql.Bit, item.serial_batch_creation || null)
                            .input('scrap_item_id', sql.Int, item.scrap_item_id || null)
                            .input('scrap_item_no', sql.NVarChar, item.scrap_item_no || null)
                            .input('scrap_item_name', sql.NVarChar, item.scrap_item_name || null)
                            .input('scrap_item_uom', sql.NVarChar, item.scrap_item_uom || null)
                            .input('scrap_qty', sql.Int, item.scrap_qty || null)
                            .input('setup_time', sql.NVarChar, item.setup_time || null)
                            .input('setup_time_measer', sql.NVarChar, item.setup_time_measer || null)
                            .input('cycle_time', sql.NVarChar, item.cycle_time || null)
                            .input('cycle_time_measer', sql.NVarChar, item.cycle_time_measer || null)
                            .input('lead_time', sql.NVarChar, item.lead_time || null)
                            .input('inspection_time', sql.NVarChar, item.inspection_time || null)
                            .input('inspection_time_measer', sql.NVarChar, item.inspection_time_measer || null)
                            .input('qty_per_hr', sql.Float, item.qty_per_hr || null)
                            .input('mc_expense_acct', sql.NVarChar, item.mc_expense_acct || null)
                            .input('tool_expense_acct', sql.NVarChar, item.tool_expense_acct || null)
                            .input('labour_expense_acct', sql.NVarChar, item.labour_expense_acct || null)
                            .input('conversion_cost', sql.Float, item.conversion_cost || null)
                            .input('subcontract_cost', sql.Float, item.subcontract_cost || null)
                            .input('consumable_cost', sql.Float, item.consumable_cost || null)
                            .input('labour_cost', sql.Float, item.labour_cost || null)
                            .input('tool_cost', sql.Float, item.tool_cost || null)
                            .input('unit_cost', sql.Float, item.unit_cost || null)
                            .input('remarks', sql.Text, item.remarks || null)
                            .input('material_cost', sql.Float, item.material_cost || null)
                            .input('vendor_id', sql.Int, item.vendor_id || null)
                            .input('vendor_code', sql.NVarChar, item.vendor_code || null)
                            .input('vendor_name', sql.NVarChar, item.vendor_name || null)
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date())
                            .query(`
                            INSERT INTO ${this.tablename}
                            (routing_id, process_id, process_description, sequence_no, work_place, work_center, inventory_type, 
                            item_id, item_no, item_name, specification, drawing_no, revision_no, inprocess_qc, final_qc, 
                            serial_batch_creation, scrap_item_id, scrap_item_no, scrap_item_name, scrap_item_uom, scrap_qty, 
                            setup_time, setup_time_measer, cycle_time, cycle_time_measer, lead_time, inspection_time, 
                            inspection_time_measer, qty_per_hr, mc_expense_acct, tool_expense_acct, labour_expense_acct, conversion_cost, 
                            subcontract_cost, consumable_cost, labour_cost, tool_cost, unit_cost, remarks, material_cost, 
                            vendor_id, vendor_code, vendor_name, created_by, created_at) 
                            VALUES 
                            (@routing_id, @process_id, @process_description, @sequence_no, @work_place, @work_center, @inventory_type, 
                            @item_id, @item_no, @item_name, @specification, @drawing_no, @revision_no, @inprocess_qc, @final_qc, 
                            @serial_batch_creation, @scrap_item_id, @scrap_item_no, @scrap_item_name, @scrap_item_uom, @scrap_qty, 
                            @setup_time, @setup_time_measer, @cycle_time, @cycle_time_measer, @lead_time, @inspection_time, 
                            @inspection_time_measer, @qty_per_hr, @mc_expense_acct, @tool_expense_acct, @labour_expense_acct, @conversion_cost, 
                            @subcontract_cost, @consumable_cost, @labour_cost, @tool_cost, @unit_cost, @remarks, @material_cost, 
                            @vendor_id, @vendor_code, @vendor_name, @created_by, @created_at)
                        `);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple ComponentRoutingItems records: ${error.message}`);
        }
    }

    // Delete record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting ComponentRoutingItems record: ${error.message}`);
        }
    }
}

module.exports = ComponentRoutingItems;
