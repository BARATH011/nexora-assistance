const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
const ChartAccount = require('./ChartAccount');

class PmCheckDetails {
  static tablename = 'pm_check_details';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('payment_means_id', sql.Int, data.payment_means_id)
        .input('gl_account_id', sql.NVarChar, data.gl_account_id)
        .input('due_date', sql.Date, data.due_date)
        .input('amount', sql.Decimal(18, 2), data.amount)
        .input('country_id', sql.NVarChar, data.country_id)
        .input('bank_name', sql.NVarChar, data.bank_name)
        .input('branch', sql.NVarChar, data.branch)
        .input('account_id', sql.NVarChar, data.account_id)
        .input('check_no', sql.NVarChar, data.check_no)
        .input('check_date', sql.Date, data.check_date)
        .input('type', sql.NVarChar, data.type)
        .input('endors', sql.NVarChar, data.endors)
        .input('originally_issued_by', sql.NVarChar, data.originally_issued_by)
        .input('fiscal_id', sql.NVarChar, data.fiscal_id)
        .query(`INSERT INTO ${this.tablename} (payment_means_id, gl_account_id, due_date, amount, country_id, bank_name, branch, account_id, check_no, endors, originally_issued_by, fiscal_id, check_date, type)
          VALUES (@payment_means_id, @gl_account_id, @due_date, @amount, @country_id, @bank_name, @branch, @account_id, @check_no, @endors, @originally_issued_by, @fiscal_id, @check_date, @type);
          SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating pm check details: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching pm check details: ${error.message}`);
    }
  }

  static async getByParentId(parent_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .input('parent_id', sql.Int, parent_id)
        .query(`SELECT payment_means_id, gl_account_id, FORMAT(due_date, 'yyyy-MM-dd') as due_date, amount, country_id, bank_id, bank_name, branch, account_id, check_no, endors, originally_issued_by, fiscal_id, bank_gl_account_id, check_date, type FROM ${this.tablename} WHERE payment_means_id = @parent_id`);
      let pm_check_details = result.recordset;

      pm_check_details = await Promise.all(pm_check_details.map(async (belement) => {
        belement.bank_gl_account = await ChartAccount.getById(belement.bank_gl_account_id, req);
        const connection = await getConnection(req);
        const result1 = await connection.request().query(
          `SELECT id, bank_name as name, bank_code, swift_code, post_office, account_no, branch, gl_account_id 
     FROM banks WHERE country_id = ${belement.country_id}`
        );
        belement.bank_list = result1.recordset;
        return belement;
      }));
      return pm_check_details;

    } catch (err) {
      console.error('Error retrieving payment_means by base_type and base_id:', err);
      throw new Error('Error retrieving payment_means by base_type and base_id');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching pm check details by ID: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('payment_means_id', sql.Int, data.payment_means_id)
        .input('gl_account_id', sql.NVarChar, data.gl_account_id)
        .input('due_date', sql.Date, data.due_date)
        .input('amount', sql.Decimal(18, 2), data.amount)
        .input('country_id', sql.NVarChar, data.country_id)
        .input('bank_name', sql.NVarChar, data.bank_name)
        .input('branch', sql.NVarChar, data.branch)
        .input('account_id', sql.NVarChar, data.account_id)
        .input('check_no', sql.NVarChar, data.check_no)
          .input('check_date', sql.Date, data.check_date)
        .input('type', sql.NVarChar, data.type)
        .input('endors', sql.NVarChar, data.endors)
        .input('originally_issued_by', sql.NVarChar, data.originally_issued_by)
        .input('fiscal_id', sql.NVarChar, data.fiscal_id)
        .query(`UPDATE ${this.tablename} SET payment_means_id = @payment_means_id, gl_account_id = @gl_account_id, 
          due_date = @due_date, amount = @amount, country_id = @country_id, bank_name = @bank_name, branch = @branch, 
          account_id = @account_id, check_no = @check_no, endors = @endors, originally_issued_by = @originally_issued_by, 
          fiscal_id = @fiscal_id, check_date = @check_date, type = @type
           WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating pm check details: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(detailsArray, req) {
    try {
      const pool = await getConnection(req);
      for (const detail of detailsArray) {
        if (detail.id) {
          // Update existing record
          await pool.request()
            .input('id', sql.Int, detail.id)
            .input('payment_means_id', sql.Int, detail.payment_means_id)
            .input('gl_account_id', sql.NVarChar, detail.gl_account_id)
            .input('due_date', sql.Date, detail.due_date)
            .input('amount', sql.Decimal(18, 2), detail.amount)
            .input('country_id', sql.NVarChar, detail.country_id)
            .input('bank_name', sql.NVarChar, detail.bank_name)
            .input('branch', sql.NVarChar, detail.branch)
            .input('account_id', sql.NVarChar, detail.account_id)
            .input('check_no', sql.NVarChar, detail.check_no)
            .input('endors', sql.NVarChar, detail.endors)
            .input('originally_issued_by', sql.NVarChar, detail.originally_issued_by)
            .input('fiscal_id', sql.NVarChar, detail.fiscal_id)
            .input('bank_gl_account_id', sql.Int, detail.bank_gl_account_id)
            .input('bank_id', sql.Int, detail.bank_id)
            .input('type', sql.NVarChar, detail.type)
            .input('check_no', sql.NVarChar, detail.check_no)
            .input('check_date', sql.Date, detail.check_date)

            .query(`UPDATE ${this.tablename} SET 
              payment_means_id = @payment_means_id, 
              gl_account_id = @gl_account_id, 
              due_date = @due_date, 
              amount = @amount, 
              country_id = @country_id, 
              bank_name = @bank_name, 
              branch = @branch, 
              account_id = @account_id, 
              check_no = @check_no, 
              endors = @endors, 
              originally_issued_by = @originally_issued_by, 
              fiscal_id = @fiscal_id ,
              bank_gl_account_id = @bank_gl_account_id,
              bank_id = @bank_id,
              type=@type,
              check_no=@check_no,
              check_date=@check_date
              WHERE id = @id`);
        } else {
          // Insert new record
          await pool.request()
            .input('payment_means_id', sql.Int, detail.payment_means_id)
            .input('gl_account_id', sql.NVarChar, detail.gl_account_id)
            .input('due_date', sql.Date, detail.due_date)
            .input('amount', sql.Decimal(18, 2), detail.amount)
            .input('country_id', sql.NVarChar, detail.country_id)
            .input('bank_name', sql.NVarChar, detail.bank_name)
            .input('branch', sql.NVarChar, detail.branch)
            .input('account_id', sql.NVarChar, detail.account_id)
            .input('bank_gl_account_id', sql.Int, detail.bank_gl_account_id)
            .input('bank_id', sql.Int, detail.bank_id)
            .input('check_no', sql.NVarChar, detail.check_no)
            .input('endors', sql.NVarChar, detail.endors)
            .input('originally_issued_by', sql.NVarChar, detail.originally_issued_by)
            .input('fiscal_id', sql.NVarChar, detail.fiscal_id)
            .input('type', sql.NVarChar, detail.type)
            .input('check_no', sql.NVarChar, detail.check_no)
            .input('check_date', sql.Date, detail.check_date)
            .query(`INSERT INTO ${this.tablename} 
              (payment_means_id, gl_account_id, due_date, amount, country_id, bank_name, branch, account_id, check_no, 
              endors, originally_issued_by, fiscal_id, bank_gl_account_id, bank_id,type,check_no,check_date)
              VALUES 
              (@payment_means_id, @gl_account_id, @due_date, @amount, @country_id, @bank_name, @branch,
               @account_id, @check_no, @endors, @originally_issued_by, @fiscal_id, @bank_gl_account_id, @bank_id
               ,@type,@check_no,@check_date)`);
        }
      }
    } catch (error) {
      throw new Error(`Error in insertOrUpdateMultiple: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting pm check details: ${error.message}`);
    }
  }

static async checkChequeNoExists(chequeNo, methodType, req) {
  try {
    const pool = await getConnection(req);

    const result = await pool.request()
      .input("chequeNo", sql.NVarChar, chequeNo)
      .input("methodType", sql.VarChar, methodType)   // ✅ Correct param name
      .query(`
        SELECT COUNT(*) AS check_nocount 
        FROM pm_check_details A
        LEFT JOIN payment_means B ON B.id = A.payment_means_id
        WHERE A.check_no = @chequeNo 
        AND B.base_type = @methodType  
      `);

    return result.recordset[0];
  } catch (error) {
    throw new Error(`Error fetching pm check details Check Number: ${error.message}`);
  }
}

}

module.exports = PmCheckDetails;
