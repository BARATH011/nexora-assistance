// models/State.js
const getConnection = require('../server');
const sql = require('mssql');

class SpareItems {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM spare_items');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare items: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM spare_items WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching spare item by ID: ${error.message}`);
        }
    }

    static async getByServicecalllineId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_lineid', sql.Int, id)
                .query('SELECT * FROM spare_items WHERE service_call_lineid = @service_call_lineid');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching spare item by ID: ${error.message}`);
        }
    }

    static async getByParentId(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        const result = await request
                .input('service_call', sql.Int, id)
                // Aliased distinctly from spare_items' own `uom` column: SELECT *
                // plus `as uom` would collide and mssql merges same-named
                // columns into an array per row (e.g. item.uom === [null, 1]).
                .query('SELECT *,(select uom_group_id from items where id=item_id) as uom_group_id FROM spare_items WHERE service_call = @service_call');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare item by ID: ${error.message}`);
        }
    }

    static async getByLineParentId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_lineid', sql.Int, id)
                .query('SELECT * FROM spare_items WHERE service_call_lineid = @service_call_lineid');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare item by ID: ${error.message}`);
        }
    }

    // static async getByCountryId(country_id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('country_id', sql.Int, country_id)
    //             .query('SELECT * FROM states WHERE country_id = @country_id');
    //             //console.log('SELECT * FROM states WHERE country_id = ',country_id)
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching state by ID: ${error.message}`);
    //     }
    // }
    static async insertMultiple_update(items, userId, req, transaction) {
        try {
            console.log('Inserting spare items:', {
                itemsCount: items?.length || 0,
                items
            });

            if (!items || items.length === 0) {
                console.log('No spare items to insert');
                return [];
            }

            const pool = await getConnection(req);
            const results = [];   // was: insertedIds

            for (let index = 0; index < items.length; index++) {
                const data = items[index];

                console.log(`Processing spare item ${index + 1}:`, {
                    id: data.id,
                    item_no: data.item_no,
                    item_id: data.item_id,
                    qty: data.qty,
                    cost: data.cost,
                    warehouse_id: data.warehouse_id,
                    status: data.status
                });

                try {
                    let existingId = null;
                    let oldStatus = null;   // NEW — captured before the UPDATE overwrites status

                    // Prefer the row's own primary key if it already exists
                    if (data.id) {
                        let checkRequest = transaction ? new sql.Request(transaction) : pool.request();
                        const checkResult = await checkRequest
                            .input(`check_id_${index}`, sql.Int, data.id)
                            .query(`
                            SELECT id, status FROM spare_items
                            WHERE id = @check_id_${index}
                            AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);

                        if (checkResult.recordset.length > 0) {
                            existingId = checkResult.recordset[0].id;
                            oldStatus = checkResult.recordset[0].status;   // NEW
                        }
                    }

                    let operationRequest = transaction ? new sql.Request(transaction) : pool.request();
                    let finalId = existingId;

                    if (existingId) {
                        // Update existing record
                        console.log(`Updating existing spare item with ID: ${existingId}`);

                        await operationRequest
                            .input(`id_${index}`, sql.Int, existingId)
                            .input(`service_call_lineid_${index}`, sql.Int, data.service_call_lineid)
                            .input(`service_call_${index}`, sql.Int, data.service_call)
                            .input(`item_id_${index}`, sql.Int, data.item_id)
                            .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
                            .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
                            .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
                            .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
                            .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
                            .input(`updated_by_${index}`, sql.Int, userId)
                            .input(`updated_at_${index}`, sql.DateTime, new Date())
                            .input(`status_${index}`, sql.NVarChar, data.status || null)
                            .input(`type_${index}`, sql.Int, data.type || null)
                           .input(`warranty_type_${index}`, sql.Int, data.warranty_type != null ? Number(data.warranty_type) : null)
                            .input(`warranty_type_name_${index}`, sql.NVarChar, data.warranty_type_name || null)
                            .query(`
                            UPDATE spare_items SET
                                service_call_lineid = @service_call_lineid_${index},
                                service_call = @service_call_${index},
                                item_id = @item_id_${index},
                                item_no = @item_no_${index},
                                item_name = @item_name_${index},
                                warehouse_id = @warehouse_id_${index},
                                qty = @qty_${index},
                                cost = @cost_${index},
                                updated_by = @updated_by_${index},
                                updated_at = @updated_at_${index},
                                status = @status_${index},
                                type=@type_${index},
                                warranty_type=@warranty_type_${index},
                                warranty_type_name=@warranty_type_name_${index}
                            WHERE id = @id_${index}
                        `);
                    } else {
                        // Insert new record
                        console.log(`Inserting new spare item ${index + 1} for equipment ${data.service_call_lineid}`);

                        const result = await operationRequest
                            .input(`service_call_lineid_${index}`, sql.Int, data.service_call_lineid)
                            .input(`service_call_${index}`, sql.Int, data.service_call)
                            .input(`item_id_${index}`, sql.Int, data.item_id)
                            .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
                            .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
                            .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
                            .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
                            .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
                            .input(`created_by_${index}`, sql.Int, userId)
                            .input(`created_at_${index}`, sql.DateTime, new Date())
                            .input(`status_${index}`, sql.NVarChar, data.status || null)
                            .input(`type_${index}`, sql.Int, data.type || null)
                            .input(`warranty_type_${index}`, sql.Int, data.warranty_type != null ? Number(data.warranty_type) : null)
                            .input(`warranty_type_name_${index}`, sql.NVarChar, data.warranty_type_name || null)
                            .query(`
                            INSERT INTO spare_items
                            (service_call_lineid, service_call, item_id, item_no, item_name,
                             warehouse_id, qty, cost, created_by, created_at, status,type,warranty_type,
                             warranty_type_name)
                            VALUES
                            (@service_call_lineid_${index}, @service_call_${index}, @item_id_${index},
                             @item_no_${index}, @item_name_${index}, @warehouse_id_${index},
                             @qty_${index}, @cost_${index},
                             @created_by_${index}, @created_at_${index}, @status_${index},
                             @type_${index},@warranty_type_${index},@warranty_type_name_${index});
                            SELECT SCOPE_IDENTITY() AS id;
                        `);

                        if (result.recordset && result.recordset.length > 0) {
                            finalId = result.recordset[0].id;
                            console.log(`Inserted spare item with ID: ${finalId}`);
                        } else {
                            console.warn(`No ID returned for spare item ${index + 1}`);
                            const lastIdResult = await operationRequest
                                .query('SELECT SCOPE_IDENTITY() AS id');
                            if (lastIdResult.recordset && lastIdResult.recordset.length > 0) {
                                finalId = lastIdResult.recordset[0].id;
                                console.log(`Retrieved spare item ID: ${finalId}`);
                            }
                        }
                    }

                    // NEW — push a full transition object instead of a bare id
                    results.push({
                        id: finalId,
                        item_id: data.item_id,
                        item_no: data.item_no,
                        warehouse_id: data.warehouse_id,
                        qty: data.qty,
                        cost: data.cost,
                        unit_cost: data.unit_cost || data.cost,
                        old_status: oldStatus,
                        status: data.status || null
                    });
                } catch (itemError) {
                    console.error(`Error processing spare item ${index + 1}:`, itemError);
                    throw itemError;
                }
            }

            console.log(`Successfully processed ${results.length} spare items`);
            return results;   // was: insertedIds
        } catch (error) {
            console.error('Error inserting multiple spare items:', error);
            throw new Error(`Error inserting multiple spare items: ${error.message}`);
        }
    }

    //     static async insertMultiple_update(items, userId, req, transaction) {
    //     try {
    //         console.log('Inserting spare items:', {
    //             itemsCount: items?.length || 0,
    //             items
    //         });

    //         if (!items || items.length === 0) {
    //             console.log('No spare items to insert');
    //             return true;
    //         }

    //         const pool = await getConnection(req);
    //         const insertedIds = [];

    //         for (let index = 0; index < items.length; index++) {
    //             const data = items[index];

    //             console.log(`Processing spare item ${index + 1}:`, {
    //                 id: data.id,
    //                 item_no: data.item_no,
    //                 item_id: data.item_id,
    //                 qty: data.qty,
    //                 cost: data.cost,
    //                 warehouse_id: data.warehouse_id,
    //                 status: data.status
    //             });

    //             try {
    //                 let existingId = null;

    //                 // Prefer the row's own primary key if it already exists
    //                 if (data.id) {
    //                     let checkRequest = transaction ? new sql.Request(transaction) : pool.request();
    //                     const checkResult = await checkRequest
    //                         .input(`check_id_${index}`, sql.Int, data.id)
    //                         .query(`
    //                             SELECT id FROM spare_items
    //                             WHERE id = @check_id_${index}
    //                             AND (is_deleted = 0 OR is_deleted IS NULL)
    //                         `);

    //                     if (checkResult.recordset.length > 0) {
    //                         existingId = checkResult.recordset[0].id;
    //                     }
    //                 }

    //                 let operationRequest = transaction ? new sql.Request(transaction) : pool.request();

    //                 if (existingId) {
    //                     // Update existing record
    //                     console.log(`Updating existing spare item with ID: ${existingId}`);

    //                     await operationRequest
    //                         .input(`id_${index}`, sql.Int, existingId)
    //                         .input(`service_call_lineid_${index}`, sql.Int, data.service_call_lineid)
    //                         .input(`service_call_${index}`, sql.Int, data.service_call)
    //                         .input(`item_id_${index}`, sql.Int, data.item_id)
    //                         .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
    //                         .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
    //                         .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
    //                         .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
    //                         .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
    //                         .input(`updated_by_${index}`, sql.Int, userId)
    //                         .input(`updated_at_${index}`, sql.DateTime, new Date())
    //                         .input(`status_${index}`, sql.NVarChar, data.status || null)
    //                         .query(`
    //                             UPDATE spare_items SET
    //                                 service_call_lineid = @service_call_lineid_${index},
    //                                 service_call = @service_call_${index},
    //                                 item_id = @item_id_${index},
    //                                 item_no = @item_no_${index},
    //                                 item_name = @item_name_${index},
    //                                 warehouse_id = @warehouse_id_${index},
    //                                 qty = @qty_${index},
    //                                 cost = @cost_${index},
    //                                 updated_by = @updated_by_${index},
    //                                 updated_at = @updated_at_${index},
    //                                 status = @status_${index}
    //                             WHERE id = @id_${index}
    //                         `);
    //                     insertedIds.push(existingId);
    //                 } else {
    //                     // Insert new record
    //                     console.log(`Inserting new spare item ${index + 1} for equipment ${data.service_call_lineid}`);

    //                     const result = await operationRequest
    //                         .input(`service_call_lineid_${index}`, sql.Int, data.service_call_lineid)
    //                         .input(`service_call_${index}`, sql.Int, data.service_call)
    //                         .input(`item_id_${index}`, sql.Int, data.item_id)
    //                         .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
    //                         .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
    //                         .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
    //                         .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
    //                         .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
    //                         .input(`created_by_${index}`, sql.Int, userId)
    //                         .input(`created_at_${index}`, sql.DateTime, new Date())
    //                         .input(`status_${index}`, sql.NVarChar, data.status || null)
    //                         .query(`
    //                             INSERT INTO spare_items
    //                             (service_call_lineid, service_call, item_id, item_no, item_name,
    //                              warehouse_id, qty, cost, created_by, created_at, status)
    //                             VALUES
    //                             (@service_call_lineid_${index}, @service_call_${index}, @item_id_${index},
    //                              @item_no_${index}, @item_name_${index}, @warehouse_id_${index},
    //                              @qty_${index}, @cost_${index},
    //                              @created_by_${index}, @created_at_${index}, @status_${index});
    //                             SELECT SCOPE_IDENTITY() AS id;
    //                         `);

    //                     if (result.recordset && result.recordset.length > 0) {
    //                         const newId = result.recordset[0].id;
    //                         console.log(`Inserted spare item with ID: ${newId}`);
    //                         insertedIds.push(newId);
    //                     } else {
    //                         console.warn(`No ID returned for spare item ${index + 1}`);
    //                         const lastIdResult = await operationRequest
    //                             .query('SELECT SCOPE_IDENTITY() AS id');
    //                         if (lastIdResult.recordset && lastIdResult.recordset.length > 0) {
    //                             const newId = lastIdResult.recordset[0].id;
    //                             console.log(`Retrieved spare item ID: ${newId}`);
    //                             insertedIds.push(newId);
    //                         }
    //                     }
    //                 }
    //             } catch (itemError) {
    //                 console.error(`Error processing spare item ${index + 1}:`, itemError);
    //                 throw itemError;
    //             }
    //         }

    //         console.log(`Successfully processed ${insertedIds.length} spare items`);
    //         return insertedIds;
    //     } catch (error) {
    //         console.error('Error inserting multiple spare items:', error);
    //         throw new Error(`Error inserting multiple spare items: ${error.message}`);
    //     }
    // }
    static async insertMultiple(service_call_lineid, service_call, items, userId, req, transaction) {
        try {
            console.log('Inserting spare items:', {
                service_call_lineid,
                service_call,
                itemsCount: items?.length || 0,
                items
            });

            if (!items || items.length === 0) {
                console.log('No spare items to insert');
                return true;
            }

            // Filter out empty items
            const validItems = items.filter(item =>
                item.item_no && item.item_no !== '' && item.item_id
            );

            console.log(`Valid spare items: ${validItems.length} out of ${items.length}`);

            if (validItems.length === 0) {
                console.log('No valid spare items to insert');
                return true;
            }

            const pool = await getConnection(req);
            const insertedIds = [];

            for (let index = 0; index < validItems.length; index++) {
                const data = validItems[index];

                console.log(`Processing spare item ${index + 1}:`, {
                    item_no: data.item_no,
                    item_id: data.item_id,
                    qty: data.qty,
                    cost: data.cost,
                    warehouse_id: data.warehouse_id
                });

                try {
                    // Create a fresh request for each operation
                    let checkRequest = transaction ? new sql.Request(transaction) : pool.request();

                    // Check if record exists - using unique parameter names
                    const checkResult = await checkRequest
                        .input(`check_service_call_lineid_${index}`, sql.Int, service_call_lineid)
                        .input(`check_item_id_${index}`, sql.Int, data.item_id)
                        .query(`
                        SELECT id FROM spare_items 
                        WHERE service_call_lineid = @check_service_call_lineid_${index}
                        AND item_id = @check_item_id_${index}
                        AND (is_deleted = 0 OR is_deleted IS NULL)
                    `);

                    // Create a fresh request for insert/update
                    let operationRequest = transaction ? new sql.Request(transaction) : pool.request();

                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        const existingId = checkResult.recordset[0].id;
                        console.log(`Updating existing spare item with ID: ${existingId}`);

                        await operationRequest
                            .input(`id_${index}`, sql.Int, existingId)
                            .input(`service_call_lineid_${index}`, sql.Int, service_call_lineid)
                            .input(`service_call_${index}`, sql.Int, service_call)
                            .input(`item_id_${index}`, sql.Int, data.item_id)
                            .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
                            .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
                            .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
                            .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
                            .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
                            .input(`updated_by_${index}`, sql.Int, userId)
                            .input(`updated_at_${index}`, sql.DateTime, new Date())
                            .input(`status_${index}`, sql.NVarChar, data.status || null)
                            .input(`type_${index}`, sql.Int, data.type || null)
                            .input(`warranty_type_${index}`, sql.Int, data.warranty_type != null ? Number(data.warranty_type) : null)
                            .input(`warranty_type_name_${index}`, sql.NVarChar, data.warranty_type_name || null)
                            .query(`
                            UPDATE spare_items SET
                                service_call_lineid = @service_call_lineid_${index},
                                service_call = @service_call_${index},
                                item_id = @item_id_${index},
                                item_no = @item_no_${index},
                                item_name = @item_name_${index},
                                warehouse_id = @warehouse_id_${index},
                                qty = @qty_${index},
                                cost = @cost_${index},
                                updated_by = @updated_by_${index},
                                updated_at = @updated_at_${index},
                                status = @status_${index},
                                 [type]=@type_${index},
                                warranty_type=@warranty_type_${index},
                                warranty_type_name=@warranty_type_name_${index}
                            WHERE id = @id_${index}
                        `);
                        insertedIds.push(existingId);
                    } else {
                        // Insert new record
                        console.log(`Inserting new spare item ${index + 1} for equipment ${service_call_lineid}`);

                        const result = await operationRequest
                            .input(`service_call_lineid_${index}`, sql.Int, service_call_lineid)
                            .input(`service_call_${index}`, sql.Int, service_call)
                            .input(`item_id_${index}`, sql.Int, data.item_id)
                            .input(`item_no_${index}`, sql.NVarChar, data.item_no || '')
                            .input(`item_name_${index}`, sql.NVarChar, data.item_name || '')
                            .input(`warehouse_id_${index}`, sql.Int, data.warehouse_id || null)
                            .input(`qty_${index}`, sql.Decimal(18, 6), data.qty || 0)
                            .input(`cost_${index}`, sql.Decimal(18, 3), data.cost || 0)
                            .input(`created_by_${index}`, sql.Int, userId)
                            .input(`created_at_${index}`, sql.DateTime, new Date())
                            .input(`type_${index}`, sql.Int, data.type || null)
                            .input(`warranty_type_${index}`, sql.Int, data.warranty_type != null ? Number(data.warranty_type) : null)
                            .input(`warranty_type_name_${index}`, sql.NVarChar, data.warranty_type_name || null)
                            .query(`
                            INSERT INTO spare_items
                            (service_call_lineid, service_call, item_id, item_no, item_name, 
                             warehouse_id, qty, cost, created_by, created_at,type,warranty_type,
                             warranty_type_name) 
                            VALUES 
                            (@service_call_lineid_${index}, @service_call_${index}, @item_id_${index}, 
                             @item_no_${index}, @item_name_${index}, @warehouse_id_${index}, 
                             @qty_${index}, @cost_${index}, 
                             @created_by_${index}, @created_at_${index}, @type_${index},@warranty_type_${index},@warranty_type_name_${index});
                            SELECT SCOPE_IDENTITY() AS id;
                        `);

                        if (result.recordset && result.recordset.length > 0) {
                            const newId = result.recordset[0].id;
                            console.log(`Inserted spare item with ID: ${newId}`);
                            insertedIds.push(newId);
                        } else {
                            console.warn(`No ID returned for spare item ${index + 1}`);
                            // Try to get the last inserted ID
                            const lastIdResult = await operationRequest
                                .query('SELECT SCOPE_IDENTITY() AS id');
                            if (lastIdResult.recordset && lastIdResult.recordset.length > 0) {
                                const newId = lastIdResult.recordset[0].id;
                                console.log(`Retrieved spare item ID: ${newId}`);
                                insertedIds.push(newId);
                            }
                        }
                    }
                } catch (itemError) {
                    console.error(`Error processing spare item ${index + 1}:`, itemError);
                    throw itemError;
                }
            }

            console.log(`Successfully processed ${insertedIds.length} spare items`);
            return insertedIds;
        } catch (error) {
            console.error('Error inserting multiple spare items:', error);
            throw new Error(`Error inserting multiple spare items: ${error.message}`);
        }
    }
    static async insert(service_call_lineid, service_call, data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_lineid', sql.Int, service_call_lineid)
                .input('service_call', sql.Int, service_call)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('item_name', sql.NVarChar, data.item_name)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('qty', sql.Decimal(18, 6), data.qty)
                .input('cost', sql.Decimal(18, 3), data.cost)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input(`type_${index}`, sql.Int, data.type || null)
                .input(`warranty_type_${index}`, sql.Int, data.warranty_type != null ? Number(data.warranty_type) : null)
                .input(`warranty_type_name_${index}`, sql.NVarChar, data.warranty_type_name || null)

                .query(`INSERT INTO spare_items
                     (service_call_lineid, service_call, item_id, item_no, item_name, warehouse_id, qty, cost, created_by, created_at) 
                     VALUES 
                     (@service_call_lineid, @service_call, @item_id, @item_no, @item_name, @warehouse_id, @qty, @cost, @created_by, @created_at)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting spare item into database: ${error.message}`);
        }
    }

    static async updateStatus(id, status, userId, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query('UPDATE spare_items SET status = @status, updated_by = @updated_by, updated_at = @updated_at WHERE id = @id');
        } catch (error) {
            throw new Error(`Error updating spare item status: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_lineid', sql.Int, data.service_call_lineid)
                .input('service_call', sql.Int, data.service_call)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('item_name', sql.NVarChar, data.item_name)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('qty', sql.Decimal(18, 6), data.qty)
                .input('cost', sql.Decimal(18, 3), data.cost)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('id', sql.Int, id)
                .query('UPDATE spare_items SET service_call_lineid = @service_call_lineid, service_call = @service_call, item_id = @item_id, item_no = @item_no, item_name = @item_name, warehouse_id = @warehouse_id, qty = @qty, cost = @cost, created_by = @created_by, created_at = @created_at WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error updating spare item: ${error.message}`);
        }
    }

    //       static async getAllDropDown(req) {
    //     try {
    //       const pool = await getConnection(req);
    //       const result = await pool.request().query(`
    //       SELECT id, name, country_id
    //       FROM states
    //       WHERE is_active = 1
    //       ORDER BY name ASC
    //     `);
    //       return result.recordset;
    //     } catch (error) {
    //       throw new Error(`Error fetching state dropdown: ${error.message}`);
    //     }
    //   }
}

module.exports = SpareItems;
