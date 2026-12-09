const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class IncomingPaymentsItems {
  static tablename = 'outgoing_payments_items';

  // Create a new outgoing payment item record
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('outgoing_payment_id', sql.Int, data.outgoing_payment_id)
        .input('invoice_id', sql.Int, data.invoice_id)
        .input('document_no', sql.NVarChar, data.document_no.toString())
        .input('installment', sql.NVarChar, data.installment || null)
        .input('document_type', sql.NVarChar, data.document_type || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('arrears', sql.Decimal(18, 2), data.arrears || null)
        .input('overdue_days', sql.Int, data.overdue_days || null)
        .input('sub_total', sql.Decimal(18, 2), data.total || null)
        .input('balance_due', sql.Decimal(18, 2), data.balance_due || null)
        .input('blocked', sql.Bit, data.blocked || null)
        .input('cash_discount_percent', sql.Decimal(5, 2), data.cash_discount_percent || null)
        .input('total_rounding', sql.Decimal(18, 2), data.total_rounding || null)
        .input('total_payment', sql.Decimal(18, 2), data.total_payment || null)
        .input('distr_rule', sql.NVarChar, data.distr_rule || null)
 .input('branch_id', sql.Int, data.branch_id || null)
        .input('cost_head_1', sql.Int, data.cost_head_1 || null)
        .input('cost_head_2', sql.Int, data.cost_head_2 || null)
        .input('cost_head_3', sql.Int, data.cost_head_3 || null)
        .input('cost_head_4', sql.Int, data.cost_head_4 || null)
        .input('cost_head_5', sql.Int, data.cost_head_5 || null)
        .input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null)
        .input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null)
        .input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null)
        .input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null)
        .input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null)
        .query(`
          INSERT INTO ${this.tablename} (
    outgoing_payment_id, 
    document_no, 
    installment, 
    document_type, 
    document_date, 
    arrears, 
    overdue_days, 
    sub_total, 
    balance_due, 
    blocked, 
    cash_discount_percent, 
    total_rounding, 
    total_payment, 
    distr_rule, 
    invoice_id,
       branch_id,
    cost_head_1,
    cost_head_2,
    cost_head_3,
    cost_head_4,
    cost_head_5,
    cost_head_1_type,
    cost_head_2_type,
    cost_head_3_type,
    cost_head_4_type,
    cost_head_5_type
  )
  VALUES (
    @outgoing_payment_id,
    @document_no,
    @installment,
    @document_type,
    @document_date,
    @arrears,
    @overdue_days,
    @sub_total,
    @balance_due,
    @blocked,
    @cash_discount_percent,
    @total_rounding,
    @total_payment,
    @distr_rule,
    @invoice_id,
        @branch_id,
    @cost_head_1,
    @cost_head_2,
    @cost_head_3,
    @cost_head_4,
    @cost_head_5,
    @cost_head_1_type,
    @cost_head_2_type,
    @cost_head_3_type,
    @cost_head_4_type,
    @cost_head_5_type
  );

  SELECT SCOPE_IDENTITY() AS id;`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating outgoing payment item: ${error.message}`);
    }
  }

  // Retrieve all outgoing payment items
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching outgoing payment items: ${error.message}`);
    }
  }

  // Retrieve a single outgoing payment item by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching outgoing payment item by ID: ${error.message}`);
    }
  }



  // Update an existing outgoing payment item record
  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('outgoing_payment_id', sql.Int, data.outgoing_payment_id)
        .input('invoice_id', sql.Int, data.invoice_id)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('installment', sql.NVarChar, data.installment || null)
        .input('document_type', sql.NVarChar, data.document_type || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('arrears', sql.Decimal(18, 2), data.arrears || null)
        .input('overdue_days', sql.Int, data.overdue_days || null)
        .input('sub_total', sql.Decimal(18, 2), data.total || null)
        .input('balance_due', sql.Decimal(18, 2), data.balance_due || null)
        .input('blocked', sql.Bit, data.blocked || null)
        .input('cash_discount_percent', sql.Decimal(5, 2), data.cash_discount_percent || null)
        .input('total_rounding', sql.Decimal(18, 2), data.total_rounding || null)
        .input('total_payment', sql.Decimal(18, 2), data.total_payment || null)
        .input('distr_rule', sql.NVarChar, data.distr_rule || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('cost_head_1', sql.Int, data.cost_head_1 || null)
        .input('cost_head_2', sql.Int, data.cost_head_2 || null)
        .input('cost_head_3', sql.Int, data.cost_head_3 || null)
        .input('cost_head_4', sql.Int, data.cost_head_4 || null)
        .input('cost_head_5', sql.Int, data.cost_head_5 || null)
        .input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null)
        .input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null)
        .input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null)
        .input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null)
        .input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null)
        .query(`
          UPDATE ${this.tablename} SET 
    outgoing_payment_id = @outgoing_payment_id,
    document_no = @document_no,
    installment = @installment,
    document_type = @document_type,
    document_date = @document_date,
    arrears = @arrears,
    overdue_days = @overdue_days,
    sub_total = @sub_total,
    balance_due = @balance_due,
    blocked = @blocked,
    cash_discount_percent = @cash_discount_percent,
    total_rounding = @total_rounding,
    total_payment = @total_payment,
    distr_rule = @distr_rule,
    invoice_id = @invoice_id,
    branch_id = @branch_id, 
    cost_head_1 = @cost_head_1,
    cost_head_2 = @cost_head_2,
    cost_head_3 = @cost_head_3,
    cost_head_4 = @cost_head_4,
    cost_head_5 = @cost_head_5,
    cost_head_1_type = @cost_head_1_type,
    cost_head_2_type = @cost_head_2_type,
    cost_head_3_type = @cost_head_3_type,
    cost_head_4_type = @cost_head_4_type,
    cost_head_5_type = @cost_head_5_type
  WHERE id = @id;`);
    } catch (error) {
      throw new Error(`Error updating outgoing payment item: ${error.message}`);
    }
  }

  // Delete an outgoing payment item record
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting outgoing payment item: ${error.message}`);
    }
  }

  // Scoped update — only branch_id, used by the Outgoing Payment "Update" flow
  // which is not allowed to touch any other item field.
  static async updateBranchId(id, branch_id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('branch_id', sql.Int, branch_id || null)
        .query(`UPDATE ${this.tablename} SET branch_id = @branch_id WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating outgoing payment item branch: ${error.message}`);
    }
  }

  // Insert or update multiple records
   static async insertOrUpdateMultiple(outgoing_payment_id, items, req, transaction) {
  const pool = await getConnection(req);

  try {
    for (const item of items) {
      // 🔹 Skip rows that don't have essential data (e.g., total_payment missing)
      if (
  !item ||
  !item.gl_account_id ||              // 🔹 Skip if no GL Account
  item.gl_account_id === ''      // 🔹 Skip if empty string

  
) {
  console.log(`⏩ Skipping invalid item (missing gl_account_id or total_payment):`, item);
  continue;
}

      const request = transaction ? new sql.Request(transaction) : pool.request();

      request
        .input('id', sql.Int, item.id || null)
        .input('outgoing_payment_id', sql.Int, outgoing_payment_id)
        .input('invoice_id', sql.Int, item.invoice_id || null)
        .input('document_no', sql.NVarChar, item.document_no || null)
        .input('installment', sql.NVarChar, item.installment || null)
        .input('document_type', sql.NVarChar, item.document_type || null)
        .input('document_date', sql.Date, item.document_date || null)
        .input('arrears', sql.Decimal(18, 2), item.arrears || null)
        .input('overdue_days', sql.Int, item.overdue_days || null)
        .input('sub_total', sql.Decimal(18, 2), item.sub_total || item.total || null)
        .input('balance_due', sql.Decimal(18, 2), item.balance_due || null)
        .input('blocked', sql.Bit, item.blocked || null)
        .input('cash_discount_percent', sql.Decimal(5, 2), item.cash_discount_percent || null)
        .input('total_rounding', sql.Decimal(18, 2), item.total_rounding || null)
        .input('total_payment', sql.Decimal(18, 2), item.total_payment || null)
        .input('distr_rule', sql.NVarChar, item.distr_rule || null)
        .input('gl_account_id', sql.Int, item.gl_account_id || null)
        .input('branch_id', sql.Int, item.branch_id || null)
        // 🔹 cost head fields
        .input('cost_head_1', sql.Int, item.cost_head_1 || null)
        .input('cost_head_2', sql.Int, item.cost_head_2 || null)
        .input('cost_head_3', sql.Int, item.cost_head_3 || null)
        .input('cost_head_4', sql.Int, item.cost_head_4 || null)
        .input('cost_head_5', sql.Int, item.cost_head_5 || null)
        .input('cost_head_1_type', sql.NVarChar, item.cost_head_1_type || null)
        .input('cost_head_2_type', sql.NVarChar, item.cost_head_2_type || null)
        .input('cost_head_3_type', sql.NVarChar, item.cost_head_3_type || null)
        .input('cost_head_4_type', sql.NVarChar, item.cost_head_4_type || null)
        .input('cost_head_5_type', sql.NVarChar, item.cost_head_5_type || null);

      await request.query(`
        IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
          UPDATE ${this.tablename} SET
            outgoing_payment_id = @outgoing_payment_id,
            document_no = @document_no,
            installment = @installment,
            document_type = @document_type,
            document_date = @document_date,
            arrears = @arrears,
            overdue_days = @overdue_days,
            sub_total = @sub_total,
            balance_due = @balance_due,
            blocked = @blocked,
            cash_discount_percent = @cash_discount_percent,
            total_rounding = @total_rounding,
            total_payment = @total_payment,
            distr_rule = @distr_rule,
            invoice_id = @invoice_id,
            gl_account_id = @gl_account_id,
              branch_id = @branch_id, 
            cost_head_1 = @cost_head_1,
            cost_head_2 = @cost_head_2,
            cost_head_3 = @cost_head_3,
            cost_head_4 = @cost_head_4,
            cost_head_5 = @cost_head_5,
            cost_head_1_type = @cost_head_1_type,
            cost_head_2_type = @cost_head_2_type,
            cost_head_3_type = @cost_head_3_type,
            cost_head_4_type = @cost_head_4_type,
            cost_head_5_type = @cost_head_5_type
          WHERE id = @id
        ELSE
          INSERT INTO ${this.tablename} (
            outgoing_payment_id,
            document_no,
            installment,
            document_type,
            document_date,
            arrears,
            overdue_days,
            sub_total,
            balance_due,
            blocked,
            cash_discount_percent,
            total_rounding,
            total_payment,
            distr_rule,
            invoice_id,
            gl_account_id,
            branch_id,
            cost_head_1,
            cost_head_2,
            cost_head_3,
            cost_head_4,
            cost_head_5,
            cost_head_1_type,
            cost_head_2_type,
            cost_head_3_type,
            cost_head_4_type,
            cost_head_5_type
          )
          VALUES (
            @outgoing_payment_id,
            @document_no,
            @installment,
            @document_type,
            @document_date,
            @arrears,
            @overdue_days,
            @sub_total,
            @balance_due,
            @blocked,
            @cash_discount_percent,
            @total_rounding,
            @total_payment,
            @distr_rule,
            @invoice_id,
            @gl_account_id,
               @branch_id,
            @cost_head_1,
            @cost_head_2,
            @cost_head_3,
            @cost_head_4,
            @cost_head_5,
            @cost_head_1_type,
            @cost_head_2_type,
            @cost_head_3_type,
            @cost_head_4_type,
            @cost_head_5_type
          );
      `);
    }

    return true;
  } catch (error) {
    if (transaction) await transaction.rollback();
    throw new Error(`Error inserting or updating multiple outgoing payment items: ${error.message}`);
  }
}


  static async getByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        // .query(`SELECT *, sub_total as total, branch_id FROM ${this.tablename} WHERE outgoing_payment_id = @id`);
         .query(`
        SELECT 
          opi.*, 
          opi.sub_total as total, 
          opi.branch_id,
          b.name as branch_name
        FROM ${this.tablename} opi
        LEFT JOIN branch_details b ON opi.branch_id = b.id
        WHERE opi.outgoing_payment_id = @id
      `);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching outgoing_payment_id ID:', err);
      throw new Error('Error fetching outgoing_payment_id ID');
    }
  }


}

module.exports = IncomingPaymentsItems;
