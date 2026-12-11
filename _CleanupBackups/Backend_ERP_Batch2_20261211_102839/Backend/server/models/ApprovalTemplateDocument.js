const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path as needed

class ApprovalTemplateDocument {
  static tablename = 'approval_template_document';

  // Get all approval template documents
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all approval template documents: ${error.message}`);
    }
  }

  // Get an approval template document by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching approval template document by ID: ${error.message}`);
    }
  }

  static async getByTemplateId(templateId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('templateId', sql.Int, templateId)
        //.query(`SELECT * FROM ${this.tablename}  WHERE template_id = @templateId`);
        .query(`SELECT 
     
            document_type,
            STRING_AGG(document_approval, ', ') AS document_approval
            FROM ${this.tablename}
            WHERE template_id = @templateId
            GROUP BY document_type
            ORDER BY document_type;`);
      //AS A LEFT JOIN users AS B ON A.authorizer_id=B.id
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching document by templateId ID: ${error.message}`);
    }
  }
  // Create a new approval template document
  static async create(documentData, createdBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('template_id', sql.Int, documentData.template_id)
        .input('document_type', sql.NVarChar, documentData.document_type)
        .input('document_approval', sql.NVarChar, documentData.document_approval)
        .input('created_by', sql.Int, createdBy)
        .query(`
          INSERT INTO ${this.tablename} (template_id, document_type, document_approval, created_by, created_at)
          VALUES (@template_id, @document_type, @document_approval, @created_by, CURRENT_TIMESTAMP);
        `);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error creating approval template document: ${error.message}`);
    }
  }

  // Update an existing approval template document
  static async update(documentData, updatedBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, documentData.id)
        .input('template_id', sql.Int, documentData.template_id)
        .input('document_type', sql.NVarChar, documentData.document_type)
        .input('document_approval', sql.NVarChar, documentData.document_approval)
        .input('updated_by', sql.Int, updatedBy)
        .query(`
          UPDATE ${this.tablename}
          SET template_id = @template_id,
              document_type = @document_type,
              document_approval = @document_approval,
              updated_by = @updated_by,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = @id;
        `);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error updating approval template document: ${error.message}`);
    }
  }

  // Delete an approval template document
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error deleting approval template document: ${error.message}`);
    }
  }

  // Insert or update multiple records
  // static async insertOrUpdateMultiple(templateId, document_type, document_approval, userId, req) {
  //   const pool = await getConnection(req);
  //   const transaction = new sql.Transaction(pool);

  //   try {
  //     await transaction.begin();

  //     for (const [index, record] of document_approval.entries()) {
  //       const request = new sql.Request(transaction);

  //       // Use unique parameter names for each record
  //       request
  //         .input(`id_${index}`, sql.Int, record.id || null)
  //         .input(`template_id_${index}`, sql.Int, templateId)
  //         .input(`document_type_${index}`, sql.Int, document_type)
  //         .input(`document_approval_${index}`, sql.Int, record)
  //         .input(`created_by_${index}`, sql.Int, userId)
  //         .input(`updated_by_${index}`, sql.Int, userId);

  //       await request.query(`
  //         IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id_${index})
  //         BEGIN
  //           UPDATE ${this.tablename}
  //           SET template_id = @template_id_${index},
  //               document_type = @document_type_${index},
  //               document_approval = @document_approval_${index},
  //               updated_by = @updated_by_${index},
  //               updated_at = CURRENT_TIMESTAMP
  //           WHERE id = @id_${index};
  //         END
  //         ELSE
  //         BEGIN
  //           INSERT INTO ${this.tablename} (template_id, document_type, document_approval, created_by, created_at)
  //           VALUES (@template_id_${index}, @document_type_${index}, @document_approval_${index}, @created_by_${index}, CURRENT_TIMESTAMP);
  //         END
  //       `);
  //     }

  //     await transaction.commit();
  //     return { message: 'Records inserted or updated successfully.' };
  //   } catch (error) {
  //     try {
  //       // Rollback the transaction if an error occurs
  //       await transaction.rollback();
  //     } catch (rollbackError) {
  //       console.error('Error rolling back transaction:', rollbackError);
  //     }
  //     throw new Error(`Error inserting or updating multiple approval template documents: ${error.message}`);
  //   }
  // }

  static async insertOrUpdateMultiple(templateId, document_type, document_approval, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await transaction.begin();

        // Query to find existing records for the given templateId and document_type
        const existingRecordsQuery = `
            SELECT id, document_approval FROM ${this.tablename}
            WHERE template_id = @templateId
             
        `;
        
        const existingRecordsRequest = new sql.Request(transaction);
        existingRecordsRequest.input('templateId', sql.Int, templateId);
       // existingRecordsRequest.input('documentType', sql.Int, document_type);
        
        const existingRecordsResult = await existingRecordsRequest.query(existingRecordsQuery);
        const existingRecords = existingRecordsResult.recordset;

        const existingApprovalIds = new Set(existingRecords.map(record => record.document_approval));
        const existingRecordIds = new Set(existingRecords.map(record => record.id));

        // Separate records into those to be inserted, updated, or deleted
        const recordsToInsert = [];
        const recordsToUpdate = [];
        const recordsToDelete = [...existingRecords];

        document_approval.forEach(approvalId => {
            if (existingApprovalIds.has(approvalId)) {
                // Mark for update
                recordsToUpdate.push(approvalId);
                // Remove from delete list
                recordsToDelete.splice(recordsToDelete.findIndex(record => record.document_approval === approvalId), 1);
            } else {
                // Mark for insert
                recordsToInsert.push(approvalId);
            }
        });

        // Update existing records
        for (const [index, approvalId] of recordsToUpdate.entries()) {
            const request = new sql.Request(transaction);
            request
                .input(`template_id_${index}`, sql.Int, templateId)
                .input(`document_type_${index}`, sql.Int, document_type)
                .input(`document_approval_${index}`, sql.Int, approvalId)
                .input(`updated_by_${index}`, sql.Int, userId);
            
            await request.query(`
                UPDATE ${this.tablename}
                SET template_id = @template_id_${index},
                    document_type = @document_type_${index},
                    updated_by = @updated_by_${index},
                    updated_at = CURRENT_TIMESTAMP
                WHERE document_approval = @document_approval_${index};
            `);
        }

        // Insert new records
        for (const [index, approvalId] of recordsToInsert.entries()) {
            const request = new sql.Request(transaction);
            request
                .input(`template_id_${index}`, sql.Int, templateId)
                .input(`document_type_${index}`, sql.Int, document_type)
                .input(`document_approval_${index}`, sql.Int, approvalId)
                .input(`created_by_${index}`, sql.Int, userId);
            
            await request.query(`
                INSERT INTO ${this.tablename} (template_id, document_type, document_approval, created_by, created_at)
                VALUES (@template_id_${index}, @document_type_${index}, @document_approval_${index}, @created_by_${index}, CURRENT_TIMESTAMP);
            `);
        }

        // Delete old records
        for (const [index, record] of recordsToDelete.entries()) {
            const request = new sql.Request(transaction);
            request.input(`id_${index}`, sql.Int, record.id);
            
            await request.query(`
                DELETE FROM ${this.tablename}
                WHERE id = @id_${index};
            `);
        }

        await transaction.commit();
        return { message: 'Records inserted, updated, or deleted successfully.' };
    } catch (error) {
        try {
            // Rollback the transaction if an error occurs
            await transaction.rollback();
        } catch (rollbackError) {
            console.error('Error rolling back transaction:', rollbackError);
        }
        throw new Error(`Error inserting, updating, or deleting records: ${error.message}`);
    }
}


}

module.exports = ApprovalTemplateDocument;
