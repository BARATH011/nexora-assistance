const getConnection = require('../server');
const sql = require('mssql');

class Vehicles {
    static tablename = 'vehicles';

    // Fetch all vehicles
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vehicles: ${error.message}`);
        }
    }

    // Fetch vehicle by ID
    static async findVehicleByStatus(status_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('status_id', sql.Int, status_id)
                .query(`SELECT * FROM ${this.tablename} WHERE status = @status_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vehicle by ID: ${error.message}`);
        }
    }

    // Fetch vehicle by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
      ,[location_id]
      ,[item_group_id]
      ,[vehicle_id]
      ,[vehicle_name]
      ,[status]
      ,[category_id]
      ,[project_id]
      ,[ref_no]
      ,[registration_no]
      ,[model_no]
      ,[chassis_no]
      ,[engine_no]
      ,[fuel_type]
      ,[make]
      ,[color]
      ,FORMAT(mulikia_exp_date, 'yyyy-MM-dd') as [mulikia_exp_date]
      ,FORMAT(service_expiry_date, 'yyyy-MM-dd') as [service_expiry_date]
      ,[petrol_card_no]
      ,FORMAT(pc_expiry_date, 'yyyy-MM-dd') as [pc_expiry_date]
      ,[seat_capacity]
      ,[supplier_id]
      ,[supplier_name]
      ,FORMAT(purchase_date, 'yyyy-MM-dd') as [purchase_date]
      ,[opening_reading_km]
      ,[uom_code]
      ,[price]
      ,[invoice_no]
      ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
      ,[recovery_period]
      ,[depreciation]
      ,[purchase_comments]
      ,[insurance_company]
      ,[policy_no]
      ,[policy_name]
      ,FORMAT(policy_start_date, 'yyyy-MM-dd') as [policy_start_date]
      ,FORMAT(policy_end_date, 'yyyy-MM-dd') as [policy_end_date]
      ,[payment]
      ,[deductible]
      ,[insurance_remarks]
      ,[closing_km]
      ,[frequency]
      ,[service_km]
      ,[mulikia_no]
      ,[warehouse_id]
      ,[driver_name]
      ,[pm_checklist_id]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching vehicle by ID: ${error.message}`);
        }
    }

    static async getByRegNo(registration_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('registration_no', sql.NVarChar, registration_no)
                .query(`SELECT A.[id]
                ,A.[location_id]
                ,A.[item_group_id]
                ,A.[vehicle_id]
                ,A.[vehicle_name]
                ,A.[status]
                ,A.[category_id]
                ,A.[project_id]
                ,A.[ref_no]
                ,A.[registration_no]
                ,A.[model_no]
                ,A.[chassis_no]
                ,A.[engine_no]
                ,A.[fuel_type]
                ,A.[make]
                ,A.[color]
                ,FORMAT(A.mulikia_exp_date, 'yyyy-MM-dd') as [mulikia_exp_date]
                ,FORMAT(A.service_expiry_date, 'yyyy-MM-dd') as [service_expiry_date]
                ,A.[petrol_card_no]
                ,FORMAT(A.pc_expiry_date, 'yyyy-MM-dd') as [pc_expiry_date]
                ,A.[seat_capacity]
                ,A.[supplier_id]
                ,A.[supplier_name]
                ,FORMAT(A.purchase_date, 'yyyy-MM-dd') as [purchase_date]
                ,A.[opening_reading_km]
                ,A.[uom_code]
                ,A.[price]
                ,A.[invoice_no]
                ,FORMAT(A.invoice_date, 'yyyy-MM-dd') as [invoice_date]
                ,A.[recovery_period]
                ,A.[depreciation]
                ,A.[purchase_comments]
                ,A.[insurance_company]
                ,A.[policy_no]
                ,A.[policy_name]
                ,FORMAT(A.policy_start_date, 'yyyy-MM-dd') as [policy_start_date]
                ,FORMAT(A.policy_end_date, 'yyyy-MM-dd') as [policy_end_date]
                ,A.[payment]
                ,A.[deductible]
                ,A.[insurance_remarks]
                ,A.[closing_km]
                ,A.[frequency]
                ,A.[service_km]
                ,A.[mulikia_no]
                ,A.[warehouse_id]
                ,A.[driver_name]
                ,A.[pm_checklist_id]
                ,A.[branch_id]
                ,A.[remarks], B.item_no as fleet_no FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.vehicle_id=B.id WHERE B.item_no = @registration_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching vehicle by ID: ${error.message}`);
        }
    }
    // Insert or Update vehicle
    static async insertOrUpdate(vehicleData, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, vehicleData.id || null)
                .input('location_id', sql.Int, vehicleData.location_id || null)
                .input('item_group_id', sql.Int, vehicleData.item_group_id || null)
                .input('vehicle_id', sql.Int, vehicleData.vehicle_id || null)
                .input('vehicle_name', sql.NVarChar(50), vehicleData.vehicle_name || null)
                .input('status', sql.TinyInt, parseInt(vehicleData.status) || 1)
                .input('category_id', sql.Int, vehicleData.category_id || null)
                .input('project_id', sql.Int, vehicleData.project_id || null)
                .input('ref_no', sql.NVarChar(50), vehicleData.ref_no || null)
                .input('registration_no', sql.NVarChar(50), vehicleData.registration_no || null)
                .input('model_no', sql.NVarChar(50), vehicleData.model_no || null)
                .input('chassis_no', sql.NVarChar(50), vehicleData.chassis_no || null)
                .input('engine_no', sql.NVarChar(50), vehicleData.engine_no || null)
                .input('fuel_type', sql.NVarChar(50), vehicleData.fuel_type || null)
                .input('make', sql.NVarChar(50), vehicleData.make || null)
                .input('color', sql.NVarChar(50), vehicleData.color || null)
                .input('mulikia_exp_date', sql.Date, vehicleData.mulikia_exp_date || null)
                .input('service_expiry_date', sql.Date, vehicleData.service_expiry_date || null)
                .input('petrol_card_no', sql.NVarChar(50), vehicleData.petrol_card_no || null)
                .input('pc_expiry_date', sql.Date, vehicleData.pc_expiry_date || null)
                .input('seat_capacity', sql.Int, vehicleData.seat_capacity || null)
                .input('supplier_id', sql.Int, vehicleData.supplier_id || null)
                .input('supplier_name', sql.NVarChar(sql.MAX), vehicleData.supplier_name || null)
                .input('purchase_date', sql.Date, vehicleData.purchase_date || null)
                .input('opening_reading_km', sql.Float, vehicleData.opening_reading_km || null)
                .input('uom_code', sql.Int, vehicleData.uom_code || null)
                .input('price', sql.Float, vehicleData.price || null)
                .input('invoice_no', sql.NVarChar(50), vehicleData.invoice_no || null)
                .input('invoice_date', sql.Date, vehicleData.invoice_date || null)
                .input('recovery_period', sql.NVarChar(50), vehicleData.recovery_period || null)
                .input('depreciation', sql.NVarChar(50), vehicleData.depreciation || null)
                .input('purchase_comments', sql.NVarChar(sql.MAX), vehicleData.purchase_comments || null)
                .input('insurance_company', sql.NVarChar(sql.MAX), vehicleData.insurance_company || null)
                .input('policy_no', sql.NVarChar(50), vehicleData.policy_no || null)
                .input('policy_name', sql.NVarChar(sql.MAX), vehicleData.policy_name || null)
                .input('policy_start_date', sql.Date, vehicleData.policy_start_date || null)
                .input('policy_end_date', sql.Date, vehicleData.policy_end_date || null)
                .input('payment', sql.NVarChar(50), vehicleData.payment || null)
                .input('deductible', sql.NVarChar(50), vehicleData.deductible || null)
                .input('insurance_remarks', sql.NVarChar(sql.MAX), vehicleData.insurance_remarks || null)
                .input('remarks', sql.Text, vehicleData.remarks || null)
                .input('closing_km', sql.Float, vehicleData.closing_km || null)
                .input('frequency', sql.NVarChar, vehicleData.frequency || null)
                .input('service_km', sql.Int, vehicleData.service_km || null)
                .input('mulikia_no', sql.NVarChar, vehicleData.mulikia_no || null)
                .input('driver_name', sql.NVarChar, vehicleData.driver_name || null)
                .input('pm_checklist_id', sql.Int, vehicleData.pm_checklist_id || null)
                .input('branch_id', sql.Int, vehicleData.branch_id || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, vehicleData.updated_by || null)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET
                            location_id = @location_id,
                            item_group_id = @item_group_id,
                            vehicle_id = @vehicle_id,
                            vehicle_name = @vehicle_name,
                            status = @status,
                            category_id = @category_id,
                            project_id = @project_id,
                            ref_no = @ref_no,
                            registration_no = @registration_no,
                            model_no = @model_no,
                            chassis_no = @chassis_no,
                            engine_no = @engine_no,
                            fuel_type = @fuel_type,
                            make = @make,
                            color = @color,
                            mulikia_exp_date = @mulikia_exp_date,
                            service_expiry_date = @service_expiry_date,
                            petrol_card_no = @petrol_card_no,
                            pc_expiry_date = @pc_expiry_date,
                            seat_capacity = @seat_capacity,
                            supplier_id = @supplier_id,
                            supplier_name = @supplier_name,
                            purchase_date = @purchase_date,
                            opening_reading_km = @opening_reading_km,
                            uom_code = @uom_code,
                            price = @price,
                            invoice_no = @invoice_no,
                            invoice_date = @invoice_date,
                            recovery_period = @recovery_period,
                            depreciation = @depreciation,
                            purchase_comments = @purchase_comments,
                            insurance_company = @insurance_company,
                            policy_no = @policy_no,
                            policy_name = @policy_name,
                            policy_start_date = @policy_start_date,
                            policy_end_date = @policy_end_date,
                            payment = @payment,
                            deductible = @deductible,
                            insurance_remarks = @insurance_remarks,
                            remarks = @remarks,
                            closing_km = @closing_km,
                            frequency = @frequency,
                            service_km = @service_km,
                            mulikia_no = @mulikia_no,
                            driver_name = @driver_name,
                            pm_checklist_id = @pm_checklist_id,
                            branch_id = @branch_id,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            location_id, item_group_id, vehicle_id, vehicle_name, status,category_id, project_id, ref_no, 
                            registration_no, model_no, chassis_no, engine_no, fuel_type, make, 
                            color, mulikia_exp_date, service_expiry_date, petrol_card_no, pc_expiry_date, 
                            seat_capacity, supplier_id, supplier_name, purchase_date, opening_reading_km, 
                            uom_code, price, invoice_no, invoice_date, recovery_period, depreciation, 
                            purchase_comments, insurance_company, policy_no, policy_name, 
                            policy_start_date, policy_end_date, payment, deductible, insurance_remarks, 
                            remarks, closing_km, frequency, service_km, created_by, created_at, mulikia_no, driver_name, pm_checklist_id, branch_id
                        )
                        VALUES (
                            @location_id, @item_group_id, @vehicle_id, @vehicle_name, @status, @category_id, @project_id, @ref_no,
                            @registration_no, @model_no, @chassis_no, @engine_no, @fuel_type, @make, 
                            @color, @mulikia_exp_date, @service_expiry_date, @petrol_card_no, @pc_expiry_date, 
                            @seat_capacity, @supplier_id, @supplier_name, @purchase_date, @opening_reading_km, 
                            @uom_code, @price, @invoice_no, @invoice_date, @recovery_period, @depreciation, 
                            @purchase_comments, @insurance_company, @policy_no, @policy_name, 
                            @policy_start_date, @policy_end_date, @payment, @deductible, @insurance_remarks, 
                            @remarks, @closing_km, @frequency, @service_km, @created_by, @created_at, @mulikia_no, @driver_name, @pm_checklist_id, @branch_id
                        );  SELECT SCOPE_IDENTITY() AS id;
                `);
                return vehicleData.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting/updating vehicle: ${error.message}`);
        }
    }

    // Delete vehicle
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting vehicle: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
          SELECT TOP 1 ref_no 
          FROM ${this.tablename}
          ORDER BY ref_no DESC
        `);


            return result.recordset[0];
            //let lastSpecNo = result.recordset[0]?.code || '0';
            // const lastNumber = parseInt(lastSpecNo.replace('SHFT', ''), 10);
            // const nextNumber = (lastNumber + 1).toString().padStart(6, '0'); // Pad the number with leading zeros
            // return `SHFT${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching Vehicles by code: ${error.message}`);
        }
    };

    static async updateClosingKM(records, user_id, req) {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();

            for (const record of records) {
                if (record.vehicle_id != "" && record.vehicle_id != null) {
                    const request = transaction.request();

                    request
                        .input('vehicle_id', sql.Int, record.vehicle_id)
                        .input('closing_km', sql.Float, record.closing_km)
                        .input('updated_by', sql.Int, user_id)
                        .input("updated_at", sql.DateTime, new Date());

                    const query = `
                                MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @vehicle_id AS vehicle_id) AS Source
                                ON Target.id = Source.vehicle_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    closing_km = @closing_km,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

                    await request.query(query);
                }
            }

            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }

    }

    static async updateDriverByVehicleId(vehicle_id, driver_name, user_id, req) {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();
            const request = transaction.request();
            request
                .input('vehicle_id', sql.Int, vehicle_id)
                .input('driver_name', sql.NVarChar, driver_name || null)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());

            const query = `
                                MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @vehicle_id AS vehicle_id) AS Source
                                ON Target.id = Source.vehicle_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    driver_name = @driver_name,
                                   
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);

            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or update Driver By VehicleId: ${error.message}`);
        }

    }

    static async updateClosingKMByVehicleId(vehicle_id, data, user_id, req) {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();
            const request = transaction.request();
            request
                .input('vehicle_id', sql.Int, vehicle_id)
                .input('closing_km', sql.Float, data.closing_km)
                .input('driver_name', sql.NVarChar, data.driver_name || null)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());

            const query = `
                                MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @vehicle_id AS vehicle_id) AS Source
                                ON Target.id = Source.vehicle_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    driver_name = @driver_name,
                                    closing_km = @closing_km,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);

            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }

    }

    static async updateStatus(vehicle_id, status_id, user_id, req) {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();

            const request = transaction.request();

            request
                .input('vehicle_id', sql.Int, vehicle_id)
                .input('status_id', sql.Float, status_id)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());

            const query = `MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @vehicle_id AS vehicle_id) AS Source
                                ON Target.id = Source.vehicle_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    status = @status_id,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);



            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }

    }


    static async getFleetReport(dataFilter, req) {

        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);


            let query = `SELECT A.[id]
      ,A.[location_id]
      ,A.[item_group_id]
      ,A.[vehicle_id]
      ,A.[vehicle_name]
      ,A.[status]
      ,A.[category_id]
      ,A.[project_id]
      ,A.[ref_no]
      ,A.[registration_no]
      ,A.[model_no]
      ,A.[chassis_no]
      ,A.[engine_no]
      ,A.[fuel_type]
      ,A.[make]
      ,A.[color]
      ,FORMAT(A.mulikia_exp_date, 'yyyy-MM-dd') as [mulikia_exp_date]
      ,FORMAT(A.service_expiry_date, 'yyyy-MM-dd') as [service_expiry_date]
      ,A.[petrol_card_no]
      ,FORMAT(A.pc_expiry_date, 'yyyy-MM-dd') as [pc_expiry_date]
      ,A.[seat_capacity]
      ,A.[supplier_id]
      ,A.[supplier_name]
      ,FORMAT(A.purchase_date, 'yyyy-MM-dd') as [purchase_date]
      ,A.[opening_reading_km]
      ,A.[uom_code]
      ,A.[price]
      ,A.[invoice_no]
      ,FORMAT(A.invoice_date, 'yyyy-MM-dd') as [invoice_date]
      ,A.[recovery_period]
      ,A.[depreciation]
      ,A.[purchase_comments]
      ,A.[insurance_company]
      ,A.[policy_no]
      ,A.[policy_name]
      ,FORMAT(A.policy_start_date, 'yyyy-MM-dd') as [policy_start_date]
      ,FORMAT(A.policy_end_date, 'yyyy-MM-dd') as [policy_end_date]
      ,A.[payment]
      ,A.[deductible]
      ,A.[insurance_remarks]
       ,A.[closing_km]
                ,A.[frequency]
                ,A.[service_km]
                ,A.[mulikia_no]
                ,A.[warehouse_id]
                ,A.[driver_name]
                ,A.[branch_id]
      ,A.[remarks], B.item_no as fleet_no FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.vehicle_id=B.id WHERE 1=1 `;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.vehicle_id=B.id WHERE 1=1 `;
            let request = pool.request();

            // Apply carriedout_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND B.item_no = @search`;
                countQuery += ` AND B.item_no = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }

            // Calculate the offset for pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            // request
            //   .input("offset", sql.Int, offset)
            //   .input("perPage", sql.Int, perPage);

            // Print the constructed query
            console.log("Constructed Query:", query);
            console.log("Count Query:", countQuery);

            // Execute the count query to get the total number of records
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Execute the main query to get the paginated result set
            const result = await request.query(query);
            const recordset = result.recordset;

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (err) {
            console.error('Error retrieving vehicle:', err);
            throw new Error('Error retrieving vehicle');
        }
    }


    // Fetch vehicle by ID
    static async getVehicleByCategoryId(category_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('category_id', sql.Int, category_id)
                .query(`SELECT  *  FROM ${this.tablename} WHERE category_id = @category_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vehicle by ID: ${error.message}`);
        }
    }

    static async updateWarehouse(vehicle_id, warehouse_id, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();

            const request = transaction.request();

            request
                .input('vehicle_id', sql.Int, vehicle_id)
                .input('warehouse_id', sql.Float, warehouse_id)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());

            const query = `MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @vehicle_id AS vehicle_id) AS Source
                                ON Target.id = Source.vehicle_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    warehouse_id = @warehouse_id,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);



            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }
    }

}

module.exports = Vehicles;
