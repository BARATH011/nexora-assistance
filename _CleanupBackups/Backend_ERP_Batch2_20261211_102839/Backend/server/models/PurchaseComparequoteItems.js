const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class PurchaseComparequoteItems {
    constructor(data) {
        this.id = data.id;
        this.comparequote_id = data.comparequote_id;
        this.quotation_id = data.quotation_id;
        this.vendor_id = data.vendor_id;
        this.name = data.name;
        this.vendor_ref_no = data.vendor_ref_no;
        this.quotation_date = data.quotation_date;
        this.requested_qty = data.requested_qty;
        this.quoted_qty = data.quoted_qty;
        this.vendor_type = data.vendor_type;
        this.contract_rate = data.contract_rate;
        this.quoted_rate = data.quoted_rate;
        this.discount = data.discount;
        this.tax_code = data.tax_code;
        this.tax_rate = data.tax_rate;
        this.tax_amount = data.tax_amount;
        this.status = data.status;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.updated_by = data.updated_by;
        this.updated_at = data.updated_at;
        this.base_type = data.base_type;
        this.base_id = data.base_id;
        this.base_line_id = data.base_line_id;
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM purchase_comparequote_items');
            return result.recordset;
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_comparequote_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }

    static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*,CASE 
        WHEN A.contract_rate = (
            SELECT MIN(A2.contract_rate)
            FROM purchase_comparequote_items AS A2
            WHERE A2.item_id = A.item_id
              
              AND A2.comparequote_id = A.comparequote_id
        ) THEN 'Yes'
        ELSE 'No'
    END AS is_lowest_price, B.quotation_no, 
    (SELECT order_no FROM purchase_orders WHERE id=A.purchase_order_id ) as purchase_order_no 
    FROM purchase_comparequote_items as A 
    LEFT JOIN purchase_quotation AS B ON A.quotation_id=B.id 
    WHERE A.comparequote_id = @id`);
              //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM purchase_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.invoice_id = @id');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase comparequote item by comparequote_id ID:', err);
            throw new Error('Error fetching purchase comparequote item by comparequote_id ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('comparequote_id', sql.Int, data.comparequote_id)
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('vendor_id', sql.Int, data.vendor_id)
                .input('name', sql.NVarChar, data.name)
                .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no)
                .input('quotation_date', sql.Date, data.quotation_date)
                .input('requested_qty', sql.Float, data.requested_qty)
                .input('quoted_qty', sql.Float, data.quoted_qty)
                .input('vendor_type', sql.NVarChar, data.vendor_type)
                .input('contract_rate', sql.Float, data.contract_rate)
                .input('quoted_rate', sql.Float, data.quoted_rate)
                .input('discount', sql.Float, data.discount)
                .input('tax_code', sql.Int, data.tax_code)
                .input('tax_rate', sql.Float, data.tax_rate)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('status', sql.Int, data.status)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at)
                .input('base_type', sql.NVarChar, data.base_type)
                .input('base_id', sql.Int, data.base_id)
                .input('base_line_id', sql.Int, data.base_line_id)
                .query(`
                    INSERT INTO purchase_comparequote_items (
                        comparequote_id, quotation_id, vendor_id, name, vendor_ref_no, quotation_date,
                        requested_qty, quoted_qty, vendor_type, contract_rate, quoted_rate, discount,
                        tax_code, tax_rate, tax_amount, status, created_by, created_at, updated_by,
                        updated_at, base_type, base_id, base_line_id
                    ) VALUES (
                        @comparequote_id, @quotation_id, @vendor_id, @name, @vendor_ref_no, @quotation_date,
                        @requested_qty, @quoted_qty, @vendor_type, @contract_rate, @quoted_rate, @discount,
                        @tax_code, @tax_rate, @tax_amount, @status, @created_by, @created_at, @updated_by,
                        @updated_at, @base_type, @base_id, @base_line_id
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('comparequote_id', sql.Int, data.comparequote_id)
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('vendor_id', sql.Int, data.vendor_id)
                .input('name', sql.NVarChar, data.name)
                .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no)
                .input('quotation_date', sql.Date, data.quotation_date)
                .input('requested_qty', sql.Float, data.requested_qty)
                .input('quoted_qty', sql.Float, data.quoted_qty)
                .input('vendor_type', sql.NVarChar, data.vendor_type)
                .input('contract_rate', sql.Float, data.contract_rate)
                .input('quoted_rate', sql.Float, data.quoted_rate)
                .input('discount', sql.Float, data.discount)
                .input('tax_code', sql.Int, data.tax_code)
                .input('tax_rate', sql.Float, data.tax_rate)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('status', sql.Int, data.status)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at)
                .input('base_type', sql.NVarChar, data.base_type)
                .input('base_id', sql.Int, data.base_id)
                .input('base_line_id', sql.Int, data.base_line_id)
                .query(`
                    UPDATE purchase_comparequote_items SET
                        comparequote_id = @comparequote_id,
                        quotation_id = @quotation_id,
                        vendor_id = @vendor_id,
                        name = @name,
                        vendor_ref_no = @vendor_ref_no,
                        quotation_date = @quotation_date,
                        requested_qty = @requested_qty,
                        quoted_qty = @quoted_qty,
                        vendor_type = @vendor_type,
                        contract_rate = @contract_rate,
                        quoted_rate = @quoted_rate,
                        discount = @discount,
                        tax_code = @tax_code,
                        tax_rate = @tax_rate,
                        tax_amount = @tax_amount,
                        status = @status,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        base_type = @base_type,
                        base_id = @base_id,
                        base_line_id = @base_line_id
                    WHERE id = @id;
                `);
            return result.rowsAffected[0] > 0;
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }

    static async insertMultiple(comparequote_id,enquiryItems, userId, req) {
        try {
            const pool = await getConnection(req);
            for (const data of enquiryItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_comparequote_items WHERE id = @id
                    `);
                    if(data.quotation_id != "" && data.quotation_id != null )
                    {
                        let  request = await pool.request();
                        request.input('id', sql.Int, data.id)
                .input('comparequote_id', sql.Int, comparequote_id)
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('vendor_id', sql.Int, data.vendor_id)
                .input('item_id', sql.Int, data.item_id)
                .input('name', sql.NVarChar, data.name)
                .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no)
                .input('quotation_date', sql.Date, data.quotation_date)
                .input('requested_qty', sql.Float, data.requested_qty)
                .input('quoted_qty', sql.Float, data.quoted_qty)
                .input('vendor_type', sql.NVarChar, data.vendor_type)
                .input('contract_rate', sql.Float, data.contract_rate)
                .input('quoted_rate', sql.Float, data.quoted_rate)
                .input('discount', sql.Float, data.discount)
                .input('tax_code', sql.Int, data.tax_code)
                .input('tax_rate', sql.Float, data.tax_rate)
                .input('tax_amount', sql.Float, data.tax_amount)
                //.input('status', sql.Int, data.status)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('base_type', sql.NVarChar, data.base_type)
                .input('base_id', sql.Int, data.base_id)
                .input('base_line_id', sql.Int, data.base_line_id)
                .input('approved_quote', sql.Bit, data.approved_quote)
                 .input('is_compare', sql.Bit, data.is_compare)
                        if (checkResult.recordset.length > 0 && (data.quotation_id != "" && data.quotation_id != null)) {
                            // If contact person exists, update the record
                            
                            request.query(`
                            UPDATE purchase_comparequote_items SET
                            comparequote_id = @comparequote_id,
                            quotation_id = @quotation_id,
                            vendor_id = @vendor_id,
                            item_id = @item_id,
                            name = @name,
                            vendor_ref_no = @vendor_ref_no,
                            quotation_date = @quotation_date,
                            requested_qty = @requested_qty,
                            quoted_qty = @quoted_qty,
                            vendor_type = @vendor_type,
                            contract_rate = @contract_rate,
                            quoted_rate = @quoted_rate,
                            discount = @discount,
                            tax_code = @tax_code,
                            tax_rate = @tax_rate,
                            tax_amount = @tax_amount,
                            is_compare = @is_compare,
                            approved_quote = @approved_quote,
                            updated_by = @updated_by,
                            
                            base_type = @base_type,
                            base_id = @base_id,
                            base_line_id = @base_line_id
                        WHERE id = @id
                                `);
                                
                        } else {
                            // If contact person does not exist, insert a new record
                            
                                
                            request.query(`
                            INSERT INTO purchase_comparequote_items (
                                comparequote_id, quotation_id, vendor_id, item_id, name, vendor_ref_no, quotation_date,
                                requested_qty, quoted_qty, vendor_type, contract_rate, quoted_rate, discount,
                                tax_code, tax_rate, tax_amount, created_by,  base_type, base_id, base_line_id, approved_quote, is_compare
                            ) VALUES (
                                @comparequote_id, @quotation_id, @vendor_id, @item_id, @name, @vendor_ref_no, @quotation_date,
                                @requested_qty, @quoted_qty, @vendor_type, @contract_rate, @quoted_rate, @discount,
                                @tax_code, @tax_rate, @tax_amount, @created_by, @base_type, @base_id, @base_line_id, @approved_quote, @is_compare
                            );
                            `);
                        }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating contact person:', err);
            throw new Error('Error creating contact person');
        }
    }

    static async updateOrderId(orderId, comparequoteIds, userId, req){
        try {
            const pool = await getConnection(req);
            const request = pool.request();
        
            // Add orderId to the request parameters
            request.input('orderId', sql.Int, orderId);
            request.input('updated_by', sql.Int, userId);
            // Create the IN clause with parameterized inputs
            const inClause = comparequoteIds.map((id, index) => {
                const paramName = `id${index}`;
                request.input(paramName, sql.Int, id);
                return `@${paramName}`;
              }).join(', ');
        
            // Construct the query string with the parameterized IN clause
            const query = `
              UPDATE purchase_comparequote_items
              SET purchase_order_id = @orderId, updated_by = @updated_by
              WHERE purchase_order_id IS NULL AND id IN (${inClause})
            `;
           // console.log('query',query);
            // Execute the query
            const result = await request.query(query);
        
         
          return result.recordset;
        } catch (err) {
          console.error('Error retrieving purchase comparequote items:', err);
          throw new Error('Error retrieving purchase comparequote items');
        }
    }
}

module.exports = PurchaseComparequoteItems;
