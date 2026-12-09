const sql = require('mssql');
const getConnection = require('../server');

function generatePartialBatchNumber(originalBatch, sourceBatchId, transferId) {
  // Option 1: Using timestamp + random number
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${originalBatch}-P${timestamp}${random}`;
  
  // Option 2: Using GUID (if you want even more uniqueness)
  // const guid = crypto.randomUUID().slice(0, 8);
  // return `${originalBatch}-P${guid}`;
  
  // Option 3: Using source batch ID + transfer ID
  // return `${originalBatch}-P${sourceBatchId}-${transferId}`;
}

class MaterialTransfer {
  static tablename = 'material_transfer';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('transfer_no', sql.Int, data.transfer_no)
        .input('status', sql.NVarChar(50), data.status)
        .input('transfer_date', sql.Date, data.transfer_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('document_date', sql.Date, data.document_date)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('ship_to_id', sql.Int, data.ship_to_id)
        .input('price_list_id', sql.Int, data.price_list_id)
        .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
        .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('title_type', sql.NVarChar, data.title_type)

        .input('tanker_fuel_transfer_id', sql.Int, data.tanker_fuel_transfer_id)
        .input('journal_id', sql.Int, data.journal_id)
        .input('journal_remarks', sql.Text, data.journal_remarks)
        .input('remarks', sql.Text, data.remarks)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('created_by', sql.Int, data.created_by)

        .query(`
        INSERT INTO ${this.tablename} (
            vendor_id, name, transfer_no, status, transfer_date, posting_date, document_date, contact_person_id, ship_to_id, price_list_id, from_warehouse_id, to_warehouse_id, sales_emp_id, journal_id, journal_remarks, remarks,  created_by, bp_project_id, tanker_fuel_transfer_id, title_type
          )   VALUES (
            @vendor_id, @name, @transfer_no, @status, @transfer_date, @posting_date, @document_date, @contact_person_id, @ship_to_id, @price_list_id, @from_warehouse_id, @to_warehouse_id, @sales_emp_id, @journal_id, @journal_remarks, @remarks, @created_by, @bp_project_id, @tanker_fuel_transfer_id, @title_type
          );SELECT SCOPE_IDENTITY() AS id;
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material transfer:', err);
      throw new Error('Error creating material transfer');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material transfers:', err);
      throw new Error('Error retrieving material transfers');
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (transfer_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (transfer_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply transfer_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND transfer_no = @transfer_no`;
        countQuery += ` AND transfer_no = @transfer_no`;
        request.input("transfer_no", sql.Int, dataFilter.search);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      // Add date range filter
      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      // Calculate the offset for pagination
      const perPage = dataFilter.perPage || 10; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;

      // Add pagination to the query
      query += ` ORDER BY transfer_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      // Print the constructed query
      console.log("Constructed Query:", query);
      console.log("Count Query:", countQuery);

      // Execute the count query to get the total number of records
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return {
        records: recordset,
        totalPages: totalPages,
        totalRecords: totalRecords,
        currentPage: currentPage,
        perPage: perPage
      };
    } catch (err) {
      console.error('Error retrieving material transfers:', err);
      throw new Error('Error retrieving material transfers');
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT TOP 1 transfer_no FROM ${this.tablename}   ORDER BY id DESC`);

      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching material transfer: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT  [id]
        ,[vendor_id]
        ,[name]
        ,[transfer_no]
        ,[status]
        ,FORMAT(transfer_date, 'yyyy-MM-dd') as [transfer_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[contact_person_id]
        ,[ship_to_id]
        ,[price_list_id]
        ,[from_warehouse_id]
        ,[to_warehouse_id]
        ,[sales_emp_id]
        ,[tanker_fuel_transfer_id]
        ,[journal_id]
        ,[journal_remarks]
        ,[remarks]
        ,[bp_project_id]
        ,title_type
        ,[is_active] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }


  static async updateJournalID(id, journal_id, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, id)
        .input('journal_id', sql.Int, journal_id)
        .query(`
        UPDATE ${this.tablename} SET
        journal_id = @journal_id
          WHERE id = @id
          `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material transfer:', err);
      throw new Error('Error updating material transfer');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('transfer_no', sql.Int, data.transfer_no)
        .input('status', sql.NVarChar(50), data.status)
        .input('transfer_date', sql.Date, data.transfer_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('document_date', sql.Date, data.document_date)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('ship_to_id', sql.Int, data.ship_to_id)
        .input('price_list_id', sql.Int, data.price_list_id)
        .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
        .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)

        .input('tanker_fuel_transfer_id', sql.Int, data.tanker_fuel_transfer_id)
        .input('journal_id', sql.Int, data.journal_id)
        .input('journal_remarks', sql.Text, data.journal_remarks)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('bp_project_id', sql.Int, data.bp_project_id)

        .query(`
        UPDATE ${this.tablename} SET
        vendor_id = @vendor_id,
        name = @name,
        transfer_no = @transfer_no,
        status = @status,
        transfer_date = @transfer_date,
        posting_date = @posting_date,
        document_date = @document_date,
        contact_person_id = @contact_person_id,
        ship_to_id = @ship_to_id,
        price_list_id = @price_list_id,
        from_warehouse_id = @from_warehouse_id,
        to_warehouse_id = @to_warehouse_id,
        sales_emp_id = @sales_emp_id,
        tanker_fuel_transfer_id = @tanker_fuel_transfer_id,
        journal_id = @journal_id,
        journal_remarks = @journal_remarks,
        remarks = @remarks,
        is_active = @is_active,
        bp_project_id = @bp_project_id,
        updated_by = @updated_by
        
      WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material transfer:', err);
      throw new Error('Error updating material transfer');
    }
  }

  static async cancelEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`
        UPDATE ${this.tablename} SET
        status = 'Cancelled',
        updated_by = @updated_by
          WHERE id = @id
          `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error cancelling material transfer:', err);
      throw new Error('Error cancelling material transfer');
    }
  }

  static async closeEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';

      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('remarks', sql.Text, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Closed',
            updated_by = @updated_by,
            remarks = @remarks
          WHERE id = @id AND status = 'Open'
        `);
    } catch (error) {
      throw new Error(`Error closing entry in ${this.tablename}: ${error.message}`);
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
      console.error('Error deleting material transfer:', err);
      throw new Error('Error deleting material transfer');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT  [id]
        ,[vendor_id]
        ,[name]
        ,[transfer_no]
        ,[status]
        ,FORMAT(transfer_date, 'yyyy-MM-dd') as [transfer_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[contact_person_id]
        ,[ship_to_id]
        ,[price_list_id]
        ,[from_warehouse_id]
        ,[to_warehouse_id]
        ,[sales_emp_id]
        ,[tanker_fuel_transfer_id]
        ,[journal_id]
        ,[journal_remarks]
        ,[remarks]
        ,[bp_project_id]
        ,title_type
        ,[is_active] FROM ${this.tablename} WHERE transfer_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      transfer_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      transfer_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      transfer_no AS last_document_no
                  FROM ${this.tablename}
                  ORDER BY id DESC
              ),
              document_format AS (
                  SELECT  
                      TOP 1 CONCAT(
                          prefix, 
                          CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                          seperator, 
                          RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                          CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                      ) AS document_no 
                  FROM document_numbering 
                  WHERE document_id = 34 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 34 
                    ) ORDER BY id DESC
              ),
              -- Main query that handles empty results
              final_result AS (
                  SELECT 
                      doc.id AS current_id,
                      doc.current_document_no,
                      doc.prev_id AS previous_id,
                      doc.previous_document_no,
                      doc.next_id,
                      doc.next_document_no,
                      first.first_id,
                      first.first_document_no,
                      last.last_id,
                      last.last_document_no,
                      df.document_no as next_new_document_no
                      
                  FROM first_invoice first
                  CROSS JOIN last_invoice last
                  CROSS JOIN document_format df
                  LEFT JOIN (
                      SELECT 
                          curr.id,
                          curr.document_no as current_document_no,
                          prev.id AS prev_id,
                          prev.document_no AS previous_document_no,
                          nxt.id AS next_id,
                          nxt.document_no AS next_document_no
                      FROM ranked_invoices curr 
                      LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
                      LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
                      WHERE curr.id = @document_id
                  ) AS doc ON 1=1
              )
              SELECT 
                  current_id,
                  current_document_no,
                  previous_id,
                  previous_document_no,
                  next_id,
                  next_document_no,
                  first_id,
                  first_document_no,
                  last_id,
                  last_document_no,
                  next_new_document_no
                  
              FROM final_result`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


/**
 * Transfer item batches from source warehouse to destination warehouse
 * Handles both partial and full batch transfers
 */
// static async transferItemBatches(itemId, quantity, fromWarehouseId, toWarehouseId, transferId, userId, transaction) {
// try {
//     // Get batches for this item from the source warehouse
//     const batchQuery = `
//       SELECT 
//         id,
//         batch,
//         qty,
//         remaining_qty,
//         unit_cost,
//         expiration_date,
//         mfr_date,
//         admission_date,
//         attribute1,
//         attribute2,
//         details,
//         location,
//         allocated,
//         allocated_qty,
//         created_by,
//         created_at
//       FROM batches_setup 
//       WHERE item_id = @itemId 
//         AND warehouse_id = @fromWarehouseId 
//         AND is_active = 1
//         AND (remaining_qty > 0 OR remaining_qty IS NULL)
//       ORDER BY expiration_date ASC, created_at ASC
//     `;

//     const request = transaction.request();
//     request.input('itemId', sql.Int, itemId);
//     request.input('fromWarehouseId', sql.Int, fromWarehouseId);
    
//     const batchResult = await request.query(batchQuery);
//     const batches = batchResult.recordset;

//     if (!batches || batches.length === 0) {
//       throw new Error(`No active batches found for item ${itemId} in warehouse ${fromWarehouseId}`);
//     }

//     let remainingQtyToTransfer = quantity;
//     const transferredBatches = [];

//     // Process each batch using FIFO
//     for (const batch of batches) {
//       if (remainingQtyToTransfer <= 0) break;

//       const availableQty = batch.remaining_qty || batch.qty || 0;
//       const qtyToTransfer = Math.min(remainingQtyToTransfer, availableQty);

//       if (qtyToTransfer > 0) {
//         const isFullTransfer = (qtyToTransfer === availableQty);
//         const newRemainingQty = availableQty - qtyToTransfer;

//         // 1. UPDATE source batch
//         const updateBatchQuery = `
//           UPDATE batches_setup 
//           SET 
//             remaining_qty = @newRemainingQty,
//             updated_by = @userId,
//             updated_at = GETDATE()
//           WHERE id = @batchId
//         `;
        
//         const updateRequest = transaction.request();
//         updateRequest.input('newRemainingQty', sql.Int, newRemainingQty);
//         updateRequest.input('userId', sql.Int, userId);
//         updateRequest.input('batchId', sql.Int, batch.id);
//         await updateRequest.query(updateBatchQuery);

//         let newBatchId = null;
//         let newBatchNumber = batch.batch;
//         let transferType = 'FULL';

//         // 2. Handle destination warehouse batch
//         if (isFullTransfer) {
//           // FULL TRANSFER: Move the entire batch to destination warehouse
//           const moveBatchQuery = `
//             UPDATE batches_setup 
//             SET 
//               warehouse_id = @toWarehouseId,
//               updated_by = @userId,
//               updated_at = GETDATE()
//             WHERE id = @batchId
//           `;
          
//           const moveRequest = transaction.request();
//           moveRequest.input('toWarehouseId', sql.Int, toWarehouseId);
//           moveRequest.input('userId', sql.Int, userId);
//           moveRequest.input('batchId', sql.Int, batch.id);
//           await moveRequest.query(moveBatchQuery);
          
//           newBatchId = batch.id;
//           transferType = 'FULL';
          
//         } else {
//           // PARTIAL TRANSFER: Create a new batch with unique batch number
//           transferType = 'PARTIAL';
          
//           // Generate unique batch number for partial transfer
//           const partialBatchNumber = generatePartialBatchNumber(
//             batch.batch, 
//             batch.id, 
//             transferId
//           );
//           newBatchNumber = partialBatchNumber;

//           const insertBatchQuery = `
//             INSERT INTO batches_setup (
//               base_type,
//               base_id,
//               base_line_id,
//               batch,
//               qty,
//               remaining_qty,
//               attribute1,
//               attribute2,
//               expiration_date,
//               mfr_date,
//               admission_date,
//               location,
//               details,
//               unit_cost,
//               is_active,
//               created_by,
//               created_at,
//               warehouse_id,
//               allocated,
//               allocated_qty,
//               item_id
//             ) VALUES (
//               'MaterialTransfer',
//               @transferId,
//               @batchId,
//               @batchNumber,
//               @qtyToTransfer,
//               @qtyToTransfer,
//               @attribute1,
//               @attribute2,
//               @expirationDate,
//               @mfrDate,
//               @admissionDate,
//               @location,
//               @details,
//               @unitCost,
//               1,
//               @userId,
//               GETDATE(),
//               @toWarehouseId,
//               @allocated,
//               @allocatedQty,
//               @itemId
//             );
//             SELECT SCOPE_IDENTITY() as newBatchId;
//           `;

//           const insertRequest = transaction.request();
//           insertRequest.input('transferId', sql.Int, transferId);
//           insertRequest.input('batchId', sql.Int, batch.id);
//           insertRequest.input('batchNumber', sql.NVarChar(100), newBatchNumber);
//           insertRequest.input('qtyToTransfer', sql.Int, qtyToTransfer);
//           insertRequest.input('attribute1', sql.NVarChar, batch.attribute1);
//           insertRequest.input('attribute2', sql.NVarChar, batch.attribute2);
//           insertRequest.input('expirationDate', sql.Date, batch.expiration_date);
//           insertRequest.input('mfrDate', sql.Date, batch.mfr_date);
//           insertRequest.input('admissionDate', sql.Date, batch.admission_date);
//           insertRequest.input('location', sql.NVarChar, batch.location);
//           insertRequest.input('details', sql.NVarChar, batch.details);
//           insertRequest.input('unitCost', sql.Int, batch.unit_cost);
//           insertRequest.input('userId', sql.Int, userId);
//           insertRequest.input('toWarehouseId', sql.Int, toWarehouseId);
//           insertRequest.input('allocated', sql.NVarChar(50), batch.allocated);
//           insertRequest.input('allocatedQty', sql.Int, batch.allocated_qty);
//           insertRequest.input('itemId', sql.Int, itemId);
          
//           const insertResult = await insertRequest.query(insertBatchQuery);
//           newBatchId = insertResult.recordset[0]['newBatchId'];
//         }

//         // 3. LOG the batch transfer
//         const logQuery = `
//           INSERT INTO batch_transfer_log (
//             source_batch_id,
//             new_batch_id,
//             from_warehouse_id,
//             to_warehouse_id,
//             transfer_id,
//             item_id,
//             quantity,
//             batch_number,
//             transfer_type,
//             created_by,
//             created_at
//           ) VALUES (
//             @sourceBatchId,
//             @newBatchId,
//             @fromWarehouseId,
//             @toWarehouseId,
//             @transferId,
//             @itemId,
//             @qtyToTransfer,
//             @batchNumber,
//             @transferType,
//             @userId,
//             GETDATE()
//           )
//         `;

//         const logRequest = transaction.request();
//         logRequest.input('sourceBatchId', sql.Int, batch.id);
//         logRequest.input('newBatchId', sql.Int, newBatchId);
//         logRequest.input('fromWarehouseId', sql.Int, fromWarehouseId);
//         logRequest.input('toWarehouseId', sql.Int, toWarehouseId);
//         logRequest.input('transferId', sql.Int, transferId);
//         logRequest.input('itemId', sql.Int, itemId);
//         logRequest.input('qtyToTransfer', sql.Int, qtyToTransfer);
//         logRequest.input('batchNumber', sql.NVarChar(100), newBatchNumber);
//         logRequest.input('transferType', sql.NVarChar(20), transferType);
//         logRequest.input('userId', sql.Int, userId);
//         await logRequest.query(logQuery);

//         transferredBatches.push({
//           sourceBatchId: batch.id,
//           newBatchId: newBatchId,
//           quantity: qtyToTransfer,
//           batchNumber: newBatchNumber,
//           transferType: transferType
//         });

//         remainingQtyToTransfer -= qtyToTransfer;
//       }
//     }

//     // Check if all quantity was transferred
//     if (remainingQtyToTransfer > 0) {
//       throw new Error(`Insufficient stock for item ${itemId}. Required: ${quantity}, Available: ${quantity - remainingQtyToTransfer}`);
//     }

//     return {
//       success: true,
//       transferredBatches: transferredBatches
//     };

//   } catch (error) {
//     throw error;
//   }
// }

static async transferItemBatches(itemId, quantity, fromWarehouseId, toWarehouseId, transferId, userId, transaction, unitCost = 0) {
  try {
    // Get batches for this item from the source warehouse
    const batchQuery = `
      SELECT 
        id,
        batch,
        qty,
        remaining_qty,
        unit_cost,
        expiration_date,
        mfr_date,
        admission_date,
        attribute1,
        attribute2,
        details,
        location,
        allocated,
        allocated_qty,
        created_by,
        created_at
      FROM batches_setup 
      WHERE item_id = @itemId 
        AND warehouse_id = @fromWarehouseId 
        AND is_active = 1
        AND (remaining_qty > 0 OR remaining_qty IS NULL)
      ORDER BY expiration_date ASC, created_at ASC
    `;

    const request = transaction.request();
    request.input('itemId', sql.Int, itemId);
    request.input('fromWarehouseId', sql.Int, fromWarehouseId);

    const batchResult = await request.query(batchQuery);
    let batches = batchResult.recordset;

    // NEW: no active batch in the source warehouse -> create one instead of failing
    if (!batches || batches.length === 0) {
      const autoBatchNumber = `AUTO-${itemId}-${fromWarehouseId}-${Date.now()}`;

      const createBatchQuery = `
        INSERT INTO batches_setup (
          base_type,
          base_id,
          base_line_id,
          batch,
          qty,
          remaining_qty,
          unit_cost,
          is_active,
          created_by,
          created_at,
          warehouse_id,
          item_id,
          allocated,
          allocated_qty
        ) VALUES (
          'MaterialTransfer',
          @transferId,
          0,
          @batchNumber,
          @qty,
          @qty,
          @unitCost,
          1,
          @userId,
          GETDATE(),
          @warehouseId,
          @itemId,
          'N',
          0
        );
        SELECT SCOPE_IDENTITY() as newBatchId;
      `;

      const createRequest = transaction.request();
      createRequest.input('transferId', sql.Int, transferId);
      createRequest.input('batchNumber', sql.NVarChar(100), autoBatchNumber);
      createRequest.input('qty', sql.Int, quantity);
      createRequest.input('unitCost', sql.Int, unitCost);
      createRequest.input('userId', sql.Int, userId);
      createRequest.input('warehouseId', sql.Int, fromWarehouseId);
      createRequest.input('itemId', sql.Int, itemId);

      const createResult = await createRequest.query(createBatchQuery);
      const newBatchId = createResult.recordset[0]['newBatchId'];

      // Re-fetch so it has the exact same shape the FIFO loop below expects
      const refetchRequest = transaction.request();
      refetchRequest.input('batchId', sql.Int, newBatchId);
      const refetchResult = await refetchRequest.query(`
        SELECT 
          id,
          batch,
          qty,
          remaining_qty,
          unit_cost,
          expiration_date,
          mfr_date,
          admission_date,
          attribute1,
          attribute2,
          details,
          location,
          allocated,
          allocated_qty,
          created_by,
          created_at
        FROM batches_setup 
        WHERE id = @batchId
      `);

      batches = refetchResult.recordset;
    }

    let remainingQtyToTransfer = quantity;
    const transferredBatches = [];

    // Process each batch using FIFO
    for (const batch of batches) {
      if (remainingQtyToTransfer <= 0) break;

      const availableQty = batch.remaining_qty || batch.qty || 0;
      const qtyToTransfer = Math.min(remainingQtyToTransfer, availableQty);

      if (qtyToTransfer > 0) {
        const isFullTransfer = (qtyToTransfer === availableQty);

        let newBatchId = null;
        let newBatchNumber = batch.batch;
        let transferType = 'FULL';

        // 2. Handle destination warehouse batch
        if (isFullTransfer) {
          // FULL TRANSFER: the source batch stays in the from-warehouse, just
          // fully depleted — decrement remaining_qty (to 0) instead of moving
          // the row, so it doesn't disappear from the from-warehouse's batches.
          const newRemainingQtyFull = availableQty - qtyToTransfer;

          const depleteBatchQuery = `
            UPDATE batches_setup 
            SET 
              remaining_qty = @newRemainingQtyFull,
              updated_by = @userId,
              updated_at = GETDATE()
            WHERE id = @batchId
          `;

          const depleteRequest = transaction.request();
          depleteRequest.input('newRemainingQtyFull', sql.Int, newRemainingQtyFull);
          depleteRequest.input('userId', sql.Int, userId);
          depleteRequest.input('batchId', sql.Int, batch.id);
          await depleteRequest.query(depleteBatchQuery);

          // Create the matching batch in the destination warehouse, keeping
          // the original batch number since the whole batch moved intact.
          const insertFullBatchQuery = `
            INSERT INTO batches_setup (
              base_type, base_id, base_line_id, batch, qty, remaining_qty,
              attribute1, attribute2, expiration_date, mfr_date, admission_date,
              location, details, unit_cost, is_active, created_by, created_at,
              warehouse_id, allocated, allocated_qty, item_id
            ) VALUES (
              'MaterialTransfer', @transferId, @batchId, @batchNumber,
              @qtyToTransfer, @qtyToTransfer, @attribute1, @attribute2,
              @expirationDate, @mfrDate, @admissionDate, @location, @details,
              @unitCost, 1, @userId, GETDATE(), @toWarehouseId, @allocated,
              @allocatedQty, @itemId
            );
            SELECT SCOPE_IDENTITY() as newBatchId;
          `;

          const insertFullRequest = transaction.request();
          insertFullRequest.input('transferId', sql.Int, transferId);
          insertFullRequest.input('batchId', sql.Int, batch.id);
          insertFullRequest.input('batchNumber', sql.NVarChar(100), batch.batch);
          insertFullRequest.input('qtyToTransfer', sql.Int, qtyToTransfer);
          insertFullRequest.input('attribute1', sql.NVarChar, batch.attribute1);
          insertFullRequest.input('attribute2', sql.NVarChar, batch.attribute2);
          insertFullRequest.input('expirationDate', sql.Date, batch.expiration_date);
          insertFullRequest.input('mfrDate', sql.Date, batch.mfr_date);
          insertFullRequest.input('admissionDate', sql.Date, batch.admission_date);
          insertFullRequest.input('location', sql.NVarChar, batch.location);
          insertFullRequest.input('details', sql.NVarChar, batch.details);
          insertFullRequest.input('unitCost', sql.Int, batch.unit_cost);
          insertFullRequest.input('userId', sql.Int, userId);
          insertFullRequest.input('toWarehouseId', sql.Int, toWarehouseId);
          insertFullRequest.input('allocated', sql.NVarChar(50), batch.allocated);
          insertFullRequest.input('allocatedQty', sql.Int, batch.allocated_qty);
          insertFullRequest.input('itemId', sql.Int, itemId);

          const insertFullResult = await insertFullRequest.query(insertFullBatchQuery);
          newBatchId = insertFullResult.recordset[0]['newBatchId'];
          transferType = 'FULL';

        } else {
          // PARTIAL TRANSFER: shrink what's left in the source batch...
          const newRemainingQty = availableQty - qtyToTransfer;

          const updateBatchQuery = `
            UPDATE batches_setup 
            SET 
              remaining_qty = @newRemainingQty,
              updated_by = @userId,
              updated_at = GETDATE()
            WHERE id = @batchId
          `;

          const updateRequest = transaction.request();
          updateRequest.input('newRemainingQty', sql.Int, newRemainingQty);
          updateRequest.input('userId', sql.Int, userId);
          updateRequest.input('batchId', sql.Int, batch.id);
          await updateRequest.query(updateBatchQuery);

          // ...then create a new batch with unique batch number holding the transferred portion
          transferType = 'PARTIAL';

          // Generate unique batch number for partial transfer
          const partialBatchNumber = generatePartialBatchNumber(
            batch.batch,
            batch.id,
            transferId
          );
          newBatchNumber = partialBatchNumber;

          const insertBatchQuery = `
            INSERT INTO batches_setup (
              base_type,
              base_id,
              base_line_id,
              batch,
              qty,
              remaining_qty,
              attribute1,
              attribute2,
              expiration_date,
              mfr_date,
              admission_date,
              location,
              details,
              unit_cost,
              is_active,
              created_by,
              created_at,
              warehouse_id,
              allocated,
              allocated_qty,
              item_id
            ) VALUES (
              'MaterialTransfer',
              @transferId,
              @batchId,
              @batchNumber,
              @qtyToTransfer,
              @qtyToTransfer,
              @attribute1,
              @attribute2,
              @expirationDate,
              @mfrDate,
              @admissionDate,
              @location,
              @details,
              @unitCost,
              1,
              @userId,
              GETDATE(),
              @toWarehouseId,
              @allocated,
              @allocatedQty,
              @itemId
            );
            SELECT SCOPE_IDENTITY() as newBatchId;
          `;

          const insertRequest = transaction.request();
          insertRequest.input('transferId', sql.Int, transferId);
          insertRequest.input('batchId', sql.Int, batch.id);
          insertRequest.input('batchNumber', sql.NVarChar(100), newBatchNumber);
          insertRequest.input('qtyToTransfer', sql.Int, qtyToTransfer);
          insertRequest.input('attribute1', sql.NVarChar, batch.attribute1);
          insertRequest.input('attribute2', sql.NVarChar, batch.attribute2);
          insertRequest.input('expirationDate', sql.Date, batch.expiration_date);
          insertRequest.input('mfrDate', sql.Date, batch.mfr_date);
          insertRequest.input('admissionDate', sql.Date, batch.admission_date);
          insertRequest.input('location', sql.NVarChar, batch.location);
          insertRequest.input('details', sql.NVarChar, batch.details);
          insertRequest.input('unitCost', sql.Int, batch.unit_cost);
          insertRequest.input('userId', sql.Int, userId);
          insertRequest.input('toWarehouseId', sql.Int, toWarehouseId);
          insertRequest.input('allocated', sql.NVarChar(50), batch.allocated);
          insertRequest.input('allocatedQty', sql.Int, batch.allocated_qty);
          insertRequest.input('itemId', sql.Int, itemId);

          const insertResult = await insertRequest.query(insertBatchQuery);
          newBatchId = insertResult.recordset[0]['newBatchId'];
        }

        // 3. LOG the batch transfer
        const logQuery = `
          INSERT INTO batch_transfer_log (
            source_batch_id,
            new_batch_id,
            from_warehouse_id,
            to_warehouse_id,
            transfer_id,
            item_id,
            quantity,
            batch_number,
            transfer_type,
            created_by,
            created_at
          ) VALUES (
            @sourceBatchId,
            @newBatchId,
            @fromWarehouseId,
            @toWarehouseId,
            @transferId,
            @itemId,
            @qtyToTransfer,
            @batchNumber,
            @transferType,
            @userId,
            GETDATE()
          )
        `;

        const logRequest = transaction.request();
        logRequest.input('sourceBatchId', sql.Int, batch.id);
        logRequest.input('newBatchId', sql.Int, newBatchId);
        logRequest.input('fromWarehouseId', sql.Int, fromWarehouseId);
        logRequest.input('toWarehouseId', sql.Int, toWarehouseId);
        logRequest.input('transferId', sql.Int, transferId);
        logRequest.input('itemId', sql.Int, itemId);
        logRequest.input('qtyToTransfer', sql.Int, qtyToTransfer);
        logRequest.input('batchNumber', sql.NVarChar(100), newBatchNumber);
        logRequest.input('transferType', sql.NVarChar(20), transferType);
        logRequest.input('userId', sql.Int, userId);
        await logRequest.query(logQuery);

        transferredBatches.push({
          sourceBatchId: batch.id,
          newBatchId: newBatchId,
          quantity: qtyToTransfer,
          batchNumber: newBatchNumber,
          transferType: transferType
        });

        remainingQtyToTransfer -= qtyToTransfer;
      }
    }

    // Check if all quantity was transferred
    if (remainingQtyToTransfer > 0) {
      throw new Error(`Insufficient stock for item ${itemId}. Required: ${quantity}, Available: ${quantity - remainingQtyToTransfer}`);
    }

    return {
      success: true,
      transferredBatches: transferredBatches
    };

  } catch (error) {
    throw error;
  }
}
}

module.exports = MaterialTransfer;
