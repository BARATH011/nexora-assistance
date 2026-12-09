const sql = require('mssql');
const getConnection = require('../server');

const PurchaseCreditmemoItems = {
  tableName: 'purchase_creditmemo_items',

  async create(data, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      const result = await request
        .input('creditmemo_id', sql.Int, data.creditmemo_id)
        .input('item_id', sql.Int, data.item_id)
        .input('item_no', sql.NVarChar(sql.MAX), data.item_no)
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('cog_distr_rule', sql.NVarChar(50), data.cog_distr_rule)
        .input('discount', sql.Float, data.discount)
        .input('distr_rule', sql.NVarChar(50), data.distr_rule)
        .input('tax_code', sql.NVarChar(50), data.tax_code)
        .input('tax_rate', sql.Float, data.tax_rate)
        .input('tax_amount', sql.Float, data.tax_amount)
        .input('total', sql.Float, data.total)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, data.created_at)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('remarks', sql.Text, data.remarks)
        .input('status', sql.Int, data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('invoice_id', sql.Int, data.invoice_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .query(`
          INSERT INTO ${this.tableName} (
            creditmemo_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code,
            tax_rate, tax_amount, total, uom_code, created_by, created_at, updated_by, updated_at, cost_center_id,
            remarks, status, remaining_qty, invoice_id, base_type, base_id, base_line_id
          ) OUTPUT inserted.id VALUES (
            @creditmemo_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code,
            @tax_rate, @tax_amount, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at, @cost_center_id,
            @remarks, @status, @remaining_qty, @invoice_id, @base_type, @base_id, @base_line_id
          )
        `);

      return result.recordset[0].id;
    } catch (error) {
      console.error('Error creating purchase credit memo item:', error);
      throw error;
    }
  },

  //   async insertMultiple(creditmemo_id, items, userId) {
  //     try {
  //       const pool = await getConnection(req);
  //       const transaction = pool.transaction();
  //       await transaction.begin();

  //       const request = transaction.request();
  //       for (const item of items) {
  //         await request
  //           .input('creditmemo_id', sql.Int, creditmemo_id)
  //           .input('item_id', sql.Int, item.item_id)
  //           .input('item_no', sql.NVarChar(sql.MAX), item.item_no)
  //           .input('quantity', sql.Float, item.quantity)
  //           .input('unit_price', sql.Float, item.unit_price)
  //           .input('cog_distr_rule', sql.NVarChar(50), item.cog_distr_rule)
  //           .input('discount', sql.Float, item.discount)
  //           .input('distr_rule', sql.NVarChar(50), item.distr_rule)
  //           .input('tax_code', sql.NVarChar(50), item.tax_code)
  //           .input('tax_rate', sql.Float, item.tax_rate)
  //           .input('tax_amount', sql.Float, item.tax_amount)
  //           .input('total', sql.Float, item.total)
  //           .input('uom_code', sql.NVarChar(50), item.uom_code)
  //           .input('created_by', sql.Int, userId)
  //           .input('created_at', sql.DateTime, new Date())
  //           .input('updated_by', sql.Int, item.updated_by)
  //           .input('updated_at', sql.DateTime, item.updated_at)
  //           .input('cost_center_id', sql.Int, item.cost_center_id)
  //           .input('remarks', sql.Text, item.remarks)
  //           .input('status', sql.Int, item.status)
  //           .input('remaining_qty', sql.Int, item.remaining_qty)
  //           .input('invoice_id', sql.Int, item.invoice_id)
  //           .input('base_type', sql.NVarChar(50), item.base_type)
  //           .input('base_id', sql.Int, item.base_id)
  //           .input('base_line_id', sql.Int, item.base_line_id)
  //           .query(`
  //             INSERT INTO ${this.tableName} (
  //               creditmemo_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code,
  //               tax_rate, tax_amount, total, uom_code, created_by, created_at, updated_by, updated_at, cost_center_id,
  //               remarks, status, remaining_qty, invoice_id, base_type, base_id, base_line_id
  //             ) VALUES (
  //               @creditmemo_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code,
  //               @tax_rate, @tax_amount, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at, @cost_center_id,
  //               @remarks, @status, @remaining_qty, @invoice_id, @base_type, @base_id, @base_line_id
  //             )
  //           `);
  //       }

  //       await transaction.commit();
  //       return true;
  //     } catch (error) {
  //       console.error('Error inserting multiple purchase credit memo items:', error);
  //       throw error;
  //     }
  //   },

  async insertMultiple(creditmemo_id, deliveryItems, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      for (const data of deliveryItems) {
        // Check if contact person exists
        let checkResult = await pool.request()
          .input('id', sql.Int, data.id)
          .query(`
                    SELECT id FROM ${this.tableName} WHERE id = @id
                `);
        if (data.item_no != "") {
          //let request = await pool.request();
          let request = (transaction ? new sql.Request(transaction) : pool.request());
          request.input('id', sql.Int, data.id);
          request.input('creditmemo_id', sql.Int, creditmemo_id)
          request.input('item_id', sql.Int, data.item_id)
          request.input('item_no', sql.NVarChar(sql.MAX), data.item_no)
          request.input('quantity', sql.Float, data.quantity)
          request.input('unit_price', sql.Float, data.unit_price)
          request.input('cog_distr_rule', sql.NVarChar(50), data.cog_distr_rule || null)
          request.input('discount', sql.Float, data.discount || null)
          request.input('distr_rule', sql.NVarChar(50), data.distr_rule || null)
          request.input('tax_code', sql.Int, data.tax_code || null)
          request.input('tax_rate', sql.Float, data.tax_rate || null)
          request.input('tax_amount', sql.Float, data.tax_amount || null)
          request.input('total', sql.Float, data.total || null)
          request.input('uom_code', sql.NVarChar(50), data.uom_code.toString() || null)
          request.input('created_by', sql.Int, userId)
          request.input('created_at', sql.DateTime, new Date())
          request.input('updated_by', sql.Int, data.updated_by)
          request.input('updated_at', sql.DateTime, data.updated_at)
          request.input('cost_center_id', sql.Int, data.cost_center_id)
          request.input('remarks', sql.Text, data.remarks)
          request.input('status', sql.Int, data.status)
          request.input('remaining_qty', sql.Int, data.remaining_qty)
          request.input('invoice_id', sql.Int, data.invoice_id)
          request.input('base_type', sql.NVarChar(50), data.base_type)
          request.input('base_id', sql.Int, data.base_id)
          request.input('base_line_id', sql.Int, data.base_line_id)
          request.input('warehouse_id', sql.Int, data.warehouse_id)
          request.input('sub_total', sql.Float, data.sub_total || null);
          request.input('discount_percent', sql.Float, data.discount_percent || null);
          request.input('total_after_discount', sql.Float, data.total_after_discount || null);
          request.input('footer_discount', sql.Float, data.footer_discount || null);
          request.input('inventory_account_id', sql.Int, data.inventory_account_id || null)
          request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
          request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
          request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
          request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
          request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
          request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
          request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
          request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
          request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
          request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
          if (checkResult.recordset.length > 0 && data.item_id != "") {
            // If contact person exists, update the record

            await request.query(`
                        UPDATE ${this.tableName} SET
                        creditmemo_id = @creditmemo_id, item_id = @item_id, item_no = @item_no, quantity = @quantity, unit_price = @unit_price,
                        cog_distr_rule = @cog_distr_rule, discount = @discount, distr_rule = @distr_rule, tax_code = @tax_code,
                        tax_rate = @tax_rate, tax_amount = @tax_amount, total = @total, uom_code = @uom_code,  
                          updated_by = @updated_by, updated_at = @updated_at, cost_center_id = @cost_center_id,
                        remarks = @remarks, status = @status, remaining_qty = @remaining_qty, invoice_id = @invoice_id,
                        base_type = @base_type, base_id = @base_id, base_line_id = @base_line_id, warehouse_id= @warehouse_id,
                          sub_total = @sub_total, 
                                    discount_percent = @discount_percent, 
                                    total_after_discount = @total_after_discount, 
                                    footer_discount = @footer_discount,
                                    inventory_account_id = @inventory_account_id,
                                     cost_head_1 = @cost_head_1, 
                                    cost_head_2 = @cost_head_2, 
                                    cost_head_3 = @cost_head_3, 
                                    cost_head_4 = @cost_head_4, 
                                    cost_head_5 = @cost_head_5,
                                     cost_head_1_type = @cost_head_1_type, 
                                    cost_head_2_type = @cost_head_2_type, 
                                    cost_head_3_type = @cost_head_3_type, 
                                    cost_head_4_type = @cost_head_4_type, 
                                    cost_head_5_type = @cost_head_5_type
                      WHERE id = @id
                            `);
          } else {
            // If contact person does not exist, insert a new record


            await request.query(`
                            INSERT INTO ${this.tableName} (
                                    creditmemo_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code,
                                    tax_rate, tax_amount, total, uom_code, created_by,  cost_center_id,
                                    remarks, status, remaining_qty, invoice_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, inventory_account_id, warehouse_id, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                                ) VALUES (
                                    @creditmemo_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code,
                                    @tax_rate, @tax_amount, @total, @uom_code, @created_by,   @cost_center_id,
                                    @remarks, @status, @remaining_qty, @invoice_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @inventory_account_id, @warehouse_id, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                                )
                            `);
          }
        }
      }
      return true;
    } catch (err) {
      console.error('Error creating purchase invoice items:', err);
      throw new Error('Error creating purchase invoice items');
    }
  },

  async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
      return result.recordset;
    } catch (error) {
      console.error('Error retrieving all purchase credit memo items:', error);
      throw error;
    }
  },
  async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT creditmemo_no FROM ${this.tableName}   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase creditmemo: ${error.message}`);
    }
  },
  async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      console.error('Error retrieving purchase credit memo item by ID:', error);
      throw error;
    }
  },

  async getByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        //  .query(`SELECT * FROM  ${this.tableName} WHERE creditmemo_id = @id`);
        // .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM ${this.tableName} as A LEFT JOIN purhcase_invoice_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.creditmemo_id = @id`);
        .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.name as item_name, W.warehouse_code,
    W.warehouse_name,
    W.location_id, 
          (CASE 
                            WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
                            WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
                            ELSE '' 
                        END) AS cost_head_1_code,
                        (CASE 
                            WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
                            WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
                            ELSE '' 
                        END) AS cost_head_2_code,
                        (CASE 
                            WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
                            WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
                            ELSE '' 
                        END) AS cost_head_3_code,
                        (CASE 
                            WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
                            WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
                            ELSE '' 
                        END) AS cost_head_4_code,
                        (CASE 
                            WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
                            WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
                            ELSE '' 
                        END) AS cost_head_5_code
                         FROM ${this.tableName}  as A LEFT JOIN purchase_invoice_items AS B ON A.invoice_id=B.invoice_id AND A.item_id = B.item_id LEFT JOIN warehouses AS W ON A.warehouse_id = W.id LEFT JOIN items as C ON A.item_id=C.id WHERE A.creditmemo_id = @id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase credit memo item by creditmemo ID:', err);
      throw new Error('Error fetching purchase credit memo item by creditmemo ID');
    }
  },

  async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      const result = await request
        .input('id', sql.Int, id)
        .input('creditmemo_id', sql.Int, data.creditmemo_id)
        .input('item_id', sql.Int, data.item_id)
        .input('item_no', sql.NVarChar(sql.MAX), data.item_no)
        .input('quantity', sql.Float, data.quantity)
        .input('unit_price', sql.Float, data.unit_price)
        .input('cog_distr_rule', sql.NVarChar(50), data.cog_distr_rule)
        .input('discount', sql.Float, data.discount)
        .input('distr_rule', sql.NVarChar(50), data.distr_rule)
        .input('tax_code', sql.NVarChar(50), data.tax_code)
        .input('tax_rate', sql.Float, data.tax_rate)
        .input('tax_amount', sql.Float, data.tax_amount)
        .input('total', sql.Float, data.total)
        .input('uom_code', sql.NVarChar(50), data.uom_code)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, data.created_at)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .input('cost_center_id', sql.Int, data.cost_center_id)
        .input('remarks', sql.Text, data.remarks)
        .input('status', sql.Int, data.status)
        .input('remaining_qty', sql.Int, data.remaining_qty)
        .input('invoice_id', sql.Int, data.invoice_id)
        .input('base_type', sql.NVarChar(50), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('warehouse_id', sql.Int, data.warehouse_id)

        .query(`
          UPDATE ${this.tableName} SET
            creditmemo_id = @creditmemo_id, item_id = @item_id, item_no = @item_no, quantity = @quantity, unit_price = @unit_price,
            cog_distr_rule = @cog_distr_rule, discount = @discount, distr_rule = @distr_rule, tax_code = @tax_code,
            tax_rate = @tax_rate, tax_amount = @tax_amount, total = @total, uom_code = @uom_code, created_by = @created_by,
            created_at = @created_at, updated_by = @updated_by, updated_at = @updated_at, cost_center_id = @cost_center_id,
            remarks = @remarks, status = @status, remaining_qty = @remaining_qty, invoice_id = @invoice_id,
            base_type = @base_type, base_id = @base_id, base_line_id = @base_line_id, warehouse_id = @warehouse_id
          WHERE id = @id
        `);
      return result.rowsAffected[0];
    } catch (error) {
      console.error('Error updating purchase credit memo item:', error);
      throw error;
    }
  },

  // async delete(id, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('id', sql.Int, id)
  //       .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
  //     return result.rowsAffected[0];
  //   } catch (error) {
  //     console.error('Error deleting purchase credit memo item:', error);
  //     throw error;
  //   }
  // }

   async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE purchase_creditmemo_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting purchase credit memo item: ${error.message}`);
    }
}
};

module.exports = PurchaseCreditmemoItems;
