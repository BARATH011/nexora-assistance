const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseComparequotationItems {
    static tablename = 'purchase_comparequotation_items';
    constructor(data) {
        this.id = data.id;
        this.comparequote_id = data.comparequote_id;
        this.quotation_id = data.quotation_id;
        this.vendor_id = data.vendor_id;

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
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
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
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }
    // CASE 
    //         WHEN A.contract_rate = (
    //             SELECT MIN(A2.contract_rate)
    //             FROM ${this.tablename} AS A2
    //             WHERE A2.item_id = A.item_id

    //               AND A2.comparequote_id = A.comparequote_id
    //         ) THEN 'Yes'
    //         ELSE 'No'
    //     END AS is_lowest_price,
    static async getByInvoiceId(comparequote_id, req) {
        try {
            console.log("comparequote_id", comparequote_id);
            
            const pool = await getConnection(req);
            const request = pool.request();

            // Main query with parameterized inputs
            let query = `SELECT A.* , B.name AS payment_term_name, C.code AS currency_code, D.tax_applicable,
                        COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name != 'Other Charges'
                        ), 0) as transportation_charges,
                        COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name = 'Other Charges'
                        ), 0) as other_charges
                   FROM purchase_quotation AS A
                    LEFT JOIN payment_terms AS B ON A.payment_term_id = B.id
                     LEFT JOIN currency AS C ON A.currency_id = C.id
                     LEFT JOIN businesspartners AS D ON A.vendor_id = D.id
                   WHERE A.id IN ( SELECT DISTINCT quotation_id FROM ${this.tablename} where comparequote_id = @comparequote_id)
                   
                   ORDER BY A.id`;


                    query = ` WITH NumberedBrands AS (
    SELECT 
        quotation_id,
        brand,
        ROW_NUMBER() OVER (PARTITION BY quotation_id ORDER BY id) as item_number
    FROM purchase_quotation_items
),
QuotationBrands AS (
    SELECT 
        quotation_id,
        STRING_AGG(CAST(item_number AS VARCHAR(10)) + '. ' + brand, ',') AS make_brand
    FROM NumberedBrands
    GROUP BY quotation_id
)
SELECT 
    A.*, 
    B.name AS payment_term_name, 
    C.code AS currency_code, 
    D.tax_applicable,
    QB.make_brand,
    COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name != 'Other Charges'
                        ), 0) as transportation_charges,
                        COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name = 'Other Charges'
                        ), 0) as other_charges
FROM purchase_quotation AS A
LEFT JOIN payment_terms AS B ON A.payment_term_id = B.id
LEFT JOIN currency AS C ON A.currency_id = C.id
LEFT JOIN businesspartners AS D ON A.vendor_id = D.id
LEFT JOIN QuotationBrands QB ON A.id = QB.quotation_id
WHERE A.id IN (
    SELECT DISTINCT quotation_id 
    FROM ${this.tablename} 
    WHERE comparequote_id = @comparequote_id
)
ORDER BY A.id`;

            // Bind the parameters dynamically

            request.input('comparequote_id', sql.Int, comparequote_id);
console.log(query)
            // Execute the main query
            let result = await request.query(query);
            const quoteData = result.recordset;

            // Get items for each quote using Promise.all
            await Promise.all(quoteData.map(async (quote) => {
                const requestItems = pool.request(); // Create new request for each query
                const query1 = `  SELECT B.*, B.id as compare_id, A.quantity, A.unit_price, A.total, (SELECT order_no FROM purchase_orders WHERE id=B.purchase_order_id ) as purchase_order_no 
                       FROM purchase_quotation_items AS A
                        LEFT JOIN ${this.tablename} AS B ON A.quotation_id= B.quotation_id AND A.item_id = B.item_id  AND A.id = B.base_line_id
                       WHERE A.quotation_id = @quotation_id
                       ORDER BY A.id`;

                requestItems.input('quotation_id', sql.Int, quote.id);
                console.log(query1);
                let result1 = await requestItems.query(query1);
                let quotation_items = result1.recordset;
                let po_items = quotation_items.filter(item => item.purchase_order_id);

                quote.items = quotation_items; // Add items to each quote object
                if (po_items.length > 0) {
                    // Assuming you want the first matching item's PO details
                    quote.purchase_order_id = po_items[0].purchase_order_id;
                    quote.purchase_order_no = po_items[0].purchase_order_no;
                } else {
                    // Handle case where no items have a PO
                    quote.purchase_order_id = null;
                    quote.purchase_order_no = null;
                }
                 let quote_compare = quotation_items.some(item => item.is_compare) || false;
                quote.is_compare=quote_compare;
            }));

            return quoteData;

        } catch (err) {
            console.error(`Error fetching ${this.tablename} item by IDs:`, err);
            throw new Error(`Error fetching ${this.tablename} item by IDs`);
        }
        //     try {
        //         const pool = await getConnection(req);
        //         let result = await pool.request()
        //             .input('id', sql.Int, id)
        //             .query(`SELECT A.*, B.quotation_no, 
        // (SELECT order_no FROM purchase_orders WHERE id=A.purchase_order_id ) as purchase_order_no 
        // FROM ${this.tablename} as A 
        // LEFT JOIN purchase_quotation AS B ON A.quotation_id=B.id 
        // WHERE A.comparequote_id = @id`);
        //         //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM purchase_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.invoice_id = @id');
        //         return result.recordset;
        //     } catch (err) {
        //         console.error('Error fetching purchase comparequote item by comparequote_id ID:', err);
        //         throw new Error('Error fetching purchase comparequote item by comparequote_id ID');
        //     }
    }

     static async getByCompareQuotationId(comparequote_id, req) {
        try {
            console.log("comparequote_id", comparequote_id);
            
            const pool = await getConnection(req);
            const request = pool.request();

            // Main query with parameterized inputs
            let query = `SELECT A.* , B.name AS payment_term_name , C.code as currency_code
                   FROM purchase_quotation AS A
                    LEFT JOIN payment_terms AS B ON A.payment_term_id = B.id
                     LEFT JOIN currency AS C ON A.currency_id = C.id
                   WHERE A.id IN ( SELECT DISTINCT quotation_id FROM ${this.tablename} where comparequote_id = @comparequote_id AND is_compare = 1)
                   
                   ORDER BY A.id`;

            // Bind the parameters dynamically

            request.input('comparequote_id', sql.Int, comparequote_id);

            // Execute the main query
            let result = await request.query(query);
            const quoteData = result.recordset;

            // Get items for each quote using Promise.all
            await Promise.all(quoteData.map(async (quote) => {
                const requestItems = pool.request(); // Create new request for each query
                const query1 = `  SELECT B.*, B.id as compare_id, A.quantity, A.unit_price, A.total, (SELECT order_no FROM purchase_orders WHERE id=B.purchase_order_id ) as purchase_order_no 
                       FROM purchase_quotation_items AS A
                        LEFT JOIN ${this.tablename} AS B ON A.quotation_id= B.quotation_id AND A.item_id = B.item_id  AND A.id = B.base_line_id
                       WHERE A.quotation_id = @quotation_id AND B.is_compare = 1
                       ORDER BY A.id`;

                requestItems.input('quotation_id', sql.Int, quote.id);
                console.log(query1);
                let result1 = await requestItems.query(query1);
                let quotation_items = result1.recordset;
                let po_items = quotation_items.filter(item => item.purchase_order_id);

                quote.items = quotation_items; // Add items to each quote object
                if (po_items.length > 0) {
                    // Assuming you want the first matching item's PO details
                    quote.purchase_order_id = po_items[0].purchase_order_id;
                    quote.purchase_order_no = po_items[0].purchase_order_no;
                } else {
                    // Handle case where no items have a PO
                    quote.purchase_order_id = null;
                    quote.purchase_order_no = null;
                }
                 let quote_compare = quotation_items.some(item => item.is_compare) || false;
                quote.is_compare=quote_compare;
            }));

            return quoteData;

        } catch (err) {
            console.error(`Error fetching ${this.tablename} item by IDs:`, err);
            throw new Error(`Error fetching ${this.tablename} item by IDs`);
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
                    INSERT INTO ${this.tablename} (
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
                    UPDATE ${this.tablename} SET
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

    static async insertMultiple(comparequote_id, enquiryItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of enquiryItems) {
                // Check if contact person exists
                console.log("compare_id:",data.compare_id);
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.compare_id)
                    .query(`
                        SELECT id FROM ${this.tablename} WHERE id = @id
                    `);
                   console.log(checkResult.recordset);
                if (data.quotation_id != "" && data.quotation_id != null) {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.compare_id)
                        .input('comparequote_id', sql.Int, comparequote_id)
                        .input('quotation_id', sql.Int, data.quotation_id)
                        .input('vendor_id', sql.Int, data.vendor_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_type', sql.NVarChar, data.base_type)
                        .input('base_id', sql.Int, data.base_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .input('is_approved', sql.Bit, data.is_approved)
                         .input('is_compare', sql.Bit, data.is_compare)
                        //.input('status', sql.Int, data.status)
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, data.created_at || new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, data.updated_at || new Date())

                         .input('make', sql.NVarChar, data.make || null)
                         .input('brand', sql.NVarChar, data.brand || null)
                         .input('warranty', sql.NVarChar, data.warranty || null)
                        .input('inco_terms', sql.Int, data.inco_terms || null)

                    if (checkResult.recordset.length > 0 && (data.quotation_id != "" && data.quotation_id != null)) {
                        // If contact person exists, update the record
                        console.log('update')
                        await request.query(`
                            UPDATE ${this.tablename} SET
                            comparequote_id = @comparequote_id,
                            quotation_id = @quotation_id,
                            vendor_id = @vendor_id,
                            item_id = @item_id,
                            base_type = @base_type,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            make=@make,
                            brand=@brand,
                            warranty=@warranty,
                            inco_terms=@inco_terms,
                            is_approved = @is_approved,
                            is_compare = @is_compare,
                            updated_by = @updated_by
                            
                            
                        WHERE id = @id
                                `);

                    } else {
                        // If contact person does not exist, insert a new record

    console.log('update')
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                comparequote_id, quotation_id, vendor_id, item_id,   base_type, base_id, base_line_id, is_approved, is_compare, created_by,
                                make,brand,warranty,inco_terms
                            ) VALUES (
                                @comparequote_id, @quotation_id, @vendor_id, @item_id,  @base_type, @base_id, @base_line_id, @is_approved, @is_compare,
                                 @created_by,@make,@brand,@warranty,@inco_terms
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

    static async updateOrderId(orderId, comparequoteIds, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
           // const request = pool.request();
               let request = transaction ? new sql.Request(transaction) : pool.request();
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
              UPDATE ${this.tablename}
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

module.exports = PurchaseComparequotationItems;
