const getConnection = require('../server');
const sql = require('mssql');
const BatchesSales = require('./BatchesSales');

class SpareDeliveryItems {
  static async getByDeliveryId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT A.*,
                  C.name AS item_name_master, C.item_no AS item_code, C.manage_itemby_id,
                  D.name AS uom_name,
                  W.warehouse_code, W.warehouse_name AS warehouse_name_master,
                  (CASE
                      WHEN C.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4 AND warehouse_id = A.warehouse_id)
                      WHEN C.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = C.item_group_id)
                      WHEN C.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = C.id)
                      ELSE NULL
                  END) AS inventory_account_id,
                  (CASE
                      WHEN C.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5 AND warehouse_id = A.warehouse_id)
                      WHEN C.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = C.item_group_id)
                      WHEN C.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = C.id)
                      ELSE NULL
                  END) AS costofgoods_account_id
                FROM spare_delivery_items AS A
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN uom_groups AS D ON A.uom_code = D.id
                LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.delivery_id = @id AND (A.is_deleted = 0 OR A.is_deleted IS NULL)`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching spare delivery items by delivery_id:', err);
      throw new Error('Error fetching spare delivery items by delivery_id');
    }
  }

  // Sum how much has actually been delivered against each service-call spare
  // demand line (spare_items.id), across every non-cancelled delivery. The
  // delivered item can differ from the demand line's original item_id —
  // substitution still counts toward fulfilling that demand line.
  static async getDeliveredByServiceCallId(service_call_id, req, transaction = null) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('service_call_id', sql.Int, service_call_id)
        .query(`
          SELECT sdi.base_line_id, SUM(sdi.quantity) AS delivered_qty
          FROM spare_delivery_items sdi
          INNER JOIN spare_delivery sd ON sd.id = sdi.delivery_id
          WHERE sd.service_call_id = @service_call_id
            AND sdi.base_type = 'service_call'
            AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
            AND sd.status <> 'Cancelled'
          GROUP BY sdi.base_line_id
        `);
      return result.recordset;
    } catch (err) {
      console.error('Error summing delivered spare quantities:', err);
      throw new Error('Error summing delivered spare quantities');
    }
  }

  static async insertMultiple(delivery_id, items, userId, req, transaction) {
    try {
      const pool = await getConnection(req);

      for (const data of items) {
        if (!data.item_no) continue;

        let uomCode = data.uom_code;
        uomCode = uomCode !== undefined && uomCode !== null && uomCode !== '' ? String(uomCode) : null;

        const request = transaction ? new sql.Request(transaction) : pool.request();
        const baseLineId = data.base_line_id != null ? String(data.base_line_id) : null;

        request.input('id', sql.Int, data.id || null);
        request.input('delivery_id', sql.Int, delivery_id);
        request.input('item_id', sql.Int, data.item_id);
        request.input('item_no', sql.NVarChar, data.item_no);
        request.input('item_name', sql.NVarChar, data.item_name || null);
        request.input('quantity', sql.Decimal(18, 6), parseFloat(data.quantity) || 0);
        request.input('uom_code', sql.NVarChar, uomCode);
        request.input('warehouse_id', sql.Int, data.warehouse_id || null);
        request.input('warehouse_name', sql.NVarChar, data.warehouse_name || null);
        request.input('item_cost', sql.Decimal(18, 3), parseFloat(data.item_cost ?? data.cost) || 0);
        request.input('warranty_type', sql.NVarChar, data.warranty_type != null ? String(data.warranty_type) : null);
        request.input('warranty_type_name', sql.NVarChar, data.warranty_type_name || null);
        request.input('cost_center_id', sql.Int, data.cost_center_id || null);
        request.input('remarks', sql.NVarChar(sql.MAX), data.remarks || null);
        request.input('base_type', sql.NVarChar, data.base_type || null);
        request.input('base_id', sql.Int, data.base_id || null);
        request.input('base_line_id', sql.NVarChar, baseLineId);
        request.input('created_by', sql.Int, userId);
        request.input('created_at', sql.DateTime, data.created_at || new Date());
        request.input('updated_by', sql.Int, userId);
        request.input('updated_at', sql.DateTime, new Date());

        let itemLineId = data.id || null;

        if (data.id) {
          await request.query(`
            UPDATE spare_delivery_items SET
              delivery_id=@delivery_id, item_id=@item_id, item_no=@item_no, item_name=@item_name,
              quantity=@quantity, uom_code=@uom_code, warehouse_id=@warehouse_id, warehouse_name=@warehouse_name,
              item_cost=@item_cost, warranty_type=@warranty_type, warranty_type_name=@warranty_type_name,
              cost_center_id=@cost_center_id, remarks=@remarks,
              base_type=@base_type, base_id=@base_id, base_line_id=@base_line_id,
              updated_by=@updated_by, updated_at=@updated_at
            WHERE id = @id`);
        } else {
          const result = await request.query(`
            INSERT INTO spare_delivery_items (
              delivery_id, item_id, item_no, item_name, quantity, uom_code, warehouse_id, warehouse_name,
              item_cost, warranty_type, warranty_type_name, cost_center_id, remarks,
              base_type, base_id, base_line_id, created_by, created_at
            ) VALUES (
              @delivery_id, @item_id, @item_no, @item_name, @quantity, @uom_code, @warehouse_id, @warehouse_name,
              @item_cost, @warranty_type, @warranty_type_name, @cost_center_id, @remarks,
              @base_type, @base_id, @base_line_id, @created_by, @created_at
            ); SELECT SCOPE_IDENTITY() AS id`);
          itemLineId = result.recordset[0].id;
        }

        // Batch-managed items — persist which batches this line draws from
        if (data.manage_itemby_id == 3) {
          const batchItems = data?.batches_setup?.selectedSerialBatch;
          if (batchItems && Array.isArray(batchItems) && batchItems.length > 0) {
            await BatchesSales.insertMultiple('spare_delivery', delivery_id, itemLineId, batchItems, userId, req, transaction);
          }
        }
      }
      return true;
    } catch (err) {
      console.error('Error creating spare delivery items:', err);
      throw new Error('Error creating spare delivery items: ' + err.message);
    }
  }

  static async delete(id, req, transaction = null) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .query(`UPDATE spare_delivery_items SET is_deleted = 1 WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error soft-deleting spare delivery item: ${error.message}`);
    }
  }
}

module.exports = SpareDeliveryItems;
