const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Location = require('../models/Location');
const WarehousesAccounting = require('../models/WarehousesAccounting');
const WareHouse = require('../models/WareHouse');
const Branch = require('../models/Branch');
const User = require('../models/User');

// Get all warehouses
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const result = await (await getConnection(req)).request().query(`SELECT * FROM warehouses`);
            const data = result.recordset;
            if (!data) throw new Error('Data not found');
            for (let i = 0; i < data.length; i++) {
                const element = data[i];

                if (element.location_id != "" && element.location_id != null) {
                    const locations = await Location.getById(element.location_id, req);
                    element.locations = locations;
                }

            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
}

// Get warehouse by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const warehouseId = req.params.id;
            const userId = req.user.id;
            const data = await WareHouse.getById(warehouseId, req);

            const accounts = await WarehousesAccounting.getByGroupId(warehouseId, req);
            data.accounts = accounts;

            // Fetch attachments for the warehouse, if any
            // const result2 = await (await getConnection()).request().query(`SELECT * FROM warehouse_attachments WHERE warehouse_id = '${warehouseId}'`);
            // const attachments_list = result2.recordset;
            // data.attachments_list = attachments_list;

            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
}

// Add a new warehouse
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const { warehouse_code, warehouse_name, location_id, street_po_box, street_no, block, buliding_floor, zip_code, city, county, country_id, state_id, address2, address3 } = req.body;
            const data = req.body;
            data.created_by = userId;

            const existingData = await WareHouse.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Warehouse with name '${data.warehouse_name}' and code '${data.warehouse_code}'   already exists.`
                });
            }

            const id = await WareHouse.create(data, req);
            console.log("id:---------", id);
            const result1 = await WarehousesAccounting.insertMultiple(id, data.accounts, userId, req);
            const warehouse = await WareHouse.getAll(req);

            for (let i = 0; i < warehouse.length; i++) {
                const element = warehouse[i];

                if (element.location_id != "" && element.location_id != null) {
                    const locations = await Location.getById(element.location_id, req);
                    element.locations = locations;
                }

            }

            // const pool = await getConnection();
            // const request = pool.request();

            // // Set input parameters for the stored procedure
            // request.input('warehouse_code', sql.NVarChar, warehouse_code);
            // request.input('warehouse_name', sql.NVarChar, warehouse_name);
            // request.input('location_id', sql.Int, location_id);
            // request.input('street_po_box', sql.NVarChar, street_po_box);
            // request.input('street_no', sql.NVarChar, street_no);
            // request.input('block', sql.NVarChar, block);
            // request.input('buliding_floor', sql.NVarChar, buliding_floor);
            // request.input('zip_code', sql.NVarChar, zip_code);
            // request.input('city', sql.NVarChar, city);
            // request.input('county', sql.NVarChar, county);
            // request.input('country_id', sql.Int, country_id);
            // request.input('state_id', sql.Int, state_id);
            // request.input('address2', sql.NVarChar, address2);
            // request.input('address3', sql.NVarChar, address3);
            // request.input('operation', sql.NVarChar, 'insert');
            // request.input('user_id', sql.Int, userId);

            // // Execute the stored procedure
            // const result = await request.execute('dbo.InsertWarehouses');

            // const result1 = await (await getConnection()).request().query(`SELECT * FROM warehouses`);

            return res.status(200).json({ status: 'success', message: 'Warehouse added successfully', data: warehouse });
        });
    } catch (error) {
        console.error(error);
        if (error.message.includes('Warehouse with the same name already exists')) {
            return res.status(400).json({ status: 'error', message: 'Warehouse with the same name already exists' });
        } else {
            return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
        }
    }
}

// Update warehouse
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const { id, warehouse_code, warehouse_name, location_id, street_po_box, street_no, block, buliding_floor, zip_code, city, county, country_id, state_id, address2, address3 } = req.body;

            const data = req.body;
            const oldData = await WareHouse.getById(id, req);
            data.updated_by = userId;

            const existingData = await WareHouse.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Warehouse with name '${data.warehouse_name}' and code '${data.warehouse_code}'   already exists.`
                });
            }

            const result2 = await WareHouse.update(id, data, req);

            const changes = [];
            const compareFields = [
                { field: 'warehouse_code', label: 'Warehouse Code' },
                { field: 'warehouse_name', label: 'Warehouse Name' },
                { field: 'location_id', label: 'Location' },
                { field: 'street_po_box', label: 'Street / PO Box' },
                { field: 'street_no', label: 'Street No' },
                { field: 'block', label: 'Block' },
                { field: 'buliding_floor', label: 'Building / Floor' },
                { field: 'zip_code', label: 'Zip Code' },
                { field: 'city', label: 'City' },
                { field: 'county', label: 'County' },
                { field: 'country_id', label: 'Country' },
                { field: 'state_id', label: 'State' },
                { field: 'address2', label: 'Address 2' },
                { field: 'address3', label: 'Address 3' },
                { field: 'is_active', label: 'Status' }
            ];

            compareFields.forEach(({ field, label }) => {
                const oldValue = oldData?.[field] ?? '';
                const newValue = data?.[field] ?? '';

                if (String(oldValue) !== String(newValue)) {
                    changes.push(
                        `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
                    );
                }
            });
     
            // Delete old account mappings before re-inserting to avoid duplicates
            await WarehousesAccounting.deleteByWarehouseId(id, req);
            const result1 = await WarehousesAccounting.insertMultiple(id, data.accounts, userId, req);
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), 'Warehouse');
                request.input('document_no', sql.NVarChar(100), String(id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, userId);
                request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

                await request.query(`
                    INSERT INTO document_edit_log
                    (
                        document_type,
                        document_no,
                        updated_date,
                        updated_time,
                        updated_by,
                        user_id,
                        change_message
                    )
                    VALUES
                    (
                        @document_type,
                        @document_no,
                        @updated_date,
                        @updated_time,
                        @updated_by,
                        @user_id,
                        @change_message
                    )
                `);
            }
            const warehouse = await WareHouse.getAll(req);

            for (let i = 0; i < warehouse.length; i++) {
                const element = warehouse[i];

                if (element.location_id != "" && element.location_id != null) {
                    const locations = await Location.getById(element.location_id, req);
                    element.locations = locations;
                }

            }

            // const pool = await getConnection();
            // const request = pool.request();

            // // Set input parameters for the stored procedure
            // request.input('id', sql.Int, id);
            // request.input('warehouse_code', sql.NVarChar, warehouse_code);
            // request.input('warehouse_name', sql.NVarChar, warehouse_name);
            // request.input('location_id', sql.Int, location_id);
            // request.input('street_po_box', sql.NVarChar, street_po_box);
            // request.input('street_no', sql.NVarChar, street_no);
            // request.input('block', sql.NVarChar, block);
            // request.input('buliding_floor', sql.NVarChar, buliding_floor);
            // request.input('zip_code', sql.NVarChar, zip_code);
            // request.input('city', sql.NVarChar, city);
            // request.input('county', sql.NVarChar, county);
            // request.input('country_id', sql.Int, country_id);
            // request.input('state_id', sql.Int, state_id);
            // request.input('address2', sql.NVarChar, address2);
            // request.input('address3', sql.NVarChar, address3);
            // request.input('operation', sql.NVarChar, 'update');
            // request.input('user_id', sql.Int, userId);

            // // Execute the stored procedure
            // const result = await request.execute('dbo.InsertWarehouses');
            // const result1 = await (await getConnection()).request().query(`SELECT * FROM warehouses`);

            return res.status(200).json({ status: 'success', message: 'Warehouse updated successfully', data: warehouse });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
}

// Get dropdown data for warehouses
const getDropdownData = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const result = await Promise.all([
                (await getConnection(req)).request().query(`SELECT id, name FROM location`),
                // Add other dropdown data queries here
            ]);

            const location_list = result[0].recordset;
            // Add other dropdown data lists here
            const result1 = await Promise.all([
                (await getConnection(req)).request().query(`SELECT id, name FROM country`),
                // Add other dropdown data queries here
            ]);
            const country_list = result1[0].recordset;
            for (const country of country_list) {
                const stateQuery = `SELECT id, name FROM states WHERE country_id = ${country.id}`;
                const statesResult = await (await getConnection(req)).request().query(stateQuery);
                country.state_list = statesResult.recordset;
            }

            const stateQuery = `SELECT id, name FROM states `;
            const statesResult = await (await getConnection(req)).request().query(stateQuery);
            const state_list = statesResult.recordset;

            const result2 = await Promise.all([
                (await getConnection(req)).request().query(`SELECT id, name, account_code, account_name FROM accounting  WHERE is_active=1`),
                // Add other dropdown data queries here
            ]);
            const accounting_list = result2[0].recordset;

            const branch_list = await Branch.getAllDropDown(req);
            const data = {
                location_list: location_list,
                country_list: country_list,
                state_list: state_list,
                accounting_list: accounting_list,
                branch_list: branch_list
                // Add other dropdown data objects here
            };

            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
}

// Get warehouse by ID
const getByLocationId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const locationId = req.params.id;
            const userId = req.user.id;
            const data = await WareHouse.getByLocationId(locationId, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
}

// Get warehouse accounting inventory list (same GL account determination as itemgroup)
const getWarehouseAccounting = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { year } = req.query;
            const currentYear = year || new Date().getFullYear();

            const pool = await getConnection(req);
            const request = pool.request();
            request.input('year', sql.Int, currentYear);

            const query = `
                SELECT 
                    at.id,
                    at.account_type,
                    gad.account_no,
                    gad.account_name,
                    gad.gl_account_id
                FROM account_type AS at
                LEFT JOIN gl_account_determination AS gad 
                    ON at.type_id = gad.type_id 
                    AND at.id = gad.account_type_id
                    AND gad.year = @year
                ORDER BY at.account_type
            `;

            const result = await request.query(query);
            res.status(200).json({ status: 'success', data: result.recordset });
        });
    } catch (error) {
        console.error('Error fetching warehouse inventory accounts:', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch inventory accounts' });
    }
};

// Remove a warehouse account mapping
const removeAccountMapping = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { item_group_id, account_type_id } = req.body;

            if (!item_group_id || !account_type_id) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Warehouse ID and account type ID are required'
                });
            }

            try {
                const result = await WarehousesAccounting.removeByGroupAndAccountType(
                    item_group_id,
                    account_type_id,
                    req
                );

                if (result) {
                    return res.status(200).json({
                        status: 'success',
                        message: 'Account mapping removed successfully',
                        data: result
                    });
                } else {
                    return res.status(404).json({
                        status: 'error',
                        message: 'Account mapping not found'
                    });
                }
            } catch (error) {
                console.error('Error removing account mapping:', error);
                return res.status(500).json({ status: 'error', message: 'Failed to remove account mapping' });
            }
        });
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};


// const getStockByWarehouseAndItem = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { warehouse_id, item_id } = req.params;
            
//             const pool = await getConnection(req);
//             const result = await pool.request()
//                 .input('warehouse_id', sql.Int, warehouse_id)
//                 .input('item_id', sql.Int, item_id)
//                 .query(`
//                     SELECT TOP 1 
//                         ISNULL(stock_available, 0) as stock_available
//                     FROM stocks 
//                     WHERE warehouse_id = @warehouse_id 
//                     AND item_id = @item_id
//                     ORDER BY id DESC
//                 `);
            
//             res.status(200).json({ 
//                 status: 'success', 
//                 data: { 
//                     stock_available: result.recordset[0]?.stock_available || 0 
//                 } 
//             });
//         });
//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({ status: 'error', message: error.message });
//     }
// };
const getStockByWarehouseAndItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { warehouse_id, item_id } = req.params;
            
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('warehouse_id', sql.Int, warehouse_id)
                .input('item_id', sql.Int, item_id)
                .query(`
                    SELECT TOP 1 
                        ISNULL(stock_available, 0) as stock_available,
                        ISNULL(item_cost, 0) as item_cost
                    FROM stocks 
                    WHERE warehouse_id = @warehouse_id 
                    AND item_id = @item_id
                    ORDER BY id DESC
                `);
            
            res.status(200).json({ 
                status: 'success', 
                data: { 
                    stock_available: result.recordset[0]?.stock_available || 0,
                    item_cost: result.recordset[0]?.item_cost || 0
                } 
            });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};
const getBulkStockByWarehouse = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { warehouse_id, item_ids } = req.body;
            
            if (!warehouse_id || !item_ids || item_ids.length === 0) {
                return res.status(400).json({ status: 'error', message: 'Warehouse ID and item IDs are required' });
            }
            
            const pool = await getConnection(req);
            
            // Create parameter placeholders
            const itemIdParams = item_ids.map((_, index) => `@item_id${index}`).join(',');
            
            const request = pool.request();
            request.input('warehouse_id', sql.Int, warehouse_id);
            
            // Add item_id parameters
            item_ids.forEach((item_id, index) => {
                request.input(`item_id${index}`, sql.Int, item_id);
            });
            
            const result = await request.query(`
                SELECT 
                    item_id,
                    SUM(stock_available) as stock_available
                FROM (
                    SELECT 
                        item_id,
                        stock_available,
                        ROW_NUMBER() OVER (PARTITION BY item_id ORDER BY id DESC) as rn
                    FROM stocks 
                    WHERE warehouse_id = @warehouse_id 
                    AND item_id IN (${itemIdParams})
                ) AS latest_stocks
                WHERE rn = 1
                GROUP BY item_id
            `);
            
            const stockMap = {};
            result.recordset.forEach(row => {
                stockMap[row.item_id] = row.stock_available || 0;
            });
            
            // Also set default 0 for items not found
            item_ids.forEach(item_id => {
                if (stockMap[item_id] === undefined) {
                    stockMap[item_id] = 0;
                }
            });
            
            res.status(200).json({ 
                status: 'success', 
                data: stockMap 
            });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    getDropdownData,
    getByLocationId,
    getWarehouseAccounting,
    removeAccountMapping,
    getStockByWarehouseAndItem,
    getBulkStockByWarehouse
}