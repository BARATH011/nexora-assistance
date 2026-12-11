const getConnection = require('../server');
const sql = require('mssql');

class Wog {
    static tablename = 'wog';

    // Get all Wog records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Wog records: ${error.message}`);
        }
    }


    ////filter search///
    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE 1=1`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
            const params = [];
            
            if (dataFilter.location_id) {
                query += ' AND location_id = @location_id';
                countQuery += ' AND location_id = @location_id';
                params.push({ name: 'location_id', type: sql.Int, value: dataFilter.location_id });
            }
            if (dataFilter.wog_no) {
                query += ' AND wog_no = @wog_no';
                countQuery += ' AND wog_no = @wog_no';
                params.push({ name: 'wog_no', type: sql.Int, value: dataFilter.wog_no });
            }

            if (dataFilter.status !== 'All') {
                query += ' AND status = @status';
                countQuery += ' AND status = @status';
                params.push({ name: 'status', type: sql.NVarChar, value: dataFilter.status });
            }

            if (dataFilter.description) {
                query += ' AND description LIKE @description';
                countQuery += ' AND description LIKE @description';
                params.push({ name: 'description', type: sql.NVarChar, value: `%${dataFilter.description}%` });
            }

            const perPage = dataFilter.perPage || 10;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY created_at OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            params.push({ name: 'offset', type: sql.Int, value: offset });
            params.push({ name: 'perPage', type: sql.Int, value: perPage });

            const request = pool.request();
            params.forEach(param => {
                request.input(param.name, param.type, param.value);
            });

            const result = await request.query(query);
            const recordset = result.recordset;

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            return {
                records: recordset,
                totalPages,
                totalRecords,
                currentPage,
                perPage
            };
        } catch (error) {
            throw new Error(`Error fetching filtered WOGs: ${error.message}`);
        }
    }

    // Get a Wog record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Wog record: ${error.message}`);
        }
    }

    // Create a new Wog record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('location_id', sql.Int, data.location_id)
                .input('wog_no', sql.Int, data.wog_no)
                .input('source_id', sql.Int, data.source_id)
                .input('document_date', sql.Date, data.document_date)
                .input('mrp_scenerio', sql.NVarChar, data.mrp_scenerio || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('wip_tracking', sql.Int, data.wip_tracking || null)
                .input('wo_date', sql.Date, data.wo_date || null)
                .input('consumption_type', sql.NVarChar(50), data.consumption_type || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('committed_date', sql.Date, data.committed_date || null)
                .input('wo_status', sql.NVarChar(100), data.wo_status || null)
                .input('order_type', sql.NVarChar(50), data.order_type || null)
                .input('wo_series', sql.NVarChar(50), data.wo_series || null)
                .input('show_wo_rej_qty', sql.Bit, data.show_wo_rej_qty || null)
                .input('show_all_location_items', sql.Bit, data.show_all_location_items || null)
                .input('posting_method', sql.NVarChar(50), data.posting_method || null)
                .input('make_order_stock', sql.NVarChar(50), data.make_order_stock || null)
                .input('prefered_by', sql.Int, data.prefered_by || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename} (location_id, wog_no, source_id, document_date, mrp_scenerio, status, wip_tracking, wo_date, consumption_type, start_date, end_date, due_date, committed_date, wo_status, order_type, wo_series, show_wo_rej_qty, show_all_location_items, posting_method, make_order_stock, prefered_by, remarks, created_by, created_at)
          VALUES (@location_id, @wog_no, @source_id, @document_date, @mrp_scenerio, @status, @wip_tracking, @wo_date, @consumption_type, @start_date, @end_date, @due_date, @committed_date, @wo_status, @order_type, @wo_series, @show_wo_rej_qty, @show_all_location_items, @posting_method, @make_order_stock, @prefered_by, @remarks, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating Wog record: ${error.message}`);
        }
    }

    // Update a Wog record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id)
                .input('wog_no', sql.Int, data.wog_no)
                .input('source_id', sql.Int, data.source_id)
                .input('document_date', sql.Date, data.document_date)
                .input('mrp_scenerio', sql.NVarChar, data.mrp_scenerio || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('wip_tracking', sql.Int, data.wip_tracking || null)
                .input('wo_date', sql.Date, data.wo_date || null)
                .input('consumption_type', sql.NVarChar(50), data.consumption_type || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('committed_date', sql.Date, data.committed_date || null)
                .input('wo_status', sql.NVarChar(100), data.wo_status || null)
                .input('order_type', sql.NVarChar(50), data.order_type || null)
                .input('wo_series', sql.NVarChar(50), data.wo_series || null)
                .input('show_wo_rej_qty', sql.Bit, data.show_wo_rej_qty || null)
                .input('show_all_location_items', sql.Bit, data.show_all_location_items || null)
                .input('posting_method', sql.NVarChar(50), data.posting_method || null)
                .input('make_order_stock', sql.NVarChar(50), data.make_order_stock || null)
                .input('prefered_by', sql.Int, data.prefered_by || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename}
          SET location_id = @location_id, wog_no = @wog_no, source_id = @source_id, document_date = @document_date, mrp_scenerio = @mrp_scenerio, status = @status, wip_tracking = @wip_tracking, wo_date = @wo_date, consumption_type = @consumption_type, start_date = @start_date, end_date = @end_date, due_date = @due_date, committed_date = @committed_date, wo_status = @wo_status, order_type = @order_type, wo_series = @wo_series, show_wo_rej_qty = @show_wo_rej_qty, show_all_location_items = @show_all_location_items, posting_method = @posting_method, make_order_stock = @make_order_stock, prefered_by = @prefered_by, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating Wog record: ${error.message}`);
        }
    }

    // Delete a Wog record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting Wog record: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
      SELECT TOP 1 wog_no 
      FROM ${this.tablename}
      ORDER BY wog_no DESC
    `);

            let lastNumber = result.recordset[0]?.wog_no || 0;
            // const lastNumber = parseInt(lastSpecNo.replace('RSN', ''), 10);
            const nextNumber = (lastNumber + 1); // Pad the number with leading zeros
            return `${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching Wog by code: ${error.message}`);
        }
    };
}

module.exports = Wog;
