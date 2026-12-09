const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PmCreditCardDetails {
  static tablename = 'pm_credit_card_details';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('payment_means_id', sql.Int, data.payment_means_id)
        .input('cc_no', sql.NVarChar, data.cc_no)
        .input('cc_name', sql.NVarChar, data.cc_name)
        .input('credit_card_type_id', sql.NVarChar, data.credit_card_type_id)
        .input('gl_account_id', sql.NVarChar, data.gl_account_id)
        .input('valid_until', sql.Date, data.valid_until)
        .input('id_no', sql.NVarChar, data.id_no)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('payment_method', sql.NVarChar, data.payment_method)
        .input('amount_due', sql.Decimal(18, 2), data.amount_due)
        .input('no_of_payment', sql.Int, data.no_of_payment)
        .input('first_partial_payment', sql.Decimal(18, 2), data.first_partial_payment)
        .input('each_add_payment', sql.Decimal(18, 2), data.each_add_payment)
        .input('voucher_no', sql.NVarChar, data.voucher_no)
        .input('transaction_type', sql.NVarChar, data.transaction_type)
        .query(`INSERT INTO ${this.tablename} (
          payment_means_id, cc_no, cc_name, credit_card_type_id, gl_account_id, 
          valid_until, id_no, telephone, payment_method, amount_due, 
          no_of_payment, first_partial_payment, each_add_payment, voucher_no, transaction_type
        ) VALUES (
          @payment_means_id, @cc_no, @cc_name, @credit_card_type_id, @gl_account_id, 
          @valid_until, @id_no, @telephone, @payment_method, @amount_due, 
          @no_of_payment, @first_partial_payment, @each_add_payment, @voucher_no, @transaction_type
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating credit card detail: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching credit card details: ${error.message}`);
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
      throw new Error(`Error fetching credit card detail by ID: ${error.message}`);
    }
  }

  static async getByParentId(parent_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
       
        .input('parent_id', sql.Int, parent_id)
        .query(`SELECT * FROM ${this.tablename} WHERE payment_means_id = @parent_id`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving payment_means by base_type and base_id:', err);
      throw new Error('Error retrieving payment_means by base_type and base_id');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('payment_means_id', sql.Int, data.payment_means_id)
        .input('cc_no', sql.NVarChar, data.cc_no)
        .input('cc_name', sql.NVarChar, data.cc_name)
        .input('credit_card_type_id', sql.NVarChar, data.credit_card_type_id)
        .input('gl_account_id', sql.NVarChar, data.gl_account_id)
        .input('valid_until', sql.Date, data.valid_until)
        .input('id_no', sql.NVarChar, data.id_no)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('payment_method', sql.NVarChar, data.payment_method)
        .input('amount_due', sql.Decimal(18, 2), data.amount_due)
        .input('no_of_payment', sql.Int, data.no_of_payment)
        .input('first_partial_payment', sql.Decimal(18, 2), data.first_partial_payment)
        .input('each_add_payment', sql.Decimal(18, 2), data.each_add_payment)
        .input('voucher_no', sql.NVarChar, data.voucher_no)
        .input('transaction_type', sql.NVarChar, data.transaction_type)
        .query(`UPDATE ${this.tablename} SET 
          payment_means_id = @payment_means_id, 
          cc_no = @cc_no, 
          cc_name = @cc_name, 
          credit_card_type_id = @credit_card_type_id, 
          gl_account_id = @gl_account_id, 
          valid_until = @valid_until, 
          id_no = @id_no, 
          telephone = @telephone, 
          payment_method = @payment_method, 
          amount_due = @amount_due, 
          no_of_payment = @no_of_payment, 
          first_partial_payment = @first_partial_payment, 
          each_add_payment = @each_add_payment, 
          voucher_no = @voucher_no, 
          transaction_type = @transaction_type 
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating credit card detail: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting credit card detail: ${error.message}`);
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
            .input('cc_no', sql.NVarChar, detail.cc_no)
            .input('cc_name', sql.NVarChar, detail.cc_name)
            .input('credit_card_type_id', sql.NVarChar, detail.credit_card_type_id)
            .input('gl_account_id', sql.NVarChar, detail.gl_account_id)
            .input('valid_until', sql.Date, detail.valid_until)
            .input('id_no', sql.NVarChar, detail.id_no)
            .input('telephone', sql.NVarChar, detail.telephone)
            .input('payment_method', sql.NVarChar, detail.payment_method)
            .input('amount_due', sql.Decimal(18, 2), detail.amount_due)
            .input('no_of_payment', sql.Int, detail.no_of_payment)
            .input('first_partial_payment', sql.Decimal(18, 2), detail.first_partial_payment)
            .input('each_add_payment', sql.Decimal(18, 2), detail.each_add_payment)
            .input('voucher_no', sql.NVarChar, detail.voucher_no)
            .input('transaction_type', sql.NVarChar, detail.transaction_type)
            .query(`UPDATE ${this.tablename} SET 
              payment_means_id = @payment_means_id, 
              cc_no = @cc_no, 
              cc_name = @cc_name, 
              credit_card_type_id = @credit_card_type_id, 
              gl_account_id = @gl_account_id, 
              valid_until = @valid_until, 
              id_no = @id_no, 
              telephone = @telephone, 
              payment_method = @payment_method, 
              amount_due = @amount_due, 
              no_of_payment = @no_of_payment, 
              first_partial_payment = @first_partial_payment, 
              each_add_payment = @each_add_payment, 
              voucher_no = @voucher_no, 
              transaction_type = @transaction_type 
              WHERE id = @id`);
        } else {
          // Insert new record
          await pool.request()
            .input('payment_means_id', sql.Int, detail.payment_means_id)
            .input('cc_no', sql.NVarChar, detail.cc_no)
            .input('cc_name', sql.NVarChar, detail.cc_name)
            .input('credit_card_type_id', sql.NVarChar, detail.credit_card_type_id)
            .input('gl_account_id', sql.NVarChar, detail.gl_account_id)
            .input('valid_until', sql.Date, detail.valid_until)
            .input('id_no', sql.NVarChar, detail.id_no)
            .input('telephone', sql.NVarChar, detail.telephone)
            .input('payment_method', sql.NVarChar, detail.payment_method)
            .input('amount_due', sql.Decimal(18, 2), detail.amount_due)
            .input('no_of_payment', sql.Int, detail.no_of_payment)
            .input('first_partial_payment', sql.Decimal(18, 2), detail.first_partial_payment)
            .input('each_add_payment', sql.Decimal(18, 2), detail.each_add_payment)
            .input('voucher_no', sql.NVarChar, detail.voucher_no)
            .input('transaction_type', sql.NVarChar, detail.transaction_type)
            .query(`INSERT INTO ${this.tablename} (
                payment_means_id, cc_no, cc_name, credit_card_type_id, gl_account_id, 
                valid_until, id_no, telephone, payment_method, amount_due, 
                no_of_payment, first_partial_payment, each_add_payment, voucher_no, transaction_type
              ) VALUES (
                @payment_means_id, @cc_no, @cc_name, @credit_card_type_id, @gl_account_id, 
                @valid_until, @id_no, @telephone, @payment_method, @amount_due, 
                @no_of_payment, @first_partial_payment, @each_add_payment, @voucher_no, @transaction_type
              )`);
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
}

module.exports = PmCreditCardDetails;
