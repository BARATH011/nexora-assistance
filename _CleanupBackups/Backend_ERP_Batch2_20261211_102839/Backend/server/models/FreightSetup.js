const sql = require('mssql');
const getConnection = require('../server');

class FreightSetup {
  static tablename = 'freight_setup';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('revenue_account_id', sql.Int, data.revenue_account_id)
        .input('expense_account_id', sql.Int, data.expense_account_id)
        .input('output_taxgroup_id', sql.Int, data.output_taxgroup_id)
        .input('input_taxgroup_id', sql.Int, data.input_taxgroup_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
         
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tablename} (
            name, revenue_account_id, expense_account_id, output_taxgroup_id, input_taxgroup_id, bp_project_id, created_by
          )   VALUES (
            @name, @revenue_account_id, @expense_account_id, @output_taxgroup_id, @input_taxgroup_id, @bp_project_id, @created_by);
            SELECT SCOPE_IDENTITY() AS id;
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating freight setup:', err);
      throw new Error('Error creating freight setup');
    }
  }

  static async insertMultiple(items, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      for (const item of items) {
        const request = new sql.Request(transaction);

        request
          .input('name', sql.NVarChar(sql.MAX), item.name)
          .input('revenue_account_id', sql.Int, item.revenue_account_id)
          .input('expense_account_id', sql.Int, item.expense_account_id)
          .input('output_taxgroup_id', sql.Int, item.output_taxgroup_id)
          .input('input_taxgroup_id', sql.Int, item.input_taxgroup_id)
          .input('bp_project_id', sql.Int, item.bp_project_id)
          .input('is_active', sql.TinyInt, item.is_active)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at);

        await request.query(`
          INSERT INTO ${this.tablename} (
            name, revenue_account_id, expense_account_id, output_taxgroup_id, input_taxgroup_id, bp_project_id, is_active, created_by, created_at, updated_by, updated_at
          ) VALUES (
            @name, @revenue_account_id, @expense_account_id, @output_taxgroup_id, @input_taxgroup_id, @bp_project_id, @is_active, @created_by, @created_at, @updated_by, @updated_at
          )
        `);
      }

      await transaction.commit();
      return true;
    } catch (err) {
      await transaction.rollback();
      console.error('Error inserting multiple freight setups:', err);
      throw new Error('Error inserting multiple freight setups');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT A.*, C.input_gl_account_id, D.output_gl_account_id FROM ${this.tablename} AS A 
          LEFT JOIN tax_groups AS C ON C.id = A.input_taxgroup_id
          LEFT JOIN tax_groups AS D ON D.id = A.output_taxgroup_id`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving freight setups:', err);
      throw new Error('Error retrieving freight setups');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching freight setup by ID:', err);
      throw new Error('Error fetching freight setup by ID');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('revenue_account_id', sql.Int, data.revenue_account_id)
        .input('expense_account_id', sql.Int, data.expense_account_id)
        .input('output_taxgroup_id', sql.Int, data.output_taxgroup_id)
        .input('input_taxgroup_id', sql.Int, data.input_taxgroup_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            name = @name,
            revenue_account_id = @revenue_account_id,
            expense_account_id = @expense_account_id,
            output_taxgroup_id = @output_taxgroup_id,
            input_taxgroup_id = @input_taxgroup_id,
            bp_project_id = @bp_project_id,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating freight setup:', err);
      throw new Error('Error updating freight setup');
    }
  }

    static async getCompanyAccounts(freight_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('freight_id', sql.Int, freight_id)
        .query(`
          SELECT b.id AS branch_id, cd.company_name, m.revenue_account_id, m.expense_account_id
          FROM branch b
          LEFT JOIN company_details cd ON b.company_id = cd.id
          LEFT JOIN freight_setup_company_account m
                 ON m.branch_id = b.id AND m.freight_id = @freight_id AND m.is_active = 1
          ORDER BY b.id
        `);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching freight company accounts:', err);
      throw new Error('Error fetching freight company accounts');
    }
  }

  static async saveCompanyAccounts(freight_id, rows, req) {
    try {
      const pool = await getConnection(req);
      for (const row of rows) {
        const request = pool.request()
          .input('freight_id', sql.Int, freight_id)
          .input('branch_id', sql.Int, row.branch_id)
          .input('revenue_account_id', sql.Int, row.revenue_account_id || null)
          .input('expense_account_id', sql.Int, row.expense_account_id || null);

        if (row.revenue_account_id || row.expense_account_id) {
          await request.query(`
            IF EXISTS (SELECT 1 FROM freight_setup_company_account WHERE freight_id = @freight_id AND branch_id = @branch_id)
              UPDATE freight_setup_company_account
                 SET revenue_account_id = @revenue_account_id,
                     expense_account_id = @expense_account_id,
                     is_active = 1
               WHERE freight_id = @freight_id AND branch_id = @branch_id
            ELSE
              INSERT INTO freight_setup_company_account (freight_id, branch_id, revenue_account_id, expense_account_id)
              VALUES (@freight_id, @branch_id, @revenue_account_id, @expense_account_id)
          `);
        } else {
          await request.query(`
            DELETE FROM freight_setup_company_account
             WHERE freight_id = @freight_id AND branch_id = @branch_id
          `);
        }
      }
      return true;
    } catch (err) {
      console.error('Error saving freight company accounts:', err);
      throw new Error('Error saving freight company accounts');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting freight setup:', err);
      throw new Error('Error deleting freight setup');
    }
  }
}

module.exports = FreightSetup;
