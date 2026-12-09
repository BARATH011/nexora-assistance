const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');

class Message {
    static tablename = 'messages'; // Name of the table

    // Fetch all messages
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching messages: ${error.message}`);
        }
    }

    // Fetch a message by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching message by ID: ${error.message}`);
        }
    }

    // Insert a new message
    static async insert(data, req, transaction) {
        try {
            const pool = await getConnection(req);
          //  const result = await pool.request()
           let request = (transaction ? new sql.Request(transaction) : pool.request())
               // const result = await pool.request()
               const result = await request
                .input('from_id', sql.Int, data.from_id)
                .input('to_id', sql.Int, data.to_id)
                .input('subject', sql.NVarChar(sql.MAX), data.subject)
                .input('message', sql.Text, data.message)
                .input('is_read', sql.Bit, data.is_read || 0)
                .input('sender_type', sql.NVarChar(50), data.sender_type)
                .input('message_type', sql.NVarChar(50), data.message_type)
                .input('alert_id', sql.Int, data.alert_id || null)
                .input('document_ids', sql.NVarChar(sql.MAX), data.document_ids || null)
                .input('document_type', sql.NVarChar(50), data.document_type)
                .input('document_details', sql.NVarChar, data.document_details)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (from_id, to_id, subject, message, is_read, sender_type, message_type, alert_id, document_ids, document_type, document_details, created_at, updated_at) 
                    VALUES (@from_id, @to_id, @subject, @message, @is_read, @sender_type, @message_type, @alert_id, @document_ids, @document_type, @document_details, @created_at, @updated_at)
                `);
            return result;
        } catch (error) {
            throw new Error(`Error inserting message: ${error.message}`);
        }
    }

    // Update an existing message by ID
    static async update(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('subject', sql.NVarChar(sql.MAX), data.subject)
                .input('message', sql.Text, data.message)
                .input('is_read', sql.Bit, data.is_read)
                .input('sender_type', sql.NVarChar(50), data.sender_type)
                .input('message_type', sql.NVarChar(50), data.message_type)
                .input('alert_id', sql.Int, data.alert_id || null)
                .input('document_ids', sql.NVarChar(sql.MAX), data.document_ids || null)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET subject = @subject, 
                        message = @message, 
                        is_read = @is_read, 
                        sender_type = @sender_type, 
                        message_type = @message_type, 
                        alert_id = @alert_id, 
                        document_ids = @document_ids, 
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating message: ${error.message}`);
        }
    }

    // Mark a message as read by ID
    static async markAsRead(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_read = 1, updated_at = @updated_at
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error marking message as read: ${error.message}`);
        }
    }

    // Delete a message by ID
    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting message: ${error.message}`);
        }
    }

    // Search messages with pagination
    static async search(dataFilter, userId, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate) AND to_id = @to_id`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate) AND to_id = @to_id`;

            let request = pool.request();

            // Apply subject filter if provided
            if (dataFilter.subject && dataFilter.subject !== '') {
                query += ` AND subject LIKE @subject`;
                countQuery += ` AND subject LIKE @subject`;
                request.input("subject", sql.NVarChar, `%${dataFilter.subject}%`);
            }

            const eDate = dataFilter.endDate + "T23:59:59.999Z";
            const startDate = new Date(dataFilter.startDate);
            const endDate = new Date(eDate);

            // Add date range filter
            request
                .input("startDate", sql.DateTime, startDate)
                .input("endDate", sql.DateTime, endDate)
                .input("to_id", sql.Int, userId);
                console.log("startDate:",startDate)
                console.log("endDate:",endDate)
                console.log("userId:",userId)
            // Pagination
            const perPage = dataFilter.perPage || 10;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY created_at desc OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);
console.log("offset:",offset)
console.log("perPage:",perPage)
            // Execute count query
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);
console.log("query:",query)
            // Execute main query
            const result = await request.query(query);
            const recordset = result.recordset;

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            console.error('Original error:', error);
            throw new Error(`Error searching messages: ${error.message}`);
        }
    }
}

module.exports = Message;
