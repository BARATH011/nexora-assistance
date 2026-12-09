const getConnection = require('../server');
const sql = require('mssql');
const SerialnoSales = require('./SerialnoSales');
const BatchesSales = require('./BatchesSales');

class SpareInvoiceItems {
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM spare_invoice_items');
      return result.recordset;
    } catch (err) {
      console.error('Error fetching spare invoice items:', err);
      throw new Error('Error fetching spare invoice items');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM spare_invoice_items WHERE id = @id');
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching spare invoice item by ID:', err);
      throw new Error('Error fetching spare invoice item by ID');
    }
  }

  static async getByInvoiceId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT A.*, A.quantity AS invoice_qty,
                C.item_no AS item_code,
                  D.name AS uom_name, F.name AS tax_name,
                  W.warehouse_code, W.warehouse_name, W.location_id,
                  (CASE
                      WHEN C.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4 AND warehouse_id = A.warehouse_id)
                      WHEN C.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = C.item_group_id)
                      WHEN C.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = C.id)
                      ELSE NULL
                  END) AS inventory_account_id,
                  (CASE
                      WHEN C.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3 AND warehouse_id = A.warehouse_id)
                      WHEN C.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = C.item_group_id)
                      WHEN C.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = C.id)
                      ELSE NULL
                  END) AS revenue_account_id
                FROM spare_invoice_items AS A
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN uom_groups AS D ON A.uom_code = D.id
                LEFT JOIN tax_groups AS F ON A.tax_code = F.id
                LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.invoice_id = @id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching spare invoice items by invoice_id:', err);
      throw new Error('Error fetching spare invoice items by invoice_id');
    }
  }

  /**
   * Bulk insert / update items. Handles serial / batch posting.
   * NOTE: transaction is optional; when provided, must be a sql.Transaction.
   */
  static async insertMultiple(invoice_id, items, userId, req, transaction) {
    try {
      const pool = await getConnection(req);

      for (const data of items) {
        // ---- sanitize tax_code ----
        let taxCode = data.tax_code;
        if (taxCode !== undefined && taxCode !== null && taxCode !== '') {
          taxCode = String(taxCode);
        } else {
          taxCode = '';
        }

        // ---- sanitize uom ----
        let uomCode = data.uom_code;
        if (uomCode !== undefined && uomCode !== null && uomCode !== '') {
          uomCode = String(uomCode);
        } else {
          uomCode = null;
        }

        // ---- sanitize warranty dates ----
        const cleanDate = (d) => {
          if (!d || d === 'NaN-NaN-NaN' || d === 'N/A') return null;
          return d;
        };
        data.motor_warranty_period_end_date = cleanDate(data.motor_warranty_period_end_date);
        data.other_parts_warranty_period_end_date = cleanDate(data.other_parts_warranty_period_end_date);

        // ---- skip empty rows ----
        if (data.item_no === '') continue;

        const checkResult = await pool.request()
          .input('id', sql.Int, data.id || 0)
          .query(`SELECT id FROM spare_invoice_items WHERE id = @id`);

        const request = transaction ? new sql.Request(transaction) : pool.request();

        // ---- base_line_id can be a comma string ----
        const baseLineId = data.base_line_id != null ? String(data.base_line_id) : null;

        request.input('id', sql.Int, data.id || null);
        request.input('invoice_id', sql.Int, invoice_id);
        request.input('item_id', sql.Int, data.item_id);
        request.input('item_no', sql.NVarChar, data.item_no);
        request.input('item_name', sql.NVarChar, data.item_name || null);
        request.input('quantity', sql.Float, parseFloat(data.quantity) || null);
        request.input('unit_price', sql.Float, parseFloat(data.unit_price) || null);
        request.input('mrp_unit_price', sql.Float, parseFloat(data.mrp_unit_price) || null);
        request.input('selling_price', sql.Float, parseFloat(data.selling_price) || null);
        request.input('sold_price', sql.Float, parseFloat(data.sold_price) || null);
        request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
        request.input('discount', sql.Float, parseFloat(data.discount) || null);
        request.input('discount_amount', sql.Float, parseFloat(data.discount_amount) || null);
        request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
        request.input('tax_code', sql.NVarChar, taxCode);
        request.input('tax_rate', sql.Float, parseFloat(data.tax_rate) || null);
        request.input('tax_amount', sql.Float, parseFloat(data.tax_amount) || null);
        request.input('total', sql.Float, parseFloat(data.total) || null);
        request.input('uom_code', sql.NVarChar, uomCode);
        request.input('warehouse_id', sql.Int, data.warehouse_id || null);
        request.input('cost_center_id', sql.Int, data.cost_center_id || null);
        request.input('remarks', sql.Text, data.remarks || null);
        request.input('remaining_qty', sql.Float, parseFloat(data.quantity) || null);
        request.input('order_id', sql.Int, data.order_id || null);
        request.input('base_type', sql.NVarChar, data.base_type || null);
        request.input('base_id', sql.Int, data.base_id || null);
        request.input('base_line_id', sql.NVarChar, baseLineId);   // ✅ nvarchar
        request.input('sub_total', sql.Float, parseFloat(data.sub_total) || null);
        request.input('discount_percent', sql.Float, parseFloat(data.discount_percent) || null);
        request.input('total_after_discount', sql.Float, parseFloat(data.total_after_discount) || null);
        request.input('footer_discount', sql.Float, parseFloat(data.footer_discount) || null);
        request.input('item_cost', sql.Float, parseFloat(data.item_cost) || null);
        request.input('created_by', sql.Int, userId);
        request.input('created_at', sql.DateTime, data.created_at || new Date());
        request.input('updated_by', sql.Int, userId);
        request.input('updated_at', sql.DateTime, data.updated_at || new Date());

        for (let i = 1; i <= 5; i++) {
          request.input(`cost_head_${i}`, sql.Int, data[`cost_head_${i}`] || null);
          request.input(`cost_head_${i}_type`, sql.NVarChar, data[`cost_head_${i}_type`] || null);
        }
        request.input('technical_specification', sql.NVarChar(sql.MAX), data.technical_specification || null);
        request.input('motor_warranty', sql.Int, data.motor_warranty || null);
        request.input('other_parts_warranty', sql.Int, data.other_parts_warranty || null);
        request.input('motor_warranty_period_end_date', sql.Date, data.motor_warranty_period_end_date || null);
        request.input('other_parts_warranty_period_end_date', sql.Date, data.other_parts_warranty_period_end_date || null);
        request.input('warranty_type', sql.NVarChar, data.warranty_type != null ? String(data.warranty_type) : null);

        if (checkResult.recordset.length > 0 && data.item_id !== '') {
          // UPDATE
          await request.query(`
            UPDATE spare_invoice_items SET
              invoice_id=@invoice_id, item_id=@item_id, item_no=@item_no, item_name=@item_name,
              quantity=@quantity, unit_price=@unit_price, mrp_unit_price=@mrp_unit_price,
              selling_price=@selling_price, sold_price=@sold_price, cog_distr_rule=@cog_distr_rule,
              discount=@discount, discount_amount=@discount_amount, distr_rule=@distr_rule,
              tax_code=@tax_code, tax_rate=@tax_rate, tax_amount=@tax_amount, total=@total,
              uom_code=@uom_code, warehouse_id=@warehouse_id,
              cost_center_id=@cost_center_id, remarks=@remarks, order_id=@order_id,
              base_type=@base_type, base_id=@base_id, base_line_id=@base_line_id,
              sub_total=@sub_total, discount_percent=@discount_percent,
              total_after_discount=@total_after_discount, footer_discount=@footer_discount,
              item_cost=@item_cost, updated_by=@updated_by, updated_at=@updated_at,
              cost_head_1=@cost_head_1, cost_head_2=@cost_head_2, cost_head_3=@cost_head_3,
              cost_head_4=@cost_head_4, cost_head_5=@cost_head_5,
              cost_head_1_type=@cost_head_1_type, cost_head_2_type=@cost_head_2_type,
              cost_head_3_type=@cost_head_3_type, cost_head_4_type=@cost_head_4_type,
              cost_head_5_type=@cost_head_5_type,
              technical_specification=@technical_specification,
              motor_warranty=@motor_warranty, other_parts_warranty=@other_parts_warranty,
              motor_warranty_period_end_date=@motor_warranty_period_end_date,
              other_parts_warranty_period_end_date=@other_parts_warranty_period_end_date,
              warranty_type=@warranty_type
            WHERE id = @id`);
        } else {
          // INSERT
          const result = await request.query(`
            INSERT INTO spare_invoice_items (
              invoice_id, item_id, item_no, item_name, quantity, unit_price, mrp_unit_price,
              selling_price, sold_price, cog_distr_rule, discount, discount_amount, distr_rule,
              tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id,
              cost_center_id, remarks, order_id, base_type, base_id, base_line_id,
              sub_total, discount_percent, total_after_discount, footer_discount, item_cost,
              created_by, created_at,
              cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
              cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type,
              cost_head_5_type, technical_specification, remaining_qty,
              motor_warranty, other_parts_warranty,
              motor_warranty_period_end_date, other_parts_warranty_period_end_date, warranty_type
            ) VALUES (
              @invoice_id, @item_id, @item_no, @item_name, @quantity, @unit_price, @mrp_unit_price,
              @selling_price, @sold_price, @cog_distr_rule, @discount, @discount_amount, @distr_rule,
              @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id,
              @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id,
              @sub_total, @discount_percent, @total_after_discount, @footer_discount, @item_cost,
              @created_by, @created_at,
              @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
              @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type,
              @cost_head_5_type, @technical_specification, @remaining_qty,
              @motor_warranty, @other_parts_warranty,
              @motor_warranty_period_end_date, @other_parts_warranty_period_end_date, @warranty_type
            ); SELECT SCOPE_IDENTITY() AS id`);

          const item_line_id = result.recordset[0].id;

          // Serial / Batch setup
          if (data.manage_itemby_id == 2) {
            const serialItems = data?.serialno_setup?.selectedSerialBatch;
            if (serialItems && Array.isArray(serialItems) && serialItems.length > 0) {
              await SerialnoSales.insertMultiple('spare_invoice', invoice_id, item_line_id, serialItems, userId, req, transaction);
            }
          } else if (data.manage_itemby_id == 3) {
            const batchItems = data?.batches_setup?.selectedSerialBatch;
            if (batchItems && Array.isArray(batchItems) && batchItems.length > 0) {
              await BatchesSales.insertMultiple('spare_invoice', invoice_id, item_line_id, batchItems, userId, req, transaction);
            }
          }
        }
      }
      return true;
    } catch (err) {
      console.error('Error creating spare invoice items:', err);
      throw new Error('Error creating spare invoice items: ' + err.message);
    }
  }

  static async getBySelectedId(invoiceIds, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      const idPlaceholders = invoiceIds.map((_, i) => '@id' + i).join(', ');
      const query = `
        SELECT A.*, A.quantity AS invoice_qty, A.remaining_qty AS order_quantity, A.id AS unique_id,
               B.manage_itemby_id, B.name AS item_name, B.item_group_id,
               (CASE
                   WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4 AND warehouse_id = A.warehouse_id)
                   WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = B.item_group_id)
                   WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = B.id)
                   ELSE ''
               END) AS inventory_account_id,
               (CASE
                   WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5 AND warehouse_id = A.warehouse_id)
                   WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = B.item_group_id)
                   WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = B.id)
                   ELSE ''
               END) AS costofgoods_account_id,
               (CASE
                   WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3 AND warehouse_id = A.warehouse_id)
                   WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = B.item_group_id)
                   WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = B.id)
                   ELSE ''
               END) AS revenue_account_id
        FROM spare_invoice_items AS A
        INNER JOIN items AS B ON A.item_id = B.id
        WHERE A.status = 1 AND A.invoice_id IN (${idPlaceholders})`;

      invoiceIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving spare invoice items:', err);
      throw new Error('Error retrieving spare invoice items');
    }
  }

  static async delete(id, req, transaction = null) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .query(`UPDATE spare_invoice_items SET is_deleted = 1 WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error soft-deleting spare invoice item: ${error.message}`);
    }
  }
}

module.exports = SpareInvoiceItems;