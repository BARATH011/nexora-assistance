const sql = require('mssql');
const getConnection = require('../server'); // your DB connection

class AccountType {
  static tableName = 'account_type';

  // static async getAll(req) {   
  //   const pool = await getConnection(req);
  //   const { year } = req.query;

  //   const query = `
  //     SELECT 
  //         B.id as account_type_id,
  //         B.type_id,
  //         B.type_name,
  //         B.account_type,
  //         CASE WHEN A.year = @year THEN A.gl_account_id ELSE NULL END AS gl_account_id,
  //         CASE WHEN A.year = @year THEN A.account_no ELSE NULL END AS account_no,
  //         CASE WHEN A.year = @year THEN A.account_name ELSE NULL END AS account_name,
  //         A.year
  //     FROM account_type AS B
  //     LEFT JOIN gl_account_determination AS A
  //         ON B.type_id = A.type_id 
  //        AND B.id = A.account_type_id
  //   `;

  //   const request = pool.request();
  //   request.input('year', sql.Int, year);

  //   const result = await request.query(query);
  //   return result.recordset; // return data, do NOT send response here
  // }

static async getAll(req) {   
    const pool = await getConnection(req);
    const { year } = req.query;

    const query = `
      SELECT 
          B.id as account_type_id,
          B.type_id,
          B.type_name,
          B.account_type,
          A.gl_account_id,
          A.account_no,
          A.account_name,
          A.year
      FROM account_type AS B
      LEFT JOIN gl_account_determination AS A
          ON B.type_id = A.type_id 
         AND B.id = A.account_type_id
         AND A.year = @year  
    `;

    const request = pool.request();
    request.input('year', sql.Int, year);

    const result = await request.query(query);
    return result.recordset;
}
}

module.exports = AccountType;
