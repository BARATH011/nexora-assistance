const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class productionrejectionentry {
    static tablename = 'production_rejection_entry';

    // Create a new Production Indent record
  static async create(data, req, request = null) {
        try {
            const poolOrRequest = request || await getConnection(req);
            const reqObj = request || poolOrRequest.request();
           // const documentDate = data.document_date ? new Date(data.document_date) : new Date(); // today's date


    
            const result = await reqObj
            .input('location_id', sql.Int, data.location_id || null)
            .input('type', sql.NVarChar(10), data.type || null)
            .input('item_no', sql.NVarChar(10), data.item_no || null)
            .input('item_id', sql.Int, data.item_id || null)
            .input('document_date', sql.Date, data.document_date || null)
            .input('prepared_by', sql.Int, data.prepared_by || null)
            .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
            .query(`
                INSERT INTO ${this.tablename} (
                    location_id, type, item_no, item_id, document_date, prepared_by, remarks
                ) VALUES (
                    @location_id, @type, @item_no, @item_id, @document_date, @prepared_by, @remarks
                );
                SELECT SCOPE_IDENTITY() AS id;
            `);

        return result.recordset[0].id;
    } catch (error) {
        throw new Error(`Error creating production rejection entry: ${error.message}`);
    }
}

    

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`select
                                        A.*,B.name as LocationName,c.name as ItemName from ${this.tablename} A 
                                            left join location AS B ON B.id=A.location_id
                                            left join items as c on c.id=A.item_id`);
                                                        console.log("📄 getAll result:", result.recordset); // Log here
            return result.recordset;
        } catch (error) {
            console.error("❌ Error in getAll:", error.message);
            throw new Error(`Error fetching production Rejection Entry: ${error.message}`);
        }
    }
    

    // Retrieve a Production Indent by ID
static async getById(id, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`
                SELECT 
                     A.id AS rejection_no,
                    A.[id], 
                    A.[location_id], 
                    A.[type], 
                    A.[item_no], 
                    A.[item_id], 
                    FORMAT(A.[document_date], 'yyyy-MM-dd') AS [document_date], 
                    A.[prepared_by], 
                    A.[remarks],
                    B.name AS item_description
                FROM ${this.tablename} A
                LEFT JOIN items AS B ON B.id=A.item_id
                WHERE A.[id] = @id
            `);

        return result.recordset[0];
    } catch (error) {
        throw new Error(`Error fetching production rejection entry by ID: ${error.message}`);
    }
}

    // Get last item (latest indent)
static async getLastItem(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request().query(`
            SELECT TOP 1 *
            FROM ${this.tablename}
            ORDER BY id DESC
        `);
        return result.recordset[0]; // Returns the last inserted entry, or undefined if none
    } catch (error) {
        throw new Error(`Error fetching last production rejection entry: ${error.message}`);
    }
}



    // Update a Production Indent record
   static async update(id, data, req) {
    try {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .input('location_id', sql.Int, data.location_id)
            .input('type', sql.NVarChar, data.type || null)
            .input('item_no', sql.NVarChar, data.item_no || null)
            .input('item_id', sql.Int, data.item_id || null)
            .input('document_date', sql.Date, data.document_date)
            .input('prepared_by', sql.Int, data.prepared_by || null)
            .input('remarks', sql.Text, data.remarks || null)
           
            .query(`
                UPDATE ${this.tablename} SET
                    location_id = @location_id,
                    type = @type,
                    item_no = @item_no,
                    item_id = @item_id,
                    document_date = @document_date,
                    prepared_by = @prepared_by,
                    remarks = @remarks
                WHERE id = @id
            `);
    } catch (error) {
        throw new Error(`Error updating production rejection entry: ${error.message}`);
    }
}


    // Get all production indents with search, pagination, and filtering options
static async getAllSearch(dataFilter, req) {
    try {
        console.log("dataFilter:", dataFilter);
        const pool = await getConnection(req);

        let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
        let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
        let request = pool.request();

        // Apply search filter if provided (item_no or type)
        if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
            query += ` AND (item_no = @search OR type = @search)`;
            countQuery += ` AND (item_no = @search OR type = @search)`;
            request.input("search", sql.NVarChar, dataFilter.search);
        }

        // Add date range filter
        request
            .input("startDate", sql.Date, dataFilter.startDate)
            .input("endDate", sql.Date, dataFilter.endDate);

        // Calculate pagination
        const perPage = dataFilter.perPage || 10; // Default items per page
        const currentPage = dataFilter.currentPage || 1; // Default to page 1
        const offset = (currentPage - 1) * perPage;

        // Add pagination to the query
        query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
        request
            .input("offset", sql.Int, offset)
            .input("perPage", sql.Int, perPage);

        // Debug
        console.log("Constructed Query:", query);
        console.log("Count Query:", countQuery);

        // Execute the count query first
        const countResult = await request.query(countQuery);
        const totalRecords = countResult.recordset[0].totalRecords;
        const totalPages = Math.ceil(totalRecords / perPage);

        // Execute the main query
        const result = await request.query(query);
        const recordset = result.recordset;

        return {
            records: recordset,
            totalPages: totalPages,
            totalRecords: totalRecords,
            currentPage: currentPage,
            perPage: perPage,
        };
    } catch (err) {
        console.error('Error retrieving production rejection entries:', err);
        throw new Error('Error retrieving production rejection entries');
    }
}

    // Delete a production indent by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            console.error(`Error deleting production Rejection Entry: ${error.message}`);
            throw new Error('Error deleting production Rejection Entry');
        }
    }
}

module.exports = productionrejectionentry;
