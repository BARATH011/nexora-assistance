// models/Position.js
const getConnection = require("../server"); // Assuming you have a server module for database connection
const sql = require("mssql");
const DocumentNumbering = require("./DocumentNumbering");
const XLSX = require("xlsx");
const path = require("path");
function toInt(val) {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isInteger(n) ? n : null;
}
class BusinessPartner {
  static tableName = "businesspartners";
  // static async checkDuplicate(data, req) {
  //   try {
  //     let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (code=@code )`;
  //     if (data.id) {
  //       query += ` AND id != @id`; // Exclude current record in case of update
  //     }
  //     console.log("query", query, data.id, data.code, data.name);
  //     const pool = await getConnection(req);
  //     const result = await pool
  //       .request()
  //       .input("id", sql.Int, data.id || null)
  //       .input("name", sql.VarChar(sql.MAX), data.name)
  //       .input("code", sql.VarChar(sql.MAX), data.code)
  //       .query(query);
  //     return result.recordset[0].count;
  //   } catch (error) {
  //     throw new Error(
  //       `Error fetching businesspartners by checkDuplicate: ${error.message}`,
  //     );
  //   }
  // }

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE (code = @code OR mobile = @mobile)`;
      if (data.id) {
        query += ` AND id != @id`;
      }
      console.log("query", query, data.id, data.code, data.name, data.mobile);
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, data.id || null)
        .input("name", sql.VarChar(sql.MAX), data.name)
        .input("code", sql.VarChar(sql.MAX), data.code)
        .input("mobile", sql.VarChar(sql.MAX), data.mobile || null)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(
        `Error fetching businesspartners by checkDuplicate: ${error.message}`,
      );
    }
  }

  static async checkDuplicateCode(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE code = @code`;
      if (data.id) query += ` AND id != @id`;

      const pool = await getConnection(req);
      const request = pool.request()
        .input("code", sql.VarChar(sql.MAX), data.code);
      if (data.id) request.input("id", sql.Int, data.id);

      const result = await request.query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error in checkDuplicateCode: ${error.message}`);
    }
  }

  static async checkDuplicateMobile(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE mobile = @mobile`;
      if (data.id) query += ` AND id != @id`;

      const pool = await getConnection(req);
      const request = pool.request()
        .input("mobile", sql.VarChar(sql.MAX), data.mobile || null);
      if (data.id) request.input("id", sql.Int, data.id);

      const result = await request.query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error in checkDuplicateMobile: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(` SELECT A.*, B.group_name, (SELECT TOP 1 concat(C.first_name, ' ', C.last_name) FROM bp_contact_person AS C WHERE  C.bp_id =A.id) AS contact_person_name, 
                '' as contact_no, D.name AS payment_term_name, E.address FROM 
                businesspartners AS A 
                LEFT JOIN bp_group AS B ON B.id = A.group_id
                
                LEFT JOIN payment_terms AS D ON D.id = A.payment_terms_id
                LEFT JOIN businesspartners_address AS E ON E.bp_id = A.id and E.address_type = 'billing_address' AND E.is_default=1
                WHERE A.is_active = 1 `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all payment_terms: ${error.message}`);
    }
  }

  static async getAllPaged(search, page, pageSize, req) {
    try {
      const pool = await getConnection(req);
      const offset = (page - 1) * pageSize;
      const result = await pool.request()
        .input("search", sql.NVarChar, search ? `%${search}%` : null)
        .input("offset", sql.Int, offset)
        .input("page_size", sql.Int, pageSize)
        .query(`
          SELECT A.id, A.code, A.code1, A.name, A.mobile, A.telephone, A.email,
                 A.vat_no, A.federal_tax_id, A.partner_type, A.group_id,
                 A.payment_terms_id, A.is_active, A.country_id,
                 B.group_name,
                 D.name AS payment_term_name,
                 E.address,
                 (SELECT TOP 1 CONCAT(C.first_name, ' ', C.last_name)
                    FROM bp_contact_person AS C WHERE C.bp_id = A.id) AS contact_person_name,
                 COUNT(*) OVER() AS total_count
          FROM businesspartners AS A
          LEFT JOIN bp_group AS B ON B.id = A.group_id
          LEFT JOIN payment_terms AS D ON D.id = A.payment_terms_id
          LEFT JOIN businesspartners_address AS E
                 ON E.bp_id = A.id AND E.address_type = 'billing_address' AND E.is_default = 1
          WHERE A.is_active = 1
            AND (@search IS NULL
                 OR A.code LIKE @search OR A.name LIKE @search
                 OR A.mobile LIKE @search OR A.vat_no LIKE @search
                 OR A.partner_type LIKE @search OR B.group_name LIKE @search
                 OR E.address LIKE @search)
          ORDER BY A.id
          OFFSET @offset ROWS FETCH NEXT @page_size ROWS ONLY
        `);
      const rows = result.recordset;
      return { data: rows, total_count: rows[0]?.total_count || 0 };
    } catch (error) {
      throw new Error(`Error fetching paged business partners: ${error.message}`);
    }
  }

  static async getAllList(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT A.id, A.code, A.name, A.mobile, A.vat_no, A.partner_type, A.is_active,
               B.group_name,
               D.name AS payment_term_name,
               E.address,
               BR.name AS branch_name,
               LTRIM(RTRIM(CONCAT(EMP.first_name, ' ', EMP.last_name))) AS sales_employee_name
        FROM businesspartners AS A
        LEFT JOIN bp_group AS B ON B.id = A.group_id
        LEFT JOIN payment_terms AS D ON D.id = A.payment_terms_id
        LEFT JOIN businesspartners_address AS E
               ON E.bp_id = A.id AND E.address_type = 'billing_address' AND E.is_default = 1
        LEFT JOIN branch_details AS BR ON BR.id = A.branch_showroom_id
        LEFT JOIN employee AS EMP ON EMP.id = A.sales_emp_id
        WHERE A.is_active = 1
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching business partner list: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query("SELECT id, code, name FROM businesspartners where is_active=1");
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all businesspartnerss: ${error}`);
    }
  }

  static async getById(id, req) {
    console.log("id", id);

    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("id", sql.Int, id)
        .query(`SELECT BP.[id]
      ,[code]
      ,[code1]
      ,[name]
      ,[salutation]
      ,[ordering_no]
      ,[country_id]
      ,[foreign_name]
      ,[group_id]
      ,[currency_id]
      ,[federal_tax_id]
      ,[telephone]
      ,[mobile]
      ,[fax]
      ,[email]
      ,[website]
      ,[password]
      ,[shippingtype_id]
      ,[industry_id]
      ,[businesspartner_type_id]
      ,[contact_person]
      ,[payment_terms_id]
      ,[interest_arrears]
      ,[price_list_id]
      ,[total_discount]
      ,[credit_limit]
      ,[commitment_limit]
      ,[dunning_term_id]
      ,[effective_discount_group_id]
      ,[effective_price_id]
      ,[bank_country_id]
      ,[bank_name]
      ,[bank_code]
      ,[account]
      ,[swift_code]
      ,[bank_account_name]
      ,[branch]
      ,[ctrl_int_id]
      ,[iban]
      ,[mandate_id]
      ,[signature_date]
      ,[credit_card_type_id]
      ,[credit_card_no]
      , FORMAT(exp_date, 'yyyy-MM-dd') as [exp_date]
      ,[id_no]
      ,[avg_delay]
      ,[priority_id]
      ,[default_iban]
      ,[holidays_id]
      ,[payment_dates]
      ,[hb_country_id]
      ,[hb_bank_id]
      ,[hb_account_no]
      ,[hb_branch]
      ,[hb_iban]
      ,[hb_swift_code]
      ,[hb_control_no]
      ,[reference_details]
      ,[payment_block]
      ,[payment_block_id]
      ,[single_payment]
      ,[collection_authorization]
      ,[bank_charges_allocation_code_id]
      ,[remarks]
      ,BP.[is_active]
      ,BP.[created_by]
      ,BP.[created_at]
      ,BP.[updated_by]
      ,BP.[updated_at]
      ,[partner_type]
      ,[lead_time]
      ,tax_applicable
      ,[vat_no]
      ,[sales_emp_id]
      ,[cr_no]
      ,[accounts_downpayment_id]
      ,BP.[accounts_receivable_id]
      , FORMAT(cr_expiry_date, 'yyyy-MM-dd') as [cr_exp_date]
      , FORMAT(vat_expiry_date, 'yyyy-MM-dd') as [vat_exp_date]
      ,[type_of_supply]
       ,[selected_level1_id]
      ,[selected_level2_id]
      ,[selected_level3_id]
      ,[selected_level4_id]
      ,[selected_level5_id]
      ,[branch_showroom_id]
      , GRP.group_name
      , LVL1.group_name AS level1_group_name
      , LVL2.group_name AS level2_group_name
      FROM businesspartners AS BP
      LEFT JOIN bp_group AS GRP ON GRP.id = BP.group_id
      LEFT JOIN bp_group AS LVL1 ON LVL1.id = BP.selected_level1_id
      LEFT JOIN bp_group AS LVL2 ON LVL2.id = BP.selected_level2_id
      WHERE BP.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(
        `Error fetching businesspartners by ID: ${error.message}`,
      );
    }
  }

  static async getByIds(ids, req) {
    if (!ids || ids.length === 0) return [];

    try {
      const pool = await getConnection(req);

      // Convert array to a comma-separated string for SQL IN clause
      const idList = ids.join(",");

      const result = await pool
        .request()
        .query(`SELECT * FROM ${this.tableName} WHERE id IN (${idList})`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching vendors by IDs: ${error.message}`);
    }
  }

  // static async getByPartnertype(partner_type, req) {
  //   try {
  //     let query;
  //     // if (partner_type == "All") {
  //     //     query = `SELECT * FROM businesspartners`;
  //     // }
  //     // else if (partner_type == "supplier_vendor") {
  //     //     query = `SELECT * FROM businesspartners WHERE partner_type IN ('Supplier', 'Vendor')`;
  //     // }
  //     // else {
  //     //     query = `SELECT * FROM businesspartners WHERE partner_type = @partner_type`;
  //     // }
  //     const pool = await getConnection(req);
  //     const result = await pool
  //       .request()
  //       .input("partner_type", sql.NVarChar, partner_type)
  //       // .query(query);
  //       .execute("GetBusinessPartnersWithContactPersons");
  //     const businessPartners = result.recordset.map((bp) => ({
  //       ...bp,
  //       contactPersons: bp.contact_persons_json
  //         ? JSON.parse(bp.contact_persons_json)
  //         : [],
  //     }));

  //     return businessPartners;
  //   } catch (error) {
  //     throw new Error(
  //       `Error fetching businesspartners by ID: ${error.message}`,
  //     );
  //   }
  // }
  static async searchByPartnertypePaged(partner_type, search, page, pageSize, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input("partner_type", sql.NVarChar, partner_type)
        .input("search", sql.NVarChar, search || null)
        .input("page", sql.Int, page || 1)
        .input("page_size", sql.Int, pageSize || 50)
        .execute("GetBusinessPartnersWithContactPersonsPaged");

      const totalCount = result.recordset[0]?.total_count || 0;
      const businessPartners = result.recordset
        .filter((bp) => bp.is_active === true || bp.is_active === 1)
        .map((bp) => ({
          ...bp,
          contactPersons: bp.contact_persons_json ? JSON.parse(bp.contact_persons_json) : [],
          addresses: bp.addresses_json ? JSON.parse(bp.addresses_json) : []
        }));

      return { data: businessPartners, total_count: totalCount };
    } catch (error) {
      throw new Error(`Error searching businesspartners: ${error.message}`);
    }
  }

  static async getByPartnertype(partner_type, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("partner_type", sql.NVarChar, partner_type)
        .execute("GetBusinessPartnersWithContactPersons");

      const businessPartners = result.recordset
        .filter((bp) => bp.is_active === true || bp.is_active === 1)
        .map((bp) => ({
          ...bp,
          contactPersons: bp.contact_persons_json
            ? JSON.parse(bp.contact_persons_json)
            : [],
          addresses: bp.addresses_json
            ? JSON.parse(bp.addresses_json)
            : []
        }));

      return businessPartners;
    } catch (error) {
      throw new Error(
        `Error fetching businesspartners by ID: ${error.message}`,
      );
    }
  }
  static async getByPartnertypeSlim(partner_type, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("partner_type", sql.NVarChar, partner_type)
        .query(`
          SELECT id, name, code, mobile
          FROM businesspartners
          WHERE is_active = 1
            AND (@partner_type = 'All'
                 OR (@partner_type = 'supplier_vendor' AND partner_type IN ('Supplier', 'Vendor'))
                 OR partner_type = @partner_type)
          ORDER BY name
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching slim business partners: ${error.message}`);
    }
  }

  static async create(bpData, userId, req, transaction) {
    try {
      let pool = await getConnection(req);
      //let request = pool.request()
      const request = transaction
        ? new sql.Request(transaction)
        : new sql.Request();
      // Set input parameters for the stored procedure
      request.input("code", sql.NVarChar, bpData.code);
      request.input("code1", sql.NVarChar, bpData.code1);
      request.input("name", sql.NVarChar, bpData.name);
      request.input("salutation", sql.NVarChar(10), bpData.salutation || null);
      request.input("ordering_no", sql.NVarChar, bpData.ordering_no || null);
      request.input("foreign_name", sql.NVarChar, bpData.foreign_name || null);
      request.input("group_id", sql.Int, bpData.group_id || null);
      request.input("currency_id", sql.Int, bpData.currency_id || null);
      request.input(
        "federal_tax_id",
        sql.NVarChar,
        bpData.federal_tax_id || null,
      );
      request.input("telephone", sql.NVarChar, bpData.telephone || null);
      request.input("mobile", sql.NVarChar, bpData.mobile || null);
      request.input("fax", sql.NVarChar, bpData.fax || null);
      request.input("email", sql.NVarChar, bpData.email || null);
      request.input("website", sql.NVarChar, bpData.website || null);
      request.input("password", sql.NVarChar, bpData.password || null);
      request.input("shippingtype_id", sql.Int, bpData.shippingtype_id || null);
      request.input("industry_id", sql.Int, bpData.industry_id || null);
      request.input(
        "businesspartner_type_id",
        sql.Int,
        bpData.businesspartner_type_id || null,
      );
      request.input(
        "contact_person",
        sql.NVarChar,
        bpData.contact_person || null,
      );
      request.input("remarks", sql.NVarChar, bpData.remarks || null);
      request.input("operation", sql.NVarChar, "update");
      request.input("id", sql.Int, "");
      request.input("created_by", sql.Int, userId); // Assuming this is the logged-in user ID
      request.input(
        "payment_terms_id",
        sql.Int,
        bpData.payment_terms_id || null,
      );
      request.input(
        "interest_arrears",
        sql.Float,
        bpData.interest_arrears || null,
      );
      request.input("price_list_id", sql.Int, bpData.price_list_id || null);
      request.input("total_discount", sql.Float, bpData.total_discount || null);
      request.input("credit_limit", sql.Int, bpData.credit_limit || null);
      request.input(
        "commitment_limit",
        sql.Int,
        bpData.commitment_limit || null,
      );
      request.input("dunning_term_id", sql.Int, bpData.dunning_term_id || null);
      request.input(
        "effective_discount_group_id",
        sql.Int,
        bpData.effective_discount_group_id || null,
      );
      request.input(
        "effective_price_id",
        sql.Int,
        bpData.effective_price_id || null,
      );
      request.input("bank_country_id", sql.Int, toInt(bpData.bank_country_id));


      request.input("bank_name", sql.NVarChar, bpData.bank_name || null);
      request.input("bank_code", sql.NVarChar, bpData.bank_code || null);
      request.input("account", sql.NVarChar, bpData.account || null);
      request.input("swift_code", sql.NVarChar, bpData.swift_code || null);
      request.input(
        "bank_account_name",
        sql.NVarChar,
        bpData.bank_account_name || null,
      );
      request.input("branch", sql.NVarChar, bpData.branch || null);
      request.input("ctrl_int_id", sql.NVarChar, bpData.ctrl_int_id || null);
      request.input("iban", sql.NVarChar, bpData.iban || null);
      request.input("mandate_id", sql.NVarChar, bpData.mandate_id || null);
      request.input("signature_date", sql.Date, bpData.signature_date || null);
      request.input(
        "credit_card_type_id",
        sql.Int,
        bpData.credit_card_type_id || null,
      );
      request.input(
        "credit_card_no",
        sql.NVarChar,
        bpData.credit_card_no || null,
      );
      request.input("exp_date", sql.Date, bpData.exp_date || null);
      request.input("id_no", sql.NVarChar, bpData.id_no || null);
      request.input("avg_delay", sql.NVarChar, bpData.avg_delay || null);
      request.input("priority_id", sql.Int, bpData.priority_id || null);
      request.input("default_iban", sql.NVarChar, bpData.default_iban || null);
      request.input("holidays_id", sql.Int, bpData.holidays_id || null);
      request.input("payment_dates", sql.Date, bpData.payment_dates || null);
      request.input("hb_country_id", sql.Int, bpData.hb_country_id || null);
      request.input("hb_bank_id", sql.Int, bpData.hb_bank_id || null);
      request.input(
        "hb_account_no",
        sql.NVarChar,
        bpData.hb_account_no || null,
      );
      request.input("hb_branch", sql.NVarChar, bpData.hb_branch || null);
      request.input("hb_iban", sql.NVarChar, bpData.hb_iban || null);
      request.input(
        "hb_swift_code",
        sql.NVarChar,
        bpData.hb_swift_code || null,
      );
      request.input(
        "hb_control_no",
        sql.NVarChar,
        bpData.hb_control_no || null,
      );
      request.input(
        "reference_details",
        sql.NVarChar,
        bpData.reference_details || null,
      );
      request.input("payment_block", sql.Int, bpData.payment_block || null);
      request.input(
        "payment_block_id",
        sql.Int,
        bpData.payment_block_id || null,
      );
      request.input("single_payment", sql.Int, bpData.single_payment || null);
      request.input(
        "collection_authorization",
        sql.Int,
        bpData.collection_authorization || null,
      );
      request.input(
        "bank_charges_allocation_code_id",
        sql.Int,
        bpData.bank_charges_allocation_code_id || null,
      );
      request.input("partner_type", sql.NVarChar, bpData.partner_type || null);
      request.input("lead_time", sql.Int, bpData.lead_time || null);
      request.input(
        "tax_applicable",
        sql.NVarChar,
        bpData.tax_applicable || null,
      );
      request.input("vat_no", sql.NVarChar, bpData.vat_no || null);
      request.input("sales_emp_id", sql.Int, bpData.sales_emp_id || null);
      request.input(
        "cr_no",
        sql.NVarChar,
        bpData.cr_no != null ? String(bpData.cr_no) : null,
      );
      request.input(
        "accounts_receivable_id",
        sql.Int,
        bpData.accounts_receivable_id || null,
      );
      request.input(
        "accounts_downpayment_id",
        sql.Int,
        bpData.accounts_downpayment_id || null,
      );
      request.input(
        "vat_expiry_date",
        sql.Date,
        bpData.vat_expiry_date || null,
      );
      request.input("cr_expiry_date", sql.Date, bpData.cr_expiry_date || null);

      request.input(
        "selected_level1_id",
        sql.Int,
        bpData.selected_level1_id || null,
      );
      request.input(
        "selected_level2_id",
        sql.Int,
        bpData.selected_level2_id || null,
      );
      request.input(
        "selected_level3_id",
        sql.Int,
        bpData.selected_level3_id || null,
      );
      request.input(
        "selected_level4_id",
        sql.Int,
        bpData.selected_level4_id || null,
      );
      request.input(
        "selected_level5_id",
        sql.Int,
        bpData.selected_level5_id || null,
      );
      request.input("country_id", sql.Int, bpData.country_id || null);
      request.input("branch_showroom_id", sql.Int, bpData.branch_showroom_id || null);


      // .query("UPDATE shipping_type SET website = @code, name =@name where Id = @id");

      const result = await request.query(`
                INSERT INTO businesspartners (
                    code, code1, name, salutation, ordering_no, country_id, foreign_name, group_id, currency_id, federal_tax_id, telephone, mobile, fax, email,
                    website, password, shippingtype_id, industry_id, businesspartner_type_id, contact_person,
                    payment_terms_id, interest_arrears, price_list_id, total_discount, credit_limit, commitment_limit,
                    dunning_term_id, effective_discount_group_id, effective_price_id, bank_country_id, bank_name, bank_code,
                    account, swift_code, bank_account_name, branch, ctrl_int_id, iban, mandate_id, signature_date,
                    credit_card_type_id, credit_card_no, exp_date, id_no, avg_delay, priority_id, default_iban, holidays_id,
                    payment_dates, hb_country_id, hb_bank_id, hb_account_no, hb_branch, hb_iban, hb_swift_code, hb_control_no,
                    reference_details, payment_block, payment_block_id, single_payment, collection_authorization,
                    bank_charges_allocation_code_id, remarks, created_by, partner_type, lead_time, tax_applicable, vat_no, sales_emp_id, branch_showroom_id,
                    cr_no, accounts_downpayment_id, accounts_receivable_id, vat_expiry_date, cr_expiry_date, selected_level1_id, selected_level2_id, selected_level3_id, selected_level4_id, selected_level5_id
                ) VALUES (
                    @code, @code1, @name, @salutation, @ordering_no, @country_id, @foreign_name, @group_id, @currency_id, @federal_tax_id, @telephone, @mobile, @fax, @email,
                    @website, @password, @shippingtype_id, @industry_id, @businesspartner_type_id, @contact_person,
                    @payment_terms_id, @interest_arrears, @price_list_id, @total_discount, @credit_limit, @commitment_limit,
                    @dunning_term_id, @effective_discount_group_id, @effective_price_id, @bank_country_id, @bank_name, @bank_code,
                    @account, @swift_code, @bank_account_name, @branch, @ctrl_int_id, @iban, @mandate_id, @signature_date,
                    @credit_card_type_id, @credit_card_no, @exp_date, @id_no, @avg_delay, @priority_id, @default_iban, @holidays_id,
                    @payment_dates, @hb_country_id, @hb_bank_id, @hb_account_no, @hb_branch, @hb_iban, @hb_swift_code, @hb_control_no,
                    @reference_details, @payment_block, @payment_block_id, @single_payment, @collection_authorization,
                    @bank_charges_allocation_code_id, @remarks, @created_by,  @partner_type, @lead_time, @tax_applicable, @vat_no, @sales_emp_id, @branch_showroom_id, 
                    @cr_no, @accounts_downpayment_id, @accounts_receivable_id, @vat_expiry_date, @cr_expiry_date, @selected_level1_id, @selected_level2_id, @selected_level3_id, @selected_level4_id, @selected_level5_id
                ); SELECT SCOPE_IDENTITY() AS id`);

      const result1 = result.recordset[0];
      //await DocumentNumbering.updateNextNo(18, bpData.code1, req, transaction)
      //const result = await request.execute('dbo.InsertBusinessPartner');
      return result;
    } catch (error) {
      throw new Error(`Error creating branch: ${error.message}`);
    }
  }

  static async update(id, bpData, userId, req) {
    try {
      let pool = await getConnection(req);
      let request = pool.request();
      // Set input parameters for the stored procedure
      request.input("code", sql.NVarChar, bpData.code);
      request.input("code1", sql.NVarChar, bpData.code1);
      request.input("name", sql.NVarChar, bpData.name);
      request.input("salutation", sql.NVarChar(10), bpData.salutation || null);
      request.input("ordering_no", sql.NVarChar, bpData.ordering_no || null);
      request.input("foreign_name", sql.NVarChar, bpData.foreign_name || null);
      request.input("group_id", sql.Int, bpData.group_id || null);
      request.input("currency_id", sql.Int, bpData.currency_id || null);
      request.input(
        "federal_tax_id",
        sql.NVarChar,
        bpData.federal_tax_id || null,
      );
      request.input("telephone", sql.NVarChar, bpData.telephone || null);
      request.input("mobile", sql.NVarChar, bpData.mobile || null);
      request.input("fax", sql.NVarChar, bpData.fax || null);
      request.input("email", sql.NVarChar, bpData.email || null);
      request.input("website", sql.NVarChar, bpData.website || null);
      request.input("password", sql.NVarChar, bpData.password || null);
      request.input("shippingtype_id", sql.Int, bpData.shippingtype_id || null);
      request.input("industry_id", sql.Int, bpData.industry_id || null);
      request.input(
        "businesspartner_type_id",
        sql.Int,
        bpData.businesspartner_type_id || null,
      );
      request.input(
        "contact_person",
        sql.NVarChar,
        bpData.contact_person || null,
      );
      request.input("remarks", sql.NVarChar, bpData.remarks || null);
      request.input("operation", sql.NVarChar, "update" || null);
      request.input("id", sql.Int, id || null);
      request.input("user_id", sql.Int, userId); // Assuming this is the logged-in user ID
      request.input(
        "payment_terms_id",
        sql.Int,
        bpData.payment_terms_id || null,
      );
      request.input(
        "interest_arrears",
        sql.Float,
        bpData.interest_arrears || null,
      );
      request.input("price_list_id", sql.Int, bpData.price_list_id || null);
      request.input("total_discount", sql.Float, bpData.total_discount || null);
      request.input("credit_limit", sql.Int, bpData.credit_limit || null);
      request.input(
        "commitment_limit",
        sql.Int,
        bpData.commitment_limit || null,
      );
      request.input("dunning_term_id", sql.Int, bpData.dunning_term_id || null);
      request.input(
        "effective_discount_group_id",
        sql.Int,
        bpData.effective_discount_group_id || null,
      );
      request.input(
        "effective_price_id",
        sql.Int,
        bpData.effective_price_id || null,
      );
      request.input("bank_country_id", sql.Int, toInt(bpData.bank_country_id));


      request.input("bank_name", sql.NVarChar, bpData.bank_name || null);
      request.input("bank_code", sql.NVarChar, bpData.bank_code || null);
      request.input("account", sql.NVarChar, bpData.account || null);
      request.input("swift_code", sql.NVarChar, bpData.swift_code || null);
      request.input(
        "bank_account_name",
        sql.NVarChar,
        bpData.bank_account_name || null,
      );
      request.input("branch", sql.NVarChar, bpData.branch || null);
      request.input("ctrl_int_id", sql.NVarChar, bpData.ctrl_int_id || null);
      request.input("iban", sql.NVarChar, bpData.iban || null);
      request.input("mandate_id", sql.NVarChar, bpData.mandate_id || null);
      request.input("signature_date", sql.Date, bpData.signature_date || null);
      request.input(
        "credit_card_type_id",
        sql.Int,
        bpData.credit_card_type_id || null,
      );
      request.input(
        "credit_card_no",
        sql.NVarChar,
        bpData.credit_card_no || null,
      );
      request.input("exp_date", sql.Date, bpData.exp_date || null);
      request.input("id_no", sql.NVarChar, bpData.id_no || null);
      request.input("avg_delay", sql.NVarChar, bpData.avg_delay || null);
      request.input("priority_id", sql.Int, bpData.priority_id || null);
      request.input("default_iban", sql.NVarChar, bpData.default_iban || null);
      request.input("holidays_id", sql.Int, bpData.holidays_id || null);
      request.input("payment_dates", sql.Date, bpData.payment_dates || null);
      request.input("hb_country_id", sql.Int, bpData.hb_country_id || null);
      request.input("hb_bank_id", sql.Int, bpData.hb_bank_id || null);
      request.input(
        "hb_account_no",
        sql.NVarChar,
        bpData.hb_account_no || null,
      );
      request.input("hb_branch", sql.NVarChar, bpData.hb_branch || null);
      request.input("hb_iban", sql.NVarChar, bpData.hb_iban || null);
      request.input(
        "hb_swift_code",
        sql.NVarChar,
        bpData.hb_swift_code || null,
      );
      request.input(
        "hb_control_no",
        sql.NVarChar,
        bpData.hb_control_no || null,
      );
      request.input(
        "reference_details",
        sql.NVarChar,
        bpData.reference_details || null,
      );
      request.input("payment_block", sql.Int, bpData.payment_block || null);
      request.input(
        "payment_block_id",
        sql.Int,
        bpData.payment_block_id || null,
      );
      request.input("single_payment", sql.Int, bpData.single_payment || null);
      request.input(
        "collection_authorization",
        sql.Int,
        bpData.collection_authorization || null,
      );
      request.input(
        "bank_charges_allocation_code_id",
        sql.Int,
        bpData.bank_charges_allocation_code_id || null,
      );
      request.input("partner_type", sql.NVarChar, bpData.partner_type || null);
      request.input("lead_time", sql.Int, bpData.lead_time || null);
      request.input(
        "tax_applicable",
        sql.NVarChar,
        bpData.tax_applicable || null,
      );
      request.input("vat_no", sql.NVarChar, bpData.vat_no || null);
      request.input("sales_emp_id", sql.Int, bpData.sales_emp_id || null);
      request.input(
        "cr_no",
        sql.NVarChar,
        bpData.cr_no != null ? String(bpData.cr_no) : null,
      );
      request.input(
        "accounts_receivable_id",
        sql.Int,
        bpData.accounts_receivable_id || null,
      );
      request.input(
        "accounts_downpayment_id",
        sql.Int,
        bpData.accounts_downpayment_id || null,
      );
      request.input("is_active", sql.TinyInt, bpData.is_active);
      request.input("vat_expiry_date", sql.Date, bpData.vat_exp_date || null);
      request.input("cr_expiry_date", sql.Date, bpData.cr_exp_date || null);
      request.input(
        "selected_level1_id",
        sql.Int,
        bpData.selected_level1_id || null,
      );
      request.input(
        "selected_level2_id",
        sql.Int,
        bpData.selected_level2_id || null,
      );
      request.input(
        "selected_level3_id",
        sql.Int,
        bpData.selected_level3_id || null,
      );
      request.input(
        "selected_level4_id",
        sql.Int,
        bpData.selected_level4_id || null,
      );
      request.input(
        "selected_level5_id",
        sql.Int,
        bpData.selected_level5_id || null,
      );
      request.input("country_id", sql.Int, bpData.country_id || null);
      request.input("branch_showroom_id", sql.Int, bpData.branch_showroom_id || null);
      const result = await request.query(` UPDATE businesspartners
        SET
            [code] = @code,
            [code1] = @code1,
            [name] = @name,
            [salutation] = @salutation,
            [ordering_no] = @ordering_no,
            [country_id] = @country_id,
            [foreign_name] = @foreign_name,
            [group_id] = @group_id,
            [currency_id] = @currency_id,
            [federal_tax_id] = @federal_tax_id,
            [telephone] = @telephone,
            [mobile] = @mobile,
            [fax] = @fax,
            [email] = @email,
            [website] = @website,
            [password] = @password,
            [shippingtype_id] = @shippingtype_id,
            [industry_id] = @industry_id,
            [businesspartner_type_id] = @businesspartner_type_id,
            [contact_person] = @contact_person,
            [remarks] = @remarks,
			[payment_terms_id] = @payment_terms_id,
            [interest_arrears] = @interest_arrears,
            [price_list_id] = @price_list_id,
            [total_discount] = @total_discount,
            [credit_limit] = @credit_limit,
            [commitment_limit] = @commitment_limit,
            [dunning_term_id] = @dunning_term_id,
            [effective_discount_group_id] = @effective_discount_group_id,
            [effective_price_id] = @effective_price_id,
            [bank_country_id] = @bank_country_id,
            [bank_name] = @bank_name,
            [bank_code] = @bank_code,
            [account] = @account,
            [swift_code] = @swift_code,
            [bank_account_name] = @bank_account_name,
            [branch] = @branch,
            [ctrl_int_id] = @ctrl_int_id,
            [iban] = @iban,
            [mandate_id] = @mandate_id,
            [signature_date] = @signature_date,
            [credit_card_type_id] = @credit_card_type_id,
            [credit_card_no] = @credit_card_no,
            [exp_date] = @exp_date,
            [id_no] = @id_no,
            [avg_delay] = @avg_delay,
            [priority_id] = @priority_id,
            [default_iban] = @default_iban,
            [holidays_id] = @holidays_id,
            [payment_dates] = @payment_dates,
            [hb_country_id] = @hb_country_id,
            [hb_bank_id] = @hb_bank_id,
            [hb_account_no] = @hb_account_no,
            [hb_branch] = @hb_branch,
            [hb_iban] = @hb_iban,
            [hb_swift_code] = @hb_swift_code,
            [hb_control_no] = @hb_control_no,
            [reference_details] = @reference_details,
            [payment_block] = @payment_block,
            [payment_block_id] = @payment_block_id,
            [single_payment] = @single_payment,
            [collection_authorization] = @collection_authorization,
            [bank_charges_allocation_code_id] = @bank_charges_allocation_code_id,
			[partner_type] = @partner_type,
			[lead_time] = @lead_time,
            tax_applicable = @tax_applicable,
            [vat_no] = @vat_no,
            [sales_emp_id] = @sales_emp_id,
             [branch_showroom_id] = @branch_showroom_id, 
            [cr_no] = @cr_no,
            [accounts_receivable_id] = @accounts_receivable_id,
            [accounts_downpayment_id] = @accounts_downpayment_id,
			[is_active] = @is_active,
            vat_expiry_date = @vat_expiry_date,
            cr_expiry_date = @cr_expiry_date,
              [selected_level1_id] = @selected_level1_id,
            [selected_level2_id] = @selected_level2_id,
            [selected_level3_id] = @selected_level3_id,
            [selected_level4_id] = @selected_level4_id,
            [selected_level5_id] = @selected_level5_id,
            [updated_by] = @user_id
        WHERE
            [id] = @id;`);
      // const result = await request.execute('dbo.InsertBusinessPartner');
      // await DocumentNumbering.updateNextNo(18, bpData.code1);
      return result;
    } catch (error) {
      throw new Error(`Error updating BusinessPartner: ${error.message}`);
    }
  }

  static async getLastItem(code_type, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("code_type", sql.NVarChar, code_type)
        .query(
          `SELECT TOP 1 * FROM ${this.tableName} WHERE code1 = @code_type ORDER BY created_at DESC`,
        );
      return result.recordset[0];
    } catch (error) {
      throw new Error(
        `Error fetching the last maintenance carried out record: ${error.message}`,
      );
    }
  }

  static async getByPartnerName(name, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("name", sql.NVarChar, name)
        .query("SELECT * FROM businesspartners WHERE name = @name");
      console.log(`SELECT * FROM businesspartners WHERE name = ${name}`);
      console.log("id:", result.recordset[0]?.id);
      return result.recordset[0];
    } catch (error) {
      throw new Error(
        `Error fetching businesspartners by ID: ${error.message}`,
      );
    }
  }

  static async insertExcelData(data, tableName, userId, excelFilePath, req) {
    try {
      console.log(`Processing ${data.length} records...`);

      // Prepare records array for stored procedure
      const records = [];

      for (let i = 0; i < data.length; i++) {
        const row = data[i];

        // Map Excel columns to database fields
        let vat_no =
          row["GSTIN/UIN"] && row["GSTIN/UIN"].toString().trim() !== ""
            ? row["GSTIN/UIN"].toString().trim()
            : null;

        const businessPartnerData = {
          name:
            row["Buyer"] && row["Buyer"].toString().trim() !== ""
              ? row["Buyer"].toString().trim()
              : null,
          address:
            row["Buyer Address"] &&
              row["Buyer Address"].toString().trim() !== ""
              ? row["Buyer Address"].toString().trim()
              : null,
          consignee_address:
            row["Consignee Address"] &&
              row["Consignee Address"].toString().trim() !== ""
              ? row["Consignee Address"].toString().trim()
              : null,
          mobile:
            row["Phone Number"] && row["Phone Number"].toString().trim() !== ""
              ? row["Phone Number"].toString().trim()
              : null,
          city:
            row["City"] && row["City"].toString().trim() !== ""
              ? row["City"].toString().trim()
              : null,
          state:
            row["State"] && row["State"].toString().trim() !== ""
              ? row["State"].toString().trim()
              : null,
          vat_no: vat_no,
          partner_type:
            row["Partner Type"] && row["Partner Type"].toString().trim() !== ""
              ? row["Partner Type"].toString().trim()
              : "Customers",
        };

        records.push(businessPartnerData);
      }

      // Call single stored procedure for all records
      const result = await this.callBatchInsertStoredProcedure(
        records,
        userId,
        req,
      );

      // Parse results
      let results = [];
      if (result.results_json) {
        results = JSON.parse(result.results_json);
      }

      console.log(
        `Processing complete. Success: ${result.success_count}, Errors: ${result.error_count}`,
      );

      return {
        success: true,
        inserted: result.success_count,
        error_count: result.error_count,
        results: results,
        total_records: records.length,
      };
    } catch (error) {
      console.error("Error in insertExcelData:", error);
      console.error("Error stack:", error.stack);
      throw new Error(`Error inserting Excel data: ${error.message}`);
    }
  }

  static async generateExcelWithStatus(originalData, results) {
    try {
      // Create a map of results by row number (1-indexed)
      const resultsMap = new Map();
      results.forEach((result) => {
        resultsMap.set(result.row_number, result);
      });

      // Prepare new data array with status column
      const newData = [];

      // Add headers - preserve original headers and add new ones
      const originalHeaders = Object.keys(originalData[0]);
      const headers = [
        ...originalHeaders,
        "Import Status",
        "BP Code",
        "Error Message",
      ];
      newData.push(headers);

      // Add data rows with status
      originalData.forEach((row, index) => {
        const rowNumber = index + 1;
        const result = resultsMap.get(rowNumber);

        // Get original row values in the same order as headers
        const originalValues = originalHeaders.map((header) => row[header]);
        const newRow = [...originalValues];

        if (result) {
          if (result.status === "SUCCESS") {
            newRow.push("SUCCESS");
            newRow.push(result.code || "");
            newRow.push("");
          } else if (result.status === "DUPLICATE") {
            newRow.push("DUPLICATE");
            newRow.push("");
            newRow.push(
              result.error_message || "Duplicate record (same name and mobile)",
            );
          } else if (result.status === "ERROR") {
            newRow.push("FAILED");
            newRow.push("");
            newRow.push(result.error_message || "Validation or system error");
          } else {
            newRow.push("FAILED");
            newRow.push("");
            newRow.push(result.error_message || "Unknown error");
          }
        } else {
          newRow.push("UNKNOWN");
          newRow.push("");
          newRow.push("No result returned from database");
        }

        newData.push(newRow);
      });

      // Create worksheet
      const ws = XLSX.utils.aoa_to_sheet(newData);

      // Auto-size columns
      const colWidths = headers.map((header) => ({
        wch: Math.max(header.length, 15),
      }));
      ws["!cols"] = colWidths;

      // Style the header row (optional)
      const headerRange = XLSX.utils.decode_range(ws["!ref"]);
      for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
        const address = XLSX.utils.encode_cell({ r: 0, c: C });
        if (!ws[address]) continue;
        ws[address].s = {
          font: { bold: true, sz: 12 },
          fill: { fgColor: { rgb: "FFE0E0E0" } },
        };
      }

      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Business Partners Import Result");

      // Generate buffer
      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

      return buffer;
    } catch (error) {
      console.error("Error generating Excel with status:", error);
      throw new Error(`Error generating Excel file: ${error.message}`);
    }
  }

  static async callBatchInsertStoredProcedure(records, userId, req) {
    try {
      const pool = await getConnection(req);

      // Convert records to JSON string
      const recordsJson = JSON.stringify(records);

      // Create request and call stored procedure
      const result = await pool
        .request()
        .input("records", sql.NVarChar(sql.MAX), recordsJson)
        .input("user_id", sql.Int, userId)
        .output("success_count", sql.Int)
        .output("error_count", sql.Int)
        .output("results_json", sql.NVarChar(sql.MAX))
        .execute("sp_InsertBusinessPartnerBatch");

      return {
        success_count: result.output.success_count,
        error_count: result.output.error_count,
        results_json: result.output.results_json,
      };
    } catch (error) {
      console.error("Error calling batch stored procedure:", error);
      throw new Error(`Error in batch stored procedure: ${error.message}`);
    }
  }

  // getAccountBalance(id, req) {
  //     return new Promise(async (resolve, reject) => {
  //         try {
  //             const pool = await getConnection(req);
  //             const result = await pool.request()
  //                 .input('id', sql.Int, id)
  //                 .query(`SELECT dbo.GetBusinessPartnerBalance(@id) AS balance`);
  //             resolve(result.recordset[0].balance);
  //         } catch (error) {
  //             reject(new Error(`Error fetching account balance: ${error.message}`));
  //         }
  //     });
  // }

  static async getAccountBalance(bp_id, control_account_id, req) {
    try {
      const pool = await getConnection(req);
      const businessPartner = await BusinessPartner.getById(bp_id, req);

      if (!businessPartner) return 0;

      let balance = 0;
      const invoiceResult = await pool
        .request()
        .input("customer_id", sql.Int, bp_id)
        .input("control_account_id", sql.Int, control_account_id).query(`
    SELECT 
    COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0) AS account_balance
FROM journal_entry je  
INNER JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
WHERE jea.gl_account_id = @customer_id
  AND jea.control_account_id = @control_account_id;
           
        `);

      let account_balance = invoiceResult.recordset[0]?.account_balance || 0;
      // For CUSTOMERS
      // if (businessPartner.partner_type === 'Customer') {

      //   const invoiceResult = await pool
      //     .request()
      //     .input('customer_id', sql.Int, bp_id)
      //     .query(`
      //       SELECT
      //         COALESCE(SUM(jea.debit - jea.credit), 0) as account_balance
      //       FROM  JOIN journal_entry je ON si.journal_id = je.id
      //       INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      //       WHERE jea.gl_account_id = @customer_id and jea.control_account_id = @control_account_id
      //       AND (jea.remarks LIKE 'vendor' or jea.remarks LIKE 'customer')

      //     `);

      //   let account_balance = invoiceResult.recordset[0]?.account_balance || 0;

      // //   const paymentResult = await pool
      // //     .request()
      // //     .input('customer_id', sql.Int, bp_id)
      // //     .query(`
      // //       SELECT
      // //         COALESCE(SUM(jea.credit - jea.debit), 0) as payment_balance
      // //       FROM incoming_payments ip
      // //       INNER JOIN journal_entry je ON ip.journal_id = je.id
      // //       INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      // //       WHERE ip.vendor_id = @customer_id
      // //       AND ip.bp_type = 1
      // //       AND ip.status = 'approved'
      // //       AND je.is_active = 1
      // //     `);

      // //   let paymentBalance = paymentResult.recordset[0]?.payment_balance || 0;

      // //   balance = invoiceBalance - paymentBalance;

      //   console.log(`Customer ${bp_id} balance calculation:`, {
      //     // invoice_balance: invoiceBalance,
      //     account_balance : account_balance
      //     // payment_balance_from_journal: paymentBalance,
      //     // net_balance: balance
      //   });
      // }

      // // For VENDORS
      // else if (businessPartner.partner_type === 'Vendor') {

      //   const invoiceResult = await pool
      //     .request()
      //     .input('vendor_id', sql.Int, bp_id)
      //     .query(`
      //       SELECT
      //         COALESCE(SUM(jea.credit - jea.debit), 0) as invoice_balance
      //       FROM purchase_invoice pi
      //       INNER JOIN journal_entry je ON pi.journal_id = je.id
      //       INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      //       WHERE pi.vendor_id = @vendor_id
      //       AND pi.is_active = 1
      //       AND pi.status NOT IN ('cancelled', 'draft')
      //       AND je.is_active = 1
      //     `);

      //   let invoiceBalance = invoiceResult.recordset[0]?.invoice_balance || 0;

      //   const paymentResult = await pool
      //     .request()
      //     .input('vendor_id', sql.Int, bp_id)
      //     .query(`
      //       SELECT
      //         COALESCE(SUM(jea.debit - jea.credit), 0) as payment_balance
      //       FROM outgoing_payments op
      //       INNER JOIN journal_entry je ON op.journal_id = je.id
      //       INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      //       WHERE op.vendor_id = @vendor_id
      //       AND op.bp_type = 2  -- Vendor
      //       AND op.status = 'approved'
      //       AND je.is_active = 1
      //     `);

      //   let paymentBalance = paymentResult.recordset[0]?.payment_balance || 0;

      //   balance = invoiceBalance - paymentBalance;

      //   console.log(`Vendor ${bp_id} balance calculation:`, {
      //     invoice_balance: invoiceBalance,
      //     payment_balance_from_journal: paymentBalance,
      //     net_balance: balance
      //   });
      // }

      return account_balance;
    } catch (error) {
      console.error("Error calculating account balance:", error);
      return 0;
    }
  }

  // static async getAccountBalance(bp_id, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const businessPartner = await BusinessPartner.getById(bp_id, req);

  //     if (!businessPartner) return 0;

  //     let balance = 0;

  //     if (businessPartner.partner_type === 'Customer') {

  //       const result = await pool
  //         .request()
  //         .input('customer_id', sql.Int, bp_id)
  //         .query(`
  //           SELECT
  //             COALESCE(SUM(jea.debit), 0) as total_debits,
  //             COALESCE(SUM(jea.credit), 0) as total_credits,
  //             COALESCE(SUM(jea.debit - jea.credit), 0) as net_balance,
  //             COUNT(DISTINCT si.id) as invoice_count,
  //             COUNT(DISTINCT je.id) as journal_count,
  //             COUNT(jea.id) as transaction_count
  //           FROM businesspartners bp
  //           LEFT JOIN sales_invoice si ON si.customer_id = bp.id
  //             AND si.is_active = 1
  //             AND si.status NOT IN ('cancelled', 'draft')
  //           LEFT JOIN journal_entry je ON si.journal_id = je.id
  //             AND je.is_active = 1
  //           LEFT JOIN journal_entry_accounting jea ON je.id = jea.journal_id
  //           WHERE bp.id = @customer_id
  //           GROUP BY bp.id, bp.name, bp.partner_type
  //         `);

  //       balance = result.recordset[0]?.net_balance || 0;
  //       console.log(`Customer ${bp_id} balance details:`, {
  //         total_debits: result.recordset[0]?.total_debits,
  //         total_credits: result.recordset[0]?.total_credits,
  //         net_balance: balance,
  //         invoice_count: result.recordset[0]?.invoice_count,
  //         journal_count: result.recordset[0]?.journal_count,
  //         transaction_count: result.recordset[0]?.transaction_count
  //       });
  //     }

  //     else if (businessPartner.partner_type === 'Vendor') {

  //       const result = await pool
  //         .request()
  //         .input('vendor_id', sql.Int, bp_id)
  //         .query(`
  //           SELECT
  //             COALESCE(SUM(jea.credit), 0) as total_credits,
  //             COALESCE(SUM(jea.debit), 0) as total_debits,
  //             COALESCE(SUM(jea.credit - jea.debit), 0) as net_balance,
  //             COUNT(DISTINCT pi.id) as invoice_count,
  //             COUNT(DISTINCT je.id) as journal_count,
  //             COUNT(jea.id) as transaction_count
  //           FROM businesspartners bp
  //           LEFT JOIN purchase_invoice pi ON pi.vendor_id = bp.id
  //             AND pi.is_active = 1
  //             AND pi.status NOT IN ('cancelled', 'draft')
  //           LEFT JOIN journal_entry je ON pi.journal_id = je.id
  //             AND je.is_active = 1
  //           LEFT JOIN journal_entry_accounting jea ON je.id = jea.journal_id
  //           WHERE bp.id = @vendor_id
  //           GROUP BY bp.id, bp.name, bp.partner_type
  //         `);

  //       balance = result.recordset[0]?.net_balance || 0;
  //       console.log(`Vendor ${bp_id} balance details:`, {
  //         total_credits: result.recordset[0]?.total_credits,
  //         total_debits: result.recordset[0]?.total_debits,
  //         net_balance: balance,
  //         invoice_count: result.recordset[0]?.invoice_count,
  //         journal_count: result.recordset[0]?.journal_count,
  //         transaction_count: result.recordset[0]?.transaction_count
  //       });
  //     }

  //     return balance;

  //   } catch (error) {
  //     console.error('Error calculating account balance:', error);
  //     return 0;
  //   }
  // }
}

module.exports = BusinessPartner;
