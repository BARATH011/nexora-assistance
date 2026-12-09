const getConnection = require('../server');
const sql = require('mssql');

class DistributionRuleItems {
    static tablename = 'distribution_rules_items';
    constructor(data) {

    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry items:', err);
            throw new Error('Error fetching purchase enquiry items');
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
            console.error('Error fetching purchase enquiry item by ID:', err);
            throw new Error('Error fetching purchase enquiry item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*,  B.name AS cost_profit_center_name, B.cost_center_code as cost_profit_center_code
                     FROM ${this.tablename} AS A
                     LEFT JOIN cost_profit_center AS B ON B.id = A.cost_profit_center_id
                      WHERE distribution_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry item by indent_id ID:', err);
            throw new Error('Error fetching purchase enquiry item by indent_id ID');
        }
    }

   static async getBySelectedId(enquiryIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `SELECT  A.*, A.status as enquiry_status, A.remaining_qty as enquiry_quantity, B.name as item_name FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id = B.id WHERE A.status = 1 and  A.enquiry_id IN (${enquiryIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            enquiryIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving purchase enquiry items:', err);
            throw new Error('Error retrieving purchase enquiry items');
        }
    }

   static async insertOrUpdateMultiple(distribution_id, enquiryItems, userId, req, transaction) {
        try {
           
            const pool = await getConnection(req);
            for (const data of enquiryItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM ${this.tablename} WHERE id = @id
                    `);
                if (data.cost_profit_center_id != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('distribution_id', sql.Int, distribution_id);
                    request.input('cost_profit_center_id', sql.Int, data.cost_profit_center_id);
                    request.input('percentage', sql.Decimal, parseFloat(data.percentage));

                    request.input('created_by', sql.Int, userId);
                    request.input('created_at', sql.DateTime, data.created_at);
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                    if (checkResult.recordset.length > 0 && data.cost_profit_center_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE ${this.tablename} SET
                                        distribution_id = @distribution_id
                                        ,cost_profit_center_id = @cost_profit_center_id
                                        ,percentage = @percentage
                                        ,updated_by = @updated_by
                                        ,updated_at = @updated_at
                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record
                        await request.query(`
                                INSERT INTO ${this.tablename} (
                                   [distribution_id]
                                    ,[cost_profit_center_id]
                                    ,[percentage]
                                    ,[created_by]
                                ) VALUES (
                                    @distribution_id
                                    ,@cost_profit_center_id
                                    ,@percentage
                                    ,@created_by
                                )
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


    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
        }
    }

}

module.exports = DistributionRuleItems;
