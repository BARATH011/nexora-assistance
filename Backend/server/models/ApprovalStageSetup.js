// models/ApprovalStageSetup.js
const getConnection = require('../server'); // Adjust the path as needed
const sql = require('mssql');

class ApprovalStageSetup {
    static tablename = "approval_stage_setup";
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all approval stages: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT id, stage_name 
                FROM  ${this.tablename}
                WHERE is_active = 1
            `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all active approval stages: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM  ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching approval stage by ID: ${error.message}`);
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('stage_name', sql.NVarChar, data.stage_name)
                .input('stage_description', sql.NVarChar, data.stage_description)
                .input('no_of_approval', sql.Int, data.no_of_approval)
                .input('no_of_rejection', sql.Int, data.no_of_rejection)
                // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO  ${this.tablename} (stage_name, stage_description, no_of_approval, no_of_rejection, created_by, created_at)
                    VALUES (@stage_name, @stage_description, @no_of_approval, @no_of_rejection, @created_by, CURRENT_TIMESTAMP);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating approval stage: ${error.message}`);
        }
    }

    static async update(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('stage_name', sql.NVarChar, data.stage_name)
                .input('stage_description', sql.NVarChar, data.stage_description)
                .input('no_of_approval', sql.Int, data.no_of_approval)
                .input('no_of_rejection', sql.Int, data.no_of_rejection)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE  ${this.tablename}
                    SET stage_name = @stage_name,
                        stage_description = @stage_description,
                        no_of_approval = @no_of_approval,
                        no_of_rejection = @no_of_rejection,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating approval stage: ${error.message}`);
        }
    }

    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting approval stage with ID ${id}: ${error.message}`);
        }
    }


    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            let query = `SELECT * FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate)`;
            let request = pool.request();

            // Apply stage_name filter if provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND stage_name = @stage_name`;
                countQuery += ` AND stage_name = @stage_name`;
                request.input("stage_name", sql.NVarChar, dataFilter.search); // Assuming stage_name is of type NVARCHAR
            }
            const eDate = dataFilter.endDate+"T23:59:59.999Z";
            const startDate = new Date(dataFilter.startDate);
            const endDate = new Date(eDate);
           
            // Add date range filter
            request
                .input("startDate", sql.DateTime, startDate)
                .input("endDate", sql.DateTime, endDate);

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
                .input("endDate", sql.DateTime, endDate);
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                request.input("stage_name", sql.NVarChar, dataFilter.search);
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
            console.error('Error retrieving approval stages:', err);
            throw new Error('Error retrieving approval stages');
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (stage_name = @name)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)

                .input('name', sql.VarChar(sql.MAX), data.stage_name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = ApprovalStageSetup;
