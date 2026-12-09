 const sql = require('mssql');
const getConnection = require('../server'); // Assuming you have a module to get the SQL connection
const ItemGroups = require('./ItemGroups');
const DocumentNumbering = require('./DocumentNumbering');
const UomGroup = require('./UomGroup');
const Group = require('./Group');
const Branch = require('./Branch');
const Location = require('./Location');
const EmpStatus = require('./EmpStatus');
const Item = require('./Items');
const Department = require('./Department');

const ExcelJS = require('exceljs'); // Ensure you have exceljs installed
const VehicleCategory = require('./VehicleCategory');


const MachineCategory = require('./MachineCategory');
const WareHouse = require('./WareHouse');
const User = require('./User');
const BusinessPartner = require('./BusinessPartner');
const PMChecklist = require('./PMChecklist');
const BpProject = require('./BpProject');
const EffectiveDiscountGroup = require('./EffectiveDiscountGroup');
const EffectivePrice = require('./EffectivePrice');
const Priority = require('./Priority');


const { parse, format, isValid } = require('date-fns');
const Currency = require('./Currency');
const ShippingType = require('./ShippingType');
const Industry = require('./Industry');
const PaymentTerm = require('./PaymentTerm');
const PriceList = require('./PriceList');
const Country = require('./Country');
const Bank = require('./Bank');
const CostCenter = require('./CostCenter');
const BusinesspartnerAddress = require('./BusinesspartnerAddress');
const BPContactPerson = require('./BPContactPerson');

class Settings {
    // Get all settings
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM settings`);
            return result.recordset;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }
    //getTableList
    static async getTableList(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT Table_id,TableName FROM Table_list`);
            return result.recordset;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    //getquerylist
    static async getquerylist(req) {
        try {
            const pool = await getConnection(req);
            const getquelist = await pool.request().query(`select saved_query from query_list`);
            const result = getquelist.recordset.map(row => row.saved_query);
            return result;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }
    static async getTable(Tableid, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, Tableid)
                .query(`SELECT TableName FROM Table_list WHERE Table_id = @id`);

            console.log(`SELECT TableName FROM Table_list WHERE Table_id = ${Tableid}`);
            //console.log(result.recordset[0]);  // Log the value to the console
            return result.recordset[0];
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    // Get setting by ID
    static async getByName(name, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT * FROM settings WHERE name = @name`);
            return result.recordset[0];
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    static async getTableData(tableName, req) {
        try {
            const pool = await getConnection(req);

            const getcoloumn = await pool.request()
                .input('tableName', sql.NVarChar, tableName)
                .query(`SELECT COLUMN_NAME 
                        FROM INFORMATION_SCHEMA.COLUMNS 
                        WHERE TABLE_NAME ='${tableName}' `);

            const result = getcoloumn.recordset.map(row => row.COLUMN_NAME);
            //console.log('Column names:', result);


            // console.log('Query executed successfully:', result.recordset); // Log the result
            return result;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    static async getdatalist(query, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(query);
            // console.log('Query executed successfully:', result.recordset); // Log the result
            return result.recordset;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    //savequery
    static async savequery(query, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('query', sql.NVarChar(sql.MAX), query)

                .query(`INSERT INTO query_list (saved_query)
                           VALUES (@query)`);


            return result;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }


    static async getValueByName(name, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT   ISNULL(current_value, default_value) as value  FROM settings WHERE name = @name`);
            return result.recordset[0]?.value;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }
    // Get setting by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM settings WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    // Insert a new setting
    static async insert({ name, default_value, current_value, created_at, updated_by, updated_at }, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar(sql.MAX), name)
                .input('default_value', sql.NVarChar, default_value)
                .input('current_value', sql.NVarChar, current_value.toString())
                .input('created_at', sql.DateTime2, created_at)
                .input('updated_by', sql.Int, updated_by)
                .input('updated_at', sql.DateTime2, updated_at)
                .query(`INSERT INTO settings (name, default_value, current_value, created_at, updated_by, updated_at)
                        VALUES (@name, @default_value,  CAST(@current_value AS NVARCHAR(MAX)), @created_at, @updated_by, @updated_at);
                        SELECT SCOPE_IDENTITY() AS id;`);
            return result.recordset[0].id;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    // Update a setting
    static async update({ name, current_value, updated_by }, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()

                .input('name', sql.NVarChar(sql.MAX), name)

                .input('current_value', sql.Text, current_value.toString())
                .input('updated_by', sql.Int, updated_by)

                .query(`UPDATE settings 
                        SET   
                             
                            current_value = @current_value, 
                            updated_by = @updated_by
                             
                        WHERE name = @name`);
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }
    // Update a setting
    // Update a setting
     static async insertData(data, tableName, userId, excelFilePath, req) {
        try {

            if (tableName === 'items') {
                const pool = await getConnection(req);
                const workbook = new ExcelJS.Workbook();

                // Read the existing Excel file
                await workbook.xlsx.readFile(excelFilePath);
                const worksheet = workbook.getWorksheet(1); // Assumes first sheet

                // Ensure the 'status' column exists or add it if necessary
                let statusColumn = worksheet.getColumn('H'); // Assuming 'H' is the status column
                if (!statusColumn) {
                    worksheet.columns = [
                        { key: 'item_code', header: 'item_code' },
                        { key: 'item_no', header: 'item_no' },
                        { key: 'item_listed', header: 'item_listed' },
                        { key: 'name', header: 'name' },
                        { key: 'uom_code', header: 'uom_code' },
                        { key: 'item_group', header: 'item_group' },
                        { key: 'foreign_name', header: 'foreign_name' },
                        { key: 'cost_code', header: 'cost_code' },
                        { key: 'status', header: 'status' }
                    ];
                }

                // Validate data and prepare status column
                data.forEach((row, index) => {
                    let statusMessage = '';

                    // Check for missing item_code
                    if (!row['item_name'] || row['item_name'].trim() === '') {
                        statusMessage += 'Item code must be provided. ';
                    }

                    // Check for missing uom_code
                    if (!row['uom_code'] || row['uom_code'].trim() === '') {
                        statusMessage += 'UOM code must be provided. ';
                    }

                    if (statusMessage) {
                        row['status'] = statusMessage.trim();
                    } else {
                        row['status'] = 'Valid';
                    }

                    // Write status message to the corresponding cell in the Excel sheet
                    const excelRow = worksheet.getRow(index + 2); // Adjust for header row
                    excelRow.getCell('H').value = row['status']; // Assuming 'H' is the correct column index for 'status'
                    excelRow.commit();
                });

                // Save the Excel file
                await workbook.xlsx.writeFile(excelFilePath);


                for (const row of data) {
                    if (row['status'] === 'Valid') {
                        // Initialize variables for uom_group_id and item_group_id
                        let uom_group_id = null;
                        let item_group_id = null;

                        // Validate 'name' field for duplicates
                        if (!row['item_name'] || row['item_name'].trim() === '') {
                            console.log('Error: Name must be provided.');
                            throw new Error('Name must be provided');
                        } else {
                            const name = row['item_name'];
                            const foreign_name = row['foreign_name'];
                            const item_no = row['item_no'];

                            const duplicateCheckQuery = `SELECT name FROM ${tableName} WHERE name = '${name.replace(/'/g, "''")}' 
                                                         and foreign_name='${(foreign_name || '').replace(/'/g, "''")}'
                                                         and item_no='${(item_no || '').replace(/'/g, "''")}'`;

                            const duplicateResult = await pool.request().query(duplicateCheckQuery);
                            if (duplicateResult.recordset.length > 0) {
                                console.log(`Error: Duplicate Name found: ${name}`);
                                throw new Error(`Duplicate Name found: ${name}`);
                            }
                        }

                        // Check if 'item_code' exists
                        if (row['item_code']) {
                            const document_id = 14; // Replace with your logic for document_id

                            if (row['item_code'].toLowerCase() === 'auto') {
                                // Validate and process 'item_name'
                                if (!row['item_name'] || row['item_name'].trim() === '') {
                                    console.log('Error: Item Name must be provided.');
                                    throw new Error('Item Name must be provided');
                                } else {
                                    const name = row['item_group'];
                                    item_group_id = await ItemGroups.getByName(name, req);
                                    if (!item_group_id) {
                                        console.log(`Item Group not found for Item Name: ${name}. Inserting into item_groups table.`);
                                        const insertQuery = `INSERT INTO item_groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                        const result = await pool.request().query(insertQuery);
                                        item_group_id = result.recordset[0].id; // Fetch the newly generated item_group_id
                                        console.log(`New item_group_id inserted: ${item_group_id}`);
                                    }
                                }

                                // Fetch next item number
                                const partner_type = String(item_group_id); // Ensure partner_type is a valid string
                                const nextItem = await DocumentNumbering.getByDocIdType(document_id, partner_type, req);
                                console.log(`Generated item number for document_id ${document_id}, item_group_id ${partner_type}: ${nextItem}`);
                                if (!nextItem) {
                                    console.log('Error: Failed to generate next item number.');
                                    throw new Error('Failed to generate next item number');
                                }

                                row['item_no'] = nextItem; // Set the generated item number
                            } else if (row['item_code'].toLowerCase() === 'manual') {
                                // Fetch the item number from the Excel column
                                if (!row['item_no'] || row['item_no'].trim() === '') {
                                    console.log('Error: Manual Item Number must be provided in the Excel column.');
                                    throw new Error('Manual Item Number must be provided in the Excel column');
                                }
                                console.log(`Manual item number provided: ${row['item_no']}`);
                            }

                            // Validate and process 'uom_code'
                            if (!row['uom_code'] || row['uom_code'].trim() === '') {
                                console.log('Error: UOM Name must be provided.');
                                throw new Error('UOM Name must be provided');
                            } else {
                                const name = row['uom_code'];
                                uom_group_id = await UomGroup.getByName(name, req);
                                if (!uom_group_id) {
                                    console.log(`UOM Group not found for UOM Code: ${name}. Inserting into uom_groups table.`);
                                    const insertQuery = `INSERT INTO uom_groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    uom_group_id = result.recordset[0].id; // Fetch the newly generated uom_group_id
                                    console.log(`New uom_group_id inserted: ${uom_group_id}`);
                                }
                            }

                            // Validate and process 'item_name'
                            if (!row['item_name'] || row['item_name'].trim() === '') {
                                console.log('Error: Item Name must be provided.');
                                throw new Error('Item Name must be provided');
                            } else {
                                const name = row['item_group'];
                                item_group_id = await ItemGroups.getByName(name, req);
                                if (!item_group_id) {
                                    console.log(`Item Group not found for Item Name: ${name}. Inserting into item_groups table.`);
                                    const insertQuery = `INSERT INTO item_groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    item_group_id = result.recordset[0].id; // Fetch the newly generated item_group_id
                                    console.log(`New item_group_id inserted: ${item_group_id}`);
                                }
                            }

                            let cost_center_id = null;
                            // const cost_center_name = row['cost_code'];
                            // if (cost_center_name || cost_center_name.trim() !== '') {
                            //     cost_center_id = await CostCenter.getByName(cost_center_name, req);
                            // }
                            // row['cost_center_id'] = cost_center_id;
                            // Update row with generated data
                            row['uom_group_id'] = uom_group_id;
                            row['item_group_id'] = item_group_id;
                            row['created_by'] = userId;
                            row['is_active'] = 1;
                            row['created_at'] = this.getFormattedDateTime();
                        }

                        // Prepare and execute the query for specific fields
                        const columns = [
                            'item_code',
                            'name',
                            'item_no',
                            'item_listed',
                            'uom_group_id',
                            'item_group_id',
                            'created_by',
                            'is_active',
                            'created_at',
                            'foreign_name',
                            'cost_center_id'
                        ];
                        const values = columns
                            .map(column => `'${row[column]?.toString().replace(/'/g, "''") || ''}'`)
                            .join(', ');

                        const query = `INSERT INTO ${tableName} (${columns.map(col => `[${col}]`).join(', ')}) VALUES (${values})`;

                        console.log('Executing query:', query);
                        await pool.request().query(query);

                        // Update the next_no after inserting the record if 'item_code' is 'auto'
                        if (row['item_code'].toLowerCase() === 'auto') {
                            const document_id = 14; // Replace with your logic for document_id
                            const partner_type = String(item_group_id); // Ensure partner_type is a valid string
                            const updateNextNo = await DocumentNumbering.updateNextNo(document_id, partner_type, req); // Added partner_type if required
                            console.log('Next number updated:', updateNextNo);
                        }
                    }
                }
            }

            //vehicles
            else if (tableName === 'vehicles') {

                const pool = await getConnection(req);
                const workbook = new ExcelJS.Workbook();

                // Read the existing Excel file
                await workbook.xlsx.readFile(excelFilePath);
                const worksheet = workbook.getWorksheet(1); // Assumes first sheet


                // Ensure 'is_valid' column exists
                const headers = worksheet.getRow(1).values; // Get header row values
                const isValidIndex = headers.indexOf('is_valid'); // Check if 'is_valid' column exists

                if (isValidIndex === -1) {
                    // Add 'is_valid' column to headers dynamically if missing
                    headers.push('is_valid');
                    worksheet.getRow(1).values = headers; // Update the header row
                }

                worksheet.columns = [
                    { key: 'location_name', header: 'location_name' },
                    { key: 'item_group_name', header: 'item_group_name' },
                    { key: 'vehicle_name', header: 'vehicle_name' },
                    { key: 'status_name', header: 'status_name' },
                    { key: 'category_name', header: 'category_name' },
                    { key: 'project_id', header: 'project_id' },
                    { key: 'ref_no', header: 'ref_no' },
                    { key: 'registration_no', header: 'registration_no' },
                    { key: 'model_no', header: 'model_no' },
                    { key: 'chassis_no', header: 'chassis_no' },
                    { key: 'engine_no', header: 'engine_no' },
                    { key: 'fuel_type', header: 'fuel_type' },
                    { key: 'make', header: 'make' },
                    { key: 'color', header: 'color' },
                    { key: 'mulikia_exp_date', header: 'mulikia_exp_date' },
                    { key: 'service_expiry_date', header: 'service_expiry_date' },
                    { key: 'petrol_card_no', header: 'petrol_card_no' },
                    { key: 'pc_expiry_date', header: 'pc_expiry_date' },
                    { key: 'seat_capacity', header: 'seat_capacity' },
                    { key: 'supplier_id', header: 'supplier_id' },
                    { key: 'supplier_name', header: 'supplier_name' },
                    { key: 'purchase_date', header: 'purchase_date' },
                    { key: 'opening_reading_km', header: 'opening_reading_km' },
                    { key: 'uom_code', header: 'uom_code' },
                    { key: 'price', header: 'price' },
                    { key: 'invoice_no', header: 'invoice_no' },
                    { key: 'invoice_date', header: 'invoice_date' },
                    { key: 'recovery_period', header: 'recovery_period' },
                    { key: 'depreciation', header: 'depreciation' },
                    { key: 'purchase_comments', header: 'purchase_comments' },
                    { key: 'insurance_company', header: 'insurance_company' },
                    { key: 'policy_no', header: 'policy_no' },
                    { key: 'policy_name', header: 'policy_name' },
                    { key: 'policy_start_date', header: 'policy_start_date' },
                    { key: 'policy_end_date', header: 'policy_end_date' },
                    { key: 'payment', header: 'payment' },
                    { key: 'deductible', header: 'deductible' },
                    { key: 'insurance_remarks', header: 'insurance_remarks' },
                    { key: 'remarks', header: 'remarks' },
                    { key: 'created_by', header: 'created_by' },
                    { key: 'created_at', header: 'created_at' },
                    { key: 'updated_by', header: 'updated_by' },
                    { key: 'updated_at', header: 'updated_at' },
                    { key: 'closing_km', header: 'closing_km' },
                    { key: 'frequency', header: 'frequency' },
                    { key: 'service_km', header: 'service_km' },
                    { key: 'mulikia_no', header: 'mulikia_no' },
                    { key: 'warehouse_id', header: 'warehouse_id' },
                    { key: 'driver_name', header: 'driver_name' },
                    { key: 'pm_checklist_id', header: 'pm_checklist_id' },
                    { key: 'branch_name', header: 'branch_name' },
                    // { key: 'is_valid', header: 'is_valid' },





                ];




                // Validate data and prepare status column
                data.forEach((row, index) => {
                    let statusMessage = '';

                    // Check for missing item_group_name
                    if (!row['item_group_name'] || row['item_group_name'].trim() === '') {
                        statusMessage += 'Item group Name must be provided. ';
                    }

                    // Check for missing vehicle_name
                    if (!row['vehicle_name'] || row['vehicle_name'].trim() === '') {
                        statusMessage += 'Vehicle name must be provided. ';
                    }
                    // Check for missing uom_code
                    if (!row['branch_name'] || row['branch_name'].trim() === '') {
                        statusMessage += 'Branch name must be provided. ';
                    }

                    if (statusMessage) {
                        row['is_valid'] = statusMessage.trim();
                    } else {
                        row['is_valid'] = 'Valid';
                    }

                    // Write 'is_valid' data to the correct cell in the Excel sheet
                    const excelRow = worksheet.getRow(index + 2); // Adjust for 1-based index (header row is skipped)
                    excelRow.getCell(headers.indexOf('is_valid')).value = row['is_valid']; // Dynamically set 'is_valid' column
                    excelRow.commit();
                });

                // Save the Excel file
                await workbook.xlsx.writeFile(excelFilePath);


                for (const row of data) {
                    if (row['is_valid'] === 'Valid') {
                        // Initialize variables for uom_group_id and item_group_id

                        let item_group_id = null;
                        let location_id = null;
                        let status = null;
                        let category_id = null;
                        let branch_id = null;
                        let vehicle_id = null;


                        // Validate 'name' field for duplicates
                        if (!row['vehicle_name'] || row['vehicle_name'].trim() === '') {
                            console.log('Error: Vehicle Name must be provided.');
                            throw new Error('Vehicle Name must be provided');
                        } else {
                            const vehicle_name = row['vehicle_name'];
                            const model_no = row['model_no'];
                            const chassis_no = row['chassis_no'];
                            const engine_no = row['engine_no'];

                            const duplicateCheckQuery = `SELECT vehicle_name FROM ${tableName} WHERE vehicle_name =  '${vehicle_name.replace(/'/g, "''")}' 
                                                     
                                                     and chassis_no='${(chassis_no || '').replace(/'/g, "''")}'`;



                            const duplicateResult = await pool.request().query(duplicateCheckQuery);
                            console.log(duplicateResult.recordset.length)
                            if (duplicateResult.recordset.length > 0) {
                                console.log(`Error: Duplicate Vehicle Name found: ${vehicle_name}`);
                                throw new Error(`Duplicate Vehicle Name found: ${vehicle_name}`);
                            }
                        }


                        // Check if 'item_code' exists
                        if (row['vehicle_name']) {
                            const document_id = 134; // Replace with your logic for document_id

                            // Validate and process 'item_group_name'
                            if (!row['item_group_name'] || row['item_group_name'].trim() === '') {
                                console.log('Error: Item Group Name must be provided.');
                                throw new Error('Item group Name must be provided');
                            } else {
                                const name = row['item_group_name'];
                                item_group_id = await ItemGroups.getByName(name, req);
                                if (!item_group_id) {
                                    console.log(`Item Group not found for Item Name: ${name}. Inserting into item_groups table.`);
                                    const insertQuery = `INSERT INTO item_groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    item_group_id = result.recordset[0].id; // Fetch the newly generated item_group_id
                                    console.log(`New item_group_id inserted: ${item_group_id}`);
                                }
                            }

                            // Validate and process 'vehicle_id'

                            if (!row['vehicle_name'] || row['vehicle_name'].trim() === '') {
                                console.log('Error: vehicle_name must be provided.');
                                throw new Error('vehicle_name must be provided');
                            } else {
                                const name = row['vehicle_name'];
                                vehicle_id = await Item.getByName(name, req);
                                /*
                                if (!vehicle_id) {
                                    console.log(`vehicle_id Id not found for vehicle_id: ${name}. Inserting into vehicle_id table.`);
                                    const insertQuery = `INSERT INTO items (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;
        
                                    const result = await pool.request().query(insertQuery);
                                    id = result.recordset[0].id; // Fetch the newly generated id
                                    console.log(`New Status_id inserted: ${id}`);
                                }
                                */
                            }


                            // Validate and process 'location_name'

                            if (!row['location_name'] || row['location_name'].trim() === '') {
                                console.log('Error: Location Name must be provided.');
                                throw new Error('Location Name must be provided');
                            } else {
                                const name = row['location_name'];
                                location_id = await Location.getByName(name, req);
                                if (!location_id) {
                                    console.log(`Location Id not found for Location Name: ${name}. Inserting into item_groups table.`);
                                    const insertQuery = `INSERT INTO location (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    location_id = result.recordset[0].id; // Fetch the newly generated location_id
                                    console.log(`New location_id inserted: ${location_id}`);
                                }
                            }

                            // Validate and process 'status // active /inactive'

                            if (!row['status_name'] || row['status_name'].trim() === '') {
                                console.log('Error: status must be provided.');
                                throw new Error('status must be provided');
                            } else {
                                const name = row['status_name'];
                                status = await EmpStatus.getByStatus(name, req);
                                if (!status) {
                                    console.log(`Status Id not found for Status: ${status}. Inserting into status table.`);
                                    const insertQuery = `INSERT INTO status (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    status = result.recordset[0].id; // Fetch the newly generated id
                                    console.log(`New Status_id inserted: ${status}`);
                                }
                            }

                            // Validate and process 'category_name'

                            if (!row['category_name'] || row['category_name'].trim() === '') {
                                console.log('Error: Category Name must be provided.');
                                throw new Error('Category Name must be provided');
                            } else {
                                const name = row['category_name'];
                                category_id = await VehicleCategory.getByNameNew(name, req);
                                if (!category_id) {
                                    console.log(`Category Id not found for Category Name: ${name}. Inserting into vehicle_category table.`);
                                    const insertQuery = `INSERT INTO vehicle_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    category_id = result.recordset[0].id; // Fetch the newly generated category_id
                                    console.log(`New category_id inserted: ${category_id}`);
                                }
                            }

                            // Validate and process 'branch_name'

                            if (!row['branch_name'] || row['branch_name'].trim() === '') {
                                console.log('Error: Category Name must be provided.');
                                throw new Error('Category Name must be provided');
                            } else {
                                const name = row['branch_name'];
                                branch_id = await Branch.getByName(name, req);
                                if (!branch_id) {
                                    console.log(`Branch Id not found for Branch Name: ${name}. Inserting into vehicle_category table.`);
                                    const insertQuery = `INSERT INTO branch (branch_name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    branch_id = result.recordset[0].id; // Fetch the newly generated branch_id
                                    console.log(`New branch_id inserted: ${branch_id}`);
                                }
                            }


                            const PD = row['purchase_date'];

                            if (!PD) {
                                console.error('purchase_date is empty or undefined:', PD);
                                row['purchase_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof PD === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((PD - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof PD === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(PD, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['purchase_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['purchase_date']);
                                } else {
                                    console.error('Invalid date format:', PD);
                                    row['purchase_date'] = ''; // Handle invalid values
                                }
                            }



                            // Update row with generated data

                            row['item_group_id'] = item_group_id;
                            row['vehicle_id'] = vehicle_id;
                            row['branch_id'] = branch_id;
                            row['category_id'] = category_id;
                            row['status'] = status;
                            row['location_id'] = location_id;
                            row['created_by'] = userId;
                            // row['purchase_date'] = purchase_date;
                            row['is_active'] = 1;
                            row['created_at'] = this.getFormattedDateTime();


                            // Prepare and execute the query for specific fields
                            const columns = [
                                'location_id'
                                , 'item_group_id'
                                , 'vehicle_id'
                                , 'vehicle_name'
                                , 'status'
                                , 'category_id'
                                , 'project_id'
                                , 'ref_no'
                                , 'registration_no'
                                , 'model_no'
                                , 'chassis_no'
                                , 'engine_no'
                                , 'fuel_type'
                                , 'make'
                                , 'color'
                                , 'mulikia_exp_date'
                                , 'service_expiry_date'
                                , 'petrol_card_no'
                                , 'pc_expiry_date'
                                , 'seat_capacity'
                                , 'supplier_id'
                                , 'supplier_name'
                                , 'purchase_date'
                                , 'opening_reading_km'
                                , 'uom_code'
                                , 'price'
                                , 'invoice_no'
                                , 'invoice_date'
                                , 'recovery_period'
                                , 'depreciation'
                                , 'purchase_comments'
                                , 'insurance_company'
                                , 'policy_no'
                                , 'policy_name'
                                , 'policy_start_date'
                                , 'policy_end_date'
                                , 'payment'
                                , 'deductible'
                                , 'insurance_remarks'
                                , 'remarks'
                                , 'created_by'
                                , 'created_at'
                                , 'updated_by'
                                , 'updated_at'
                                , 'closing_km'
                                , 'frequency'
                                , 'service_km'
                                , 'mulikia_no'
                                , 'warehouse_id'
                                , 'driver_name'
                                , 'pm_checklist_id'
                                , 'branch_id'
                            ];
                            const values = columns
                                .map(column => `'${row[column]?.toString().replace(/'/g, "''") || ''}'`)
                                .join(', ');

                            const query = `INSERT INTO ${tableName} (${columns.map(col => `[${col}]`).join(', ')}) VALUES (${values})`;

                            console.log('Executing query:', query);
                            await pool.request().query(query);


                        }
                    }
                }



            }
            //machines
            else if (tableName === 'machines') {

                const pool = await getConnection();
                const workbook = new ExcelJS.Workbook();

                // Read the existing Excel file
                await workbook.xlsx.readFile(excelFilePath);
                const worksheet = workbook.getWorksheet(1); // Assumes first sheet


                // Ensure 'is_valid' column exists
                const headers = worksheet.getRow(1).values; // Get header row values
                const isValidIndex = headers.indexOf('is_valid'); // Check if 'is_valid' column exists

                if (isValidIndex === -1) {
                    // Add 'is_valid' column to headers dynamically if missing
                    headers.push('is_valid');
                    worksheet.getRow(1).values = headers; // Update the header row
                }

                worksheet.columns = [
                    { key: 'description', header: 'description' },
                    { key: 'location_name', header: 'location_name' },
                    { key: 'department_name', header: 'department_name' },
                    { key: 'item_group_name', header: 'item_group_name' },
                    { key: 'warehouse_name', header: 'warehouse_name' },
                    { key: 'machine_category_name', header: 'machine_category_name' },
                    { key: 'name', header: 'name' },
                    { key: 'type', header: 'type' },
                    { key: 'serial_no', header: 'serial_no' },
                    { key: 'manufactured_by', header: 'manufactured_by' },
                    { key: 'purchased_from', header: 'purchased_from' },
                    { key: 'incharge_id', header: 'incharge_id' },
                    { key: 'ownership', header: 'ownership' },
                    { key: 'invoice_no', header: 'invoice_no' },
                    { key: 'invoice_date', header: 'invoice_date' },
                    { key: 'installation_date', header: 'installation_date' },
                    { key: 'amc_warrenty_type', header: 'amc_warrenty_type' },
                    { key: 'amc_warrenty_vendor_name', header: 'amc_warrenty_vendor_name' },
                    { key: 'start_date', header: 'start_date' },
                    { key: 'end_date', header: 'end_date' },
                    { key: 'pm_check_list_no', header: 'pm_check_list_no' },
                    { key: 'setup_time', header: 'setup_time' },
                    { key: 'std_stokes', header: 'std_stokes' },
                    { key: 'recondition_freq', header: 'recondition_freq' },
                    { key: 'setup_cost', header: 'setup_cost' },
                    { key: 'purchase_price', header: 'purchase_price' },
                    { key: 'acceptance_criteria', header: 'acceptance_criteria' },
                    { key: 'model_no', header: 'model_no' },
                    { key: 'made_in', header: 'made_in' },
                    { key: 'weight', header: 'weight' },
                    { key: 'availability_day', header: 'availability_day' },
                    { key: 'life_type', header: 'life_type' },
                    { key: 'total_life', header: 'total_life' },
                    { key: 'rate_per_hour', header: 'rate_per_hour' },
                    { key: 'calibration_req', header: 'calibration_req' },
                    { key: 'calibration_freq', header: 'calibration_freq' },
                    { key: 'last_calibration_date', header: 'last_calibration_date' },
                    { key: 'completed_strokes', header: 'completed_strokes' },
                    { key: 'stroke_cmp_afet_recnd', header: 'stroke_cmp_afet_recnd' },
                    { key: 'completed_life_cycle', header: 'completed_life_cycle' },
                    { key: 'last_recondition_date', header: 'last_recondition_date' },
                    { key: 'other_cost_per_hour', header: 'other_cost_per_hour' },
                    { key: 'short_id', header: 'short_id' },
                    { key: 'capacity_in_wgt', header: 'capacity_in_wgt' },
                    { key: 'no_of_heats', header: 'no_of_heats' },
                    { key: 'machine_no', header: 'machine_no' },
                    { key: 'status', header: 'status' },
                    { key: 'remarks', header: 'remarks' },
                    { key: 'amort_life', header: 'amort_life' },
                    { key: 'amort_life_comp', header: 'amort_life_comp' },
                    { key: 'amort_value', header: 'amort_value' },
                    { key: 'amort_val_recover', header: 'amort_val_recover' },
                    { key: 'recond_qty1', header: 'recond_qty1' },
                    { key: 'recond_qty2', header: 'recond_qty2' },
                    { key: 'recond_qty3', header: 'recond_qty3' },
                    { key: 'recond_qty4', header: 'recond_qty4' },
                    { key: 'recond_qty5', header: 'recond_qty5' },
                    { key: 'recond1_cmpltd_qty', header: 'recond1_cmpltd_qty' },
                    { key: 'recond2_cmpltd_qty', header: 'recond2_cmpltd_qty' },
                    { key: 'recond3_cmpltd_qty', header: 'recond3_cmpltd_qty' },
                    { key: 'recond4_cmpltd_qty', header: 'recond4_cmpltd_qty' },
                    { key: 'recond5_cmpltd_qty', header: 'recond5_cmpltd_qty' },
                    { key: 'project_name', header: 'project_name' },
                    { key: 'driver_name', header: 'driver_name' },
                    { key: 'branch_name', header: 'branch_name' },

                    // { key: 'is_valid', header: 'is_valid' },






                ];




                // Validate data and prepare status column
                data.forEach((row, index) => {
                    let statusMessage = '';

                    // Check for missing item_group_name
                    if (!row['description'] || row['description'].trim() === '') {
                        statusMessage += 'Description must be provided. ';
                    }


                    if (statusMessage) {
                        row['is_valid'] = statusMessage.trim();
                    } else {
                        row['is_valid'] = 'Valid';
                    }

                    // Write 'is_valid' data to the correct cell in the Excel sheet
                    const excelRow = worksheet.getRow(index + 2); // Adjust for 1-based index (header row is skipped)
                    excelRow.getCell(headers.indexOf('is_valid')).value = row['is_valid']; // Dynamically set 'is_valid' column
                    excelRow.commit();
                });

                // Save the Excel file
                await workbook.xlsx.writeFile(excelFilePath);


                for (const row of data) {
                    if (row['is_valid'] === 'Valid') {
                        // Initialize variables for uom_group_id and item_group_id

                        let item_group_id = null;
                        let location_id = null;
                        let department_id = null;
                        let warehouse_id = null;
                        let machine_category_id = null;
                        let item_id = null;
                        let User_id = null;
                        let Employee_id = null;
                        let bussinesspartner_id = null;
                        let PMChecklist_id = null;
                        let status = null;
                        let BpProject_id = null;

                        let branch_id = null;



                        // Validate 'name' field for duplicates
                        /*if (!row['description'] || row['description'].trim() === '') {
                            console.log('Error: Vehicle Name must be provided.');
                            throw new Error('Vehicle Name must be provided');
                        } else {
                            const description = row['description'];
                            const warehouse_name = row['warehouse_name'];
                           
                           
                            const duplicateCheckQuery = `SELECT description FROM ${tableName} WHERE description =  '${description.replace(/'/g, "''")}'`;
    
    
                         
                            const duplicateResult = await pool.request().query(duplicateCheckQuery);
                            console.log(duplicateResult.recordset.length)
                            if (duplicateResult.recordset.length > 0) {
                                console.log(`Error: Duplicate Vehicle Name found: ${vehicle_name}`);
                                throw new Error(`Duplicate Vehicle Name found: ${vehicle_name}`);
                            }
                        }
               */

                        // Check if 'description' exists
                        if (row['description']) {


                            // Validate and process 'location_name'
                            if (!row['location_name'] || row['location_name'].trim() === '') {
                                console.log('Error: Location Name must be provided.');
                                throw new Error('Location Name must be provided');
                            } else {
                                const name = row['location_name'];
                                location_id = await Location.getByName(name);
                                if (!location_id) {
                                    console.log(`Location Name not found in Location Table: ${name}. Inserting into location table.`);
                                    const insertQuery = `INSERT INTO location (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    location_id = result.recordset[0].id; // Fetch the newly generated item_group_id
                                    console.log(`New location_id inserted: ${location_id}`);
                                }
                            }

                            // Validate and process 'department_name'

                            if (!row['department_name'] || row['department_name'].trim() === '') {
                                console.log('Error: department_name must be provided.');
                                throw new Error('department_name must be provided');
                            } else {
                                const name = row['department_name'];
                                department_id = await Department.getByName(name);

                                if (!department_id) {
                                    console.log(`Department not found for department_id: ${name}. Inserting into department_id table.`);
                                    const insertQuery = `INSERT INTO departments (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    department_id = result.recordset[0].id; // Fetch the newly generated id
                                    console.log(`New department_id inserted: ${department_id}`);
                                }

                            }


                            // Validate and process 'item_group_name'

                            if (!row['item_group_name'] || row['item_group_name'].trim() === '') {
                                console.log('Error: Item Group Name must be provided.');
                                throw new Error('Item Group Name must be provided');
                            } else {
                                const name = row['item_group_name'];
                                item_group_id = await ItemGroups.getByName(name);
                                if (!item_group_id) {
                                    console.log(`Item Group Id not found for Item Group: ${name}. Inserting into item_groups table.`);
                                    const insertQuery = `INSERT INTO item_groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    item_group_id = result.recordset[0].id; // Fetch the newly generated item_group_id
                                    console.log(`New item_group_id inserted: ${item_group_id}`);
                                }
                            }

                            // Validate and process 'warehouse_name'

                            if (!row['warehouse_name'] || row['warehouse_name'].trim() === '') {
                                console.log('Error: Warehouse Name must be provided.');
                                throw new Error('Warehouse Name must be provided');
                            } else {
                                const warehouse_name = row['warehouse_name'];
                                warehouse_id = await WareHouse.getByName(warehouse_name);
                                if (!warehouse_id) {
                                    console.log(`Warehouse Id not found for  Warehouse: ${warehouse_name}. Inserting into warehouses table.`);
                                    const insertQuery = `INSERT INTO warehouses (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${warehouse_name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    warehouse_id = result.recordset[0].id; // Fetch the newly generated warehouse_id
                                    console.log(`New warehouse_id inserted: ${warehouse_id}`);
                                }
                            }

                            // Validate and process 'machine_category_name'

                            if (!row['machine_category_name'] || row['machine_category_name'].trim() === '') {
                                console.log('Error: Machine Category Name must be provided.');
                                throw new Error('Machine Category Name must be provided');
                            } else {
                                const name = row['machine_category_name'];
                                machine_category_id = await MachineCategory.getByName(name);
                                if (!machine_category_id) {
                                    console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                    const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    machine_category_id = result.recordset[0].id; // Fetch the newly generated machine_category_id
                                    console.log(`New machine_category_id inserted: ${machine_category_id}`);
                                }
                            }

                            // Validate and process 'vehicle_id'

                            //  if (!row['description'] || row['description'].trim() === '') {
                            //       console.log('Error: vehicle_name must be provided.');
                            //      throw new Error('vehicle_name must be provided');
                            //   } else {
                            const des_name = row['description'];
                            item_id = await Item.getByName(des_name);
                            /*
                            if (!vehicle_id) {
                                console.log(`vehicle_id Id not found for vehicle_id: ${name}. Inserting into vehicle_id table.`);
                                const insertQuery = `INSERT INTO items (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;
    
                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New Status_id inserted: ${id}`);
                            }
                            */
                            //    }

                            // Validate and process 'manufactured_by'

                            //  if (!row['manufactured_by'] || row['manufactured_by'].trim() === '') {
                            //      console.log('Error: Manufactured By Name must be provided.');
                            //      throw new Error(' Manufactured By Name must be provided');
                            //  } else {
                            const manu_name = row['manufactured_by'];
                            User_id = await User.getByName(manu_name);
                            /*
                            if (!id) {
                                console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New id inserted: ${id}`);
                            }
                                */
                            //  }

                            // Validate and process 'incharge_id'

                            // if (!row['incharge_id'] || row['incharge_id'].trim() === '') {
                            //  console.log('Error: Manufactured By Name must be provided.');
                            //   throw new Error(' Manufactured By Name must be provided');
                            //  } else {
                            const first_name = row['incharge_id'];
                            Employee_id = await User.getByName(first_name);
                            /*
                            if (!id) {
                                console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New id inserted: ${id}`);
                            }
                                */
                            //    }

                            // Validate and process 'amc_warrenty_vendor_name'

                            // if (!row['amc_warrenty_vendor_name'] || row['amc_warrenty_vendor_name'].trim() === '') {
                            //     console.log('Error: Bussiness Partner Name must be provided.');
                            //    throw new Error(' Bussiness Partner Name must be provided');
                            // } else {
                            const ven_name = row['amc_warrenty_vendor_name'];
                            bussinesspartner_id = await User.getByName(ven_name);
                            /*
                            if (!id) {
                                console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New id inserted: ${id}`);
                            }
                                */
                            //  }

                            // Validate and process 'pm_check_list_no'

                            //   if (!row['pm_check_list_no'] || row['pm_check_list_no'].trim() === '') {
                            //       console.log('Error: PM CheckList Name must be provided.');
                            //       throw new Error(' PM CheckList Name must be provided');
                            //   } else {
                            const pm_name = row['pm_check_list_no'];
                            PMChecklist_id = await PMChecklist.getByName(pm_name);
                            /*
                            if (!id) {
                                console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New id inserted: ${id}`);
                            }
                                */
                            // }

                            // Validate and process 'status // active /inactive'

                            if (!row['status_name'] || row['status_name'].trim() === '') {
                                console.log('Error: status must be provided.');
                                throw new Error('status must be provided');
                            } else {
                                const name = row['status_name'];
                                status = await EmpStatus.getByStatus(name);
                                if (!status) {
                                    console.log(`Status Id not found for Status: ${status}. Inserting into status table.`);
                                    const insertQuery = `INSERT INTO status (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    status = result.recordset[0].id; // Fetch the newly generated id
                                    console.log(`New Status_id inserted: ${status}`);
                                }
                            }

                            // Validate and process 'project_name'

                            //   if (!row['project_name'] || row['project_name'].trim() === '') {
                            //       console.log('Error: Project Name must be provided.');
                            //       throw new Error(' Project Name Name must be provided');
                            //   } else {
                            const name = row['project_name'];
                            BpProject_id = await BpProject.getByName(name);
                            /*
                            if (!id) {
                                console.log(`machine_category_id not found for Item Group: ${name}. Inserting into machine_category table.`);
                                const insertQuery = `INSERT INTO machine_category (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                const result = await pool.request().query(insertQuery);
                                id = result.recordset[0].id; // Fetch the newly generated id
                                console.log(`New id inserted: ${id}`);
                            }
                                */
                            //}


                            // Validate and process 'branch_name'

                            if (!row['branch_name'] || row['branch_name'].trim() === '') {
                                console.log('Error: Category Name must be provided.');
                                throw new Error('Category Name must be provided');
                            } else {
                                const name = row['branch_name'];
                                branch_id = await Branch.getByName(name);
                                if (!branch_id) {
                                    console.log(`Branch Id not found for Branch Name: ${name}. Inserting into vehicle_category table.`);
                                    const insertQuery = `INSERT INTO branch (branch_name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                                    const result = await pool.request().query(insertQuery);
                                    branch_id = result.recordset[0].id; // Fetch the newly generated branch_id
                                    console.log(`New branch_id inserted: ${branch_id}`);
                                }
                            }

                            //invoice_date,installation_date,start_date,end_date,last_calibration_date,last_recondition_date

                            const IND = row['invoice_date'];

                            if (!IND) {
                                console.error('invoice_date is empty or undefined:', IND);
                                row['invoice_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof IND === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((IND - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof IND === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(IND, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['invoice_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['invoice_date']);
                                } else {
                                    console.error('Invalid date format:', IND);
                                    row['invoice_date'] = ''; // Handle invalid values
                                }
                            }

                            const ISD = row['installation_date'];

                            if (!ISD) {
                                console.error('installation_date is empty or undefined:', ISD);
                                row['installation_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof ISD === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((ISD - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof ISD === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(ISD, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['installation_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['installation_date']);
                                } else {
                                    console.error('Invalid date format:', ISD);
                                    row['installation_date'] = ''; // Handle invalid values
                                }
                            }





                            const SD = row['start_date'];

                            if (!SD) {
                                console.error('start_date is empty or undefined:', SD);
                                row['start_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof SD === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((SD - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof SD === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(SD, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['start_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['start_date']);
                                } else {
                                    console.error('Invalid date format:', SD);
                                    row['start_date'] = ''; // Handle invalid values
                                }
                            }

                            const ED = row['end_date'];

                            if (!ED) {
                                console.error('end_date is empty or undefined:', ED);
                                row['end_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof ED === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((ED - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof ED === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(ED, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['end_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['end_date']);
                                } else {
                                    console.error('Invalid date format:', ED);
                                    row['end_date'] = ''; // Handle invalid values
                                }
                            }


                            const LCD = row['last_calibration_date'];

                            if (!LCD) {
                                console.error('last_calibration_date is empty or undefined:', LCD);
                                row['last_calibration_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof LCD === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((LCD - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof LCD === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(LCD, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['last_calibration_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['last_calibration_date']);
                                } else {
                                    console.error('Invalid date format:', ED);
                                    row['last_calibration_date'] = ''; // Handle invalid values
                                }
                            }

                            const LRD = row['last_recondition_date'];
                            if (!LRD) {
                                console.error('last_recondition_date is empty or undefined:', LRD);
                                row['last_recondition_date'] = ''; // Handle empty values
                            } else {
                                let parsedDate;

                                if (typeof LRD === 'number') {
                                    // Excel may store dates as serial numbers (days since 1899-12-30)
                                    parsedDate = new Date((LRD - 25569) * 86400000); // Convert Excel serial to JS Date
                                } else if (typeof LRD === 'string') {
                                    // Try parsing common formats
                                    const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                                    for (const fmt of formatsToTry) {
                                        const tempDate = parse(LRD, fmt, new Date());
                                        if (isValid(tempDate)) {
                                            parsedDate = tempDate;
                                            break;
                                        }
                                    }
                                }

                                if (parsedDate && isValid(parsedDate)) {
                                    row['last_recondition_date'] = format(parsedDate, 'yyyy-MM-dd');
                                    console.log('Formatted Date:', row['last_recondition_date']);
                                } else {
                                    console.error('Invalid date format:', LRD);
                                    row['last_recondition_date'] = ''; // Handle invalid values
                                }
                            }



                            // Update row with generated data

                            row['item_group_id'] = item_group_id;
                            row['location_id'] = location_id;
                            row['department_id'] = department_id;
                            row['warehouse_id'] = warehouse_id;
                            row['item_id'] = item_id;
                            row['machine_category_id'] = machine_category_id;
                            row['manufactured_by'] = User_id;
                            row['incharge_id'] = Employee_id;
                            row['amc_warrenty_vendor_id'] = bussinesspartner_id;
                            row['pm_check_list_no'] = PMChecklist_id;
                            row['status'] = status;
                            row['created_by'] = userId;
                            row['is_active'] = 1;
                            row['created_at'] = this.getFormattedDateTime();
                            row['project_id'] = BpProject_id;
                            row['branch_id'] = branch_id;



                            // Prepare and execute the query for specific fields
                            const columns = [
                                'description'
                                , 'location_id'
                                , 'department_id'
                                , 'item_group_id'
                                , 'warehouse_id'
                                , 'item_id'
                                , 'machine_category_id'
                                , 'name'
                                , 'type'
                                , 'serial_no'
                                , 'manufactured_by'
                                , 'purchased_from'
                                , 'incharge_id'
                                , 'ownership'
                                , 'invoice_no'
                                , 'invoice_date'
                                , 'installation_date'
                                , 'amc_warrenty_type'
                                , 'amc_warrenty_vendor_id'
                                , 'start_date'
                                , 'end_date'
                                , 'pm_check_list_no'
                                , 'setup_time'
                                , 'std_stokes'
                                , 'recondition_freq'
                                , 'setup_cost'
                                , 'purchase_price'
                                , 'acceptance_criteria'
                                , 'model_no'
                                , 'made_in'
                                , 'weight'
                                , 'availability_day'
                                , 'life_type'
                                , 'total_life'
                                , 'rate_per_hour'
                                , 'calibration_req'
                                , 'calibration_freq'
                                , 'last_calibration_date'
                                , 'completed_strokes'
                                , 'stroke_cmp_afet_recnd'
                                , 'completed_life_cycle'
                                , 'last_recondition_date'
                                , 'other_cost_per_hour'
                                , 'short_id'
                                , 'capacity_in_wgt'
                                , 'no_of_heats'
                                , 'machine_no'
                                , 'status'
                                , 'remarks'
                                , 'is_active'
                                , 'created_by'
                                , 'created_at'

                                , 'amort_life'
                                , 'amort_life_comp'
                                , 'amort_value'
                                , 'amort_val_recover'
                                , 'recond_qty1'
                                , 'recond_qty2'
                                , 'recond_qty3'
                                , 'recond_qty4'
                                , 'recond_qty5'
                                , 'recond1_cmpltd_qty'
                                , 'recond2_cmpltd_qty'
                                , 'recond3_cmpltd_qty'
                                , 'recond4_cmpltd_qty'
                                , 'recond5_cmpltd_qty'
                                , 'project_id'
                                , 'driver_name'
                                , 'branch_id'
                            ];
                            const values = columns
                                .map(column => `'${row[column]?.toString().replace(/'/g, "''") || ''}'`)
                                .join(', ');

                            const query = `INSERT INTO ${tableName} (${columns.map(col => `[${col}]`).join(', ')}) VALUES (${values})`;

                            console.log('Executing query:', query);
                            await pool.request().query(query);


                        }
                    }
                }



            }



            //businesspartners
            else if (tableName === 'businesspartners') {
                console.log("data:", data)
                const pool = await getConnection(req);
                // const workbook = new ExcelJS.Workbook();

                // // Read the existing Excel file
                // await workbook.xlsx.readFile(excelFilePath);
                // const worksheet = workbook.getWorksheet(1); // Assumes first sheet

                // // Ensure 'is_valid' column exists
                // const headers = worksheet.getRow(1).values; // Get header row values
                // let isValidIndex = headers.indexOf('is_valid');

                // if (isValidIndex === -1) {
                //     headers.push('is_valid');
                //     worksheet.getRow(1).values = headers;
                //     isValidIndex = headers.length - 1; // Update index for later use
                // }

                // Define worksheet columns dynamically
                // worksheet.columns = [
                //     { key: 'code1', header: 'code1' },
                //     { key: 'code', header: 'code' },
                //     { key: 'name', header: 'name' },
                //     { key: 'foreign_name', header: 'foreign_name' },
                //     { key: 'group_name', header: 'group_name' },
                //     { key: 'currency_name', header: 'currency_name' },
                //     { key: 'federal_tax_id', header: 'federal_tax_id' },
                //     { key: 'telephone', header: 'telephone' },
                //     { key: 'mobile', header: 'mobile' },
                //     { key: 'fax', header: 'fax' },
                //     { key: 'email', header: 'email' },
                //     { key: 'website', header: 'website' },
                //     { key: 'shippingtype_name', header: 'shippingtype_name' },
                //     { key: 'industry_name', header: 'industry_name' },
                //     { key: 'businesspartner_type_name', header: 'businesspartner_type_name' },
                //     { key: 'contact_person', header: 'contact_person' },
                //     { key: 'payment_terms_name', header: 'payment_terms_name' },
                //     { key: 'interest_arrears', header: 'interest_arrears' },
                //     { key: 'price_list_name', header: 'price_list_name' },
                //     { key: 'total_discount', header: 'total_discount' },
                //     { key: 'credit_limit', header: 'credit_limit' },
                //     { key: 'commitment_limit', header: 'commitment_limit' },
                //     { key: 'dunning_term_id', header: 'dunning_term_id' },
                //     { key: 'effective_discount_group_name', header: 'effective_discount_group_name' },
                //     { key: 'effective_price_name', header: 'effective_price_name' },
                //     { key: 'bank_name', header: 'bank_name' },
                //     { key: 'bank_code', header: 'bank_code' },
                //     { key: 'account', header: 'account' },
                //     { key: 'swift_code', header: 'swift_code' },
                //     { key: 'bank_account_name', header: 'bank_account_name' },
                //     { key: 'branch', header: 'branch' },
                //     { key: 'ctrl_int_id', header: 'ctrl_int_id' },
                //     { key: 'iban', header: 'iban' },
                //     { key: 'mandate_id', header: 'mandate_id' },
                //     { key: 'signature_date', header: 'signature_date' },
                //     { key: 'credit_card_type_id', header: 'credit_card_type_id' },
                //     { key: 'credit_card_no', header: 'credit_card_no' },
                //     { key: 'exp_date', header: 'exp_date' },
                //     { key: 'id_no', header: 'id_no' },
                //     { key: 'avg_delay', header: 'avg_delay' },
                //     { key: 'priority_name', header: 'priority_name' },
                //     { key: 'default_iban', header: 'default_iban' },
                //     { key: 'holidays_id', header: 'holidays_id' },
                //     { key: 'payment_dates', header: 'payment_dates' },
                //     { key: 'hb_country_name', header: 'hb_country_name' },
                //     { key: 'hb_bank_name', header: 'hb_bank_name' },
                //     { key: 'hb_account_no', header: 'hb_account_no' },
                //     { key: 'hb_branch', header: 'hb_branch' },
                //     { key: 'hb_iban', header: 'hb_iban' },
                //     { key: 'hb_swift_code', header: 'hb_swift_code' },
                //     { key: 'hb_control_no', header: 'hb_control_no' },
                //     { key: 'reference_details', header: 'reference_details' },
                //     { key: 'payment_block', header: 'payment_block' },
                //     { key: 'payment_block_id', header: 'payment_block_id' },
                //     { key: 'single_payment', header: 'single_payment' },
                //     { key: 'collection_authorization', header: 'collection_authorization' },
                //     { key: 'bank_charges_allocation_code_id', header: 'bank_charges_allocation_code_id' },
                //     { key: 'remarks', header: 'remarks' },
                //     { key: 'partner_type', header: 'partner_type' },
                //     { key: 'lead_time', header: 'lead_time' },
                // ];
                // worksheet.columns = [
                //     // { key: 'code1', header: 'code1' },
                //     { key: 'code', header: 'Supplier Code' },
                //     { key: 'name', header: 'Display Name' },
                //     { key: 'email', header: 'Email' },
                //     { key: 'contact_person', header: 'Contact Person' },
                //     { key: 'mobile', header: 'Contact Number' },
                //     { key: 'telephone', header: 'Phone' },
                //     { key: 'cr_no', header: 'CR Number' },
                //     { key: 'cr_expiry_date', header: 'CR Expiry Date' },
                //     { key: 'vat_no', header: 'VAT NO' },
                //     { key: 'vat_expiry_date', header: 'VAT Expiry Date' },
                //     { key: 'address', header: 'Address' },
                //     { key: 'country', header: 'Country' },
                //     { key: 'type_of_supply', header: 'Type of Supply' },
                //     { key: 'partner_type', header: 'Partner Type' },
                //     { key: 'group_name', header: 'Group Name' },
                //     { key: 'currency_name', header: 'Currency' },
                // ];




                // Validate data
                // data.forEach((row, index) => {
                //     let statusMessage = '';
                //     row['code1'] = 'Manual'
                //     if (!row['Supplier Code '] || row['Supplier Code '].trim() === '') {
                //         statusMessage += 'Supplier or customer Code must be provided. ';
                //     }

                //     if (!row['Display Name'] || row['Display Name'].trim() === '') {
                //         statusMessage += 'Display Name must be provided. ';
                //     }

                //     row['is_valid'] = statusMessage ? statusMessage.trim() : 'Valid';

                //     // Write 'is_valid' data to the correct cell in the Excel sheet
                //     const excelRow = worksheet.getRow(index + 2);
                //     excelRow.getCell(isValidIndex).value = row['is_valid'];
                //     excelRow.commit();
                // });

                // await workbook.xlsx.writeFile(excelFilePath);

                // Process valid rows
                for (const row of data) {
                    // if (row['is_valid'] !== 'Valid') continue;

                    let group_id = null;
                    let currency_id = null;
                    let shippingtype_id = null;
                    let industry_id = null;
                    let businesspartner_type_id = null;
                    let payment_terms_id = null;
                    let price_list_id = null;
                    let effective_discount_id = null;
                    let effective_price_id = null;
                    let priority_id = null;
                    let hbcountry_id = null;
                    let hbbank_id = null;


                    row['code1'] = 'Manual';
                    const name = row['Display Name'];
                    // Check if 'name' exists
                    if (name && name.trim() !== '') {
                        // Check for duplicate names
                        const duplicateQuery = `SELECT name FROM ${tableName} WHERE name = '${name.replace(/'/g, "''")}'`;
                        const duplicateResult = await pool.request().query(duplicateQuery);

                        if (duplicateResult.recordset.length > 0) {
                            console.log(`Error: Duplicate Name found: ${name}`);
                            continue; // Skip this row instead of throwing an error
                        }

                        // Handle document numbering
                        if (['Supplier', 'Customer'].includes(row['Partner Type'].toLowerCase())) {
                            const document_id = '18';
                            const nextItem = await DocumentNumbering.getByDocIdType(document_id, row['Partner Type'], req);

                            if (!nextItem) {
                                console.log('Error: Failed to generate next item number.');
                                continue;
                            }
                            row['code'] = nextItem;
                        } else if (row['code1'].toLowerCase() === 'manual' && (!row['Supplier Code '] || row['Supplier Code '].trim() === '')) {
                            console.log('Error: Manual code must be provided.');
                            continue;
                        }

                        // Fetch group ID
                        // Validate and process 'item_group_name'
                        const group_name = row['Group Name'];
                        if (!group_name || group_name.trim() === '') {
                            console.log('Error: Group Name must be provided.');
                            throw new Error('Group Name must be provided');
                        } else {

                            group_id = await Group.getByName(group_name, req);
                            // if (!group_id) {
                            //     console.log(`Item Group Id not found for Item Group: ${group_name}. Inserting into item_groups table.`);
                            //     const insertQuery = `INSERT INTO groups (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${group_name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                            //     const result = await pool.request().query(insertQuery);
                            //     group_id = result.recordset[0].id; // Fetch the newly generated group_id
                            //     console.log(`New group_id inserted: ${group_id}`);
                            // }
                        }

                        // Fetch currency
                        if (!row['Currency'] || row['Currency'].trim() === '') {
                            console.log('Error: Currency Name must be provided.');
                            throw new Error('Currency Name must be provided');
                        } else {
                            const currency_name = row['Currency'];
                            currency_id = await Currency.getByCode(name, req);
                            // if (!currency_id) {
                            //     console.log(`Currency Id not found for Currency: ${currency_name}. Inserting into Currency table.`);
                            //     const insertQuery = `INSERT INTO currency (code, name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${currency_name.replace(/'/g, "''")}', '${currency_name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                            //     const result = await pool.request().query(insertQuery);
                            //     currency_id = result.recordset[0].id; // Fetch the newly generated currency_id
                            //     console.log(`New currency_id inserted: ${currency_id}`);
                            // }
                        }

                        // Validate and process 'vehicle_id'

                        //  if (!row['description'] || row['description'].trim() === '') {
                        //       console.log('Error: vehicle_name must be provided.');
                        //      throw new Error('vehicle_name must be provided');
                        //   } else {
                        // const shippingtype_name = row['shippingtype_name'];
                        // shippingtype_id = await ShippingType.getByName(shippingtype_name);
                        /*
                        if (!vehicle_id) {
                            console.log(`vehicle_id Id not found for vehicle_id: ${name}. Inserting into vehicle_id table.`);
                            const insertQuery = `INSERT INTO items (name, created_by, created_at) OUTPUT INSERTED.id VALUES ('${name.replace(/'/g, "''")}', '${userId}', '${this.getFormattedDateTime()}')`;

                            const result = await pool.request().query(insertQuery);
                            id = result.recordset[0].id; // Fetch the newly generated id
                            console.log(`New Status_id inserted: ${id}`);
                        }
                        */
                        //    }

                        //Industry_id   
                        // const Industry_name = row['industry_name'];
                        // if (!Industry_name) {
                        //     industry_id = '';
                        // } else {
                        //     industry_id = await Industry.getByName(Industry_name);
                        // }
                        //businesspartner_type_name
                        // const businesspartner_type_name = row['businesspartner_type_name'];
                        // if (!businesspartner_type_name) {
                        //     businesspartner_type_id = '';
                        // } else {
                        //     businesspartner_type_id = await BusinessPartner.getByName(businesspartner_type_name);
                        // }
                        //payment_terms_name
                        // const payment_terms_name = row['payment_terms_name'];
                        // if (!payment_terms_name) {
                        //     payment_terms_id = '';
                        // } else {
                        //     payment_terms_id = await PaymentTerm.getByName(payment_terms_name);
                        // }
                        //price_list_name
                        // const price_list_name = row['price_list_name'];
                        // if (!price_list_name) {
                        //     price_list_id = '';
                        // } else {
                        //     price_list_id = await PriceList.getByName(price_list_name);
                        // }
                        //effective_discount_group_name
                        // const effective_discount_group_name = row['effective_discount_group_name'];
                        // if (!effective_discount_group_name) {
                        //     effective_discount_id = '';
                        // } else {
                        //     effective_discount_id = await EffectiveDiscountGroup.getByName(effective_discount_group_name);
                        // }
                        //effective_price_name
                        // const effective_price_name = row['effective_price_name'];
                        // if (!effective_price_name) {
                        //     effective_price_id = '';
                        // } else {
                        //     effective_price_id = await EffectivePrice.getByName(effective_price_name);
                        // }
                        //priority_name
                        // const priority_name = row['priority_name'];
                        // if (!priority_name) {
                        //     priority_id = '';
                        // } else {
                        //     priority_id = await Priority.getByName(priority_name);
                        // }
                        //hb_country_name
                        // const hb_country_name = row['hb_country_name'];
                        // if (!hb_country_name) {
                        //     hbcountry_id = '';
                        // } else {
                        //     hbcountry_id = await Country.getByName(hb_country_name);
                        // }
                        //hb_bank_name
                        // const hb_bank_name = row['hb_bank_name'];
                        // if (!hb_bank_name) {
                        //     hbbank_id = '';
                        // } else {
                        //     hbbank_id = await Bank.getByName(hb_bank_name);
                        // }


                        // Update row with generated data

                        row['code'] = row['Supplier Code '];
                        row['code1'] = 'Manual';
                        row['name'] = row['Display Name'];
                        row['group_id'] = group_id;
                        row['currency_id'] = currency_id;
                        row['telephone'] = row['Phone'];
                        row['mobile'] = row['Contact Number'] || '';
                        row['email'] = row['Email'];
                        row['contact_person'] = row['Contact Person '];
                        row['address'] = row['Address'];
                        row['country'] = row['Country'];
                        row['is_active'] = 1;
                        row['created_by'] = userId;
                        row['created_at'] = this.getFormattedDateTime();
                        row['partner_type'] = row['Partner Type'];
                        row['vat_no'] = row['VAT NO'];
                        row['vat_expiry_date'] = row['VAT Expiry Date '] ||  row['VAT Expiry Date'];
                        row['cr_no'] = row['CR Number'];
                        row['cr_expiry_date'] = row['CR Expiry Date '] || row['CR Expiry Date'];
                        row['type_of_supply'] = row['Type of Supply']

                        // row['group_id'] = group_id;
                        // row['currency_id'] = currency_id;
                        // row['shippingtype_id'] = shippingtype_id;
                        // row['industry_id'] = industry_id;
                        // row['businesspartner_type_id'] = businesspartner_type_id;
                        // row['payment_terms_id'] = payment_terms_id;
                        // row['price_list_id'] = price_list_id;
                        // row['effective_discount_id'] = effective_discount_id;
                        // row['effective_price_id'] = effective_price_id;
                        // row['priority_id'] = priority_id;
                        // row['hbcountry_id'] = hbcountry_id;
                        // row['hbbank_id'] = hbbank_id;
                        // row['created_by'] = userId;
                        // row['is_active'] = 1;
                        // row['created_at'] = this.getFormattedDateTime();

                        // set dateformat -- signature_date,exp_date,payment_dates


                        // const SD = row['signature_date'];

                        // if (!SD) {
                        //     console.error('signature_date is empty or undefined:', SD);
                        //     row['signature_date'] = ''; // Handle empty values
                        // } else {
                        //     let parsedDate;

                        //     if (typeof SD === 'number') {
                        //         // Excel may store dates as serial numbers (days since 1899-12-30)
                        //         parsedDate = new Date((SD - 25569) * 86400000); // Convert Excel serial to JS Date
                        //     } else if (typeof SD === 'string') {
                        //         // Try parsing common formats
                        //         const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                        //         for (const fmt of formatsToTry) {
                        //             const tempDate = parse(SD, fmt, new Date());
                        //             if (isValid(tempDate)) {
                        //                 parsedDate = tempDate;
                        //                 break;
                        //             }
                        //         }
                        //     }

                        //     if (parsedDate && isValid(parsedDate)) {
                        //         row['signature_date'] = format(parsedDate, 'yyyy-MM-dd');
                        //         console.log('Formatted Date:', row['signature_date']);
                        //     } else {
                        //         console.error('Invalid date format:', SD);
                        //         row['signature_date'] = ''; // Handle invalid values
                        //     }
                        // }

                        // const ED = row['exp_date'];

                        // if (!ED) {
                        //     console.error('exp_date is empty or undefined:', ED);
                        //     row['exp_date'] = ''; // Handle empty values
                        // } else {
                        //     let parsedDate;

                        //     if (typeof ED === 'number') {
                        //         // Excel may store dates as serial numbers (days since 1899-12-30)
                        //         parsedDate = new Date((ED - 25569) * 86400000); // Convert Excel serial to JS Date
                        //     } else if (typeof ED === 'string') {
                        //         // Try parsing common formats
                        //         const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                        //         for (const fmt of formatsToTry) {
                        //             const tempDate = parse(ED, fmt, new Date());
                        //             if (isValid(tempDate)) {
                        //                 parsedDate = tempDate;
                        //                 break;
                        //             }
                        //         }
                        //     }

                        //     if (parsedDate && isValid(parsedDate)) {
                        //         row['exp_date'] = format(parsedDate, 'yyyy-MM-dd');
                        //         console.log('Formatted Date:', row['exp_date']);
                        //     } else {
                        //         console.error('Invalid date format:', ED);
                        //         row['exp_date'] = ''; // Handle invalid values
                        //     }
                        // }

                        // const PD = row['payment_dates'];

                        // if (!PD) {
                        //     console.error('payment_dates is empty or undefined:', PD);
                        //     row['payment_dates'] = ''; // Handle empty values
                        // } else {
                        //     let parsedDate;

                        //     if (typeof PD === 'number') {
                        //         // Excel may store dates as serial numbers (days since 1899-12-30)
                        //         parsedDate = new Date((PD - 25569) * 86400000); // Convert Excel serial to JS Date
                        //     } else if (typeof PD === 'string') {
                        //         // Try parsing common formats
                        //         const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                        //         for (const fmt of formatsToTry) {
                        //             const tempDate = parse(PD, fmt, new Date());
                        //             if (isValid(tempDate)) {
                        //                 parsedDate = tempDate;
                        //                 break;
                        //             }
                        //         }
                        //     }

                        //     if (parsedDate && isValid(parsedDate)) {
                        //         row['payment_dates'] = format(parsedDate, 'yyyy-MM-dd');
                        //         console.log('Formatted Date:', row['payment_dates']);
                        //     } else {
                        //         console.error('Invalid date format:', PD);
                        //         row['payment_dates'] = ''; // Handle invalid values
                        //     }
                        // }.

                        // Usage in your processing
                        const vat_expiry_date = row['vat_expiry_date'];
                        const cr_expiry_date = row['cr_expiry_date'];
console.log('Original vat_expiry_date:', vat_expiry_date);
console.log('Original cr_expiry_date:', cr_expiry_date);
                        row['vat_expiry_date'] = parseDateField(vat_expiry_date, 'vat_expiry_date');
                        row['cr_expiry_date'] = parseDateField(cr_expiry_date, 'cr_expiry_date');


                        // import { format, parse, isValid } from 'date-fns';

                        // const vat_expiry_date = row['vat_expiry_date'];

                        // if (!vat_expiry_date) {
                        //     console.error('vat_expiry_date is empty or undefined:', vat_expiry_date);
                        //     row['vat_expiry_date'] = '';
                        // } else {
                        //     let parsedDate;

                        //     if (typeof vat_expiry_date === 'number') {
                        //         // Excel serial number
                        //         parsedDate = new Date((vat_expiry_date - 25569) * 86400000);
                        //     } else if (typeof vat_expiry_date === 'string') {
                        //         // Try parsing with date-fns for various formats
                        //         const trimmedDate = vat_expiry_date.trim();

                        //         // Try different formats in order of likelihood
                        //         const formatAttempts = [
                        //             { format: 'dd/MMM/yy', example: '19/Sep/25' },
                        //             { format: 'dd/MMM/yyyy', example: '19/Sep/2025' },
                        //             { format: 'dd-MMM-yy', example: '19-Sep-25' },
                        //             { format: 'MM/dd/yyyy', example: '09/19/2025' },
                        //             { format: 'dd/MM/yyyy', example: '19/09/2025' },
                        //             { format: 'yyyy-MM-dd', example: '2025-09-19' }
                        //         ];

                        //         for (const attempt of formatAttempts) {
                        //             try {
                        //                 parsedDate = parse(trimmedDate, attempt.format, new Date());
                        //                 if (isValid(parsedDate)) {
                        //                     console.log(`Successfully parsed "${trimmedDate}" as format "${attempt.format}"`);
                        //                     break;
                        //                 }
                        //             } catch (error) {
                        //                 // Continue to next format
                        //             }
                        //         }
                        //     }

                        //     if (parsedDate && isValid(parsedDate)) {
                        //         row['vat_expiry_date'] = format(parsedDate, 'yyyy-MM-dd');
                        //         console.log('Formatted Date:', row['vat_expiry_date']);
                        //     } else {
                        //         console.error('Invalid date format:', vat_expiry_date);
                        //         row['vat_expiry_date'] = '';
                        //     }
                        // }


                        // const cr_expiry_date = row['cr_expiry_date'];
                        // // row['vat_expiry_date'] = '';
                        // // if (!cr_expiry_date1) {
                        // //     const crExpiryDate = new Date(cr_expiry_date1);

                        // //     // To YYYY-MM-DD (ISO format)
                        // //     const cr_expiry_date = crExpiryDate.toISOString().split('T')[0];
                        // //     row['vat_expiry_date'] = cr_expiry_date;
                        // // }
                        // if (!cr_expiry_date) {
                        //     console.error('cr_expiry_date is empty or undefined:', cr_expiry_date);
                        //     row['vat_expiry_date'] = ''; // Handle empty values
                        // } else {
                        //     let parsedDate;

                        //     if (typeof cr_expiry_date === 'number') {
                        //         // Excel may store dates as serial numbers (days since 1899-12-30)
                        //         parsedDate = new Date((cr_expiry_date - 25569) * 86400000); // Convert Excel serial to JS Date
                        //     } else if (typeof cr_expiry_date === 'string') {
                        //         // Try parsing common formats
                        //         const formatsToTry = ['MM/dd/yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'd/M/yyyy'];
                        //         for (const fmt of formatsToTry) {
                        //             const tempDate = parse(cr_expiry_date, fmt, new Date());
                        //             if (isValid(tempDate)) {
                        //                 parsedDate = tempDate;
                        //                 break;
                        //             }
                        //         }
                        //     }

                        //     if (parsedDate && isValid(parsedDate)) {
                        //         row['cr_expiry_date'] = parsedDate.toISOString().split('T')[0];
                        //         // row['cr_expiry_date'] = format(parsedDate, 'yyyy-MM-dd');
                        //         console.log('Formatted Date:', row['cr_expiry_date']);
                        //     } else {
                        //         console.error('Invalid date format:', cr_expiry_date);
                        //         row['cr_expiry_date'] = ''; // Handle invalid values
                        //     }
                        // }
                        // const columns = [
                        //     'code'
                        //     , 'code1'
                        //     , 'name'
                        //     , 'foreign_name'
                        //     , 'group_id'
                        //     , 'currency_id'
                        //     , 'federal_tax_id'
                        //     , 'telephone'
                        //     , 'mobile'
                        //     , 'fax'
                        //     , 'email'
                        //     , 'website'
                        //     , 'password'
                        //     , 'shippingtype_id'
                        //     , 'industry_id'
                        //     , 'businesspartner_type_id'
                        //     , 'contact_person'
                        //     , 'payment_terms_id'
                        //     , 'interest_arrears'
                        //     , 'price_list_id'

                        //     , 'total_discount'
                        //     , 'credit_limit'
                        //     , 'commitment_limit'
                        //     , 'dunning_term_id'
                        //     , 'effective_discount_group_id'
                        //     , 'effective_price_id'
                        //     , 'bank_country_id'
                        //     , 'bank_name'
                        //     , 'bank_code'
                        //     , 'account'

                        //     , 'swift_code'
                        //     , 'bank_account_name'
                        //     , 'branch'
                        //     , 'ctrl_int_id'
                        //     , 'iban'
                        //     , 'mandate_id'
                        //     , 'signature_date'
                        //     , 'credit_card_type_id'
                        //     , 'credit_card_no'
                        //     , 'exp_date'
                        //     , 'id_no'
                        //     , 'avg_delay'
                        //     , 'priority_id'
                        //     , 'default_iban'
                        //     , 'holidays_id'
                        //     , 'payment_dates'
                        //     , 'hb_country_id'
                        //     , 'hb_bank_id'
                        //     , 'hb_account_no'
                        //     , 'hb_branch'
                        //     , 'hb_iban'
                        //     , 'hb_swift_code'
                        //     , 'hb_control_no'
                        //     , 'reference_details'
                        //     , 'payment_block'
                        //     , 'payment_block_id'
                        //     , 'single_payment'
                        //     , 'collection_authorization'
                        //     , 'bank_charges_allocation_code_id'
                        //     , 'remarks'
                        //     , 'is_active'
                        //     , 'created_by'
                        //     , 'created_at'
                        //     , 'partner_type'
                        //     , 'lead_time'
                        //     , 'vat_no'
                        // ];

                        const columns = [
                            'code'
                            , 'code1'
                            , 'name'
                            , 'group_id'
                            , 'currency_id'
                            , 'telephone'
                            , 'mobile'
                            , 'email'
                            , 'is_active'
                            , 'created_by'
                            , 'created_at'
                            , 'partner_type'
                            , 'vat_no'
                            , 'vat_expiry_date'
                            , 'cr_no'
                            , 'cr_expiry_date'
                            , 'type_of_supply'
                        ];


                        const values = columns
                            .map(column => `'${row[column]?.toString().replace(/'/g, "''") || ''}'`)
                            .join(', ');

                        const query = `INSERT INTO ${tableName} (${columns.map(col => `[${col}]`).join(', ')}) VALUES (${values}); SELECT SCOPE_IDENTITY() AS id`;

                        console.log('Executing query:', query);
                        let result = await pool.request().query(query);
                        const insertedId = result.recordset[0].id;
                        if (insertedId) {
                            console.log('Inserted businesspartner ID:', insertedId);
                            // Insert address
                            if (row['address'] && row['address'].trim() !== '') {
                                let bpAddress = { bp_id: insertedId, address_type: 'billing_address', address: row['address'], is_default: 1, created_by: userId, created_at: this.getFormattedDateTime() };
                                console.log('Inserting BP Address:', bpAddress);
                                await BusinesspartnerAddress.create(bpAddress, req);
                            }
                            // Insert contact person
                            if (row['contact_person'] && row['contact_person'].trim() !== '') {
                                let bpContactPerson = {
                                    bp_id: insertedId,
                                    first_name: row['contact_person'] || '',
                                    tel: row['telephone'] || null,
                                    mobile: row['mobile'].toString() || null,
                                    email: row['email'] || null,
                                    is_default: 1,
                                    created_by: userId

                                }
                                console.log('Inserting BP contact:', bpContactPerson);
                                await BPContactPerson.create(bpContactPerson, req);
                            }
                        }

                        // Update the next_no after inserting the record if 'item_code' is 'auto'
                        if (['Supplier', 'Customer'].includes(row['Partner Type'].toLowerCase())) {
                            const document_id = '18';

                            const updateNextNo = await DocumentNumbering.updateNextNo(document_id, row['Partner Type']); // Added partner_type if required
                            console.log('Next number updated:', updateNextNo);
                        }
                    }


                }

            }

              else if (tableName === 'sales_invoice_items') {
                const pool = await getConnection(req);
                console.log(`[SI] ✅ Entered sales_invoice_items block`);
                console.log(`[SI] Total raw rows received: ${data.length}`);
                console.log(`[SI] Excel headers found:`, data[0] ? Object.keys(data[0]) : 'NO DATA');

                const headerTable = 'sales_invoice';
                const itemTable   = 'sales_invoice_items';

                // ── Group rows by D.No ──────────────────────────────────────
                const invoiceMap = new Map();
                for (const row of data) {
                    const dNo = String(row['D.No'] || '').trim();
                    if (!dNo) { console.log(`[SI] ⚠️ Row skipped — D.No empty`); continue; }
                    if (!invoiceMap.has(dNo)) invoiceMap.set(dNo, []);
                    invoiceMap.get(dNo).push(row);
                }
                console.log(`[SI] Invoices to process: ${invoiceMap.size}`, [...invoiceMap.keys()]);

                const resultDetails = [];
                let insertedCount = 0;
                let skippedCount  = 0;

                // ── Helper: read field with fallback key ────────────────────
                const readField = (obj, ...keys) => {
                    for (const k of keys) {
                        if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return String(obj[k]).trim();
                    }
                    return '';
                };

                for (const [dNo, rows] of invoiceMap.entries()) {
                    const firstRow         = rows[0];
                    const invoiceNo        = readField(firstRow, 'D.No');
                    const invoiceDateRaw   = readField(firstRow, 'Date');
                    const customerCode     = readField(firstRow, 'Customer Code', 'customer_code');
                    const customerName     = readField(firstRow, 'Customer Name', 'customer_name');
                    const paymentTermsName = readField(firstRow, 'Payment Terms', 'payment_terms');
                    const customerRef      = readField(firstRow, 'Customer Ref No', 'customer_ref_no');
                    const invoiceDate      = parseDateField(invoiceDateRaw, 'invoice_date') || null;

                    console.log(`\n[SI] ── Invoice: "${invoiceNo}" ──────────────────────────`);
                    console.log(`[SI]   customer="${customerCode}", date="${invoiceDate}", rows=${rows.length}`);

                    // ── STEP 1: Resolve customer → businesspartners ─────────
                    let bpId = null;
                    const bpRes = await pool.request()
                        .input('code', sql.NVarChar, customerCode)
                        .query(`SELECT id FROM businesspartners
                                WHERE LTRIM(RTRIM(code)) = @code
                                AND partner_type IN ('Customer','customer')`);

                    if (bpRes.recordset.length > 0) {
                        bpId = bpRes.recordset[0].id;
                        console.log(`[SI]   ✅ Customer found: id=${bpId}`);
                    } else {
                        skippedCount++;
                        console.log(`[SI]   ❌ SKIPPED — customer "${customerCode}" not found`);
                        resultDetails.push({ invoice_no: invoiceNo, customer: customerCode, status: `Customer "${customerCode}" not found in Business Partner master.` });
                        continue;
                    }

                    // ── STEP 2: Payment Terms ───────────────────────────────
                    let paymentTermId = null;
                    let noOfDays      = 0;
                    if (paymentTermsName) {
                        const ptRes = await pool.request()
                            .input('pname', sql.NVarChar, paymentTermsName)
                            .query(`SELECT id, no_of_days FROM payment_terms WHERE LTRIM(RTRIM(name)) = @pname`);
                        if (ptRes.recordset.length > 0) {
                            paymentTermId = ptRes.recordset[0].id;
                            noOfDays      = parseInt(ptRes.recordset[0].no_of_days) || 0;
                            console.log(`[SI]   ✅ Payment term found: id=${paymentTermId}, days=${noOfDays}`);
                        } else {
                            console.log(`[SI]   ℹ️ Payment term not found — auto-creating "${paymentTermsName}"`);
                            const daysMatch = paymentTermsName.match(/(\d+)/);
                            noOfDays = daysMatch ? parseInt(daysMatch[1]) : 0;
                            try {
                                const ptIns = await pool.request()
                                    .input('pname',    sql.NVarChar, paymentTermsName)
                                    .input('days',     sql.Int,      noOfDays)
                                    .input('by',       sql.Int,      userId)
                                    .query(`INSERT INTO payment_terms (name, no_of_days, created_by, created_at)
                                            OUTPUT INSERTED.id
                                            VALUES (@pname, @days, @by, GETDATE())`);
                                paymentTermId = ptIns.recordset[0].id;
                                console.log(`[SI]   ✅ Auto-created payment term: id=${paymentTermId}`);
                            } catch (ptErr) {
                                console.log(`[SI]   ⚠️ Payment term create failed: ${ptErr.message} — using NULL`);
                            }
                        }
                    }

                    // Compute due_date
                    const dueDate = invoiceDate
                        ? new Date(new Date(invoiceDate).getTime() + noOfDays * 86400000).toISOString().split('T')[0]
                        : null;
                    console.log(`[SI]   due_date: ${invoiceDate} + ${noOfDays} days = ${dueDate}`);

                    // ── STEP 3: Duplicate check ─────────────────────────────
                    const dupChk = await pool.request()
                        .input('inv', sql.NVarChar, invoiceNo)
                        .query(`SELECT id FROM ${headerTable} WHERE invoice_no = @inv`);
                    if (dupChk.recordset.length > 0) {
                        skippedCount++;
                        console.log(`[SI]   ❌ SKIPPED — invoice "${invoiceNo}" already exists`);
                        resultDetails.push({ invoice_no: invoiceNo, customer: customerCode, status: `Invoice No "${invoiceNo}" already exists.` });
                        continue;
                    }

                    // ── STEP 4: Aggregate totals ────────────────────────────
                    let subTotal = 0, totalDiscount = 0, totalTax = 0, totalNet = 0, grossAmount = 0;
                    for (const r of rows) {
                        subTotal      += parseFloat(r['Gross']    || 0);
                        totalDiscount += parseFloat(r['Discount'] || 0);
                        totalTax      += parseFloat(r['Tax']      || 0);
                        totalNet      += parseFloat(r['Net']      || 0);
                        grossAmount   += parseFloat(r['Gross']    || 0);
                    }
                    console.log(`[SI]   Totals → gross=${grossAmount}, discount=${totalDiscount}, tax=${totalTax}, net=${totalNet}`);

                    // ── STEP 5: INSERT sales_invoice header ─────────────────
                    console.log(`[SI]   STEP 5: Inserting header — sales_type='Trading', currency_id=1`);
                    let invoiceId;
                    try {
                        const hdrIns = await pool.request()
                            .input('customer_id',     sql.Int,      bpId)
                            .input('invoice_no',      sql.NVarChar, invoiceNo)
                            .input('invoice_date',    sql.Date,     invoiceDate)
                            .input('posting_date',    sql.Date,     invoiceDate)
                            .input('due_date',        sql.Date,     dueDate || invoiceDate)
                            .input('name',            sql.NVarChar, customerName)
                            .input('customer_ref_no', sql.NVarChar, customerRef    || null)
                            .input('payment_term_id', sql.Int,      paymentTermId  || null)
                            .input('status',          sql.NVarChar, 'Open')
                            .input('sub_total',       sql.Float,    subTotal)
                            .input('discount',        sql.Float,    totalDiscount)
                            .input('tax',             sql.Float,    totalTax)
                            .input('total',           sql.Float,    totalNet)
                            .input('balance_amount',  sql.Float,    totalNet)
                            .input('gross_amount',    sql.Float,    grossAmount)
                            .input('branch_id',       sql.Int,      1)
                            .input('currency_id',     sql.Int,      1)
                            .input('sales_type',      sql.NVarChar, 'Trading')
                            .input('is_active',       sql.TinyInt,  1)
                            .input('created_by',      sql.Int,      userId)
                            .query(`
                                INSERT INTO ${headerTable}
                                    (customer_id, invoice_no, invoice_date, posting_date, due_date,
                                     name, customer_ref_no, payment_term_id, status,
                                     sub_total, discount, tax, total, balance_amount, gross_amount,
                                     branch_id, currency_id, sales_type,
                                     is_active, created_by, created_at)
                                OUTPUT INSERTED.id
                                VALUES
                                    (@customer_id, @invoice_no, @invoice_date, @posting_date, @due_date,
                                     @name, @customer_ref_no, @payment_term_id, @status,
                                     @sub_total, @discount, @tax, @total, @balance_amount, @gross_amount,
                                     @branch_id, @currency_id, @sales_type,
                                     @is_active, @created_by, GETDATE())
                            `);
                        invoiceId = hdrIns.recordset[0].id;
                        console.log(`[SI]   ✅ Header inserted: invoiceId=${invoiceId}`);
                    } catch (hdrErr) {
                        skippedCount++;
                        console.error(`[SI]   ❌ HEADER FAILED:`, hdrErr.message);
                        resultDetails.push({ invoice_no: invoiceNo, customer: customerCode, status: `Header insert failed: ${hdrErr.message}` });
                        continue;
                    }

                    // ── STEP 6: INSERT sales_invoice_items ──────────────────
                    console.log(`[SI]   STEP 6: Inserting ${rows.length} item line(s)...`);
                    const aggregatedAccounts = new Map(); // gl_account_id → JE line

                    for (const r of rows) {
                        const itemCode      = readField(r, 'Item Code', 'item_code');
                        const itemName      = readField(r, 'Item Name', 'item_name');
                        const itemGroupName = readField(r, 'Item Group', 'item_group');
                        const uomValue      = String(r['Uom'] || '').trim();
                        if (!itemCode) { console.log(`[SI]     ⚠️ Skipping row — Item Code empty`); continue; }

                        // ── Resolve UOM → uom_groups.id ──────────────────────
                        let uomId = null;
                        if (uomValue) {
                            const uomChk = await pool.request()
                                .input('uname', sql.NVarChar, uomValue)
                                .query(`SELECT id FROM uom_groups WHERE LTRIM(RTRIM(name)) = @uname`);
                            if (uomChk.recordset.length > 0) {
                                uomId = uomChk.recordset[0].id;
                                console.log(`[SI]     ✅ UOM found: "${uomValue}" → id=${uomId}`);
                            } else {
                                console.log(`[SI]     ℹ️ UOM not found — auto-creating "${uomValue}"`);
                                try {
                                    const uomIns = await pool.request()
                                        .input('uname', sql.NVarChar, uomValue)
                                        .input('by',    sql.Int,      userId)
                                        .query(`INSERT INTO uom_groups (name, is_active, created_by, created_at)
                                                OUTPUT INSERTED.id
                                                VALUES (@uname, 1, @by, GETDATE())`);
                                    uomId = uomIns.recordset[0].id;
                                    console.log(`[SI]     ✅ Auto-created UOM: "${uomValue}" → id=${uomId}`);
                                } catch (uomErr) {
                                    console.error(`[SI]     ❌ UOM create failed "${uomValue}":`, uomErr.message);
                                }
                            }
                        }

                        // ── Get item_group_id + inventory_account_id (account_id=4) ──
                        let itemGroupId     = null;
                        let inventoryAcctId = null;
                        if (itemGroupName) {
                            const igRes = await pool.request()
                                .input('igname', sql.NVarChar, itemGroupName)
                                .query(`
                                    SELECT a.id            AS item_group_id,
                                           b.ca_account_id AS inventory_account_id
                                    FROM   item_groups AS a
                                    LEFT JOIN item_groups_accounting AS b
                                           ON b.item_group_id = a.id AND b.account_id = 4
                                    WHERE  LTRIM(RTRIM(a.name)) = @igname
                                `);
                            if (igRes.recordset.length > 0) {
                                itemGroupId     = igRes.recordset[0].item_group_id;
                                inventoryAcctId = igRes.recordset[0].inventory_account_id;
                                console.log(`[SI]     item_group="${itemGroupName}" → group_id=${itemGroupId}, inventory_acct=${inventoryAcctId}`);
                            }
                        }

                        // ── Find or auto-create item ──────────────────────────
                        let itemId = null;
                        const itmChk = await pool.request()
                            .input('ino', sql.NVarChar, itemCode)
                            .query(`SELECT id FROM items WHERE item_no = @ino`);
                        if (itmChk.recordset.length > 0) {
                            itemId = itmChk.recordset[0].id;
                            console.log(`[SI]     ✅ Item found: id=${itemId}`);
                        } else {
                            console.log(`[SI]     ℹ️ Item not found — auto-creating "${itemCode}"`);
                            try {
                                const itmIns = await pool.request()
                                    .input('ino', sql.NVarChar, itemCode)
                                    .input('nm',  sql.NVarChar, itemName || itemCode)
                                    .input('gid', sql.Int,      itemGroupId || null)
                                    .input('by',  sql.Int,      userId)
                                    .query(`INSERT INTO items
                                                (item_code, item_no, name, item_group_id, created_by, created_at, updated_by, updated_at)
                                            OUTPUT INSERTED.id
                                            VALUES ('Manual', @ino, @nm, @gid, @by, GETDATE(), @by, GETDATE())`);
                                itemId = itmIns.recordset[0].id;
                                console.log(`[SI]     ✅ Auto-created item: id=${itemId}`);
                            } catch (iErr) {
                                console.error(`[SI]     ❌ Item create failed "${itemCode}":`, iErr.message);
                                continue;
                            }
                        }

                        const lineGross = parseFloat(r['Gross']         || 0);
                        const lineTax   = parseFloat(r['Tax']           || 0);
                        const lineNet   = parseFloat(r['Net']           || 0);
                        const lineDisc  = parseFloat(r['Discount']      || 0);
                        const lineTaxV  = parseFloat(r['Taxable Value'] || 0);
                        const lineQty   = parseFloat(r['Qty']           || 0);
                        const lineRate  = parseFloat(r['Rate']          || 0);

                        // ── Accumulate JE CREDIT per inventory GL account ─────
                        // For sales: inventory GL is CREDITED (goods going out)
                        if (inventoryAcctId) {
                            const key = `credit_${inventoryAcctId}`;
                            if (aggregatedAccounts.has(key)) {
                                const e = aggregatedAccounts.get(key);
                                e.credit      += lineNet;
                                e.tax_amount  += lineTax;
                                e.gross_value += lineNet;
                                e.bas_amount  += lineGross;
                            } else {
                                aggregatedAccounts.set(key, {
                                    gl_account_id: inventoryAcctId,
                                    debit:         null,
                                    credit:        lineNet,
                                    tax_amount:    lineTax,
                                    gross_value:   lineNet,
                                    bas_amount:    lineGross,
                                    remarks:       'sales-inventory',
                                    created_by:    userId
                                });
                            }
                        } else {
                            console.log(`[SI]     ⚠️ No inventory_account_id for "${itemCode}" — JE credit skipped`);
                        }

                        // ── INSERT item line into sales_invoice_items ─────────
                        try {
                            await pool.request()
                                .input('invoice_id',           sql.Int,      invoiceId)
                                .input('item_id',              sql.Int,      itemId)
                                .input('item_no',              sql.NVarChar, itemCode)
                                .input('quantity',             sql.Float,    lineQty)
                                .input('unit_price',           sql.Float,    lineRate)
                                .input('sub_total',            sql.Float,    lineGross)
                                .input('discount',             sql.Float,    lineDisc)
                                .input('total_after_discount', sql.Float,    lineTaxV)
                                .input('tax_amount',           sql.Float,    lineTax)
                                .input('total',                sql.Float,    lineNet)
                                .input('uom_code',             sql.NVarChar, uomValue        || null)
                                .input('warehouse_id',         sql.Int,      1)
                                .input('created_by',           sql.Int,      userId)
                                .query(`
                                    INSERT INTO ${itemTable}
                                        (invoice_id, item_id, item_no,
                                         quantity, unit_price,
                                         sub_total, discount, total_after_discount,
                                         tax_amount, total,
                                         uom_code, warehouse_id,
                                         created_by, created_at)
                                    VALUES
                                        (@invoice_id, @item_id, @item_no,
                                         @quantity, @unit_price,
                                         @sub_total, @discount, @total_after_discount,
                                         @tax_amount, @total,
                                         @uom_code, @warehouse_id,
                                         @created_by, GETDATE())
                                `);
                            console.log(`[SI]     ✅ Item line inserted: ${itemCode}`);
                        } catch (itmErr) {
                            console.error(`[SI]     ❌ Item line failed "${itemCode}":`, itmErr.message);
                        }
                    } // end item loop

                    // ══════════════════════════════════════════════════════════
                    // STEP 7: Journal Entry
                    //   DEBIT  → customer accounts_receivable (from businesspartners)
                    //   CREDIT → inventory GL accounts (per item_groups_accounting account_id=4)
                    // ══════════════════════════════════════════════════════════
                    console.log(`[SI]   STEP 7: Building Journal Entry...`);

                    // Get customer accounts_receivable_id for DEBIT line
                    const arRes = await pool.request()
                        .input('bpid', sql.Int, bpId)
                        .query(`SELECT accounts_receivable_id FROM businesspartners WHERE id = @bpid`);
                    const arAcctId = arRes.recordset.length > 0 ? arRes.recordset[0].accounts_receivable_id : null;

                    if (arAcctId) {
                        aggregatedAccounts.set(`debit_${arAcctId}`, {
                            gl_account_id: arAcctId,
                            debit:         totalNet,
                            credit:        null,
                            tax_amount:    totalTax,
                            gross_value:   totalNet,
                            bas_amount:    subTotal,
                            remarks:       'customer-receivable',
                            created_by:    userId
                        });
                    } else {
                        console.log(`[SI]   ⚠️ No accounts_receivable_id for customer "${customerCode}" — skipping AR debit line`);
                    }

                    const jeLines    = [...aggregatedAccounts.values()];
                    const sumDebit   = jeLines.reduce((s, l) => s + (parseFloat(l.debit)  || 0), 0);
                    const sumCredit  = jeLines.reduce((s, l) => s + (parseFloat(l.credit) || 0), 0);
                    const isBalanced = Math.abs(sumDebit - sumCredit) < 0.01;

                    jeLines.forEach(l => console.log(`[SI]   JE: GL=${l.gl_account_id} | ${l.debit ? 'DEBIT ' + l.debit : 'CREDIT ' + l.credit} | ${l.remarks}`));
                    console.log(`[SI]   Balance check → debit=${sumDebit.toFixed(2)}, credit=${sumCredit.toFixed(2)}, balanced=${isBalanced}`);

                    if (!isBalanced) {
                        console.error(`[SI]   ❌ JE unbalanced for "${invoiceNo}" — invoice saved but NO GL posted`);
                        insertedCount++;
                        resultDetails.push({ invoice_no: invoiceNo, customer: customerCode, invoice_date: invoiceDate, due_date: dueDate, item_count: rows.length, status: `Inserted — WARNING: JE unbalanced (debit=${sumDebit.toFixed(2)}, credit=${sumCredit.toFixed(2)}). Check item_groups_accounting.` });
                        continue;
                    }

                    // Get next journal_no
                    const lastJ = await pool.request()
                        .query(`SELECT TOP 1 journal_no FROM journal_entry ORDER BY id DESC`);
                    const nextJNo = lastJ.recordset.length > 0 ? parseInt(lastJ.recordset[0].journal_no) + 1 : 1;

                    let journalId = null;
                    try {
                        const jeIns = await pool.request()
                            .input('jno',  sql.Int,      nextJNo)
                            .input('pd',   sql.Date,     invoiceDate)
                            .input('dd',   sql.Date,     invoiceDate)
                            .input('due',  sql.Date,     dueDate || invoiceDate)
                            .input('rem',  sql.NVarChar, `Sales Invoice - ${customerName}`)
                            .input('org',  sql.NVarChar, 'SI')
                            .input('orno', sql.Int,      invoiceId)
                            .input('ref1', sql.NVarChar, `Journal-Sales Invoice - ${invoiceNo}`)
                            .input('ref2', sql.NVarChar, '')
                            .input('ref3', sql.NVarChar, '')
                            .input('amt',  sql.Float,    totalNet)
                            .input('act',  sql.Int,      1)
                            .input('by',   sql.Int,      userId)
                            .query(`INSERT INTO journal_entry
                                        (journal_no, posting_date, document_date, due_date, remarks,
                                         origin, origin_no, ref1, ref2, ref3,
                                         total_amount, is_active, created_by, created_at)
                                    OUTPUT INSERTED.id
                                    VALUES
                                        (@jno, @pd, @dd, @due, @rem,
                                         @org, @orno, @ref1, @ref2, @ref3,
                                         @amt, @act, @by, GETDATE())`);
                        journalId = jeIns.recordset[0].id;
                        console.log(`[SI]   ✅ journal_entry inserted: id=${journalId}, no=${nextJNo}`);
                    } catch (jeErr) {
                        console.error(`[SI]   ❌ JE header failed:`, jeErr.message);
                        insertedCount++;
                        resultDetails.push({ invoice_no: invoiceNo, customer: customerCode, invoice_date: invoiceDate, due_date: dueDate, item_count: rows.length, status: `Inserted — WARNING: JE header failed: ${jeErr.message}` });
                        continue;
                    }

                    // Insert journal_entry_accounting lines
                    for (const line of jeLines) {
                        try {
                            await pool.request()
                                .input('jid', sql.Int,      journalId)
                                .input('gl',  sql.Int,      line.gl_account_id)
                                .input('dr',  sql.Float,    line.debit       || null)
                                .input('cr',  sql.Float,    line.credit      || null)
                                .input('tax', sql.Float,    line.tax_amount  || null)
                                .input('gv',  sql.Float,    line.gross_value || null)
                                .input('bas', sql.Float,    line.bas_amount  || null)
                                .input('rem', sql.NVarChar, line.remarks)
                                .input('by',  sql.Int,      userId)
                                .query(`INSERT INTO journal_entry_accounting
                                            (journal_id, gl_account_id, debit, credit,
                                             tax_amount, gross_value, bas_amount,
                                             remarks, created_by, created_at)
                                        VALUES
                                            (@jid, @gl, @dr, @cr,
                                             @tax, @gv, @bas,
                                             @rem, @by, GETDATE())`);
                        } catch (jlErr) {
                            console.error(`[SI]   ❌ JE line failed GL=${line.gl_account_id}:`, jlErr.message);
                        }
                    }
                    console.log(`[SI]   ✅ journal_entry_accounting: ${jeLines.length} lines inserted`);

                    // Link journal_id → sales_invoice
                    await pool.request()
                        .input('jid', sql.Int, journalId)
                        .input('iid', sql.Int, invoiceId)
                        .input('by',  sql.Int, userId)
                        .query(`UPDATE ${headerTable} SET journal_id=@jid, updated_by=@by, updated_at=GETDATE() WHERE id=@iid`);
                    console.log(`[SI]   ✅ sales_invoice.journal_id=${journalId} linked`);

                    insertedCount++;
                    resultDetails.push({
                        invoice_no:   invoiceNo,
                        customer:     customerCode,
                        invoice_date: invoiceDate,
                        due_date:     dueDate,
                        item_count:   rows.length,
                        journal_id:   journalId,
                        status:       'Inserted'
                    });
                    console.log(`[SI] ✅ DONE: ${invoiceNo} → invoiceId=${invoiceId}, journalId=${journalId}`);
                } // end invoice loop

                console.log(`\n[SI] ═══ UPLOAD COMPLETE ═══ inserted=${insertedCount}, skipped=${skippedCount}`);
                return { message: 'Sales invoice upload completed', inserted: insertedCount, skipped: skippedCount, details: resultDetails };
            }
 
          else if (tableName === 'purchase_invoice_items') {
                const pool = await getConnection(req);
                console.log(`[PI] ✅ Entered purchase_invoice_items block`);
                console.log(`[PI] Total raw rows received: ${data.length}`);
                console.log(`[PI] Excel headers found:`, data[0] ? Object.keys(data[0]) : 'NO DATA');

                // ── Table names ───────────────────────────────────────────────
                const headerTable = 'purchase_invoice';
                const itemTable   = 'purchase_invoice_items';

                // ── Helper: extract days number from "30 Days Credit" → 30 ───
                const parseDaysFromTerm = (name) => {
                    const m = String(name || '').match(/(\d+)/);
                    return m ? parseInt(m[1]) : 0;
                };

                // ── Helper: add N days to "yyyy-MM-dd" ───────────────────────
                const addDays = (dateStr, n) => {
                    if (!dateStr || !n) return dateStr;
                    const d = new Date(dateStr);
                    d.setDate(d.getDate() + n);
                    return d.toISOString().slice(0, 10);
                };

                // ── Helper: read a field trying multiple possible key names ──
                const readField = (row, ...keys) => {
                    for (const k of keys) {
                        if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
                            return String(row[k]).trim();
                        }
                    }
                    return '';
                };

                // ════════════════════════════════════════════════════════════
                // PRE-PASS: validate ALL item groups exist before doing anything
                // ════════════════════════════════════════════════════════════
                const allItemGroupNames = new Set();
                for (const row of data) {
                    const ig = readField(row, 'Item Group', 'item_group', 'item group');
                    if (ig) allItemGroupNames.add(ig);
                }
                console.log(`[PI] Item groups in file:`, [...allItemGroupNames]);

                const missingGroups = [];
                for (const igName of allItemGroupNames) {
                    const chk = await pool.request()
                        .input('n', sql.NVarChar, igName)
                        .query(`SELECT id FROM item_groups WHERE LTRIM(RTRIM(name)) = @n`);
                    if (chk.recordset.length === 0) missingGroups.push(igName);
                }
                if (missingGroups.length > 0) {
                    console.log(`[PI] ❌ Missing item groups:`, missingGroups);
                    return {
                        message: `Upload blocked — Item Groups not found: ${missingGroups.join(', ')}. Please create them manually first.`,
                        inserted: 0, skipped: 0, error: true, missing_item_groups: missingGroups
                    };
                }
                console.log(`[PI] ✅ All item groups OK`);

                // ════════════════════════════════════════════════════════════
                // GROUP rows by D.No (each unique D.No = one invoice)
                // ════════════════════════════════════════════════════════════
                const invoiceMap = new Map();
                for (const row of data) {
                    const dNo = readField(row, 'D.No', 'D No', 'DNo');
                    if (!dNo) { console.log(`[PI] ⚠️ Row skipped — D.No empty`); continue; }
                    if (!invoiceMap.has(dNo)) invoiceMap.set(dNo, []);
                    invoiceMap.get(dNo).push(row);
                }
                console.log(`[PI] Invoices to process: ${invoiceMap.size}`, [...invoiceMap.keys()]);

                const resultDetails = [];
                let insertedCount = 0;
                let skippedCount  = 0;

                for (const [dNo, rows] of invoiceMap.entries()) {
                    const fr = rows[0]; // first row of this invoice group

                    // ── Read header fields using exact Excel column names ──────
                    // Excel headers confirmed: "D.No","Date","Item Group","Customer Code",
                    // "Customer Name","Payment Terms","Item Code","Item Name","Qty","Rate",
                    // "Gross","Discount","Taxable Value","Tax","Net","Supplier Ref No",
                    // "Currency Type","MRS No","MRS Date " (trailing space on MRS Date)
                    const invoiceNo        = readField(fr, 'D.No', 'D No');
                    const invoiceDateRaw   = readField(fr, 'Date', 'date');
                    const vendorCode       = readField(fr, 'Customer Code', 'customer_code');
                    const vendorName       = readField(fr, 'Customer Name', 'customer_name');
                    const paymentTermsName = readField(fr, 'Payment Terms', 'payment_terms');
                    const vendorRef        = readField(fr, 'Supplier Ref No', 'supplier_ref_no');
                    // NOTE: "MRS Date " has trailing space in Excel — try both
                    const mrsNo            = readField(fr, 'MRS No', 'MRS_No', 'mrs_no', 'mrs no');
                    const mrsDateRaw       = readField(fr, 'MRS Date ', 'MRS Date', 'MRS_Date', 'mrs_date ', 'mrs_date');
                    const currencyType     = readField(fr, 'Currency Type', 'currency type', 'currency_type');

                    const invoiceDate = parseDateField(invoiceDateRaw, 'invoice_date') || null;
                    const mrsDate     = mrsDateRaw ? (parseDateField(mrsDateRaw, 'mrs_date') || null) : null;

                    console.log(`\n[PI] ── Invoice: "${invoiceNo}" ──────────────────────────`);
                    console.log(`[PI]   vendor="${vendorCode}", date="${invoiceDate}", mrsNo="${mrsNo}", mrsDate="${mrsDate}", currency="${currencyType}", rows=${rows.length}`);

                    // ══════════════════════════════════════════════════════════
                    // STEP 1: Vendor — find or auto-create in businesspartners
                    // ══════════════════════════════════════════════════════════
                    let bpId = null;
                    let accountsPayableId = null; // Not stored in businesspartners table; set externally if needed

                    const bpRes = await pool.request()
                        .input('code', sql.NVarChar, vendorCode)
                        .query(`SELECT id
                                FROM businesspartners
                                WHERE LTRIM(RTRIM(code)) = @code
                                AND partner_type IN ('Supplier','supplier_vendor')`);

                    if (bpRes.recordset.length > 0) {
                        bpId              = bpRes.recordset[0].id;
                        console.log(`[PI]   ✅ Vendor found: id=${bpId}`);
                    } else {
                        console.log(`[PI]   ℹ️ Vendor not found — auto-creating "${vendorCode}"`);
                        try {
                            const bpIns = await pool.request()
                                .input('code',         sql.NVarChar, vendorCode)
                                .input('name',         sql.NVarChar, vendorName || vendorCode)
                                .input('code1',        sql.NVarChar, 'Supplier')
                                .input('partner_type', sql.NVarChar, 'supplier_vendor')
                                .input('created_by',   sql.Int,      userId)
                                .query(`INSERT INTO businesspartners
                                            (code, name, code1, partner_type, created_by, created_at, updated_by, updated_at)
                                        OUTPUT INSERTED.id
                                        VALUES (@code,@name,@code1,@partner_type,@created_by,GETDATE(),@created_by,GETDATE())`);
                            bpId              = bpIns.recordset[0].id;
                            console.log(`[PI]   ✅ Auto-created vendor: id=${bpId}`);
                        } catch (bpErr) {
                            skippedCount++;
                            console.error(`[PI]   ❌ Vendor create failed:`, bpErr.message);
                            resultDetails.push({ invoice_no: invoiceNo, status: `Vendor create failed: ${bpErr.message}` });
                            continue;
                        }
                    }


                    // ══════════════════════════════════════════════════════════
                    // STEP 2: Payment Terms — find or auto-create
                    //         Extract days: "30 Days Credit" → no_of_days=30
                    //         due_date = invoice_date + no_of_days
                    // ══════════════════════════════════════════════════════════
                    let paymentTermId = null;
                    let noOfDays      = 0;

                    if (paymentTermsName) {
                        const ptRes = await pool.request()
                            .input('n', sql.NVarChar, paymentTermsName)
                            .query(`SELECT id, no_of_days FROM payment_terms WHERE LTRIM(RTRIM(name)) = @n`);

                        if (ptRes.recordset.length > 0) {
                            paymentTermId = ptRes.recordset[0].id;
                            noOfDays      = parseInt(ptRes.recordset[0].no_of_days) || 0;
                            console.log(`[PI]   ✅ Payment term found: id=${paymentTermId}, days=${noOfDays}`);
                        } else {
                            noOfDays = parseDaysFromTerm(paymentTermsName);
                            console.log(`[PI]   ℹ️ Payment term not found — auto-creating "${paymentTermsName}", days=${noOfDays}`);
                            try {
                                const ptIns = await pool.request()
                                    .input('n',   sql.NVarChar, paymentTermsName)
                                    .input('d',   sql.Int,      noOfDays)
                                    .input('by',  sql.Int,      userId)
                                    .query(`INSERT INTO payment_terms (name, no_of_days, created_by, created_at)
                                            OUTPUT INSERTED.id
                                            VALUES (@n, @d, @by, GETDATE())`);
                                paymentTermId = ptIns.recordset[0].id;
                                console.log(`[PI]   ✅ Auto-created payment term: id=${paymentTermId}`);
                            } catch (ptErr) {
                                console.log(`[PI]   ⚠️ Payment term create failed: ${ptErr.message} — using NULL`);
                            }
                        }
                    }

                    const dueDate = addDays(invoiceDate, noOfDays);
                    console.log(`[PI]   due_date: ${invoiceDate} + ${noOfDays} days = ${dueDate}`);

                    // ══════════════════════════════════════════════════════════
                    // STEP 3: Duplicate check
                    // ══════════════════════════════════════════════════════════
                    const dupChk = await pool.request()
                        .input('inv', sql.NVarChar, invoiceNo)
                        .query(`SELECT id FROM ${headerTable} WHERE invoice_no = @inv`);
                    if (dupChk.recordset.length > 0) {
                        skippedCount++;
                        console.log(`[PI]   ❌ SKIPPED — invoice "${invoiceNo}" already exists`);
                        resultDetails.push({ invoice_no: invoiceNo, vendor: vendorCode, status: `Invoice already exists.` });
                        continue;
                    }

                    // ══════════════════════════════════════════════════════════
                    // STEP 4: Aggregate totals from all item rows
                    // ══════════════════════════════════════════════════════════
                    let subTotal = 0, totalDiscount = 0, totalTax = 0, totalNet = 0, grossAmount = 0;
                    for (const r of rows) {
                        subTotal      += parseFloat(r['Gross']    || 0);
                        totalDiscount += parseFloat(r['Discount'] || 0);
                        totalTax      += parseFloat(r['Tax']      || 0);
                        totalNet      += parseFloat(r['Net']      || 0);
                        grossAmount   += parseFloat(r['Gross']    || 0);
                    }
                    console.log(`[PI]   Totals → gross=${grossAmount}, discount=${totalDiscount}, tax=${totalTax}, net=${totalNet}`);

                    // ══════════════════════════════════════════════════════════
                    // STEP 5: INSERT purchase_invoice header
                    //
                    //  Columns mapped to DB (purchase_invoice table):
                    //   vendor_id         ← bpId
                    //   invoice_no        ← D.No
                    //   invoice_date      ← Date
                    //   posting_date      ← Date (same)
                    //   due_date          ← invoice_date + payment_term days
                    //   name              ← Customer Name
                    //   vendor_ref_no     ← Supplier Ref No
                    //   payment_term_id   ← resolved above
                    //   status            ← 'Open' (default)
                    //   sub_total         ← sum of Gross
                    //   discount          ← sum of Discount
                    //   tax               ← sum of Tax
                    //   total             ← sum of Net
                    //   balance_amount    ← sum of Net
                    //   gross_amount      ← sum of Gross
                    //   branch_id         ← 1 (default)
                    //   transaction_type  ← 'Bill of Supply' (default)
                    //   currency_id       ← 1 (default)
                    //   currency_type     ← Currency Type (from Excel)
                    //   mrs_no            ← MRS No (from Excel)
                    //   mrs_date          ← MRS Date (from Excel)
                    //   is_active         ← 1
                    //   created_by        ← userId
                    // ══════════════════════════════════════════════════════════
                    console.log(`[PI]   STEP 5: Inserting header — branch_id=1, transaction_type='Bill of Supply', currency_id=1, currency_type="${currencyType}", mrs_no="${mrsNo}", mrs_date="${mrsDate}"`);
                    let invoiceId;
                    try {
                        const hdrIns = await pool.request()
                            .input('vendor_id',        sql.Int,      bpId)
                            .input('invoice_no',       sql.NVarChar, invoiceNo)
                            .input('invoice_date',     sql.Date,     invoiceDate)
                            .input('posting_date',     sql.Date,     invoiceDate)
                            .input('due_date',         sql.Date,     dueDate || invoiceDate)
                            .input('name',             sql.NVarChar, vendorName)
                            .input('vendor_ref_no',    sql.NVarChar, vendorRef      || null)
                            .input('payment_term_id',  sql.Int,      paymentTermId  || null)
                            .input('status',           sql.NVarChar, 'Open')
                            .input('sub_total',        sql.Float,    subTotal)
                            .input('discount',         sql.Float,    totalDiscount)
                            .input('tax',              sql.Float,    totalTax)
                            .input('total',            sql.Float,    totalNet)
                            .input('balance_amount',   sql.Float,    totalNet)
                            .input('gross_amount',     sql.Float,    grossAmount)
                            .input('branch_id',        sql.Int,      1)
                            .input('transaction_type', sql.NVarChar, 'Bill of Supply')
                            .input('currency_id',      sql.Int,      1)
                            .input('currency_type',    sql.NVarChar, currencyType   || null)
                            .input('mrs_no',           sql.NVarChar, mrsNo          || null)
                            .input('mrs_date',         sql.Date,     mrsDate        || null)
                            .input('is_active',        sql.TinyInt,  1)
                            .input('purchase_type',    sql.NVarChar, 'Project')
                            .input('created_by',       sql.Int,      userId)
                            .query(`
                                INSERT INTO ${headerTable}
                                    (vendor_id, invoice_no, invoice_date, posting_date, due_date,
                                     name, vendor_ref_no, payment_term_id, status,
                                     sub_total, discount, tax, total, balance_amount, gross_amount,
                                     branch_id, transaction_type, currency_id,
                                     currency_type, mrs_no, mrs_date,
                                     is_active, purchase_type, created_by, created_at)
                                OUTPUT INSERTED.id
                                VALUES
                                    (@vendor_id, @invoice_no, @invoice_date, @posting_date, @due_date,
                                     @name, @vendor_ref_no, @payment_term_id, @status,
                                     @sub_total, @discount, @tax, @total, @balance_amount, @gross_amount,
                                     @branch_id, @transaction_type, @currency_id,
                                     @currency_type, @mrs_no, @mrs_date,
                                     @is_active, @purchase_type, @created_by, GETDATE())
                            `);
                        invoiceId = hdrIns.recordset[0].id;
                        console.log(`[PI]   ✅ Header inserted: invoiceId=${invoiceId}`);
                    } catch (hdrErr) {
                        skippedCount++;
                        console.error(`[PI]   ❌ HEADER FAILED:`, hdrErr.message);
                        resultDetails.push({ invoice_no: invoiceNo, vendor: vendorCode, status: `Header insert failed: ${hdrErr.message}` });
                        continue;
                    }

                    // ══════════════════════════════════════════════════════════
                    // STEP 6: INSERT purchase_invoice_items
                    //         + collect inventory GL accounts for Journal Entry
                    //
                    //  Columns mapped to DB (purchase_invoice_items table):
                    //   invoice_id            ← invoiceId (just inserted)
                    //   item_id               ← resolved from items table
                    //   item_no               ← Item Code
                    //   quantity              ← Qty
                    //   unit_price            ← Rate
                    //   sub_total             ← Gross
                    //   discount              ← Discount
                    //   total_after_discount  ← Taxable Value
                    //   tax_amount            ← Tax
                    //   total                 ← Net
                    //   warehouse_id          ← 1 (default)
                    //   inventory_account_id  ← from item_groups_accounting (account_id=4)
                    //   created_by            ← userId
                    // ══════════════════════════════════════════════════════════
                    console.log(`[PI]   STEP 6: Inserting ${rows.length} item line(s)...`);
                    const aggregatedAccounts = new Map(); // gl_account_id → JE debit line

                    for (const r of rows) {
                        const itemCode      = readField(r, 'Item Code', 'item_code');
                        const itemName      = readField(r, 'Item Name', 'item_name');
                        const itemGroupName = readField(r, 'Item Group', 'item_group');
                        const uomValue      = String(r['Uom'] || '').trim();
                        if (!itemCode) { console.log(`[PI]     ⚠️ Skipping row — Item Code empty`); continue; }

                        // ── Resolve UOM → uom_groups.id ────────────────────────
                        let uomId = null;
                        if (uomValue) {
                            const uomChk = await pool.request()
                                .input('uname', sql.NVarChar, uomValue)
                                .query(`SELECT id FROM uom_groups WHERE LTRIM(RTRIM(name)) = @uname`);
                            if (uomChk.recordset.length > 0) {
                                uomId = uomChk.recordset[0].id;
                                console.log(`[PI]     ✅ UOM found: "${uomValue}" → id=${uomId}`);
                            } else {
                                console.log(`[PI]     ℹ️ UOM not found — auto-creating "${uomValue}"`);
                                try {
                                    const uomIns = await pool.request()
                                        .input('uname', sql.NVarChar, uomValue)
                                        .input('by',    sql.Int,      userId)
                                        .query(`INSERT INTO uom_groups (name, is_active, created_by, created_at)
                                                OUTPUT INSERTED.id
                                                VALUES (@uname, 1, @by, GETDATE())`);
                                    uomId = uomIns.recordset[0].id;
                                    console.log(`[PI]     ✅ Auto-created UOM: "${uomValue}" → id=${uomId}`);
                                } catch (uomErr) {
                                    console.error(`[PI]     ❌ UOM create failed "${uomValue}":`, uomErr.message);
                                }
                            }
                        }

                        // ── Get item_group_id + inventory_account_id ────────────
                        // Query: join item_groups → item_groups_accounting where account_id=4
                        let itemGroupId     = null;
                        let inventoryAcctId = null;

                        if (itemGroupName) {
                            const igRes = await pool.request()
                                .input('igname', sql.NVarChar, itemGroupName)
                                .query(`
                                    SELECT a.id             AS item_group_id,
                                           b.ca_account_id  AS inventory_account_id
                                    FROM   item_groups AS a
                                    LEFT JOIN item_groups_accounting AS b
                                           ON b.item_group_id = a.id AND b.account_id = 4
                                    WHERE  LTRIM(RTRIM(a.name)) = @igname
                                `);
                            if (igRes.recordset.length > 0) {
                                itemGroupId     = igRes.recordset[0].item_group_id;
                                inventoryAcctId = igRes.recordset[0].inventory_account_id;
                                console.log(`[PI]     item_group="${itemGroupName}" → group_id=${itemGroupId}, inventory_acct=${inventoryAcctId}`);
                            }
                        }

                        // ── Find or auto-create item in items master ────────────
                        let itemId = null;
                        const itmChk = await pool.request()
                            .input('ino', sql.NVarChar, itemCode)
                            .query(`SELECT id FROM items WHERE item_no = @ino`);

                        if (itmChk.recordset.length > 0) {
                            itemId = itmChk.recordset[0].id;
                            console.log(`[PI]     ✅ Item found: id=${itemId}`);
                        } else {
                            console.log(`[PI]     ℹ️ Item not found — auto-creating "${itemCode}"`);
                            try {
                                const itmIns = await pool.request()
                                    .input('ino',   sql.NVarChar, itemCode)
                                    .input('nm',    sql.NVarChar, itemName || itemCode)
                                    .input('gid',   sql.Int,      itemGroupId || null)
                                    .input('by',    sql.Int,      userId)
                                    .query(`INSERT INTO items
                                                (item_code, item_no, name, item_group_id, created_by, created_at, updated_by, updated_at)
                                            OUTPUT INSERTED.id
                                            VALUES ('Manual', @ino, @nm, @gid, @by, GETDATE(), @by, GETDATE())`);
                                itemId = itmIns.recordset[0].id;
                                console.log(`[PI]     ✅ Auto-created item: id=${itemId}`);
                            } catch (iErr) {
                                console.error(`[PI]     ❌ Item create failed "${itemCode}":`, iErr.message);
                                continue;
                            }
                        }

                        const lineGross = parseFloat(r['Gross']          || 0);
                        const lineTax   = parseFloat(r['Tax']            || 0);
                        const lineNet   = parseFloat(r['Net']            || 0);
                        const lineDisc  = parseFloat(r['Discount']       || 0);
                        const lineTaxV  = parseFloat(r['Taxable Value']  || 0);
                        const lineQty   = parseFloat(r['Qty']            || 0);
                        const lineRate  = parseFloat(r['Rate']           || 0);

                        // ── Accumulate JE debit per GL account ──────────────────
                        if (inventoryAcctId) {
                            const key = `debit_${inventoryAcctId}`;
                            if (aggregatedAccounts.has(key)) {
                                const e = aggregatedAccounts.get(key);
                                e.debit       += lineNet;
                                e.tax_amount  += lineTax;
                                e.gross_value += lineNet;
                                e.bas_amount  += lineGross;
                            } else {
                                aggregatedAccounts.set(key, {
                                    gl_account_id: inventoryAcctId,
                                    debit:         lineNet,
                                    credit:        null,
                                    tax_amount:    lineTax,
                                    gross_value:   lineNet,
                                    bas_amount:    lineGross,
                                    remarks:       'purchase-inventory',
                                    created_by:    userId
                                });
                            }
                        } else {
                            console.log(`[PI]     ⚠️ No inventory_account_id for "${itemCode}" — JE debit skipped`);
                        }

                        // ── INSERT item line into purchase_invoice_items ─────────
                        try {
                            await pool.request()
                                .input('invoice_id',           sql.Int,      invoiceId)
                                .input('item_id',              sql.Int,      itemId)
                                .input('item_no',              sql.NVarChar, itemCode)
                                .input('quantity',             sql.Float,    lineQty)
                                .input('unit_price',           sql.Float,    lineRate)
                                .input('sub_total',            sql.Float,    lineGross)
                                .input('discount',             sql.Float,    lineDisc)
                                .input('total_after_discount', sql.Float,    lineTaxV)
                                .input('tax_amount',           sql.Float,    lineTax)
                                .input('total',                sql.Float,    lineNet)
                                .input('inventory_account_id', sql.Int,      inventoryAcctId || null)
                                .input('uom_code',             sql.Int,      uomId           || null)
                                .input('warehouse_id',         sql.Int,      1)
                                .input('created_by',           sql.Int,      userId)
                                .query(`
                                    INSERT INTO ${itemTable}
                                        (invoice_id, item_id, item_no,
                                         quantity, unit_price,
                                         sub_total, discount, total_after_discount,
                                         tax_amount, total,
                                         inventory_account_id, uom_code, warehouse_id,
                                         created_by, created_at)
                                    VALUES
                                        (@invoice_id, @item_id, @item_no,
                                         @quantity, @unit_price,
                                         @sub_total, @discount, @total_after_discount,
                                         @tax_amount, @total,
                                         @inventory_account_id, @uom_code, @warehouse_id,
                                         @created_by, GETDATE())
                                `);
                            console.log(`[PI]     ✅ Item line inserted: ${itemCode}`);
                        } catch (itmErr) {
                            console.error(`[PI]     ❌ Item line failed "${itemCode}":`, itmErr.message);
                        }
                    } // end item loop

                    // ══════════════════════════════════════════════════════════
                    // STEP 7: Journal Entry
                    //   DEBIT  → inventory GL accounts (per item_groups_accounting)
                    //   CREDIT → vendor accounts_payable_id
                    //   Mirrors logic in purchaseinvoice_controller.js create()
                    // ══════════════════════════════════════════════════════════
                    console.log(`[PI]   STEP 7: Building Journal Entry...`);

                    // Add CREDIT line → vendor payable (only if AP GL account is available)
                    if (accountsPayableId) {
                        aggregatedAccounts.set(`credit_${accountsPayableId}`, {
                            gl_account_id: accountsPayableId,
                            debit:         null,
                            credit:        totalNet,
                            tax_amount:    totalTax,
                            gross_value:   totalNet,
                            bas_amount:    subTotal,
                            remarks:       'vendor-payable',
                            created_by:    userId
                        });
                    } else {
                        console.log(`[PI]   ⚠️ No AP GL account for vendor "${vendorCode}" — skipping vendor-payable credit line`);
                    }

                    const jeLines    = [...aggregatedAccounts.values()];
                    const sumDebit   = jeLines.reduce((s, l) => s + (parseFloat(l.debit)  || 0), 0);
                    const sumCredit  = jeLines.reduce((s, l) => s + (parseFloat(l.credit) || 0), 0);
                    const isBalanced = Math.abs(sumDebit - sumCredit) < 0.01;

                    jeLines.forEach(l => console.log(`[PI]   JE: GL=${l.gl_account_id} | ${l.debit ? 'DEBIT ' + l.debit : 'CREDIT ' + l.credit} | ${l.remarks}`));
                    console.log(`[PI]   Balance check → debit=${sumDebit.toFixed(2)}, credit=${sumCredit.toFixed(2)}, balanced=${isBalanced}`);

                    if (!isBalanced) {
                        console.error(`[PI]   ❌ JE unbalanced for "${invoiceNo}" — invoice saved but NO GL posted`);
                        insertedCount++;
                        resultDetails.push({ invoice_no: invoiceNo, vendor: vendorCode, invoice_date: invoiceDate, due_date: dueDate, item_count: rows.length, status: `Inserted — WARNING: JE unbalanced (debit=${sumDebit.toFixed(2)}, credit=${sumCredit.toFixed(2)}). Check item_groups_accounting.` });
                        continue;
                    }

                    // Get next journal_no
                    const lastJ = await pool.request()
                        .query(`SELECT TOP 1 journal_no FROM journal_entry ORDER BY id DESC`);
                    const nextJNo = lastJ.recordset.length > 0 ? parseInt(lastJ.recordset[0].journal_no) + 1 : 1;

                    let journalId = null;
                    try {
                        const jeIns = await pool.request()
                            .input('jno',    sql.Int,      nextJNo)
                            .input('pd',     sql.Date,     invoiceDate)
                            .input('dd',     sql.Date,     invoiceDate)
                            .input('due',    sql.Date,     dueDate || invoiceDate)
                            .input('rem',    sql.NVarChar, `Purchase Invoice - ${vendorName}`)
                            .input('org',    sql.NVarChar, 'PI')
                            .input('orno',   sql.Int,      invoiceId)
                            .input('ref1',   sql.NVarChar, `Journal-Purchase Invoice - ${invoiceNo}`)
                            .input('ref2',   sql.NVarChar, '')
                            .input('ref3',   sql.NVarChar, '')
                            .input('amt',    sql.Float,    totalNet)
                            .input('act',    sql.Int,      1)
                            .input('by',     sql.Int,      userId)
                            .query(`INSERT INTO journal_entry
                                        (journal_no, posting_date, document_date, due_date, remarks,
                                         origin, origin_no, ref1, ref2, ref3,
                                         total_amount, is_active, created_by, created_at)
                                    OUTPUT INSERTED.id
                                    VALUES
                                        (@jno, @pd, @dd, @due, @rem,
                                         @org, @orno, @ref1, @ref2, @ref3,
                                         @amt, @act, @by, GETDATE())`);
                        journalId = jeIns.recordset[0].id;
                        console.log(`[PI]   ✅ journal_entry inserted: id=${journalId}, no=${nextJNo}`);
                    } catch (jeErr) {
                        console.error(`[PI]   ❌ JE header failed:`, jeErr.message);
                        insertedCount++;
                        resultDetails.push({ invoice_no: invoiceNo, vendor: vendorCode, invoice_date: invoiceDate, due_date: dueDate, item_count: rows.length, status: `Inserted — WARNING: JE header failed: ${jeErr.message}` });
                        continue;
                    }

                    // Insert journal_entry_accounting lines
                    for (const line of jeLines) {
                        try {
                            await pool.request()
                                .input('jid',  sql.Int,      journalId)
                                .input('gl',   sql.Int,      line.gl_account_id)
                                .input('dr',   sql.Float,    line.debit        || null)
                                .input('cr',   sql.Float,    line.credit       || null)
                                .input('tax',  sql.Float,    line.tax_amount   || null)
                                .input('gv',   sql.Float,    line.gross_value  || null)
                                .input('bas',  sql.Float,    line.bas_amount   || null)
                                .input('rem',  sql.NVarChar, line.remarks)
                                .input('by',   sql.Int,      userId)
                                .query(`INSERT INTO journal_entry_accounting
                                            (journal_id, gl_account_id, debit, credit,
                                             tax_amount, gross_value, bas_amount,
                                             remarks, created_by, created_at)
                                        VALUES
                                            (@jid, @gl, @dr, @cr,
                                             @tax, @gv, @bas,
                                             @rem, @by, GETDATE())`);
                        } catch (jlErr) {
                            console.error(`[PI]   ❌ JE line failed GL=${line.gl_account_id}:`, jlErr.message);
                        }
                    }
                    console.log(`[PI]   ✅ journal_entry_accounting: ${jeLines.length} lines inserted`);

                    // Link journal_id → purchase_invoice
                    await pool.request()
                        .input('jid', sql.Int, journalId)
                        .input('iid', sql.Int, invoiceId)
                        .input('by',  sql.Int, userId)
                        .query(`UPDATE ${headerTable} SET journal_id=@jid, updated_by=@by, updated_at=GETDATE() WHERE id=@iid`);
                    console.log(`[PI]   ✅ purchase_invoice.journal_id=${journalId} linked`);

                    insertedCount++;
                    resultDetails.push({
                        invoice_no:   invoiceNo,
                        vendor:       vendorCode,
                        invoice_date: invoiceDate,
                        due_date:     dueDate,
                        branch_id:    1,
                        currency_type: currencyType,
                        mrs_no:       mrsNo,
                        mrs_date:     mrsDate,
                        item_count:   rows.length,
                        journal_id:   journalId,
                        status:       'Inserted'
                    });
                    console.log(`[PI] ✅ DONE: ${invoiceNo} → invoiceId=${invoiceId}, journalId=${journalId}`);
                } // end invoice loop

                console.log(`\n[PI] ═══ UPLOAD COMPLETE ═══ inserted=${insertedCount}, skipped=${skippedCount}`);
                return { message: 'Purchase invoice upload completed', inserted: insertedCount, skipped: skippedCount, details: resultDetails };
            }

else if (tableName === 'bp_opening_balance') {
    const pool = await getConnection(req);
    console.log(`[BPOB] ✅ Entered bp_opening_balance block`);
    console.log(`[BPOB] Total raw rows received: ${data.length}`);

    // ── Helper: read field with fallback keys ────────────────────
    const readField = (obj, ...keys) => {
        for (const k of keys) {
            if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') {
                return String(obj[k]).trim();
            }
        }
        return '';
    };

    // ── Helper: parse date (handles Excel serial numbers) ────────
    const parseDate = (value) => {
        if (!value) return null;
        
        // Handle Excel serial number (number between 1 and 2958465)
        if (typeof value === 'number') {
            // Excel serial date: days since 1900-01-01
            const date = new Date((value - 25569) * 86400 * 1000);
            if (!isNaN(date.getTime()) && date.getFullYear() > 1900) {
                return date.toISOString().split('T')[0];
            }
            return null;
        }
        
        // Handle string date
        if (typeof value === 'string') {
            // Try parsing MM/DD/YYYY format
            const parts = value.split('/');
            if (parts.length === 3) {
                const month = parseInt(parts[0]);
                const day = parseInt(parts[1]);
                const year = parseInt(parts[2]);
                if (!isNaN(month) && !isNaN(day) && !isNaN(year)) {
                    const date = new Date(year, month - 1, day);
                    if (!isNaN(date.getTime())) {
                        return date.toISOString().split('T')[0];
                    }
                }
            }
            
            // Try standard date parsing
            const parsed = new Date(value);
            if (!isNaN(parsed.getTime())) {
                return parsed.toISOString().split('T')[0];
            }
        }
        
        return null;
    };

    // ── Get Opening Balance Account from gl_account_determination ──
    const getOpeningBalanceAccount = async () => {
        const result = await pool.request()
            .input('account_type_id', sql.Int, 55)
            .query(`
                SELECT gad.gl_account_id, ca.account_no, ca.account_name
                FROM gl_account_determination gad
                LEFT JOIN chart_accounts ca ON gad.gl_account_id = ca.id
                WHERE gad.account_type_id = @account_type_id
                AND gad.year = YEAR(GETDATE())
            `);
        
        if (result.recordset.length > 0) {
            return {
                id: result.recordset[0].gl_account_id,
                account_no: result.recordset[0].account_no,
                account_name: result.recordset[0].account_name
            };
        }
        
        // Fallback: try without year filter
        const result2 = await pool.request()
            .input('account_type_id', sql.Int, 55)
            .query(`
                SELECT TOP 1 gad.gl_account_id, ca.account_no, ca.account_name
                FROM gl_account_determination gad
                LEFT JOIN chart_accounts ca ON gad.gl_account_id = ca.id
                WHERE gad.account_type_id = @account_type_id
            `);
        
        if (result2.recordset.length > 0) {
            return {
                id: result2.recordset[0].gl_account_id,
                account_no: result2.recordset[0].account_no,
                account_name: result2.recordset[0].account_name
            };
        }
        
        return null;
    };

    // ── Get Business Partner details by code ──────────────────────
    const getBusinessPartner = async (bpCode) => {
        const result = await pool.request()
            .input('code', sql.NVarChar, bpCode)
            .query(`
                SELECT id, name, accounts_receivable_id, partner_type
                FROM businesspartners 
                WHERE LTRIM(RTRIM(code)) = @code
            `);
        
        if (result.recordset.length > 0) {
            return {
                id: result.recordset[0].id,
                name: result.recordset[0].name,
                accounts_receivable_id: result.recordset[0].accounts_receivable_id,
                partner_type: result.recordset[0].partner_type
            };
        }
        return null;
    };

    // ── Generate next document number ─────────────────────────────
    const getNextDocumentNo = async () => {
        const result = await pool.request()
            .query(`SELECT TOP 1 document_no FROM bp_opening ORDER BY id DESC`);
        
        if (result.recordset.length > 0) {
            const lastNo = result.recordset[0].document_no;
            const num = parseInt(lastNo.replace(/[^0-9]/g, '')) || 0;
            const nextNum = num + 1;
            return `BPO${String(nextNum).padStart(3, '0')}`;
        }
        return 'BPO001';
    };

    // ── Get Opening Balance Account ───────────────────────────────
    const openingBalanceAccount = await getOpeningBalanceAccount();
    if (!openingBalanceAccount) {
        console.error('[BPOB] ❌ Opening Balance Account not found in gl_account_determination for type 55');
        return { 
            success: false, 
            message: 'Opening Balance Account not configured. Please check gl_account_determination for account type 55.',
            inserted: 0, 
            skipped: data.length 
        };
    }
    
    console.log(`[BPOB] Opening Balance Account: ${openingBalanceAccount.account_no} - ${openingBalanceAccount.account_name}`);

    // ── Get current date for header ───────────────────────────────
    const currentDate = new Date().toISOString().split('T')[0];
    const documentNo = await getNextDocumentNo();
    
    console.log(`[BPOB] Creating BP Opening: Document No = ${documentNo}`);

    // ── Process all rows to collect items ─────────────────────────
    const itemsToInsert = [];
    let totalOpeningBalance = 0;
    let bpType = null;
    let hasValidItems = false;

    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        
        const bpCode = readField(row, 'BP Code', 'bp_code', 'code');
        const bpName = readField(row, 'BP Name', 'bp_name', 'name');
        const openingBalance = parseFloat(row['Opening Balance'] || 0);
        const invoiceNo = readField(row, 'Invoice No', 'invoice_no');
        
        // CRITICAL: Parse dates using the parseDate function
        const invoiceDateRaw = row['Invoice Date'];
        const dueDateRaw = row['Due Date'];
        const invoiceDate = parseDate(invoiceDateRaw);
        const dueDate = parseDate(dueDateRaw);
        
        const supplierRef = readField(row, 'Supplier Ref', 'supplier_ref');
        const itemRemarks = readField(row, 'Remarks', 'remarks');

        console.log(`[BPOB] Row ${i+1} - BP Code: ${bpCode}, Opening Balance: ${openingBalance}`);
        console.log(`[BPOB]   Invoice Date raw: ${invoiceDateRaw}, parsed: ${invoiceDate}`);
        console.log(`[BPOB]   Due Date raw: ${dueDateRaw}, parsed: ${dueDate}`);

        if (!bpCode || openingBalance === 0) {
            console.log(`[BPOB] ⚠️ Skipping row - missing BP Code or Opening Balance is 0`);
            continue;
        }

        const bp = await getBusinessPartner(bpCode);
        
        if (!bp) {
            console.log(`[BPOB] ⚠️ Business Partner not found for code: ${bpCode}`);
            continue;
        }

        if (!bpType) {
            bpType = bp.partner_type === 'Supplier' ? 'Supplier' : 'Customer';
        }
        
        totalOpeningBalance += openingBalance;
        hasValidItems = true;

        itemsToInsert.push({
            bp_id: bp.id,
            bp_code: bpCode,
            bp_name: bpName || bp.name,
            opening_balance: openingBalance,
            invoice_no: invoiceNo,
            invoice_date: invoiceDate,      // Already parsed
            due_date: dueDate,              // Already parsed
            supplier_ref: supplierRef,
            remarks: itemRemarks,
            accounts_receivable_id: bp.accounts_receivable_id
        });
    }

    if (!hasValidItems || itemsToInsert.length === 0) {
        return { 
            success: false, 
            message: 'No valid items found. Please check BP Codes and Opening Balances.',
            inserted: 0, 
            skipped: data.length 
        };
    }

    console.log(`[BPOB] Processing ${itemsToInsert.length} items, Total Balance: ${totalOpeningBalance}, BP Type: ${bpType}`);

    // ── Insert bp_opening header ───────────────────────────────────
    let openingId;
    try {
        const hdrIns = await pool.request()
            .input('document_no', sql.NVarChar, documentNo)
            .input('document_date', sql.Date, currentDate)
            .input('posting_date', sql.Date, currentDate)
            .input('bp_type', sql.NVarChar, bpType)
            .input('opening_balance_account_id', sql.Int, openingBalanceAccount.id)
            .input('opening_balance_account_no', sql.NVarChar, openingBalanceAccount.account_no)
            .input('opening_balance_account_name', sql.NVarChar, openingBalanceAccount.account_name)
            .input('ref_no1', sql.NVarChar, null)
            .input('ref_no2', sql.NVarChar, null)
            .input('remarks', sql.NVarChar, `BP Opening Balance - ${documentNo}`)
            .input('is_active', sql.TinyInt, 1)
            .input('created_by', sql.Int, userId)
            .query(`
                INSERT INTO bp_opening
                    (document_no, document_date, posting_date, bp_type,
                     opening_balance_account_id, opening_balance_account_no, opening_balance_account_name,
                     ref_no1, ref_no2, remarks, is_active, created_by, created_at)
                OUTPUT INSERTED.id
                VALUES
                    (@document_no, @document_date, @posting_date, @bp_type,
                     @opening_balance_account_id, @opening_balance_account_no, @opening_balance_account_name,
                     @ref_no1, @ref_no2, @remarks, @is_active, @created_by, GETDATE())
            `);
        openingId = hdrIns.recordset[0].id;
        console.log(`[BPOB] ✅ Header inserted: openingId=${openingId}`);
    } catch (hdrErr) {
        console.error(`[BPOB] ❌ HEADER FAILED:`, hdrErr.message);
        return { 
            success: false, 
            message: `Header insert failed: ${hdrErr.message}`,
            inserted: 0, 
            skipped: data.length 
        };
    }

    // ── Insert bp_opening_items ────────────────────────────────────
    let itemsInsertedCount = 0;
    const jeLines = [];

    for (const item of itemsToInsert) {
        try {
            console.log(`[BPOB] Inserting item: ${item.bp_code}, Date: ${item.invoice_date}`);
            await pool.request()
                .input('bp_opening_id', sql.Int, openingId)
                .input('bp_id', sql.Int, item.bp_id)
                .input('bp_code', sql.NVarChar, item.bp_code)
                .input('bp_name', sql.NVarChar, item.bp_name)
                .input('opening_balance', sql.Decimal(18, 2), item.opening_balance)
                .input('invoice_no', sql.NVarChar, item.invoice_no || null)
                .input('invoice_date', sql.Date, item.invoice_date || null)  
                .input('due_date', sql.Date, item.due_date || null)          
                .input('supplier_ref', sql.NVarChar, item.supplier_ref || null)
                .input('remarks', sql.NVarChar, item.remarks || null)
                .input('created_by', sql.Int, userId)
                .query(`
                    INSERT INTO bp_opening_items
                        (bp_opening_id, bp_id, bp_code, bp_name, opening_balance,
                         invoice_no, invoice_date, due_date, supplier_ref, remarks, created_by, created_at)
                    VALUES
                        (@bp_opening_id, @bp_id, @bp_code, @bp_name, @opening_balance,
                         @invoice_no, @invoice_date, @due_date, @supplier_ref, @remarks, @created_by, GETDATE())
                `);
            itemsInsertedCount++;
            console.log(`[BPOB] ✅ Item inserted: ${item.bp_code}`);

            // Add to journal entry lines
            if (bpType === 'Customer') {
                if (item.accounts_receivable_id) {
                    jeLines.push({
                        gl_account_id: item.bp_id,
                        debit: item.opening_balance,
                        credit: 0,
                        remarks: `Customer`,
                        control_account_id: item.accounts_receivable_id
                    });
                }
            } else if (bpType === 'Supplier') {
                if (item.accounts_receivable_id) {
                    jeLines.push({
                        gl_account_id: item.bp_id,
                        debit: 0,
                        credit: item.opening_balance,
                        remarks: `vendor`,
                        control_account_id: item.accounts_receivable_id
                    });
                }
            }
        } catch (itemErr) {
            console.error(`[BPOB] ❌ Item insert failed for ${item.bp_code}:`, itemErr.message);
        }
    }

    console.log(`[BPOB] Items inserted: ${itemsInsertedCount}/${itemsToInsert.length}`);

    // ── Add offset entry and create journal ───────────────────────
    if (totalOpeningBalance > 0 && openingBalanceAccount.id) {
        if (bpType === 'Customer') {
            jeLines.push({
                gl_account_id: openingBalanceAccount.id,
                debit: 0,
                credit: totalOpeningBalance,
                remarks: 'Opening Balance Offset',
                control_account_id: null
            });
        } else if (bpType === 'Supplier') {
            jeLines.push({
                gl_account_id: openingBalanceAccount.id,
                debit: totalOpeningBalance,
                credit: 0,
                remarks: 'Opening Balance Offset',
                control_account_id: null
            });
        }
    }

    // ── Create Journal Entry ───────────────────────────────────────
    if (jeLines.length > 0) {
        const lastJ = await pool.request()
            .query(`SELECT TOP 1 journal_no FROM journal_entry ORDER BY id DESC`);
        const nextJNo = lastJ.recordset.length > 0 ? parseInt(lastJ.recordset[0].journal_no) + 1 : 1;

        try {
            const jeIns = await pool.request()
                .input('jno', sql.Int, nextJNo)
                .input('posting_date', sql.Date, currentDate)
                .input('document_date', sql.Date, currentDate)
                .input('remarks', sql.NVarChar, `BP Opening Balance - ${bpType} - ${documentNo}`)
                .input('origin', sql.NVarChar, 'BP_OPENING')
                .input('origin_no', sql.Int, openingId)
                .input('ref1', sql.NVarChar, null)
                .input('ref2', sql.NVarChar, null)
                .input('ref3', sql.NVarChar, '')
                .input('total_amount', sql.Float, totalOpeningBalance)
                .input('is_active', sql.Int, 1)
                .input('created_by', sql.Int, userId)
                .query(`
                    INSERT INTO journal_entry
                        (journal_no, posting_date, document_date, remarks,
                         origin, origin_no, ref1, ref2, ref3,
                         total_amount, is_active, created_by, created_at)
                    OUTPUT INSERTED.id
                    VALUES
                        (@jno, @posting_date, @document_date, @remarks,
                         @origin, @origin_no, @ref1, @ref2, @ref3,
                         @total_amount, @is_active, @created_by, GETDATE())
                `);
            const journalId = jeIns.recordset[0].id;

            for (const line of jeLines) {
                await pool.request()
                    .input('journal_id', sql.Int, journalId)
                    .input('gl_account_id', sql.Int, line.gl_account_id)
                    .input('debit', sql.Float, line.debit)
                    .input('credit', sql.Float, line.credit)
                    .input('remarks', sql.NVarChar, line.remarks)
                    .input('control_account_id', sql.Int, line.control_account_id)
                    .input('created_by', sql.Int, userId)
                    .query(`
                        INSERT INTO journal_entry_accounting
                            (journal_id, gl_account_id, debit, credit,
                             remarks, control_account_id, created_by, created_at)
                        VALUES
                            (@journal_id, @gl_account_id, @debit, @credit,
                             @remarks, @control_account_id, @created_by, GETDATE())
                    `);
            }

            await pool.request()
                .input('jid', sql.Int, journalId)
                .input('oid', sql.Int, openingId)
                .input('by', sql.Int, userId)
                .query(`
                    UPDATE bp_opening 
                    SET journal_id=@jid, updated_by=@by, updated_at=GETDATE() 
                    WHERE id=@oid
                `);
        } catch (jeErr) {
            console.error(`[BPOB] ❌ Journal Entry creation failed:`, jeErr.message);
        }
    }

    return { 
        success: true,
        message: `BP Opening Balance uploaded successfully. Document No: ${documentNo}`,
        document_no: documentNo,
        inserted: itemsInsertedCount,
        total_opening_balance: totalOpeningBalance
    };
}

    // else if (tableName === 'item_groups_update') {
    //         const pool = await getConnection(req);
            
    //         for (const row of data) {
    //             // Extract data from Excel row
    //             const modelNo = row['ModelNo']?.toString().trim();
    //             const supplierModelNo = row['Supplier Model No']?.toString().trim();
    //             const description = row['Description']?.toString().trim();
    //             const brand = row['Brand']?.toString().trim();
    //             const itemGroupName = row['Item Group']?.toString().trim();
    //             const subGroup1Name = row['Sub Group - 1']?.toString().trim();
    //             const subGroup2Name = row['Sub Group - 2']?.toString().trim();
    //             const subGroup3Name = row['Sub Group - 3']?.toString().trim();
    //             const uom = row['UOM']?.toString().trim();

    //             if (!modelNo) {
    //                 console.log(`Skipping row: ModelNo is required`);
    //                 continue;
    //             }

    //             // Step 1: Find the item from items table using item_no
    //             const findItemQuery = `
    //                 SELECT id, item_group_id, sub_group_1_id, sub_group_2_id, sub_group_3_id 
    //                 FROM items 
    //                 WHERE item_no = '${modelNo.replace(/'/g, "''")}'
    //             `;
    //             const itemResult = await pool.request().query(findItemQuery);
                
    //             if (itemResult.recordset.length === 0) {
    //                 console.log(`Item not found for ModelNo: ${modelNo}`);
    //                 continue;
    //             }
                
    //             const item = itemResult.recordset[0];
    //             const itemId = item.id;

    //             // Step 2: Handle Item Group - Find or Create
    //             let itemGroupId = item.item_group_id;
    //             if (itemGroupName) {
    //                 // First check if item group exists
    //                 const findGroupQuery = `
    //                     SELECT id FROM item_groups 
    //                     WHERE name = '${itemGroupName.replace(/'/g, "''")}'
    //                 `;
    //                 const groupResult = await pool.request().query(findGroupQuery);
                    
    //                 if (groupResult.recordset.length > 0) {
    //                     itemGroupId = groupResult.recordset[0].id;
    //                 } else {
    //                     // Create new item group
    //                     const insertGroupQuery = `
    //                         INSERT INTO item_groups (name, is_active, created_by, created_at) 
    //                         OUTPUT INSERTED.id 
    //                         VALUES ('${itemGroupName.replace(/'/g, "''")}', 1, ${userId}, '${this.getFormattedDateTime()}')
    //                     `;
    //                     const insertResult = await pool.request().query(insertGroupQuery);
    //                     itemGroupId = insertResult.recordset[0].id;
    //                     console.log(`Created new item group: ${itemGroupName} with ID: ${itemGroupId}`);
    //                 }
    //             }

    //             // Step 3: Handle Sub Group 1 - Find or Create
    //             let subGroup1Id = item.sub_group_1_id;
    //             if (subGroup1Name && itemGroupId) {
    //                 const findSub1Query = `
    //                     SELECT id FROM sub_group_1 
    //                     WHERE name = '${subGroup1Name.replace(/'/g, "''")}' 
    //                     AND item_group_id = ${itemGroupId}
    //                 `;
    //                 const sub1Result = await pool.request().query(findSub1Query);
                    
    //                 if (sub1Result.recordset.length > 0) {
    //                     subGroup1Id = sub1Result.recordset[0].id;
    //                 } else {
    //                     // Create new sub group 1
    //                     const insertSub1Query = `
    //                         INSERT INTO sub_group_1 (name, item_group_id, is_active, created_by, created_at) 
    //                         OUTPUT INSERTED.id 
    //                         VALUES ('${subGroup1Name.replace(/'/g, "''")}', ${itemGroupId}, 1, ${userId}, '${this.getFormattedDateTime()}')
    //                     `;
    //                     const insertResult = await pool.request().query(insertSub1Query);
    //                     subGroup1Id = insertResult.recordset[0].id;
    //                     console.log(`Created new sub_group_1: ${subGroup1Name} with ID: ${subGroup1Id}`);
    //                 }
    //             }

    //             // Step 4: Handle Sub Group 2 - Find or Create
    //             let subGroup2Id = item.sub_group_2_id;
    //             if (subGroup2Name && subGroup1Id) {
    //                 const findSub2Query = `
    //                     SELECT id FROM sub_group_2 
    //                     WHERE name = '${subGroup2Name.replace(/'/g, "''")}' 
    //                     AND sub_group_1_id = ${subGroup1Id}
    //                 `;
    //                 const sub2Result = await pool.request().query(findSub2Query);
                    
    //                 if (sub2Result.recordset.length > 0) {
    //                     subGroup2Id = sub2Result.recordset[0].id;
    //                 } else {
    //                     // Create new sub group 2
    //                     const insertSub2Query = `
    //                         INSERT INTO sub_group_2 (name, sub_group_1_id, is_active, created_by, created_at) 
    //                         OUTPUT INSERTED.id 
    //                         VALUES ('${subGroup2Name.replace(/'/g, "''")}', ${subGroup1Id}, 1, ${userId}, '${this.getFormattedDateTime()}')
    //                     `;
    //                     const insertResult = await pool.request().query(insertSub2Query);
    //                     subGroup2Id = insertResult.recordset[0].id;
    //                     console.log(`Created new sub_group_2: ${subGroup2Name} with ID: ${subGroup2Id}`);
    //                 }
    //             }

    //             // Step 5: Handle Sub Group 3 - Find or Create
    //             let subGroup3Id = item.sub_group_3_id;
    //             if (subGroup3Name && subGroup2Id) {
    //                 const findSub3Query = `
    //                     SELECT id FROM sub_group_3 
    //                     WHERE name = '${subGroup3Name.replace(/'/g, "''")}' 
    //                     AND sub_group_2_id = ${subGroup2Id}
    //                 `;
    //                 const sub3Result = await pool.request().query(findSub3Query);
                    
    //                 if (sub3Result.recordset.length > 0) {
    //                     subGroup3Id = sub3Result.recordset[0].id;
    //                 } else {
    //                     // Create new sub group 3
    //                     const insertSub3Query = `
    //                         INSERT INTO sub_group_3 (name, sub_group_2_id, is_active, created_by, created_at) 
    //                         OUTPUT INSERTED.id 
    //                         VALUES ('${subGroup3Name.replace(/'/g, "''")}', ${subGroup2Id}, 1, ${userId}, '${this.getFormattedDateTime()}')
    //                     `;
    //                     const insertResult = await pool.request().query(insertSub3Query);
    //                     subGroup3Id = insertResult.recordset[0].id;
    //                     console.log(`Created new sub_group_3: ${subGroup3Name} with ID: ${subGroup3Id}`);
    //                 }
    //             }

    //             // Step 6: Update the items table with all the IDs
    //             const updateFields = [];
    //             const updateParams = [];
                
    //             if (itemGroupId !== undefined && itemGroupId !== item.item_group_id) {
    //                 updateFields.push(`item_group_id = ${itemGroupId}`);
    //             }
    //             if (subGroup1Id !== undefined && subGroup1Id !== item.sub_group_1_id) {
    //                 updateFields.push(`sub_group_1_id = ${subGroup1Id}`);
    //             }
    //             if (subGroup2Id !== undefined && subGroup2Id !== item.sub_group_2_id) {
    //                 updateFields.push(`sub_group_2_id = ${subGroup2Id}`);
    //             }
    //             if (subGroup3Id !== undefined && subGroup3Id !== item.sub_group_3_id) {
    //                 updateFields.push(`sub_group_3_id = ${subGroup3Id}`);
    //             }

    //             if (updateFields.length > 0) {
    //                 updateFields.push(`updated_by = ${userId}`);
    //                 updateFields.push(`updated_at = '${this.getFormattedDateTime()}'`);
                    
    //                 const updateQuery = `
    //                     UPDATE items 
    //                     SET ${updateFields.join(', ')} 
    //                     WHERE id = ${itemId}
    //                 `;
                    
    //                 await pool.request().query(updateQuery);
    //                 console.log(`Updated item ${modelNo} with: ${updateFields.join(', ')}`);
    //             } else {
    //                 console.log(`No changes needed for item ${modelNo}`);
    //             }

    //             // Step 7: (Optional) Update the sub_group_1 table with item_group_id if it was newly created
    //             // This ensures the relationship is maintained
    //             if (subGroup1Id && itemGroupId && subGroup1Id !== item.sub_group_1_id) {
    //                 const updateSub1Query = `
    //                     UPDATE sub_group_1 
    //                     SET item_group_id = ${itemGroupId}
    //                     WHERE id = ${subGroup1Id} AND (item_group_id IS NULL OR item_group_id != ${itemGroupId})
    //                 `;
    //                 await pool.request().query(updateSub1Query);
    //             }

    //             // Step 8: (Optional) Update the sub_group_2 table with sub_group_1_id if it was newly created
    //             if (subGroup2Id && subGroup1Id && subGroup2Id !== item.sub_group_2_id) {
    //                 const updateSub2Query = `
    //                     UPDATE sub_group_2 
    //                     SET sub_group_1_id = ${subGroup1Id}
    //                     WHERE id = ${subGroup2Id} AND (sub_group_1_id IS NULL OR sub_group_1_id != ${subGroup1Id})
    //                 `;
    //                 await pool.request().query(updateSub2Query);
    //             }

    //             // Step 9: (Optional) Update the sub_group_3 table with sub_group_2_id if it was newly created
    //             if (subGroup3Id && subGroup2Id && subGroup3Id !== item.sub_group_3_id) {
    //                 const updateSub3Query = `
    //                     UPDATE sub_group_3 
    //                     SET sub_group_2_id = ${subGroup2Id}
    //                     WHERE id = ${subGroup3Id} AND (sub_group_2_id IS NULL OR sub_group_2_id != ${subGroup2Id})
    //                 `;
    //                 await pool.request().query(updateSub3Query);
    //             }
    //         }
            
    //         return { message: 'Item groups updated successfully' };
    //     }

else if (tableName === 'item_groups_update') {
    const pool = await getConnection(req);
    
    for (const row of data) {
        // Extract data from Excel row
        const modelNo = row['ModelNo']?.toString().trim();
        const itemGroupName = row['Item Group']?.toString().trim();
        const subGroup1Name = row['Sub Group - 1']?.toString().trim();
        const subGroup2Name = row['Sub Group - 2']?.toString().trim();
        const subGroup3Name = row['Sub Group - 3']?.toString().trim();

        if (!modelNo) {
            console.log(`Skipping row: ModelNo is required`);
            continue;
        }

        // Step 1: Find the item from items table using item_no
        const findItemQuery = `
            SELECT id, item_group_id, sub_group_1_id, sub_group_2_id, sub_group_3_id 
            FROM items 
            WHERE item_no = '${modelNo.replace(/'/g, "''")}'
        `;
        const itemResult = await pool.request().query(findItemQuery);
        
        if (itemResult.recordset.length === 0) {
            console.log(`Item not found for ModelNo: ${modelNo}`);
            continue;
        }
        
        const item = itemResult.recordset[0];
        const itemId = item.id;

        // Step 2: Find Item Group ID by name (case-insensitive, trim whitespace)
        let itemGroupId = null;
        if (itemGroupName) {
            const cleanName = itemGroupName.trim().replace(/'/g, "''");
            const findGroupQuery = `
                SELECT id FROM item_groups 
                WHERE LOWER(TRIM(name)) = LOWER('${cleanName}')
            `;
            const groupResult = await pool.request().query(findGroupQuery);
            
            if (groupResult.recordset.length > 0) {
                itemGroupId = groupResult.recordset[0].id;
                console.log(`Found item group: ${itemGroupName} with ID: ${itemGroupId}`);
            } else {
                console.log(`Item group not found: ${itemGroupName}`);
                // Don't create, just log and continue
                // itemGroupId remains null
            }
        }

        // Step 3: Find Sub Group 1 ID by name (case-insensitive, trim whitespace)
        let subGroup1Id = null;
        if (subGroup1Name) {
            const cleanName = subGroup1Name.trim().replace(/'/g, "''");
            const findSub1Query = `
                SELECT id FROM sub_group_1 
                WHERE LOWER(TRIM(name)) = LOWER('${cleanName}')
            `;
            const sub1Result = await pool.request().query(findSub1Query);
            
            if (sub1Result.recordset.length > 0) {
                subGroup1Id = sub1Result.recordset[0].id;
                console.log(`Found sub_group_1: ${subGroup1Name} with ID: ${subGroup1Id}`);
            } else {
                console.log(`Sub Group 1 not found: ${subGroup1Name}`);
                // subGroup1Id remains null
            }
        }

        // Step 4: Find Sub Group 2 ID by name (case-insensitive, trim whitespace)
        let subGroup2Id = null;
        if (subGroup2Name) {
            const cleanName = subGroup2Name.trim().replace(/'/g, "''");
            const findSub2Query = `
                SELECT id FROM sub_group_2 
                WHERE LOWER(TRIM(name)) = LOWER('${cleanName}')
            `;
            const sub2Result = await pool.request().query(findSub2Query);
            
            if (sub2Result.recordset.length > 0) {
                subGroup2Id = sub2Result.recordset[0].id;
                console.log(`Found sub_group_2: ${subGroup2Name} with ID: ${subGroup2Id}`);
            } else {
                console.log(`Sub Group 2 not found: ${subGroup2Name}`);
                // subGroup2Id remains null
            }
        }

        // Step 5: Find Sub Group 3 ID by name (case-insensitive, trim whitespace)
        let subGroup3Id = null;
        if (subGroup3Name) {
            const cleanName = subGroup3Name.trim().replace(/'/g, "''");
            const findSub3Query = `
                SELECT id FROM sub_group_3 
                WHERE LOWER(TRIM(name)) = LOWER('${cleanName}')
            `;
            const sub3Result = await pool.request().query(findSub3Query);
            
            if (sub3Result.recordset.length > 0) {
                subGroup3Id = sub3Result.recordset[0].id;
                console.log(`Found sub_group_3: ${subGroup3Name} with ID: ${subGroup3Id}`);
            } else {
                console.log(`Sub Group 3 not found: ${subGroup3Name}`);
                // subGroup3Id remains null
            }
        }

        // Step 6: Update the items table - ALWAYS update with found IDs or NULL
        const updateFields = [];
        
        // Always update item_group_id (use found ID or NULL)
        if (itemGroupId !== null) {
            updateFields.push(`item_group_id = ${itemGroupId}`);
        } else {
            updateFields.push(`item_group_id = NULL`);
        }
        
        // Always update sub_group_1_id (use found ID or NULL)
        if (subGroup1Id !== null) {
            updateFields.push(`sub_group_1_id = ${subGroup1Id}`);
        } else {
            updateFields.push(`sub_group_1_id = NULL`);
        }
        
        // Always update sub_group_2_id (use found ID or NULL)
        if (subGroup2Id !== null) {
            updateFields.push(`sub_group_2_id = ${subGroup2Id}`);
        } else {
            updateFields.push(`sub_group_2_id = NULL`);
        }
        
        // Always update sub_group_3_id (use found ID or NULL)
        if (subGroup3Id !== null) {
            updateFields.push(`sub_group_3_id = ${subGroup3Id}`);
        } else {
            updateFields.push(`sub_group_3_id = NULL`);
        }

        // Add audit fields
        updateFields.push(`updated_by = ${userId}`);
        updateFields.push(`updated_at = '${this.getFormattedDateTime()}'`);
        
        const updateQuery = `
            UPDATE items 
            SET ${updateFields.join(', ')} 
            WHERE id = ${itemId}
        `;
        
        await pool.request().query(updateQuery);
        console.log(`Updated item ${modelNo} - Set item_group_id: ${itemGroupId || 'NULL'}, sub_group_1_id: ${subGroup1Id || 'NULL'}, sub_group_2_id: ${subGroup2Id || 'NULL'}, sub_group_3_id: ${subGroup3Id || 'NULL'}`);
    }
    
    return { message: 'Item groups updated successfully' };
}
            return { message: 'Data inserted successfully' };
        } catch (error) {
            console.error('SQL error:', error.message);
            throw error;
        }
    }



    //       static async insertDataNew(req, data, tableName, userId) {
    //   try {
    //     const pool = await getConnection(req);

    //     let insertedItems = [];
    //     let skippedItems = [];

    //     for (const row of data) {
    //       try {
    //         // ----------------------------
    //         // 1️⃣ Validate required fields
    //         // ----------------------------
    //         if (!row['name'] || row['name'].trim() === '') {
    //           skippedItems.push({ row, reason: 'Name is missing' });
    //           continue;
    //         }

    //         // ----------------------------
    //         // 2️⃣ Check for duplicates
    //         // ----------------------------
    //         const duplicateCheckQuery = `
    //           SELECT id, uom_group_id 
    //           FROM ${tableName}
    //           WHERE name = @name AND ISNULL(foreign_name,'') = @foreign_name
    //           AND ISNULL(item_no,'') = @item_no
    //         `;
    //         const duplicateResult = await pool.request()
    //           .input('name', sql.NVarChar, row['name'])
    //           .input('foreign_name', sql.NVarChar, row['foreign_name'] || '')
    //           .input('item_no', sql.NVarChar, row['item_no'] || '')
    //           .query(duplicateCheckQuery);

    //         if (duplicateResult.recordset.length > 0) {
    //           const existing = duplicateResult.recordset[0];
    //           skippedItems.push({
    //             row,
    //             reason: 'Duplicate Name',
    //             item_id: existing.id,              // ✅ always return DB id
    //             uom_group_id: existing.uom_group_id || null
    //           });
    //           continue;
    //         }

    //         // ----------------------------
    //         // 3️⃣ Handle uom_code
    //         // ----------------------------
    //         let uom_group_id = null;
    //         if (row['uom_code']) {
    //           const existingUom = await pool.request()
    //             .input('uom_code', sql.NVarChar, row['uom_code'])
    //             .query(`SELECT id FROM uom_groups WHERE name = @uom_code`);

    //           if (existingUom.recordset.length > 0) {
    //             uom_group_id = existingUom.recordset[0].id;
    //           } else {
    //             const insertUom = await pool.request()
    //               .input('name', sql.NVarChar, row['uom_code'])
    //               .input('created_by', sql.Int, userId)
    //               .query(`
    //                 INSERT INTO uom_groups (name, created_by, created_at)
    //                 OUTPUT INSERTED.id
    //                 VALUES (@name, @created_by, GETDATE())
    //               `);
    //             uom_group_id = insertUom.recordset[0].id;
    //           }
    //         }

    //         // ----------------------------
    //         // 4️⃣ Insert into items table
    //         // ----------------------------
    //         const insertQuery = `
    //           INSERT INTO ${tableName}
    //             (item_code, name, item_no, item_listed, uom_group_id, created_by, is_active, created_at, foreign_name)
    //           OUTPUT INSERTED.id
    //           VALUES (@item_code, @name, @item_no, @item_listed, @uom_group_id, @created_by, 1, GETDATE(), @foreign_name)
    //         `;

    //         const result = await pool.request()
    //           .input('item_code', sql.NVarChar, row['item_code'] || null)
    //           .input('name', sql.NVarChar, row['name'])
    //           .input('item_no', sql.NVarChar, row['item_no'] || null)
    //           .input('item_listed', sql.NVarChar, row['item_listed'] || null)
    //           .input('uom_group_id', sql.Int, uom_group_id)
    //           .input('created_by', sql.Int, userId)
    //           .input('foreign_name', sql.NVarChar, row['foreign_name'] || null)
    //           .query(insertQuery);

    //         const newId = result.recordset[0].id;

    //         insertedItems.push({
    //           ...row,
    //           item_id: newId,             // ✅ always return backend id
    //           uom_group_id: uom_group_id  // ✅ always return resolved UOM
    //         });

    //       } catch (innerErr) {
    //         console.error('Row insert error:', innerErr.message);
    //         skippedItems.push({ row, reason: innerErr.message });
    //       }
    //     }

    //     return { insertedItems, skippedItems };

    //   } catch (error) {
    //     console.error('SQL error:', error.message);
    //     throw error;
    //   }
    // }


    // Utility function to get the formatted current date and time



    static async insertDataNew(req, data, tableName, userId) {
        try {
            const pool = await getConnection(req);

            let insertedItems = [];
            let skippedItems = [];

            for (const row of data) {
                try {
                    // 1️⃣ Validate required fields
                    if (!row['item_no'] || row['item_no'].trim() === '') {
                        skippedItems.push({ row, status: 'Item_no Invalid' });
                        continue;
                    }

                    // 2️⃣ Check for duplicates (based on item_no)
                    const duplicateCheckQuery = `
          SELECT id, uom_group_id, name 
          FROM ${tableName}
          WHERE item_no = @item_no
        `;
                    const duplicateResult = await pool.request()
                        .input('item_no', sql.NVarChar, row['item_no'])
                        .query(duplicateCheckQuery);

                    if (duplicateResult.recordset.length > 0) {
                        const existing = duplicateResult.recordset[0];
                        skippedItems.push({
                            row,
                            status: 'Valid',
                            //status: 'Duplicate Entry',
                            item_id: existing.id,
                            item_name: existing.name,
                            uom_group_id: existing.uom_group_id
                        });
                        continue;
                    }

                    // 3️⃣ Check if item exists in master table
                    const itemCheckQuery = `
          SELECT id, uom_group_id, name 
          FROM ${tableName}
          WHERE item_no = @item_no
        `;
                    const itemResult = await pool.request()
                        .input('item_no', sql.NVarChar, row['item_no'])
                        .query(itemCheckQuery);

                    if (itemResult.recordset.length === 0) {
                        skippedItems.push({ row, status: 'Item_no Invalid' });
                        continue;
                    }

                    // ✅ If valid → return item_id + uom_group_id (from items table only)
                    const existingItem = itemResult.recordset[0];
                    insertedItems.push({
                        ...row,
                        item_id: existingItem.id,
                        item_name: existingItem.name,
                        uom_group_id: existingItem.uom_group_id
                    });

                } catch (innerErr) {
                    console.error('Row process error:', innerErr.message);
                    skippedItems.push({ row, status: innerErr.message });
                }
            }

            return { insertedItems, skippedItems };

        } catch (error) {
            console.error('SQL error:', error.message);
            throw error;
        }
    }



    static getFormattedDateTime() {
        const now = new Date();

        const year = now.getFullYear();
        const month = ('0' + (now.getMonth() + 1)).slice(-2); // Months are 0-based, add 1
        const day = ('0' + now.getDate()).slice(-2);

        const hours = ('0' + now.getHours()).slice(-2);
        const minutes = ('0' + now.getMinutes()).slice(-2);
        const seconds = ('0' + now.getSeconds()).slice(-2);
        const milliseconds = ('00' + now.getMilliseconds()).slice(-3);

        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`;
    }

static async updateThemeSettings(themeDataArray, updated_by, transaction) {
        try {
            for (const themeData of themeDataArray) {
                // Create request from transaction
                const request = new sql.Request(transaction);

                // First check if the setting exists
                const checkResult = await request
                    .input('check_name', sql.NVarChar(sql.MAX), themeData.name)
                    .query(`SELECT COUNT(*) as count FROM theme_settings WHERE name = @check_name`);

                // Create a new request for UPSERT operation
                const upsertRequest = new sql.Request(transaction);

                if (checkResult.recordset[0].count > 0) {
                    // UPDATE existing record
                    await upsertRequest
                        .input('update_name', sql.NVarChar(sql.MAX), themeData.name)
                        .input('current_value', sql.Text, themeData.current_value?.toString() || '')
                        .input('updated_by', sql.Int, updated_by)
                        .query(`UPDATE theme_settings 
                            SET current_value = @current_value, 
                                updated_by = @updated_by,
                                updated_at = GETDATE()
                            WHERE name = @update_name`);
                } else {
                    // INSERT new record
                    await upsertRequest
                        .input('insert_name', sql.NVarChar(sql.MAX), themeData.name)
                        .input('current_value', sql.Text, themeData.current_value?.toString() || '')
                        .input('updated_by', sql.Int, updated_by)
                        .input('created_by', sql.Int, updated_by) // Added created_by
                        .query(`INSERT INTO theme_settings 
                            (name, current_value, created_by, updated_by, created_at, updated_at)
                            VALUES (@insert_name, @current_value, @created_by, @updated_by, GETDATE(), GETDATE())`);
                }
            }
            return { success: true, count: themeDataArray.length };
        } catch (error) {
            console.error('SQL error in updateThemeSettings:', error);
            throw error;
        }
    }

static async getThemesettings(req) {
        try {
            // const pool = await getConnection(req);
            // const result = await pool.request().query(`SELECT * FROM theme_settings`);
            // return result.recordset;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }


}

function parseDateField(dateValue, fieldName) {
    if (!dateValue) {
        console.error(`${fieldName} is empty or undefined:`, dateValue);
        return '';
    }

    let parsedDate;

    if (typeof dateValue === 'number') {
        // Excel serial number
        parsedDate = new Date((dateValue - 25569) * 86400000);
    } else if (typeof dateValue === 'string') {
        // Try parsing with date-fns for various formats
        const trimmedDate = dateValue.trim();
        
        // Try different formats in order of likelihood
        const formatAttempts = [
            { format: 'dd/MMM/yy', example: '19/Sep/25' },
            { format: 'dd/MMM/yyyy', example: '19/Sep/2025' },
            { format: 'dd-MMM-yy', example: '19-Sep-25' },
            { format: 'MM/dd/yyyy', example: '09/19/2025' },
            { format: 'dd/MM/yyyy', example: '19/09/2025' },
            { format: 'yyyy-MM-dd', example: '2025-09-19' }
        ];

        for (const attempt of formatAttempts) {
            try {
                parsedDate = parse(trimmedDate, attempt.format, new Date());
                if (isValid(parsedDate)) {
                    console.log(`Successfully parsed "${trimmedDate}" as format "${attempt.format}"`);
                    break;
                }
            } catch (error) {
                // Continue to next format
            }
        }
    }

    if (parsedDate && isValid(parsedDate)) {
        const formattedDate = format(parsedDate, 'yyyy-MM-dd');
        console.log(`Formatted ${fieldName}:`, formattedDate);
        return formattedDate;
    } else {
        console.error(`Invalid date format for ${fieldName}:`, dateValue);
        return '';
    }
}
module.exports = Settings;
