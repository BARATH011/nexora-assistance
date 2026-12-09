const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');
const moment = require('moment-timezone');
require('dotenv').config();

class AlertSetup {
    static tablename = 'alert_setup';

    // Fetch all records from AlertSetup
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching alert setup data: ${error.message}`);
        }
    }

    // Fetch a single record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT id
                    ,[name]
                    ,[description]
                    ,[priority]
                    ,[no_of_frequency]
                    ,[frequency]
                    ,[query_id]
                    ,[is_active]
                    ,[created_by]
                    ,[created_at]
                    ,[updated_by]
                    ,[updated_at]
                    ,[frequency_time]
                    
                    ,[frequency_day]
                      FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching alert setup data by ID: ${error.message}`);
        }
    }

    // Insert a new record
    static async insert(data, userId, req) {
        try {
            let  timeWithSeconds = '';
            if(data.frequency_time != "")
            {
                timeWithSeconds = await this.convertToHHMMSS(data.frequency_time);
            } 
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('name', sql.NVarChar, data.name)
                .input('description', sql.NVarChar, data.description)
                .input('priority', sql.NVarChar(50), data.priority)
                .input('frequency', sql.NVarChar(50), data.frequency)
                .input('frequency_time', sql.NVarChar(8), timeWithSeconds)
                .input('frequency_day', sql.NVarChar(50), data.frequency_day)
                .input('no_of_frequency', sql.Int, data.no_of_frequency)

                .input('query_id', sql.Int, data.query_id)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                        (name, description, priority, frequency, frequency_time, frequency_day,
                        no_of_frequency, query_id, is_active, created_by, created_at) 
                    VALUES 
                        (@name, @description, @priority, @frequency, @frequency_time,   @frequency_day, @no_of_frequency, @query_id, @is_active, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return { id: result.recordset[0].id };
        } catch (error) {
            throw new Error(`Error inserting alert setup data: ${error.message}`);
        }
    }

    // Update an existing record
    static async update(data, userId, req) {
        try {
            const timeWithSeconds = await this.convertToHHMMSS(data.frequency_time);
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('name', sql.NVarChar, data.name)
                .input('description', sql.NVarChar, data.description)
                .input('priority', sql.NVarChar(50), data.priority)
                .input('frequency', sql.NVarChar(50), data.frequency)
                .input('frequency_time', sql.NVarChar(8), timeWithSeconds)
                .input('frequency_day', sql.NVarChar(50), data.frequency_day)
                .input('no_of_frequency', sql.Int, data.no_of_frequency)

                .input('query_id', sql.Int, data.query_id)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET 
                        name = @name,
                        description = @description,
                        priority = @priority,
                        frequency = @frequency,
                        frequency_time = @frequency_time,
                        frequency_day = @frequency_day,
                        no_of_frequency = @no_of_frequency,
                        query_id = @query_id,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating alert setup data: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting alert setup data: ${error.message}`);
        }
    }


    static async getAllSearch(dataFilter, userId, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            let query = `SELECT * FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate) `;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate)`;
            let request = pool.request();

            // Apply stage_name filter if provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND name = @name`;
                countQuery += ` AND name = @name`;
                request.input("name", sql.NVarChar, dataFilter.search); // Assuming stage_name is of type NVARCHAR
            }

            const eDate = dataFilter.endDate + "T23:59:59.999Z";
            const startDate = new Date(dataFilter.startDate);
            const endDate = new Date(eDate);
            console.log("userId:", userId)
            // Add date range filter
            request
                .input("startDate", sql.DateTime, startDate)
                .input("endDate", sql.DateTime, endDate)

            // Calculate pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY created_at OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            // Print the constructed query for debugging
            console.log("Constructed Query:", query);
            console.log("Count Query:", countQuery);

            // Execute the count query to get the total number of records
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Reset the request for the main query
            request = pool.request(); // Create a new request object to execute the main query
            // Apply the same filters and parameters to the main query
            request
                .input("startDate", sql.DateTime, startDate)
                .input("endDate", sql.DateTime, endDate)

            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                request.input("name", sql.NVarChar, dataFilter.search);
            }
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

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
            console.error('Error retrieving alert setup:', err);
            throw new Error('Error retrieving alert setup');
        }
    }

    static async getAllActiveSchedules(dbName) {
        try {
            const req = { headers: { 'x-database': dbName }};
            console.log(`📡 Connecting to database: ${req?.headers['x-database']}`);
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT [id], [name], [description], [priority], [no_of_frequency], [frequency], [frequency_time], [frequency_day], [query_id], [is_active]
                    FROM  ${this.tablename}
                    WHERE [is_active] = 1
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching alert setup data: ${error.message}`);
        }
    }

    static async convertToHHMMSS(timeString) {
        console.log("timeString:", timeString);
        const localTime = moment.tz(timeString, 'HH:mm:ss', process.env.TZ);
        // Convert to UTC
        const utcTime = localTime.clone().utc().format('HH:mm:ss');
        return utcTime;
        // Ensure the input is in the format "HH:MM"
        // if (/^\d{2}:\d{2}$/.test(timeString)) {
        //     return timeString + ':00'; // Add ":00" to represent the seconds part
        // } else {
        //     throw new Error('Invalid time format. Expected format is HH:MM');
        // }
    }

    static async convertUTCTOLocal(utctimeString) {
        // Parse the UTC time
        const utcTime = moment.utc(utctimeString);

        // Convert to local time in the specified timezone
        const localTime = utcTime.tz(process.env.TZ).format('YYYY-MM-DD HH:mm:ss');
        return localTime;
        // Ensure the input is in the format "HH:MM"
        // if (/^\d{2}:\d{2}$/.test(timeString)) {
        //     return timeString + ':00'; // Add ":00" to represent the seconds part
        // } else {
        //     throw new Error('Invalid time format. Expected format is HH:MM');
        // }
    }
}



module.exports = AlertSetup;
