const sql = require('mssql');
const getConnection = require('../server');

class DocumentNumbering {
  static tableName = 'document_numbering';

  static async create(data, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      //const result = await pool.request()
      const request = transaction ? new sql.Request(transaction) : pool.request();
      request.input('document_id', sql.NVarChar, data.document_id)
        .input('default_series', sql.NVarChar, data.default_series)
        .input('partner_type', sql.NVarChar, data.partner_type)
        .input('prefix', sql.NVarChar, data.prefix)
        .input('is_year', sql.Bit, data.is_year)
        .input('year', sql.Int, data.year)
        .input('no_of_character', sql.NVarChar, data.no_of_character)
        .input('first_no', sql.Int, data.first_no)
        .input('next_no', sql.Int, data.first_no)
        .input('last_no', sql.Int, data.last_no)
        .input('suffix', sql.NVarChar, data.suffix)
        .input('seperator', sql.NVarChar, data.seperator)
        .input('sample_format', sql.Text, data.sample_format)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active || 1)
        .input('created_by', sql.Int, userId)
      // .input('created_at', sql.DateTime, new Date())
      // .input('updated_by', sql.Int, data.updated_by)
      // .input('updated_at', sql.DateTime, data.updated_at)
      const result = await request.query(`
          INSERT INTO ${this.tableName} (
           
            document_id,default_series,partner_type,prefix,is_year,year,no_of_character,first_no,next_no,last_no,suffix, seperator, sample_format,remarks, is_active, created_by
          ) OUTPUT inserted.id VALUES (
            @document_id,@default_series,@partner_type,@prefix,@is_year,@year,@no_of_character,@first_no,@next_no,@last_no,@suffix, @seperator, @sample_format,@remarks, @is_active, @created_by
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating document numbering:', err);
      throw new Error('Error creating document numbering');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT A.[id]
      ,A.[document_id]
       
      ,A.[default_series]
      ,CASE 
            WHEN A.document_id = 14 THEN (SELECT name FROM item_groups AS C WHERE C.id = A.partner_type )
            WHEN A.document_id = 46 THEN (SELECT branch_name FROM branch AS C WHERE C.id = A.partner_type )
            ELSE A.[partner_type] 
        END AS partner_type
      ,A.[prefix]
      ,A.[is_year]
      ,A.[year]
      ,A.[no_of_character]
      ,A.[first_no]
      ,A.[next_no]
      ,A.[last_no]
      ,A.[suffix]
      ,A.[sample_format]
      ,A.[remarks], ISNULL(B.current_name, B.name) as document_name FROM ${this.tableName} as A  
      LEFT JOIN menu_settings AS B ON A.document_id=B.id 
      
      WHERE A.is_active=1`);


      return result.recordset;
    } catch (err) {
      console.error('Error retrieving document numbering:', err);
      throw new Error('Error retrieving document numbering');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error retrieving document numbering by ID:', err);
      throw new Error('Error retrieving document numbering by ID');
    }
  }

  static async getByDocumentId(document_id, req) {
    try {
      let query;
      if (document_id == 14) {
        query = `SELECT A.partner_type as id, CONCAT(A.default_series, '-', B.name) as name FROM ${this.tableName} AS A left JOIN item_groups AS B ON A.partner_type=B.id WHERE A.partner_type IS NOT NULL AND A.document_id = @document_id AND A.is_active=1 ORDER BY B.name ASC`;
      }
      else {
        query = `SELECT * FROM ${this.tableName} WHERE document_id = @document_id AND is_active=1`;
      }
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving document numbering by ID:', err);
      throw new Error('Error retrieving document numbering by ID');
    }
  }


  static async getByDocIdType(document_id, ptype = '', req) {
    try {
      const pool = await getConnection(req);
      console.log('ptype',ptype)
      let query;
      if(document_id === 51 || document_id === 52){
         query = ` SELECT  
                  next_no
                 AS document_no, 
                first_no,
                next_no,
                suffix, 
                seperator 
            FROM ${this.tableName} 
            WHERE document_id = @document_id`;
      }
      else{
      query = ` SELECT  
                CONCAT(
                    prefix, 
                    CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                    seperator, 
                    RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),  -- Zero padding
                    CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                ) AS document_no, 
                first_no,
                next_no,
                suffix, 
                seperator 
            FROM ${this.tableName} 
            WHERE document_id = @document_id`;
      }
      if (ptype != null) {
        query += ` AND (@partner_type IS NULL OR partner_type = @partner_type)`;
      }
      query += ` ORDER BY created_at DESC`;
      // console.log("query:", query)
      const request = pool.request();
      request.input('document_id', sql.Int, document_id)
      if (ptype != null) {
        request.input('partner_type', sql.NVarChar, ptype.toString() || null)
      }
      const result = await request.query(query);

      const docNum = result.recordset[0] || {};

      return docNum.document_no || '';

    } catch (err) {
      console.error('Error retrieving document numbering by ID:', err);
      throw new Error('Error retrieving document numbering by ID');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('document_id', sql.NVarChar, data.document_id)
        .input('default_series', sql.NVarChar, data.default_series)
        .input('partner_type', sql.NVarChar, data.partner_type)
        .input('prefix', sql.NVarChar, data.prefix)
        .input('is_year', sql.Bit, data.is_year)
        .input('year', sql.Int, data.year)
        .input('no_of_character', sql.NVarChar, data.no_of_character)
        .input('first_no', sql.Int, data.first_no)
        .input('next_no', sql.Int, data.next_no)
        .input('last_no', sql.Int, data.last_no)
        .input('suffix', sql.NVarChar, data.suffix)
        .input('seperator', sql.NVarChar, data.seperator)
        .input('sample_format', sql.Text, data.sample_format)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tableName} SET
            document_id = @document_id,
            default_series = @default_series,
            partner_type = @partner_type,
            prefix = @prefix,
            is_year = @is_year,
            year = @year,
            no_of_character = @no_of_character,
            first_no = @first_no,
            next_no = @next_no,
            last_no = @last_no,
            suffix = @suffix,
            seperator = @seperator,
            sample_format = @sample_format,
            remarks = @remarks, 
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating document numbering:', err);
      throw new Error('Error updating document numbering');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting document numbering:', err);
      throw new Error('Error deleting document numbering');
    }
  }

  static async updateStatus(document_id, partner_type, req) {
    try {
      const pool = await getConnection(req);

      let query = `UPDATE ${this.tableName} SET is_active=0 WHERE document_id = @document_id`;
      if (partner_type != "") {
        query += ` AND partner_type = @partner_type`;
      }

      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .input('partner_type', sql.NVarChar, partner_type == '' ? partner_type.toString() : null)
        .query(query);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updateStatus document numbering:', err);
      throw new Error('Error updateStatus document numbering');
    }
  }

  static async updateNextNo(document_id, partner_type, req, transaction = null) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      if (document_id == 14) {
        // Fix 1: Correct variable name (query1 instead of query)
        let query1 = `SELECT next_no from ${this.tableName} WHERE document_id = @document_id`;
        if (partner_type != null) {
          query1 += ` AND (@partner_type IS NULL OR partner_type = @partner_type)`;
        }
        request.input('document_id', sql.Int, document_id)
          .input('partner_type', sql.NVarChar, partner_type || null);

        // Fix 2: Execute query1 instead of undefined 'query'
        const result1 = await request.query(query1);
        const response = result1.recordset[0];
        // Fix 3: Correct typo in parseInt
        let next_no = parseInt(response?.next_no) + 1;
        let query = `UPDATE ${this.tableName} SET next_no = @next_no WHERE document_id = @document_id`;
        // Fix 4: Need to create new request or clear parameters
        request = transaction ? new sql.Request(transaction) : pool.request();
        request.input('document_id', sql.Int, document_id)
          .input('next_no', sql.Int, next_no);
        if (partner_type != null) {
          query += ` AND (@partner_type IS NULL OR partner_type = @partner_type)`;
          request.input('partner_type', sql.NVarChar, partner_type || null);
        }
        const result = await request.query(query);
        return result;
      }
      else {
        console.log("document id", document_id,partner_type);
        
        let query = `UPDATE ${this.tableName} SET next_no = next_no + 1 WHERE document_id = @document_id`;

        if (partner_type != null) {
          query += ` AND (@partner_type IS NULL OR partner_type = @partner_type)`;
        }

        request.input('document_id', sql.Int, document_id)
          .input('partner_type', sql.NVarChar, partner_type || null);

        const result = await request.query(query);
        return result;
      }
    } catch (err) {
      console.error('Error updating document numbering:', err);
      throw new Error('Error updating document numbering');
    }
  }

  static async reserveNextNo(document_id, partner_type, req, transaction) {
  try {
    const request = new sql.Request(transaction); // must run inside the save transaction

    let query = `
      UPDATE ${this.tableName}
      SET next_no = next_no + 1
      OUTPUT inserted.next_no - 1 AS reserved_no,
             inserted.prefix, inserted.is_year, inserted.year,
             inserted.no_of_character, inserted.suffix, inserted.seperator
      WHERE document_id = @document_id
    `;
    request.input('document_id', sql.Int, document_id);

    if (partner_type != null && partner_type !== '') {
      query += ` AND (@partner_type IS NULL OR partner_type = @partner_type)`;
      request.input('partner_type', sql.NVarChar, partner_type.toString());
    }

    const result = await request.query(query);
    const row = result.recordset[0];
    if (!row) throw new Error('No numbering row found to reserve');

    const padded = String(row.reserved_no).padStart(row.no_of_character, '0');
    const yearPart = row.is_year ? `${row.seperator || ''}${row.year}` : '';
    const suffixPart = row.suffix ? `${row.seperator || ''}${row.suffix}` : '';
    const code = `${row.prefix}${yearPart}${row.seperator || ''}${padded}${suffixPart}`;

    return code;
  } catch (err) {
    console.error('Error reserving next number:', err);
    throw new Error('Error reserving next number');
  }
}
}

module.exports = DocumentNumbering;
