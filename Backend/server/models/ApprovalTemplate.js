const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path as needed

class ApprovalTemplate {
  static tablename = 'approval_template';

  // Get all approval templates
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all approval templates: ${error.message}`);
    }
  }

  // Get an approval template by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching approval template by ID: ${error.message}`);
    }
  }

  // Create a new approval template
  static async create(templateData, createdBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('name', sql.NVarChar, templateData.name)
        .input('description', sql.NVarChar, templateData.description)
        //.input('is_active', sql.TinyInt, templateData.is_active)
        .input('created_by', sql.Int, createdBy)
        .query(`
          INSERT INTO ${this.tablename} (name, description, created_by, created_at)
          VALUES (@name, @description, @created_by, CURRENT_TIMESTAMP);
            SELECT SCOPE_IDENTITY() AS id
        `);
      return result.recordset[0].id; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error creating approval template: ${error.message}`);
    }
  }

  // Update an existing approval template
  static async update(templateData, updatedBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, templateData.id)
        .input('name', sql.NVarChar, templateData.name)
        .input('description', sql.NVarChar, templateData.description)
        .input('is_active', sql.TinyInt, templateData.is_active)
        .input('updated_by', sql.Int, updatedBy)
        .query(`
          UPDATE ${this.tablename}
          SET name = @name,
              description = @description,
              is_active = @is_active,
              updated_by = @updated_by,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = @id;
        `);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error updating approval template: ${error.message}`);
    }
  }

  // Delete an approval template
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0]; // Return the number of rows affected
    } catch (error) {
      throw new Error(`Error deleting approval template: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);

      let query = `SELECT * FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (created_at >= @startDate AND created_at <= @endDate)`;
      let request = pool.request();

      // Apply stage_name filter if provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND name = @stage_name`;
        countQuery += ` AND name = @stage_name`;
        request.input("stage_name", sql.NVarChar, dataFilter.search); // Assuming stage_name is of type NVARCHAR
      }

      const eDate = dataFilter.endDate + "T23:59:59.999Z";
      const startDate = new Date(dataFilter.startDate);
      const endDate = new Date(eDate);
      // Add date range filter
      request
        .input("startDate", sql.DateTime, startDate)
        .input("endDate", sql.DateTime, endDate);

      // Calculate pagination
      const perPage = dataFilter.perPage || 10; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;

      // Add pagination to the query
      query += ` ORDER BY created_at OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      // Print the constructed query for debugging
      // console.log("Constructed Query:", query);
      //console.log("Count Query:", countQuery);

      // Execute the count query to get the total number of records
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Reset the request for the main query
      request = pool.request(); // Create a new request object to execute the main query
      // Apply the same filters and parameters to the main query
      request
        .input("startDate", sql.DateTime, startDate)
        .input("endDate", sql.DateTime, endDate);
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        request.input("stage_name", sql.NVarChar, dataFilter.search);
      }
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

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
      console.error('Error retrieving approval stages:', err);
      throw new Error('Error retrieving approval stages');
    }
  }

  static async getApprovalDetails(userId, documentApproval, req) {
    let pool;
  
    try {
      pool = await getConnection(req);
  
      const query = `
        SELECT   
          at.name, 
          atd.template_id,
          atd.document_approval, 
          atd.document_type, 
          ato.user_id, 
          ats.stage_id, 
          STRING_AGG(asa.authorizer_id, ',') AS authorizer_ids
        FROM dbo.approval_template at
        LEFT JOIN dbo.approval_template_document atd ON at.id = atd.template_id
        LEFT JOIN dbo.approval_template_originator ato ON at.id = ato.template_id
        LEFT JOIN dbo.approval_template_stage ats ON at.id = ats.template_id
        LEFT JOIN dbo.approval_stage_authorizer asa ON ats.stage_id = asa.stage_id
        WHERE 
          ato.user_id = @user_id 
          AND atd.document_approval = @document_approval
           AND is_active = 1
        GROUP BY 
          at.name, 
          atd.template_id,
          atd.document_approval, 
          atd.document_type, 
          ato.user_id, 
          ats.stage_id;`;
  
      // 🚀 Console the query and parameters
      console.log("Executing SQL: getApprovalDetails");
      console.log("Query:", query);
      console.log("Input @user_id:", userId);
      console.log("Input @document_approval:", documentApproval);
  
      const result = await pool.request()
        .input('user_id', sql.Int, userId)
        .input('document_approval', sql.Int, documentApproval)
        .query(query);
  
      return result.recordset[0];
    } catch (err) {
      console.error('Error retrieving approval stages:', err);
      throw new Error('Error retrieving approval stages');
    }
  }
  

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (name = @name)`;
      if (data.id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, data.id || null)

        .input('name', sql.VarChar(sql.MAX), data.name)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
    }
  }


//   static async getNextApprovalStage(template_id, current_stage_id, req) {
//     let pool;

//     try {
//       const pool = await getConnection(req);

//       const result = await pool.request()
//         .input('user_id', sql.Int, userId)
//         .input('document_approval', sql.Int, documentApproval)
//        // .execute('GetApprovalDetails');
//        .query(`
//   SELECT   
//     at.name, 
// 	atd.template_id,
//     atd.document_approval, 
//     atd.document_type, 
//     ato.user_id, 
//     ats.stage_id, 
//     STRING_AGG(asa.authorizer_id, ',') AS authorizer_ids
// FROM dbo.approval_template at
// LEFT JOIN dbo.approval_template_document atd ON at.id = atd.template_id
// LEFT JOIN dbo.approval_template_originator ato ON at.id = ato.template_id
// LEFT JOIN dbo.approval_template_stage ats ON at.id = ats.template_id
// LEFT JOIN dbo.approval_stage_authorizer asa ON ats.stage_id = asa.stage_id
// WHERE 
//     ato.user_id = @user_id 
//     AND atd.document_approval = @document_approval
// GROUP BY 
//     at.name, 
//     atd.template_id,
//     atd.document_approval, 
//     atd.document_type, 
//     ato.user_id, 
//     ats.stage_id;`)

//       return result.recordset[0]; // Assuming the stored procedure returns a single row
//     } catch (err) {
//       console.error('Error retrieving approval stages:', err);
//       throw new Error('Error retrieving approval stages');
//     }
//   }
}

module.exports = ApprovalTemplate;
