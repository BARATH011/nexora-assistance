const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseEnquirySupplier {
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('enquiry_id', sql.Int, data.enquiry_id)
        .input('supplier_id', sql.Int, data.supplier_id)
        .query(`INSERT INTO purchase_enquiry_suppliers (enquiry_id, supplier_id)
              VALUES (@enquiry_id, @supplier_id);  SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase enquiry suppliers: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM purchase_enquiry_suppliers');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }


  static async getByParentId(enquiry_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('enquiry_id', sql.Int, enquiry_id)
        .query(`SELECT A.*, B.code, B.name FROM purchase_enquiry_suppliers as A, businesspartners as B where A.supplier_id=B.id and A.enquiry_id=@enquiry_id ORDER BY A.supplier_id`);
      console.log(enquiry_id)
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT enquiry_no FROM purchase_enquiry_suppliers   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry suppliers: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM purchase_enquiry_suppliers WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry suppliers: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('enquiry_id', sql.Int, data.enquiry_id)
        .input('supplier_id', sql.Int, data.supplier_id)
        .query(`UPDATE purchase_enquiry_suppliers 
              SET enquiry_id = @enquiry_id, supplier_id = @supplier_id
              WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase enquiry suppliers: ${error.message}`);
    }
  }

  // static async insertMultiple(enquiry_id, enquiryItems, userId, req, transaction) {
  //   try {
  //     const pool = await getConnection(req);
  //     for (const data of enquiryItems) {
  //       // Check if contact person exists
  //       let checkResult = await pool.request()
  //         .input('id', sql.Int, data.id)
  //         .query(`
  //                   SELECT id FROM purchase_enquiry_suppliers WHERE id = @id
  //               `);
  //       if (data.supplier_id != "" && data.supplier_id != null) {
  //         let request = transaction ? new sql.Request(transaction) : pool.request();
  //         // let  request = await pool.request();
  //         request.input('id', sql.Int, data.id)
  //           .input('enquiry_id', sql.Int, enquiry_id)
  //           .input('supplier_id', sql.Int, data.supplier_id)
  //         if (checkResult.recordset.length > 0 && data.supplier_id != "") {
  //           // If contact person exists, update the record

  //           await request.query(`
  //                       UPDATE purchase_enquiry_suppliers 
  //                       SET enquiry_id = @enquiry_id, supplier_id = @supplier_id
  //                       WHERE id = @id
  //                           `);
  //         } else {
  //           // If contact person does not exist, insert a new record


  //           await request.query(`
  //                           INSERT INTO purchase_enquiry_suppliers (enquiry_id, supplier_id)
  //                           VALUES (@enquiry_id, @supplier_id)
  //                           `);
  //         }
  //       }
  //     }
  //     return true;
  //   } catch (err) {
  //     console.error('Error creating contact person:', err);
  //     throw new Error('Error creating contact person');
  //   }
  // }

  static async insertMultiple(enquiry_id, enquiryItems, userId, req, transaction) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        
        // Begin transaction if not already in one
       // if (!transaction) await request.query('BEGIN TRANSACTION');
        
        // Filter valid items
        const validItems = enquiryItems.filter(item => 
            item.supplier_id != null && item.supplier_id != ""
        );

        // Build parameterized query
        let query = '';
        const params = {};
        
        validItems.forEach((item, index) => {
            if (item.id) {
                // Update existing record
                query += `
                    UPDATE purchase_enquiry_suppliers 
                    SET enquiry_id = @enquiry_id${index}, supplier_id = @supplier_id${index}
                    WHERE id = @id${index};
                `;
                params[`id${index}`] = item.id;
            } else {
                // Insert new record
                query += `
                    INSERT INTO purchase_enquiry_suppliers (enquiry_id, supplier_id)
                    VALUES (@enquiry_id${index}, @supplier_id${index});
                `;
            }
            params[`enquiry_id${index}`] = enquiry_id;
            params[`supplier_id${index}`] = item.supplier_id;
        });

        // Add all parameters to request
        Object.keys(params).forEach(key => {
            request.input(key, params[key]);
        });

        // Execute the batch
        await request.query(query);
        
       // if (!transaction) await request.query('COMMIT TRANSACTION');
        return true;
    } catch (err) {
       // if (!transaction) await request.query('ROLLBACK TRANSACTION');
        console.error('Error in bulk supplier operation:', err);
        throw new Error('Error processing suppliers');
    }
}

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM purchase_enquiry_suppliers WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase enquiry suppliers: ${error.message}`);
    }
  }

//   static async delete(id, req, transaction = null) {
//     try {
//         const pool = await getConnection(req);
//         const request = transaction ? transaction.request() : pool.request();
        
//         await request
//             .input('id', sql.Int, id)
//             .query(`UPDATE purchase_enquiry_suppliers 
//                     SET is_deleted = 1 
//                     WHERE id = @id`);
//     } catch (error) {
//         throw new Error(`Error soft-deleting purchase enquiry supplier: ${error.message}`);
//     }
// }
}

module.exports = PurchaseEnquirySupplier;
