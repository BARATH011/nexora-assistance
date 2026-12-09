const getConnection = require("../server");
const sql = require("mssql");

class PurchaseIndentItems {
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      let result = await pool
        .request()
        .query("SELECT * FROM purchase_indents_items");
      return result.recordset;
    } catch (err) {
      console.error("Error fetching purchase enquiry items:", err);
      throw new Error("Error fetching purchase enquiry items");
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool
        .request()
        .input("id", sql.Int, id)
        .query("SELECT * FROM purchase_indents_items WHERE id = @id");
      return result.recordset[0];
    } catch (err) {
      console.error("Error fetching purchase enquiry item by ID:", err);
      throw new Error("Error fetching purchase enquiry item by ID");
    }
  }

  static async getBySelectedId(enquiryIds, type, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      let where_str = "";
      if (type == "rfq") {
        where_str = "and rfq = 1";
      } else if (type == "cash_purchase") {
        where_str = "and cash_purchase = 1";
      } else if (type == "purchase_order") {
        where_str = "and purchase_order = 1";
      }
      // Construct the query string with parameterized inputs
      let query = `SELECT  *, status as indent_status, remaining_qty as intent_quantity FROM purchase_indents_items WHERE 1 = 1 and  indent_id IN (${enquiryIds
        .map((id, index) => "@id" + index)
        .join(", ")}) ${where_str}`;

      // Bind the parameters dynamically
      enquiryIds.forEach((id, index) => {
        request.input("id" + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);

      return result.recordset;
    } catch (err) {
      console.error("Error retrieving purchase enquiry items:", err);
      throw new Error("Error retrieving purchase enquiry items");
    }
  }

  static async getByIntentType(type, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      let where_str = "";
      if (type == "rfq") {
        where_str = "and rfq = 1";
      } else if (type == "cash_purchase") {
        where_str = "and cash_purchase = 1";
      } else if (type == "purchase_order") {
        where_str = "and purchase_order = 1";
      }
      // Construct the query string with parameterized inputs
      let query = `SELECT * FROM purchase_indents where status='Open' AND id IN (SELECT  indent_id FROM purchase_indents_items WHERE  1=1 ${where_str})`;

      // Bind the parameters dynamically
      //   enquiryIds.forEach((id, index) => {
      //     request.input('id' + index, sql.Int, id);
      //   });

      // Execute the query
      let result = await request.query(query);

      return result.recordset;
    } catch (err) {
      console.error("Error retrieving purchase enquiry items:", err);
      throw new Error("Error retrieving purchase enquiry items");
    }
  }

  static async getByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request().input("id", sql.Int, id)
        .query(`SELECT A.id, A.[indent_id]
                        ,A.[item_id]
                        ,A.[item_no]
                        ,A.[quantity]
                        ,A.[uom_code]
                        ,FORMAT(A.required_date, 'yyyy-MM-dd') as [required_date]
                        ,FORMAT(A.commitment_date, 'yyyy-MM-dd') as [commitment_date] 
                        ,A.[rfq]
                        ,A.[cash_purchase]
                        ,A.[purchase_order]
                        ,A.[remarks]
                        ,A.[status]
                        ,A.[remaining_qty]
                        ,A.[base_type]
                        ,A.[base_id]
                        ,A.[base_line_id]
                        ,A.[cost_center_id]
                        ,A.[warehouse_id],
                         W.warehouse_code,
    W.warehouse_name,
    W.location_id, 
                        B.name as item_name FROM purchase_indents_items As A  LEFT JOIN warehouses AS W ON A.warehouse_id = W.id LEFT JOIN items AS B ON A.item_id = B.id WHERE A.indent_id = @id`);
      return result.recordset;
    } catch (err) {
      console.error(
        "Error fetching purchase enquiry item by indent_id ID:",
        err
      );
      throw new Error("Error fetching purchase enquiry item by indent_id ID");
    }
  }

  static async create(data, req) {
    try {
      let pool = await sql.connect(config);
      let result = await pool
        .request()
        .input("indent_id", sql.Int, data.indent_id)
        .input("item_id", sql.Int, data.item_id)
        .input("item_no", sql.NVarChar, data.item_no)
        .input("quantity", sql.Float, data.quantity)
        .input("required_date", sql.Date, data.required_date)
        .input("commitment_date", sql.Date, data.commitment_date)
        .input("rfq", sql.Int, data.rfq)
        .input("cash_purchase", sql.Int, data.cash_purchase)
        .input("purchase_order", sql.Int, data.purchase_order)
        .input("remarks", sql.Text, data.remarks)
        .input("cost_center_id", sql.Int, data.cost_center_id)
        .input("status", sql.Int, data.status)
        .input("remaining_qty", sql.Int, data.remaining_qty)
        .input("base_type", sql.NVarChar, data.base_type)
        .input("base_id", sql.Int, data.base_id)
        .input("base_line_id", sql.Int, data.base_line_id)
        .input("created_by", sql.Int, data.created_by).query(`
                INSERT INTO [dbo].[purchase_indent_items] (
                    [indent_id], [item_id], [item_no], [quantity], [required_date], 
                    [commitment_date], [rfq], [cash_purchase], [purchase_order], [remarks], 
                    [status], [remaining_qty], [base_type], [base_id], [base_line_id], 
                    [created_by], [cost_center_id]
                ) VALUES (
                    @indent_id, @item_id, @item_no, @quantity, @required_date, 
                    @commitment_date, @rfq, @cash_purchase, @purchase_order, @remarks, 
                    @status, @remaining_qty, @base_type, @base_id, @base_line_id, 
                    @created_by, @cost_center_id
                )
            `);
      return result.recordset;
    } catch (err) {
      console.error("Error creating purchase enquiry item:", err);
      throw new Error("Error creating purchase enquiry item");
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("indent_id", sql.Int, data.indent_id)
        .input("item_id", sql.Int, data.item_id)
        .input("item_no", sql.NVarChar, data.item_no)
        .input("quantity", sql.Float, data.quantity)
        .input("required_date", sql.Date, data.required_date)
        .input("commitment_date", sql.Date, data.commitment_date)
        .input("rfq", sql.Int, data.rfq)
        .input("cash_purchase", sql.Int, data.cash_purchase)
        .input("purchase_order", sql.Int, data.purchase_order)
        .input("remarks", sql.Text, data.remarks)
        .input("status", sql.Int, data.status)
        .input("cost_center_id", sql.Int, data.cost_center_id)
        .input("remaining_qty", sql.Int, data.remaining_qty)
        .input("base_type", sql.NVarChar, data.base_type)
        .input("base_id", sql.Int, data.base_id)
        .input("base_line_id", sql.Int, data.base_line_id)

        .input("updated_by", sql.Int, data.updated_by)
        .input("updated_at", sql.DateTime, data.updated_at || new Date())
        .query(`
                UPDATE [dbo].[purchase_indent_items]
                SET [indent_id] = @indent_id, [item_id] = @item_id, [item_no] = @item_no, 
                    [quantity] = @quantity, [required_date] = @required_date, 
                    [commitment_date] = @commitment_date, [rfq] = @rfq, [cash_purchase] = @cash_purchase, 
                    [purchase_order] = @purchase_order, [remarks] = @remarks, [status] = @status, 
                    [remaining_qty] = @remaining_qty, [base_type] = @base_type, 
                    [base_id] = @base_id, [base_line_id] = @base_line_id,   [updated_by] = @updated_by, [updated_at] = @updated_at, cost_center_id = @cost_center_id
                WHERE [id] = @id
            `);
      return result.recordset;
    } catch (err) {
      console.error("Error updating purchase enquiry item:", err);
      throw new Error("Error updating purchase enquiry item");
    }
  }

  static async insertMultiple(
    indent_id,
    enquiryItems,
    userId,
    req,
    transaction
  ) {
    try {
      const pool = await getConnection(req);
      for (const data of enquiryItems) {
        // Check if contact person exists
        const checkResult = await pool.request().input("id", sql.Int, data.id)
          .query(`
                        SELECT id FROM purchase_indents_items WHERE id = @id
                    `);
        if (data.item_no != "") {
          let request = transaction
            ? new sql.Request(transaction)
            : pool.request();
          // let  request = await pool.request();
          request.input("id", sql.Int, data.id);
          request.input("indent_id", sql.Int, indent_id);
          request.input("item_id", sql.Int, data.item_id);
          request.input("item_no", sql.NVarChar, data.item_no);
          request.input("quantity", sql.Float, data.quantity);
          request.input("uom_code", sql.Float, data.uom_code);
          request.input("required_date", sql.Date, data.required_date || null);
          request.input(
            "commitment_date",
            sql.Date,
            data.commitment_date || null
          );
          request.input("rfq", sql.Bit, data.rfq); //(data.rfq==true?1:0))
          request.input("cash_purchase", sql.Bit, data.cash_purchase); //(data.cash_purchase==true?1:0))
          request.input("purchase_order", sql.Bit, data.purchase_order); // (data.purchase_order==true?1:0))
          request.input("remarks", sql.Text, data.remarks);
          request.input("status", sql.Int, data.status);
          request.input("cost_center_id", sql.Int, data.cost_center_id);
          request.input("warehouse_id", sql.Int, data.warehouse_id);
          request.input("remaining_qty", sql.Int, data.remaining_qty);
          request.input("base_type", sql.NVarChar, data.base_type);
          request.input("base_id", sql.Int, data.base_id);
          request.input("base_line_id", sql.Int, data.base_line_id);

          request.input("created_by", sql.Int, userId);
          request.input("created_at", sql.DateTime, data.created_at);
          request.input("updated_by", sql.Int, userId);
          request.input(
            "updated_at",
            sql.DateTime,
            data.updated_at || new Date()
          );
          if (checkResult.recordset.length > 0 && data.item_id != "") {
            // If contact person exists, update the record

            await request.query(`
                            UPDATE [dbo].[purchase_indents_items]
                            SET [indent_id] = @indent_id, [item_id] = @item_id, [item_no] = @item_no, 
                                [quantity] = @quantity, uom_code = @uom_code, [required_date] = @required_date, 
                                [commitment_date] = @commitment_date, [rfq] = @rfq, [cash_purchase] = @cash_purchase, 
                                [purchase_order] = @purchase_order, [remarks] = @remarks, [status] = @status, 
                                [remaining_qty] = @remaining_qty, [base_type] = @base_type, 
                                [base_id] = @base_id, [base_line_id] = @base_line_id, [updated_by] = @updated_by, [updated_at] = @updated_at, [cost_center_id]=@cost_center_id, [warehouse_id] = @warehouse_id
                            WHERE [id] = @id
                                `);
          } else {
            // If contact person does not exist, insert a new record

            await request.query(`
                                INSERT INTO [dbo].[purchase_indents_items] (
                                    [indent_id], [item_id], [item_no], [quantity], uom_code, [required_date], 
                                    [commitment_date], [rfq], [cash_purchase], [purchase_order], [remarks], 
                                    [status], [remaining_qty], [base_type], [base_id], [base_line_id], 
                                    [created_by], [cost_center_id], [warehouse_id]
                                ) VALUES (
                                    @indent_id, @item_id, @item_no, @quantity, @uom_code, @required_date, 
                                    @commitment_date, @rfq, @cash_purchase, @purchase_order, @remarks, 
                                    @status, @remaining_qty, @base_type, @base_id, @base_line_id, 
                                    @created_by, @cost_center_id, @warehouse_id 
                                )
                                `);
          }
        }
      }
      return true;
    } catch (err) {
      console.error("Error creating PurchaseIndentItems:", err);
      throw new Error("Error creating PurchaseIndentItems");
    }
  }

  static async updateStatus(enquiryItems, userId, req) {
    try {
      let enquiryIds = [];
      console.log("enquiryItems:", enquiryItems);
      const pool = await getConnection(req);
      for (const data of enquiryItems) {
        if (data.item_id != "") {
          if (!enquiryIds.includes(data.base_id)) {
            enquiryIds.push(data.base_id);
          }

          // Check if contact person exists
          const checkResult = await pool
            .request()
            .input("indent_id", sql.Int, data.base_id)
            .input("item_id", sql.Int, data.item_id)
            .input("base_line_id", sql.Int, data.base_line_id).query(`
                        SELECT id FROM purchase_indents_items WHERE indent_id = @indent_id and id = @base_line_id and item_id = @item_id and status =1
                    `);
          let remaining_qty = data.enquiry_quantity - data.quantity;
          let request = await pool.request();
          request.input("indent_id", sql.Int, data.base_id);
          request.input("item_id", sql.Int, data.item_id);
          request.input("base_line_id", sql.Int, data.base_line_id);
          request.input("enquiry_status", sql.Int, data.enquiry_status);
          request.input("remaining_qty", sql.Int, remaining_qty);
          request.input("updated_by", sql.Int, userId);
          request.input("updated_at", sql.DateTime, new Date());
          if (checkResult.recordset.length > 0) {
            // If contact person exists, update the record

            request.query(`
                                UPDATE purchase_indents_items SET
                                    status = @enquiry_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE indent_id = @indent_id and id = @base_line_id and status =1
                            `);
          }
        }
      }
      console.log("enquiryIds", enquiryIds);
      if (enquiryIds.length != 0) {
        for (const indent_id of enquiryIds) {
          const checkResult1 = await pool
            .request()
            .input("indent_id", sql.Int, indent_id).query(`
                        SELECT count(id) as count FROM purchase_indents_items WHERE indent_id = @indent_id and status = 1
                    `);
          let count = checkResult1.recordset[0].count;
          console.log(count);
          if (count == 0) {
            let request = await pool.request();
            request.input("indent_id", sql.Int, indent_id);

            request.input("enquiry_status", sql.NVarChar, "Closed");
            request.input("updated_by", sql.Int, userId);
            request.input("updated_at", sql.DateTime, new Date());
            request.query(`
                        UPDATE purchase_indents SET
                            status = @enquiry_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @indent_id
                    `);
          }
        }
      }

      return true;
    } catch (err) {
      console.error("Error creating purchase_indent item update status:", err);
      throw new Error("Error creating purchase_indent item update status");
    }
  }

  // static async delete(id, req) {
  //     try {
  //       const pool = await getConnection(req);
  //       await pool.request()
  //         .input('id', sql.Int, id)
  //         .query('DELETE FROM purchase_indents_items WHERE id = @id');
  //     } catch (error) {
  //       throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
  //     }
  //   }

  static async delete(id, req, transaction = null) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? transaction.request() : pool.request();

      await request.input("id", sql.Int, id)
        .query(`UPDATE purchase_indents_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
      throw new Error(
        `Error soft-deleting purchase indent item: ${error.message}`
      );
    }
  }

  //    static async getmaterialconsolidated(startDate, endDate, status, req) {
  //   try {
  //     const pool = await getConnection(req);

  //     const request = pool.request()
  //       .input("startDate", sql.Date, startDate)
  //       .input("endDate", sql.Date, endDate)
  //       .input("status", sql.NVarChar, status); // make sure this param exists in SP

  //     const result = await request.execute('Getmaterialconsolidated_reports');
  //     return result.recordset;

  //   } catch (err) {
  //     console.error('❌ SQL Error:', err); // log the real error
  //     throw new Error('Error retrieving getmaterialconsolidated report');
  //   }
  // }
}

module.exports = PurchaseIndentItems;
