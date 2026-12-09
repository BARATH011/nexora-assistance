// models/File.js
const getConnection = require('../server');
const  sql = require('mssql');
class Files {
    // static async getByParentId(parent_type, parent_id, req) {
    //     try {
    //       const pool = await getConnection(req);
    //       const result = await pool.request()
    //       .input('parent_type', sql.NVarChar, parent_type)
    //       .input('parent_id', sql.Int, parent_id)
    //       .query(`SELECT *,  FROM files where parent_type=@parent_type and parent_id =@parent_id`);
    //       return result.recordset;
    //     } catch (error) {
    //       throw new Error(`Error fetching purchase orders: ${error.message}`);
    //     }
    //   }
  static async getByParentId(parent_type, parent_id, req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('parent_type', sql.NVarChar, parent_type)
      .input('parent_id', sql.Int, parent_id)
      .query(`
        SELECT 
          id,
          parent_type,
          parent_id,
          filename,
          filepath,
          filetype,
          ROUND(CAST(size AS FLOAT) / 1024 / 1024, 2) AS size,
          created_by,
          created_at,
          updated_by,
          updated_at
        FROM files 
        WHERE parent_type = @parent_type AND parent_id = @parent_id
      `);
    return result.recordset;
  } catch (error) {
    throw new Error(`Error fetching files: ${error.message}`);
  }
}


  static async insert(fileData, parent_type, parent_id, req) {
      try {
          const pool = await getConnection(req);
          const result = await pool.request()
                .input('parent_type', sql.NVarChar, parent_type)
                .input('parent_id', sql.Int, parent_id || null)
              .input('filename', sql.VarChar, fileData.filename)
              .input('filepath', sql.VarChar, fileData.filepath)
              .input('filetype', sql.VarChar, fileData.filetype)
              .input('size', sql.Int, fileData.size)
              .input('user_id', sql.Int, fileData.user_id)
              .query('INSERT INTO files (parent_type, parent_id, filename, filepath, filetype, size, created_by) VALUES (@parent_type, @parent_id, @filename, @filepath, @filetype, @size, @user_id)');
          return result.recordset;
      } catch (err) {
          throw new Error(`Error inserting file data into database: ${err.message}`);
      }
  }
  
  static async updateParentId(parent_type, parent_id, file_ids, req, transaction) {
    try {
      const fileIdsString = file_ids.join(',');
      const pool = await getConnection(req);
      let request = (transaction ? new sql.Request(transaction) : pool.request())
     // const result = await pool.request()
     const result = await request
        .input('parent_type', sql.NVarChar, parent_type)
        .input('parent_id', sql.Int, parent_id)
        .input('file_ids', sql.NVarChar, fileIdsString) // Use a string of IDs
        .query(`
          UPDATE files
          SET parent_id = @parent_id
          WHERE parent_type = @parent_type
            AND parent_id = 0
            AND id IN (SELECT value FROM STRING_SPLIT(@file_ids, ','))
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase orders: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM files WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting files: ${error.message}`);
    }
  }
}

module.exports = Files;