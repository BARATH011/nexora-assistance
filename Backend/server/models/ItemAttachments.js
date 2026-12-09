// models/File.js
const getConnection = require('../server');
const  sql = require('mssql');
class ItemAttachments {
  static async insert(fileData, req) {
      try {
          const pool = await getConnection(req);
          const result = await pool.request()
              .input('item_id', sql.Int, fileData.item_id)
              .input('filename', sql.VarChar, fileData.filename)
              .input('filepath', sql.VarChar, fileData.filepath)
              .input('filetype', sql.VarChar, fileData.filetype)
              .input('size', sql.Int, fileData.size)
              .input('user_id', sql.Int, fileData.user_id)
              .query('INSERT INTO item_attachments (item_id, filename, filepath, filetype, size, created_by) VALUES (@item_id, @filename, @filepath, @filetype, @size, @user_id)');
          return result;
      } catch (err) {
          throw new Error(`Error inserting file data into database: ${err.message}`);
      }
  }

  static async insertData(fileData, types, req) {
    try {
        const pool = await getConnection(req);
        const request = await pool.request();
        request.input('item_id', sql.Int, fileData.item_id);
        request.input('filename', sql.VarChar, fileData.filename);
        request.input('filepath', sql.VarChar, fileData.filepath);
        request.input('filetype', sql.VarChar, fileData.filetype);
        request.input('size', sql.Int, fileData.size);
        request.input('user_id', sql.Int, fileData.user_id);
         let result = "";
        if(types == "items")
        {
            result = request.query('INSERT INTO item_attachments (item_id, filename, filepath, filetype, size, created_by) VALUES (@item_id, @filename, @filepath, @filetype, @size, @user_id)');
        
        }
        else if(types == "businesspartner"){
            result = request.query('INSERT INTO businesspartners_attachments (bp_id, filename, filepath, filetype, size, created_by) VALUES (@item_id, @filename, @filepath, @filetype, @size, @user_id)');
        
        }
        else if(types == "employee"){
            result = request.query('INSERT INTO employee_attachments (emp_id, filename, filepath, filetype, size, created_by) VALUES (@item_id, @filename, @filepath, @filetype, @size, @user_id)');
        
        }
        else if(types == "order_items"){
            result = request.query('INSERT INTO sales_orders_attachments (emp_id, filename, filepath, filetype, size, created_by) VALUES (@item_id, @filename, @filepath, @filetype, @size, @user_id)');
        
        }
       return result;
    } catch (err) {
        throw new Error(`Error inserting file data into database: ${err.message}`);
    }
}
}

module.exports = ItemAttachments;