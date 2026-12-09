// const sql = require('mssql');
// const getConnection = require('../server');

// class BatchesSetup {
//   static tablename = 'batches_setup';

//   static async create(data, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
//         .input('base_id', sql.Int, data.base_id)
//         .input('base_line_id', sql.Int, data.base_line_id)
//         .input('batch', sql.NVarChar(100), data.batch)
//         .input('qty', sql.Int, data.qty)
//         .input('attribute1', sql.NVarChar(sql.MAX), data.attribute1)
//         .input('attribute2', sql.NVarChar(sql.MAX), data.attribute2)
//         .input('expiration_date', sql.Date, data.expiration_date)
//         .input('mfr_date', sql.Date, data.mfr_date)
//         .input('admission_date', sql.Date, data.admission_date)
//         .input('location', sql.NVarChar(sql.MAX), data.location)
//         .input('details', sql.NVarChar(sql.MAX), data.details)
//         .input('unit_cost', sql.Int, data.unit_cost)
//         .input('is_active', sql.TinyInt, data.is_active)
//         .input('created_by', sql.Int, data.created_by)
//         .input('created_at', sql.DateTime, new Date())
//         .input('updated_by', sql.Int, data.updated_by)
//         .input('updated_at', sql.DateTime, data.updated_at)
//         .query(`
//           INSERT INTO ${this.tablename} (
//             base_type, base_id, base_line_id, batch, qty, attribute1, attribute2, expiration_date, mfr_date, admission_date, location, details, unit_cost, is_active, created_by, created_at, updated_by, updated_at
//           ) OUTPUT inserted.id VALUES (
//             @base_type, @base_id, @base_line_id, @batch, @qty, @attribute1, @attribute2, @expiration_date, @mfr_date, @admission_date, @location, @details, @unit_cost, @is_active, @created_by, @created_at, @updated_by, @updated_at
//           )
//         `);

//       return result.recordset[0].id;
//     } catch (err) {
//       console.error('Error creating batch setup:', err);
//       throw new Error('Error creating batch setup');
//     }
//   }

//   static async insertMultiple(base_type, base_id, item_id, warehouse_id, base_line_id, items, userId, req, transaction) {
//     const pool = await getConnection(req);
//     //const transaction = new sql.Transaction(pool);

//     try {
//       //  await transaction.begin();

//       for (const item of items) {
//         // const request = new sql.Request(transaction);
//         const request = transaction ? new sql.Request(transaction) : pool.request();
//         request
//           .input('base_type', sql.NVarChar(sql.MAX), base_type)
//           .input('base_id', sql.Int, base_id)
//           .input('item_id', sql.Int, item_id)

//           .input('warehouse_id', sql.Int, warehouse_id)
//           .input('base_line_id', sql.Int, parseInt(base_line_id))
//           .input('batch', sql.NVarChar(100), item.batch?.toString() || null)
//           .input('qty', sql.Int, item.qty)
//           .input('remaining_qty', sql.Int, item.qty)
//           .input('attribute1', sql.NVarChar(sql.MAX), item.attribute1 || null)
//           .input('attribute2', sql.NVarChar(sql.MAX), item.attribute2 || null)
//           .input('expiration_date', sql.Date, item.expiration_date || null)
//           .input('mfr_date', sql.Date, item.mfr_date || null)
//           .input('admission_date', sql.Date, item.admission_date || null)
//           .input('location', sql.NVarChar(sql.MAX), item.location || null)
//           .input('details', sql.NVarChar(sql.MAX), item.details || null)
//           .input('unit_cost', sql.Int, item.unit_cost || null)
//           .input('is_active', sql.TinyInt, item.is_active)
//           .input('created_by', sql.Int, userId)
//           .input('created_at', sql.DateTime, new Date())
//           .input('updated_by', sql.Int, item.updated_by)
//           .input('updated_at', sql.DateTime, item.updated_at);

//         await request.query(`
//           INSERT INTO ${this.tablename} (
//             base_type, base_id, item_id, warehouse_id, base_line_id, batch, qty, remaining_qty, attribute1, attribute2, expiration_date, mfr_date, admission_date, location, details, unit_cost, created_by, created_at, updated_by, updated_at
//           ) VALUES (
//             @base_type, @base_id, @item_id, @warehouse_id, @base_line_id, @batch, @qty, @remaining_qty, @attribute1, @attribute2, @expiration_date, @mfr_date, @admission_date, @location, @details, @unit_cost, @created_by, @created_at, @updated_by, @updated_at
//           )
//         `);
//       }

//       // await transaction.commit();
//       return true;
//     } catch (err) {
//       //await transaction.rollback();
//       console.error('Error inserting multiple batches:', err);
//       throw new Error('Error inserting multiple batches');
//     }
//   }


//   static async getAll(req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .query(`SELECT * FROM ${this.tablename}`);
//       return result.recordset;
//     } catch (err) {
//       console.error('Error retrieving batches:', err);
//       throw new Error('Error retrieving batches');
//     }
//   }

//   static async getById(id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('id', sql.Int, id)
//         .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
//       return result.recordset;
//     } catch (err) {
//       console.error('Error fetching batch by ID:', err);
//       throw new Error('Error fetching batch by ID');
//     }
//   }

//   static async update(id, data, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('id', sql.Int, id)
//         .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
//         .input('base_id', sql.Int, data.base_id)
//         .input('base_line_id', sql.Int, data.base_line_id)
//         .input('item_id', sql.Int, data.item_id)
//         .input('warehouse_id', sql.Int, data.warehouse_id)
//         .input('batch', sql.NVarChar(100), data.batch)
//         .input('qty', sql.Int, data.qty)
//         .input('attribute1', sql.NVarChar(sql.MAX), data.attribute1)
//         .input('attribute2', sql.NVarChar(sql.MAX), data.attribute2)
//         .input('expiration_date', sql.Date, data.expiration_date)
//         .input('mfr_date', sql.Date, data.mfr_date)
//         .input('admission_date', sql.Date, data.admission_date)
//         .input('location', sql.NVarChar(sql.MAX), data.location)
//         .input('details', sql.NVarChar(sql.MAX), data.details)
//         .input('unit_cost', sql.Int, data.unit_cost)
//         .input('is_active', sql.TinyInt, data.is_active)
//         .input('updated_by', sql.Int, data.updated_by)
//         .input('updated_at', sql.DateTime, new Date())
//         .query(`
//           UPDATE ${this.tablename} SET
//             base_type = @base_type,
//             base_id = @base_id,
//             base_line_id = @base_line_id,
//             batch = @batch,
//             qty = @qty,
//             attribute1 = @attribute1,
//             attribute2 = @attribute2,
//             expiration_date = @expiration_date,
//             mfr_date = @mfr_date,
//             admission_date = @admission_date,
//             location = @location,
//             details = @details,
//             unit_cost = @unit_cost,
//             is_active = @is_active,
//             updated_by = @updated_by,
//             updated_at = @updated_at
//           WHERE id = @id
//         `);

//       return result.rowsAffected[0];
//     } catch (err) {
//       console.error('Error updating batch:', err);
//       throw new Error('Error updating batch');
//     }
//   }

//   static async delete(id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('id', sql.Int, id)
//         .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
//       return result.rowsAffected[0];
//     } catch (err) {
//       console.error('Error deleting batch:', err);
//       throw new Error('Error deleting batch');
//     }
//   }

//   static async getByBaseId(base_type, base_id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('base_type', sql.NVarChar, base_type)
//         .input('base_id', sql.Int, base_id)
//         .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type and base_id = @base_id order by base_line_id, id`);
//       return result.recordset;
//     } catch (err) {
//       console.error('Error fetching serial number by base_id:', err);
//       throw new Error('Error fetching serial number by base_id');
//     }
//   }

//   // static async getItemBatchNumber(item_id, warehouse_id, req) {
//   //   try {
//   //     const pool = await getConnection(req);
//   //     const result = await pool.request()

//   //       .input('item_id', sql.Int, item_id) // //AND warehouse_id = @warehouse_id
//   //       .input('warehouse_id', sql.Int, warehouse_id)
//   //       .query(`SELECT  * FROM ${this.tablename}
//   //          WHERE   item_id = @item_id  AND (allocated is null or allocated ='No') AND remaining_qty > 0 order by base_line_id, id`);
//   //     return result.recordset;
//   //   } catch (err) {
//   //     console.error('Error fetching item group by name:', err);
//   //     throw new Error('Error fetching item group by name');
//   //   }
//   // }

//   static async getItemBatchNumber(item_id, warehouse_id, req) {
//   try {
//     const pool = await getConnection(req);
//     const result = await pool.request()
//       .input('item_id', sql.Int, item_id)
//       .input('warehouse_id', sql.Int, warehouse_id)
//       .query(`
//         SELECT * FROM ${this.tablename}
//         WHERE item_id = @item_id 
//           AND warehouse_id = @warehouse_id 
//           AND (allocated IS NULL OR allocated = 'No') 
//           AND remaining_qty > 0 
//         ORDER BY base_line_id, id
//       `);
//     return result.recordset;
//   } catch (err) {
//     console.error('Error fetching item group by name:', err);
//     throw new Error('Error fetching item group by name');
//   }
// }
// }

// module.exports = BatchesSetup;


const sql = require('mssql');
const getConnection = require('../server');

class BatchesSetup {
  static tablename = 'batches_setup';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('batch', sql.NVarChar(100), data.batch)
        .input('qty', sql.Int, data.qty)
        .input('attribute1', sql.NVarChar(sql.MAX), data.attribute1)
        .input('attribute2', sql.NVarChar(sql.MAX), data.attribute2)
        .input('expiration_date', sql.Date, data.expiration_date)
        .input('mfr_date', sql.Date, data.mfr_date)
        .input('admission_date', sql.Date, data.admission_date)
        .input('location', sql.NVarChar(sql.MAX), data.location)
        .input('details', sql.NVarChar(sql.MAX), data.details)
        .input('unit_cost', sql.Int, data.unit_cost)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, base_line_id, batch, qty, attribute1, attribute2, expiration_date, mfr_date, admission_date, location, details, unit_cost, is_active, created_by, created_at, updated_by, updated_at
          ) OUTPUT inserted.id VALUES (
            @base_type, @base_id, @base_line_id, @batch, @qty, @attribute1, @attribute2, @expiration_date, @mfr_date, @admission_date, @location, @details, @unit_cost, @is_active, @created_by, @created_at, @updated_by, @updated_at
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating batch setup:', err);
      throw new Error('Error creating batch setup');
    }
  }

  static async insertMultiple(base_type, base_id, item_id, warehouse_id, base_line_id, items, userId, req, transaction) {
    const pool = await getConnection(req);
    //const transaction = new sql.Transaction(pool);

    try {
      //  await transaction.begin();

      for (const item of items) {
        // const request = new sql.Request(transaction);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        request
          .input('base_type', sql.NVarChar(sql.MAX), base_type)
          .input('base_id', sql.Int, base_id)
          .input('item_id', sql.Int, item_id)

          .input('warehouse_id', sql.Int, warehouse_id)
          .input('base_line_id', sql.Int, parseInt(base_line_id))
          .input('batch', sql.NVarChar(100), item.batch?.toString() || null)
          .input('qty', sql.Int, item.qty)
          .input('remaining_qty', sql.Int, item.qty)
          .input('attribute1', sql.NVarChar(sql.MAX), item.attribute1 || null)
          .input('attribute2', sql.NVarChar(sql.MAX), item.attribute2 || null)
          .input('expiration_date', sql.Date, item.expiration_date || null)
          .input('mfr_date', sql.Date, item.mfr_date || null)
          .input('admission_date', sql.Date, item.admission_date || null)
          .input('location', sql.NVarChar(sql.MAX), item.location || null)
          .input('details', sql.NVarChar(sql.MAX), item.details || null)
          .input('unit_cost', sql.Int, item.unit_cost || null)
          .input('is_active', sql.TinyInt, item.is_active)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at);

        await request.query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, item_id, warehouse_id, base_line_id, batch, qty, remaining_qty, attribute1, attribute2, expiration_date, mfr_date, admission_date, location, details, unit_cost, created_by, created_at, updated_by, updated_at
          ) VALUES (
            @base_type, @base_id, @item_id, @warehouse_id, @base_line_id, @batch, @qty, @remaining_qty, @attribute1, @attribute2, @expiration_date, @mfr_date, @admission_date, @location, @details, @unit_cost, @created_by, @created_at, @updated_by, @updated_at
          )
        `);
      }

      // await transaction.commit();
      return true;
    } catch (err) {
      //await transaction.rollback();
      console.error('Error inserting multiple batches:', err);
      throw new Error('Error inserting multiple batches');
    }
  }

  /**
   * NEW: Insert one batches_setup row PER LINE ITEM, where each item carries
   * its own base_type/base_id/base_line_id/item_id/warehouse_id/batch/qty etc.
   *
   * Use this (instead of insertMultiple above) when each row in the batch
   * belongs to a DIFFERENT item/warehouse/base_line_id — e.g. posting a new
   * batch per line of a sales credit memo. insertMultiple above is for the
   * opposite case: many batch splits of the SAME item/warehouse/base_line_id.
   *
   * @param {Array} batches - array of full batch row objects, each containing:
   *   base_type, base_id, base_line_id, item_id, warehouse_id, batch, qty,
   *   remaining_qty, attribute1, attribute2, expiration_date, mfr_date,
   *   admission_date, location, details, unit_cost, is_active
   * @param {number} userId
   * @param {object} req
   * @param {object} transaction - sql.Transaction (required for atomicity with caller's txn)
   */
  static async insertNewBatches(batches, userId, req, transaction) {
    const pool = await getConnection(req);
    try {
      const insertedIds = [];
      for (const item of batches) {
        const request = transaction ? new sql.Request(transaction) : pool.request();
        request
          .input('base_type', sql.NVarChar(sql.MAX), item.base_type)
          .input('base_id', sql.Int, item.base_id)
          .input('base_line_id', sql.Int, parseInt(item.base_line_id))
          .input('item_id', sql.Int, item.item_id)
          .input('warehouse_id', sql.Int, item.warehouse_id)
          .input('batch', sql.NVarChar(100), item.batch?.toString() || null)
          .input('qty', sql.Int, item.qty)
          .input('remaining_qty', sql.Int, item.remaining_qty ?? item.qty)
          .input('attribute1', sql.NVarChar(sql.MAX), item.attribute1 || null)
          .input('attribute2', sql.NVarChar(sql.MAX), item.attribute2 || null)
          .input('expiration_date', sql.Date, item.expiration_date || null)
          .input('mfr_date', sql.Date, item.mfr_date || null)
          .input('admission_date', sql.Date, item.admission_date || null)
          .input('location', sql.NVarChar(sql.MAX), item.location || null)
          .input('details', sql.NVarChar(sql.MAX), item.details || null)
          .input('unit_cost', sql.Int, item.unit_cost || null)
          .input('is_active', sql.TinyInt, item.is_active ?? 1)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by || null)
          .input('updated_at', sql.DateTime, item.updated_at || null);

        const result = await request.query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, base_line_id, item_id, warehouse_id, batch, qty, remaining_qty,
            attribute1, attribute2, expiration_date, mfr_date, admission_date, location, details,
            unit_cost, is_active, created_by, created_at, updated_by, updated_at
          ) OUTPUT inserted.id VALUES (
            @base_type, @base_id, @base_line_id, @item_id, @warehouse_id, @batch, @qty, @remaining_qty,
            @attribute1, @attribute2, @expiration_date, @mfr_date, @admission_date, @location, @details,
            @unit_cost, @is_active, @created_by, @created_at, @updated_by, @updated_at
          )
        `);
        insertedIds.push(result.recordset[0].id);
      }
      return insertedIds;
    } catch (err) {
      console.error('Error inserting new batches:', err);
      throw new Error('Error inserting new batches');
    }
  }

  /**
   * NEW: Increment remaining_qty (and qty) on an EXISTING batch row, traced
   * back via base_type/base_id/base_line_id/item_id/warehouse_id. Used when
   * a sales credit memo line reverses a sales_return/sales_invoice line and
   * the returned quantity should go back into the batch it originally came
   * from, instead of forking a brand new batch record.
   *
   * @param {object} bu - { base_type, base_id, base_line_id, item_id, warehouse_id, qty }
   * @param {number} userId
   * @param {object} req
   * @param {object} transaction - sql.Transaction (required for atomicity with caller's txn)
   */
  static async incrementRemainingQty(bu, userId, req, transaction) {
    const pool = await getConnection(req);
    try {
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('base_type', sql.NVarChar(sql.MAX), bu.base_type)
        .input('base_id', sql.Int, bu.base_id)
        .input('base_line_id', sql.Int, parseInt(bu.base_line_id))
        .input('item_id', sql.Int, bu.item_id)
        .input('warehouse_id', sql.Int, bu.warehouse_id)
        .input('qty', sql.Int, bu.qty)
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
             SET remaining_qty = ISNULL(remaining_qty, 0) + @qty,
                 qty = ISNULL(qty, 0) + @qty,
                 updated_by = @updated_by,
                 updated_at = @updated_at
           OUTPUT inserted.id, inserted.remaining_qty
           WHERE base_type = @base_type
             AND base_id = @base_id
             AND base_line_id = @base_line_id
             AND item_id = @item_id
             AND warehouse_id = @warehouse_id
        `);

      if (!result.recordset.length) {
        // No matching batch found to trace back to — surface this clearly
        // rather than silently posting stock with no batch record updated.
        throw new Error(
          `No existing batch found for base_type=${bu.base_type}, base_id=${bu.base_id}, ` +
          `base_line_id=${bu.base_line_id}, item_id=${bu.item_id}, warehouse_id=${bu.warehouse_id}`
        );
      }

      return result.recordset;
    } catch (err) {
      console.error('Error incrementing batch remaining_qty:', err);
      throw err;
    }
  }

  /**
   * Mirror of incrementRemainingQty, but subtracting — used when a traced
   * batch's remaining_qty needs to be reversed (credit memo line deleted,
   * or its quantity reduced after previously incrementing the source batch).
   */
  static async decrementRemainingQtyByTrace(bu, userId, req, transaction) {
    const pool = await getConnection(req);
    try {
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('base_type', sql.NVarChar(sql.MAX), bu.base_type)
        .input('base_id', sql.Int, bu.base_id)
        .input('base_line_id', sql.Int, parseInt(bu.base_line_id))
        .input('item_id', sql.Int, bu.item_id)
        .input('warehouse_id', sql.Int, bu.warehouse_id)
        .input('qty', sql.Int, bu.qty)
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
             SET remaining_qty = ISNULL(remaining_qty, 0) - @qty,
                 qty = ISNULL(qty, 0) - @qty,
                 updated_by = @updated_by,
                 updated_at = @updated_at
           OUTPUT inserted.id, inserted.remaining_qty
           WHERE base_type = @base_type
             AND base_id = @base_id
             AND base_line_id = @base_line_id
             AND item_id = @item_id
             AND warehouse_id = @warehouse_id
        `);

      if (!result.recordset.length) {
        throw new Error(
          `No existing batch found to reverse for base_type=${bu.base_type}, base_id=${bu.base_id}, ` +
          `base_line_id=${bu.base_line_id}, item_id=${bu.item_id}, warehouse_id=${bu.warehouse_id}`
        );
      }

      return result.recordset;
    } catch (err) {
      console.error('Error decrementing batch remaining_qty by trace:', err);
      throw err;
    }
  }

  static async getLatestByItemWarehouse(item_id, warehouse_id, req, transaction) {
    try {
      const request = transaction ? new sql.Request(transaction) : (await getConnection(req)).request();
      const result = await request
        .input('item_id', sql.Int, item_id)
        .input('warehouse_id', sql.Int, warehouse_id)
        .query(`
          SELECT TOP 1 * FROM ${this.tablename}
          WHERE item_id = @item_id AND warehouse_id = @warehouse_id
          ORDER BY id DESC
        `);
      return result.recordset[0] || null;
    } catch (err) {
      console.error('Error fetching latest batch by item/warehouse:', err);
      throw new Error('Error fetching latest batch by item/warehouse');
    }
  }

  static async incrementRemainingQtyById(batchId, qty, userId, req, transaction) {
    const pool = await getConnection(req);
    try {
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, batchId)
        .input('qty', sql.Int, qty)
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
             SET remaining_qty = ISNULL(remaining_qty, 0) + @qty,
                 qty = ISNULL(qty, 0) + @qty,
                 updated_by = @updated_by,
                 updated_at = @updated_at
           OUTPUT inserted.id, inserted.remaining_qty
           WHERE id = @id
        `);
      return result.recordset[0] || null;
    } catch (err) {
      console.error('Error incrementing batch remaining_qty by id:', err);
      throw err;
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving batches:', err);
      throw new Error('Error retrieving batches');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching batch by ID:', err);
      throw new Error('Error fetching batch by ID');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('item_id', sql.Int, data.item_id)
        .input('warehouse_id', sql.Int, data.warehouse_id)
        .input('batch', sql.NVarChar(100), data.batch)
        .input('qty', sql.Int, data.qty)
        .input('attribute1', sql.NVarChar(sql.MAX), data.attribute1)
        .input('attribute2', sql.NVarChar(sql.MAX), data.attribute2)
        .input('expiration_date', sql.Date, data.expiration_date)
        .input('mfr_date', sql.Date, data.mfr_date)
        .input('admission_date', sql.Date, data.admission_date)
        .input('location', sql.NVarChar(sql.MAX), data.location)
        .input('details', sql.NVarChar(sql.MAX), data.details)
        .input('unit_cost', sql.Int, data.unit_cost)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            base_type = @base_type,
            base_id = @base_id,
            base_line_id = @base_line_id,
            batch = @batch,
            qty = @qty,
            attribute1 = @attribute1,
            attribute2 = @attribute2,
            expiration_date = @expiration_date,
            mfr_date = @mfr_date,
            admission_date = @admission_date,
            location = @location,
            details = @details,
            unit_cost = @unit_cost,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating batch:', err);
      throw new Error('Error updating batch');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting batch:', err);
      throw new Error('Error deleting batch');
    }
  }

  static async getByBaseId(base_type, base_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar, base_type)
        .input('base_id', sql.Int, base_id)
        .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type and base_id = @base_id order by base_line_id, id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching serial number by base_id:', err);
      throw new Error('Error fetching serial number by base_id');
    }
  }

  static async getItemBatchNumber(item_id, warehouse_id, req, transaction) {
    try {
      const request = transaction
        ? transaction.request()
        : (await getConnection(req)).request();

      const result = await request
        .input('item_id', sql.Int, item_id)
        .input('warehouse_id', sql.Int, warehouse_id)
        .query(`
          SELECT * FROM ${this.tablename}
          WHERE item_id = @item_id 
            AND warehouse_id = @warehouse_id 
            AND (allocated IS NULL OR allocated = 'No') 
            AND remaining_qty > 0 
          ORDER BY base_line_id, id
        `);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching item group by name:', err);
      throw new Error('Error fetching item group by name');
    }
  }

  static async decrementRemainingQty(batchId, qty, userId, req, transaction) {
    const pool = await getConnection(req);
    try {
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, batchId)
        .input('qty', sql.Int, qty)
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
             SET remaining_qty = remaining_qty - @qty,
                 updated_by = @updated_by,
                 updated_at = @updated_at
           OUTPUT inserted.id, inserted.remaining_qty
           WHERE id = @id
             AND remaining_qty >= @qty
        `);

      if (!result.recordset.length) {
        throw new Error(
          `Insufficient remaining_qty on batch id=${batchId} to deduct ${qty} (row missing or remaining_qty < qty).`
        );
      }

      return result.recordset[0];
    } catch (err) {
      console.error('Error decrementing batch remaining_qty:', err);
      throw err;
    }
  }
}

module.exports = BatchesSetup;