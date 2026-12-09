const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PaymentMeans {
  static tablename = 'payment_means';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar, data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('currency_id', sql.NVarChar, data.currency_id)
        .input('check_total', sql.Decimal(18, 2), data.check_total)
        .input('bank_transfer_gl_account_id', sql.NVarChar, data.bank_transfer_gl_account_id)
        .input('bank_transfer_date', sql.Date, data.bank_transfer_date)
        .input('bank_transfer_reference', sql.NVarChar, data.bank_transfer_reference)
        .input('bank_transfer_total', sql.Decimal(18, 2), data.bank_transfer_total)
        .input('credit_card_total', sql.Decimal(18, 2), data.credit_card_total)
        .input('cash_gl_account_id', sql.NVarChar, data.cash_gl_account_id)
        .input('cash_primary_form_item', sql.NVarChar, data.cash_primary_form_item)
        .input('cash_total', sql.Decimal(18, 2), data.cash_total)
        .input('overall_amount', sql.Decimal(18, 2), data.overall_amount)
        .input('balance_amount', sql.Decimal(18, 2), data.balance_amount)
        .input('discount_percent', sql.Decimal(5, 2), data.discount_percent)
        .input('discount_amount', sql.Decimal(18, 2), data.discount_amount)
        .input('paid_amount', sql.Decimal(18, 2), data.paid_amount)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO ${this.tablename} (base_type, base_id, currency_id, check_total, 
          bank_transfer_gl_account_id, bank_transfer_date, bank_transfer_reference, bank_transfer_total, 
          credit_card_total, cash_gl_account_id, cash_primary_form_item, cash_total, 
          overall_amount, balance_amount, discount_percent, discount_amount, paid_amount, created_by, created_at)
          VALUES (@base_type, @base_id, @currency_id, @check_total, 
          @bank_transfer_gl_account_id, @bank_transfer_date, @bank_transfer_reference, @bank_transfer_total, 
          @credit_card_total, @cash_gl_account_id, @cash_primary_form_item, @cash_total, 
          @overall_amount, @balance_amount, @discount_percent, @discount_amount, @paid_amount, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating payment means: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching payment means: ${error.message}`);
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
      throw new Error(`Error fetching payment means by ID: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('base_type', sql.NVarChar, data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('currency_id', sql.NVarChar, data.currency_id)
        .input('check_total', sql.Decimal(18, 2), data.check_total)
        .input('bank_transfer_gl_account_id', sql.NVarChar, data.bank_transfer_gl_account_id)
        .input('bank_transfer_date', sql.Date, data.bank_transfer_date)
        .input('bank_transfer_reference', sql.NVarChar, data.bank_transfer_reference)
        .input('bank_transfer_total', sql.Decimal(18, 2), data.bank_transfer_total)
        .input('credit_card_total', sql.Decimal(18, 2), data.credit_card_total)
        .input('cash_gl_account_id', sql.NVarChar, data.cash_gl_account_id)
        .input('cash_primary_form_item', sql.NVarChar, data.cash_primary_form_item)
        .input('cash_total', sql.Decimal(18, 2), data.cash_total)
        .input('overall_amount', sql.Decimal(18, 2), data.overall_amount)
        .input('balance_amount', sql.Decimal(18, 2), data.balance_amount)
        .input('discount_percent', sql.Decimal(5, 2), data.discount_percent)
        .input('discount_amount', sql.Decimal(18, 2), data.discount_amount)
        .input('paid_amount', sql.Decimal(18, 2), data.paid_amount)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE ${this.tablename} SET base_type = @base_type, base_id = @base_id, 
          currency_id = @currency_id, check_total = @check_total, bank_transfer_gl_account_id = @bank_transfer_gl_account_id, 
          bank_transfer_date = @bank_transfer_date, bank_transfer_reference = @bank_transfer_reference, 
          bank_transfer_total = @bank_transfer_total, credit_card_total = @credit_card_total, 
          cash_gl_account_id = @cash_gl_account_id, cash_primary_form_item = @cash_primary_form_item, 
          cash_total = @cash_total, overall_amount = @overall_amount, balance_amount = @balance_amount, 
          discount_percent = @discount_percent, discount_amount = @discount_amount, 
          paid_amount = @paid_amount, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating payment means: ${error.message}`);
    }
  }

  static async insertOrUpdate(base_type, base_id, data, userId, req, transaction) {
    const pool = await getConnection(req);

    try {
      let request = (transaction ? new sql.Request(transaction) : pool.request())

      const parentData = data.parentData || {};
      const vendor_id = parentData.vendor_id;
      const posting_date = parentData.posting_date;
      const due_date = parentData.due_date;
      const reference = parentData.reference;
      const transaction_no = parentData.transaction_no;

      request
        .input('id', sql.Int, data.id || null)
        .input('base_type', sql.NVarChar, base_type)
        .input('base_id', sql.Int, base_id)
        .input('currency_id', sql.NVarChar, data.currency_id != null ? String(data.currency_id) : null)
        .input('check_total', sql.Decimal(18, 3), data.check_total || null)
        .input('check_gl_account_id', sql.Int, data.check_gl_account_id || null)
        .input('bank_transfer_gl_account_id', sql.Int, data.bank_transfer_gl_account_id || null)
        .input('bank_transfer_date', sql.Date, data.bank_transfer_date || null)
        .input('bank_transfer_reference', sql.NVarChar, data.bank_transfer_reference || null)
        .input('bank_transfer_total', sql.Decimal(18, 3), data.bank_transfer_total || null)
        .input('credit_card_total', sql.Decimal(18, 3), data.credit_card_total || null)
        .input('cash_gl_account_id', sql.Int, data.cash_gl_account_id || null)
        .input('cash_primary_form_item', sql.NVarChar, data.cash_primary_form_item || null)
        .input('cash_total', sql.Decimal(18, 3), data.cash_total || null)
        .input('overall_amount', sql.Decimal(18, 3), data.overall_amount || null)
        .input('balance_amount', sql.Decimal(18, 3), data.balance_amount || null)
        .input('discount_percent', sql.Decimal(5, 3), data.discount_percent || null)
        .input('discount_amount', sql.Decimal(18, 3), data.discount_amount || null)
        .input('paid_amount', sql.Decimal(18, 3), data.paid_amount || null)
        .input('bank_charges_gl_account_id', sql.Int, data.bank_charges_gl_account_id || null)
        .input('bank_charges_amount', sql.Decimal(18, 3), data.bank_charges_amount || null)
        .input('created_by', sql.Int, userId)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date());

      const result = await request.query(`
      IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE base_type = @base_type AND base_id = @base_id)
        BEGIN
          UPDATE ${this.tablename}
          SET
            currency_id = @currency_id,
            check_gl_account_id = @check_gl_account_id,
            check_total = @check_total,
            bank_transfer_gl_account_id = @bank_transfer_gl_account_id,
            bank_transfer_date = @bank_transfer_date,
            bank_transfer_reference = @bank_transfer_reference,
            bank_transfer_total = @bank_transfer_total,
            credit_card_total = @credit_card_total,
            cash_gl_account_id = @cash_gl_account_id,
            cash_primary_form_item = @cash_primary_form_item,
            cash_total = @cash_total,
            overall_amount = @overall_amount,
            balance_amount = @balance_amount,
            discount_percent = @discount_percent,
            discount_amount = @discount_amount,
            paid_amount = @paid_amount,
            bank_charges_gl_account_id = @bank_charges_gl_account_id,
            bank_charges_amount = @bank_charges_amount,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE base_type = @base_type AND base_id = @base_id
          SELECT id FROM ${this.tablename} WHERE base_type = @base_type AND base_id = @base_id;
        END
      ELSE
        BEGIN
          INSERT INTO ${this.tablename} (base_type, base_id, currency_id, check_total, check_gl_account_id, 
            bank_transfer_gl_account_id, bank_transfer_date, bank_transfer_reference, bank_transfer_total, 
            credit_card_total, cash_gl_account_id, cash_primary_form_item, cash_total, 
            overall_amount, balance_amount, discount_percent, discount_amount, paid_amount, bank_charges_gl_account_id, bank_charges_amount, created_by, created_at)
          VALUES (@base_type, @base_id, @currency_id, @check_total, @check_gl_account_id,
            @bank_transfer_gl_account_id, @bank_transfer_date, @bank_transfer_reference, @bank_transfer_total, 
            @credit_card_total, @cash_gl_account_id, @cash_primary_form_item, @cash_total, 
            @overall_amount, @balance_amount, @discount_percent, @discount_amount, @paid_amount, @bank_charges_gl_account_id, @bank_charges_amount, @created_by, @created_at);
          
          SELECT SCOPE_IDENTITY() AS id;
        END
    `);

      const paymentMeansId = result.recordset.length > 0 ? result.recordset[0].id : null;

      if (paymentMeansId === null) {
        throw new Error('Failed to retrieve or insert payment means ID.');
      }

      console.log('Payment Means ID:', paymentMeansId);

      if (data.check_details && data.check_details.length > 0) {
        for (const detail of data.check_details) {
          const detailRequest = transaction ? new sql.Request(transaction) : pool.request();

          detailRequest
            .input('payment_means_id', sql.Int, paymentMeansId)
            .input('id', sql.Int, detail.id || null)
            .input('due_date', sql.Date, detail.due_date || null)
            .input('amount', sql.Decimal(18, 2), detail.amount || null)
            .input('country_id', sql.Int, detail.country_id || null)
            .input('bank_id', sql.Int, detail.bank_id || null)
            .input('branch', sql.NVarChar, detail.branch || null)
            .input('account_id', sql.NVarChar, detail.account_id || null)
            .input('check_no', sql.NVarChar, detail.check_no || null)
            .input('endors', sql.NVarChar, detail.endors || null)
            .input('originally_issued_by', sql.NVarChar, detail.originally_issued_by || null)
            .input('fiscal_id', sql.NVarChar, detail.fiscal_id || null)
            .input('type', sql.NVarChar, detail.type || null)
            .input('check_date', sql.Date, detail.check_date || null)
            .input('posting_date', sql.Date, posting_date || null)
            .input('parent_due_date', sql.Date, due_date || null)
            .input('vendor_id', sql.Int, vendor_id || null)
            .input('reference', sql.NVarChar, reference || null)
            .input('transaction_no', sql.NVarChar, transaction_no || null)
            .input('bank_gl_account_id', sql.Int, data.check_gl_account_id || null)
            .input('base_type', sql.NVarChar, base_type)   // ✅ Added
            .input('base_id', sql.Int, base_id)            // ✅ Added;

          if (detail.due_date && detail.amount) {
            await detailRequest.query(`
            DECLARE @NewCheckDetailId INT;
            DECLARE @NextChkPaymentNo INT;
            DECLARE @LastNumber INT;
            
            SELECT TOP 1 @LastNumber = TRY_CAST(chkpayment_no AS INT)
            FROM payment_check
            WHERE ISNUMERIC(chkpayment_no) = 1
            ORDER BY TRY_CAST(chkpayment_no AS INT) DESC;

            SET @NextChkPaymentNo = ISNULL(@LastNumber, 0) + 1;

            IF EXISTS (SELECT 1 FROM pm_check_details WHERE id = @id AND payment_means_id = @payment_means_id)
            BEGIN
              UPDATE pm_check_details
              SET due_date = @due_date,
                  amount = @amount,
                  country_id = @country_id,
                  bank_id = @bank_id,
                  branch = @branch,
                  account_id = @account_id,
                  check_no = @check_no,
                  endors = @endors,
                  originally_issued_by = @originally_issued_by,
                  fiscal_id = @fiscal_id,
                  type = @type,
                  check_date = @check_date
              WHERE id = @id AND payment_means_id = @payment_means_id;

              SET @NewCheckDetailId = @id;
            END
            ELSE
            BEGIN
              INSERT INTO pm_check_details (
                payment_means_id, due_date, amount, country_id, bank_id, branch,
                account_id, check_no, endors, originally_issued_by, fiscal_id, type, check_date
              )
              VALUES (
                @payment_means_id, @due_date, @amount, @country_id, @bank_id, @branch,
                @account_id, @check_no, @endors, @originally_issued_by, @fiscal_id, @type, @check_date
              );

              SET @NewCheckDetailId = SCOPE_IDENTITY();
            END;
PRINT '✅ Inserting payment_check entry';

INSERT INTO payment_check (
    vendor_id,
    bank_gl_account_id,
    reference_no,
    posting_date,
    trans_no,
    journal_remarks,
    amt_wrds,
    total,
    amount_due,
    due_date,
    endors,
    country_id,
    bank_id,
    account_id,
    branch,
    check_no,
    cheque_date,
    type,
    chkpayment_no,
    base_id,
    base_type
)
VALUES (
    @vendor_id,
    @bank_gl_account_id,
    @reference,
    @posting_date,
    @transaction_no,
    NULL,
    NULL,      
    @amount,
    @amount,
    @parent_due_date,
    @endors,
    @country_id,
    @bank_id,
    @account_id,
    @branch,
    @check_no,
    @check_date,
    @type,
    @NextChkPaymentNo,
    @base_id,
    @base_type
);

PRINT '✅ Inserted new payment_check with check_no: ' + ISNULL(@check_no, 'NULL');

;
          `);
          }
        }
      }

      return true;
    } catch (err) {
      console.error('Error inserting or updating payment means:', err);
      throw new Error('Error inserting or updating payment means: ' + err.message);
    }
  }

  // Bulk version of getByBaseId: one query for many ids. Returns Map(String(base_id) -> first row)
  static async getByBaseIds(base_type, baseIds, req) {
    const map = new Map();
    const ids = [...new Set((baseIds || []).map(Number).filter(Number.isInteger))];
    if (!ids.length) return map;
    const pool = await getConnection(req);
    for (let i = 0; i < ids.length; i += 1000) {
      const chunk = ids.slice(i, i + 1000);
      const result = await pool.request()
        .input('base_type', sql.VarChar(100), base_type)
        .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type AND base_id IN (${chunk.join(',')})`);
      for (const row of result.recordset) {
        const key = String(row.base_id);
        if (!map.has(key)) map.set(key, row); // same as recordset[0] in getByBaseId
      }
    }
    return map;
  }

  static async getByBaseId(base_type, base_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar(sql.MAX), base_type)
        .input('base_id', sql.Int, base_id)
        .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type AND base_id = @base_id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error retrieving payment_means by base_type and base_id:', err);
      throw new Error('Error retrieving payment_means by base_type and base_id');
    }
  }


  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting payment means: ${error.message}`);
    }
  }
}

module.exports = PaymentMeans;
