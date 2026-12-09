const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class SalesQuotation {
  static tablename = 'sales_quotation';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('customer_id', sql.Int, data.customer_id)
        .input('quotation_no', sql.NVarChar, data.quotation_no)
        .input('status', sql.NVarChar, data.status)
        .input('quotation_date', sql.Date, data.quotation_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('freight', sql.Float, data.freight)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('standard_price', sql.Float, data.standard_price || null)
        .input('revision_id', sql.Int, data.revision_id || 0)
        .input('terms_conditions', sql.NVarChar(sql.MAX), data.terms_conditions || null)
        .input('convert_currency_id', sql.Int, data.convert_currency_id || null)
        .input('convert_currency_rate', sql.Float, data.convert_currency_rate || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('special_discount_percent', sql.Float, parseFloat(data.special_discount_percent) || 0)
          .input('tele_caller_name', sql.NVarChar, data.tele_caller_name || null)
      .input('referred_by', sql.NVarChar, data.referred_by || null)
      .input('referral_contact', sql.NVarChar, data.referral_contact || null)
.input('special_discount', sql.Float, parseFloat(data.special_discount) || 0)
        .input('lead_time', sql.NVarChar, data.lead_time || null)
           .input('enquiry_id', sql.Int, data.enquiry_id || null)  
      .input('enquiry_no', sql.NVarChar, data.enquiry_no || null)
          .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .query(`INSERT INTO sales_quotation (
          customer_id, quotation_no, status, quotation_date, valid_until, name, contact_person_id, customer_ref_no,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, narration, created_by, freight, branch_id, currency_id, sales_type, project_name,   posting_date, due_date, currency_type, revision_id, terms_conditions,
          convert_currency_id, convert_currency_rate,exchange_rate, special_discount_percent, special_discount, lead_time, enquiry_id, enquiry_no, branch_showroom_id, tele_caller_name, referred_by, referral_contact
        ) VALUES (
          @customer_id, @quotation_no, @status, @quotation_date, @valid_until, @name, @contact_person_id, @customer_ref_no,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @freight, @branch_id, @currency_id, @sales_type, @project_name,   @posting_date, @due_date, @currency_type, @revision_id, @terms_conditions,
          @convert_currency_id, @convert_currency_rate,@exchange_rate, @special_discount_percent, @special_discount, @lead_time, @enquiry_id, @enquiry_no, @branch_showroom_id, @tele_caller_name, @referred_by, @referral_contact
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales quotation: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM sales_quotation');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT sq.* 
                FROM sales_quotation sq 
                WHERE sq.customer_id = @customer_id 
                  AND sq.status = 'Open'
                  AND NOT EXISTS (
                    SELECT 1 
                    FROM approval_inbox ai 
                    WHERE ai.document_type = 'Sales Quotation' 
                      AND ai.document_id = sq.id 
                      AND ai.status = 'Rejected'
                      AND ai.id = (
                        SELECT MAX(ai2.id) 
                        FROM approval_inbox ai2 
                        WHERE ai2.document_type = 'Sales Quotation' 
                          AND ai2.document_id = sq.id
                      )
                  )`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_quotation: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT quotation_no FROM sales_quotation   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales quotation: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
    A.[id],
    A.[customer_id],
    A.[quotation_no],
    A.[status],
    FORMAT(A.quotation_date, 'yyyy-MM-dd') AS [quotation_date],
    FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
    FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
    FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
    A.[name],
    A.[contact_person_id],
    A.[payment_term_id],
    A.[bp_project_id],
    A.[sales_emp_id],
    A.[owner_id],
    A.[sub_total],
    A.[discount_percent],
    A.[discount],
    A.[tax],
    A.[total],
    A.[remarks],
    A.[narration],
    A.[created_by],
    A.[created_at],
    A.[updated_by],
    A.[updated_at],
    A.[customer_ref_no],
    A.[round_off],
    A.[freight],
    A.[branch_id],
    A.[currency_id],
    A.[currency_type],
    A.[gross_amount],
    A.[freight_tax_amount],
    A.[sales_type],
    A.[project_name],
    A.[lead_time],
    A.[enquiry_id],
    A.[enquiry_no],

    A.[is_active],
    A.[revision_id],
    A.[convert_currency_id],
    A.[convert_currency_rate],
    A.[terms_conditions]
,A.exchange_rate, A.branch_showroom_id, A.special_discount_percent,
    A.special_discount,
     A.tele_caller_name,
    A.referred_by,
    A.referral_contact
,B.branch_name AS BranchName
	,C.name AS PaymentName
  ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
  ,E.name AS CurrencyName
   ,F.name AS ConvertCurrencyName
   , CONCAT(G.first_name, ' ', G.last_name) AS SalesEmployeeName
FROM sales_quotation AS A
LEFT JOIN branch AS B ON B.id=A.branch_id
LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
LEFT JOIN currency AS E ON E.id=A.currency_id
LEFT JOIN currency AS F ON F.id = A.convert_currency_id
LEFT JOIN employee AS G ON G.id = A.sales_emp_id
WHERE A.id = @id;
`);
      const parentData = result.recordset[0];
      if (parentData) {
 
  const subTotal = parentData.sub_total || 0;
  const discount = parentData.discount || 0;
  parentData.gross_amount = subTotal - discount;
}

          if (parentData && parentData.customer_id) {
            const customerResult = await pool.request()
              .input("customer_id", sql.Int, parentData.customer_id)
              .query(`SELECT bp.*, 
              (SELECT * FROM bp_contact_person WHERE bp_id = bp.id FOR JSON PATH) AS contactPersonsJson
              FROM businesspartners bp
              WHERE bp.id = @customer_id`);

            const customer = customerResult.recordset[0] || null;
            if (customer) {
              customer.contactPersons = customer.contactPersonsJson 
              ? JSON.parse(customer.contactPersonsJson) 
              : [];
              delete customer.contactPersonsJson;
            }
           parentData.customer = customer;
          }      
          return parentData;
        } catch (error) {
          throw new Error(`Error fetching sales enquiry: ${error.message}`);
        }
      }

  static async update(id, data, req, transaction) {
    try {
      console.log(" data.round_off :", data.round_off)
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request //pool.request()
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('quotation_no', sql.NVarChar, data.quotation_no)
        .input('status', sql.NVarChar, data.status)
        .input('quotation_date', sql.Date, data.quotation_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no || null)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || 0.0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('lead_time', sql.NVarChar, data.lead_time || null)
        .input('revision_id', sql.Int, data.revision_id || 0)
        .input('terms_conditions', sql.NVarChar(sql.MAX), data.terms_conditions || null)
        .input('convert_currency_id', sql.Int, data.convert_currency_id || null)
        .input('convert_currency_rate', sql.Float, data.convert_currency_rate || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
           .input('special_discount_percent', sql.Float, parseFloat(data.special_discount_percent) || 0)
.input('special_discount', sql.Float, parseFloat(data.special_discount) || 0)
          .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
            .input('enquiry_id', sql.Int, data.enquiry_id || null)
      .input('enquiry_no', sql.NVarChar, data.enquiry_no || null)
        .input('tele_caller_name', sql.NVarChar, data.tele_caller_name || null)
      .input('referred_by', sql.NVarChar, data.referred_by || null)
      .input('referral_contact', sql.NVarChar, data.referral_contact || null)
        .query(`UPDATE sales_quotation SET
          customer_id = @customer_id, quotation_no = @quotation_no, status = @status, quotation_date = @quotation_date,
          valid_until = @valid_until, name = @name, contact_person_id = @contact_person_id, customer_ref_no = @customer_ref_no,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off = @round_off, total = @total, remarks = @remarks, narration = @narration, is_active = @is_active,
          updated_by = @updated_by , freight=@freight,  branch_id = @branch_id, currency_id = @currency_id, gross_amount = @gross_amount, 
          freight_tax_amount = @freight_tax_amount, sales_type = @sales_type, project_name = @project_name, lead_time = @lead_time, posting_date = @posting_date, due_date = @due_date,
          currency_type = @currency_type, revision_id = @revision_id, terms_conditions = @terms_conditions, 
          convert_currency_id = @convert_currency_id, convert_currency_rate = @convert_currency_rate,exchange_rate=@exchange_rate, special_discount_percent = @special_discount_percent, special_discount = @special_discount, branch_showroom_id = @branch_showroom_id, enquiry_id = @enquiry_id, enquiry_no = @enquiry_no,   
        tele_caller_name = @tele_caller_name, referred_by = @referred_by, referral_contact = @referral_contact
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales quotation: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request //pool.request()
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar, status)
        .input('updated_by', sql.Int, userId)

        .query(`UPDATE ${this.tablename} SET
          status = @status,  
         updated_by = @updated_by
       WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM sales_quotation WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting sales quotation: ${error.message}`);
    }
  }



// static async getAllSearch(dataFilter, req) {
//   const startTime = Date.now();
//   console.log("⏱️ getAllSearch START at:", new Date().toISOString());

//   try {
//     console.log("dataFilter:", dataFilter);
//     const pool = await getConnection(req);

//     // Fetch employee's department to check if they are Admin/Management
//     let isAdminOrManagement = false;
//     if (dataFilter.employee_id && dataFilter.employee_id !== null) {
//       const deptResult = await pool
//         .request()
//         .input("empId", sql.Int, dataFilter.employee_id)
//         .query(`SELECT department_id FROM employee WHERE id = @empId`);

//       const departmentId = deptResult.recordset[0]?.department_id;
//       console.log(
//         `👤 Employee ID: ${dataFilter.employee_id} | Department ID: ${departmentId}`,
//       );

//       isAdminOrManagement = [1002, 1016].includes(Number(departmentId));
//       console.log(`🔐 Is Admin/Management: ${isAdminOrManagement}`);
//     }

//     let query = `
//       SELECT sq.*, 
//         bd.branch_name AS branch_name,
//         CONCAT(se.first_name, ' ', se.last_name) AS executive_name
//       FROM ${this.tablename} sq
//       LEFT JOIN employee se ON sq.sales_emp_id = se.id
//       LEFT JOIN branch bd ON sq.branch_id = bd.id
//       WHERE 1=1
//     `;

//     let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;

//     let request = pool.request();

//     // Add employee_id filter ONLY if NOT Management (1002) or Admin (1016)
//     if (
//       !isAdminOrManagement &&
//       dataFilter.employee_id &&
//       dataFilter.employee_id !== null
//     ) {
//       query += ` AND sq.sales_emp_id = @employeeId`;
//       countQuery += ` AND sales_emp_id = @employeeId`;
//       request.input("employeeId", sql.Int, dataFilter.employee_id);
//       console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
//     } else if (isAdminOrManagement) {
//       console.log("✅ Admin/Management user — returning all sales quotations");
//     }

//     // Add date range filter
//     if (dataFilter.startDate && dataFilter.startDate !== "") {
//       query += ` AND sq.quotation_date >= @startDate`;
//       countQuery += ` AND quotation_date >= @startDate`;
//       request.input("startDate", sql.Date, dataFilter.startDate);
//       console.log("✅ Added start date filter:", dataFilter.startDate);
//     }

//     if (dataFilter.endDate && dataFilter.endDate !== "") {
//       query += ` AND sq.quotation_date <= @endDate`;
//       countQuery += ` AND quotation_date <= @endDate`;
//       request.input("endDate", sql.Date, dataFilter.endDate);
//       console.log("✅ Added end date filter:", dataFilter.endDate);
//     }

//     // Apply quotation_no filter only if it's provided
//     if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
//       query += ` AND sq.quotation_no = @quotation_no`;
//       countQuery += ` AND quotation_no = @quotation_no`;
//       request.input("quotation_no", sql.Int, dataFilter.search);
//       console.log("✅ Added search filter:", dataFilter.search);
//     }

//     // Apply status filter only if it's not 'All'
//     if (dataFilter.status && dataFilter.status !== "" && dataFilter.status !== 'All') {
//       query += ` AND sq.status = @status`;
//       countQuery += ` AND status = @status`;
//       request.input("status", sql.NVarChar, dataFilter.status);
//       console.log("✅ Added status filter:", dataFilter.status);
//     }

//     console.log(
//       "⏱️ About to execute COUNT query at:",
//       new Date().toISOString(),
//     );
//     const countStart = Date.now();
//     const countResult = await request.query(countQuery);
//     console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

//     const totalRecords = countResult.recordset[0].totalRecords;
//     console.log(`📊 Total records matching filter: ${totalRecords}`);

//     // If no records, return early
//     if (totalRecords === 0) {
//       console.log("⚠️ No records found, returning empty result");
//       return {
//         records: [],
//         totalPages: 0,
//         totalRecords: 0,
//         currentPage: dataFilter.currentPage || 1,
//         perPage: dataFilter.perPage || 50,
//       };
//     }

//     // Calculate pagination
//     const perPage = dataFilter.perPage || 50;
//     const currentPage = dataFilter.currentPage || 1;
//     const offset = (currentPage - 1) * perPage;

//     query += ` ORDER BY sq.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
//     request
//       .input("offset", sql.Int, offset)
//       .input("perPage", sql.Int, perPage);

//     console.log(
//       "⏱️ About to execute MAIN query at:",
//       new Date().toISOString(),
//     );
//     const mainStart = Date.now();
//     const result = await request.query(query);
//     console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

//     console.log(
//       `✅ Found ${result.recordset.length} records out of ${totalRecords} total`,
//     );
//     console.log(`⏱️ TOTAL getAllSearch time: ${Date.now() - startTime}ms`);

//     return {
//       records: result.recordset,
//       totalPages: Math.ceil(totalRecords / perPage),
//       totalRecords: totalRecords,
//       currentPage: currentPage,
//       perPage: perPage,
//     };
//   } catch (err) {
//     console.error('Error retrieving sales quotations:', err);
//     console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
//     throw new Error('Error retrieving sales quotations');
//   }
// }

static async getAllSearch(dataFilter, req) {
  const startTime = Date.now();
  console.log("⏱️ getAllSearch START at:", new Date().toISOString());

  try {
    console.log("dataFilter:", dataFilter);
    const pool = await getConnection(req);

    // Fetch employee's department to check if they are Admin/Management
    // let isAdminOrManagement = false;
    // if (dataFilter.employee_id && dataFilter.employee_id !== null) {
    //   const deptResult = await pool
    //     .request()
    //     .input("empId", sql.Int, dataFilter.employee_id)
    //     .query(`SELECT department_id FROM employee WHERE id = @empId`);

    //   const departmentId = deptResult.recordset[0]?.department_id;
    //   console.log(
    //     `👤 Employee ID: ${dataFilter.employee_id} | Department ID: ${departmentId}`,
    //   );

    //   isAdminOrManagement = [1002, 1016].includes(Number(departmentId));
    //   console.log(`🔐 Is Admin/Management: ${isAdminOrManagement}`);
    // }

    let isAdminOrManagement = false;
    if (dataFilter.employee_id && dataFilter.employee_id !== null) {
      const deptResult = await pool
        .request()
        .input("empId", sql.Int, dataFilter.employee_id)
        .query(`SELECT department_id FROM employee WHERE id = @empId`);
      const departmentId = deptResult.recordset[0]?.department_id;
      console.log(
        `👤 Employee ID: ${dataFilter.employee_id} | Department ID: ${departmentId}`,
      );
      isAdminOrManagement =
        [1002, 1016].includes(Number(departmentId)) ||
        Number(dataFilter.employee_id) === 563;
      console.log(`🔐 Is Admin/Management: ${isAdminOrManagement}`);
    }

    let query = `
      SELECT sq.*, 
        bd.name AS branch_name,
        cd.company_name AS company_name,
        CONCAT(se.first_name, ' ', se.last_name) AS executive_name,
        bp.code AS customer_code
      FROM ${this.tablename} sq
      LEFT JOIN employee se ON sq.sales_emp_id = se.id
      LEFT JOIN branch_details bd ON sq.branch_showroom_id = bd.id
      LEFT JOIN company_details cd ON sq.branch_id = cd.id
      LEFT JOIN businesspartners bp ON bp.id = sq.customer_id
      WHERE 1=1
    `;

    // let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
    let countQuery = `
      SELECT COUNT(*) AS totalRecords 
      FROM ${this.tablename} sq
      LEFT JOIN employee se ON sq.sales_emp_id = se.id
      LEFT JOIN branch_details bd ON sq.branch_showroom_id = bd.id
      LEFT JOIN company_details cd ON sq.branch_id = cd.id
      WHERE 1=1
    `;

    let request = pool.request();

    // Add employee_id filter ONLY if NOT Management (1002) or Admin (1016)
    if (
      !isAdminOrManagement &&
      dataFilter.employee_id &&
      dataFilter.employee_id !== null
    ) {
      query += ` AND sq.sales_emp_id = @employeeId`;
      countQuery += ` AND sq.sales_emp_id = @employeeId`;
      request.input("employeeId", sql.Int, dataFilter.employee_id);
      console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
    } else if (isAdminOrManagement) {
      console.log("✅ Admin/Management user — returning all sales quotations");
    }

    // Add date range filter
    if (dataFilter.startDate && dataFilter.startDate !== "") {
      query += ` AND sq.quotation_date >= @startDate`;
      countQuery += ` AND sq.quotation_date >= @startDate`;
      request.input("startDate", sql.Date, dataFilter.startDate);
      console.log("✅ Added start date filter:", dataFilter.startDate);
    }

    if (dataFilter.endDate && dataFilter.endDate !== "") {
      query += ` AND sq.quotation_date <= @endDate`;
      countQuery += ` AND sq.quotation_date <= @endDate`;
      request.input("endDate", sql.Date, dataFilter.endDate);
      console.log("✅ Added end date filter:", dataFilter.endDate);
    }

    // Apply quotation_no filter only if it's provided
    // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
    //   query += ` AND sq.quotation_no = @quotation_no`;
    //   countQuery += ` AND quotation_no = @quotation_no`;
    //   request.input("quotation_no", sql.Int, dataFilter.search);
    //   console.log("✅ Added search filter:", dataFilter.search);
    // }
  if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
    const searchClause = `
    AND (
      sq.quotation_no LIKE @search
      OR sq.name LIKE @search
      OR sq.customer_ref_no LIKE @search
      OR cd.company_name LIKE @search
      OR bd.name LIKE @search
      OR CONCAT(se.first_name, ' ', se.last_name) LIKE @search
    )
  `;
    query += searchClause;
    countQuery += searchClause;
    request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
    console.log("✅ Added search filter:", dataFilter.search);
}

    // Apply status filter only if it's not 'All'
    if (dataFilter.status && dataFilter.status !== "" && dataFilter.status !== 'All') {
      query += ` AND sq.status = @status`;
      countQuery += ` AND sq.status = @status`;
      request.input("status", sql.NVarChar, dataFilter.status);
      console.log("✅ Added status filter:", dataFilter.status);
    }

    console.log(
      "⏱️ About to execute COUNT query at:",
      new Date().toISOString(),
    );
    const countStart = Date.now();
    const countResult = await request.query(countQuery);
    console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

    const totalRecords = countResult.recordset[0].totalRecords;
    console.log(`📊 Total records matching filter: ${totalRecords}`);

    // If no records, return early
    if (totalRecords === 0) {
      console.log("⚠️ No records found, returning empty result");
      return {
        records: [],
        totalPages: 0,
        totalRecords: 0,
        currentPage: dataFilter.currentPage || 1,
        perPage: dataFilter.perPage || 50,
      };
    }

    // Calculate pagination
    const perPage = dataFilter.perPage || 50;
    const currentPage = dataFilter.currentPage || 1;
    const offset = (currentPage - 1) * perPage;

    query += ` ORDER BY sq.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
    request
      .input("offset", sql.Int, offset)
      .input("perPage", sql.Int, perPage);

    console.log(
      "⏱️ About to execute MAIN query at:",
      new Date().toISOString(),
    );
    const mainStart = Date.now();
    const result = await request.query(query);
    console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

    console.log(
      `✅ Found ${result.recordset.length} records out of ${totalRecords} total`,
    );
    console.log(`⏱️ TOTAL getAllSearch time: ${Date.now() - startTime}ms`);

    return {
      records: result.recordset,
      totalPages: Math.ceil(totalRecords / perPage),
      totalRecords: totalRecords,
      currentPage: currentPage,
      perPage: perPage,
    };
  } catch (err) {
    console.error('Error retrieving sales quotations:', err);
    console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
    throw new Error('Error retrieving sales quotations');
  }
}

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('sq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM sales_quotation AS A
      //             JOIN sales_quotation_items AS B ON A.id = B.quotation_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, B.base_id`

      let query = `SELECT concat('sq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
        FROM vw_sales_quotation AS A
        
        WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
        GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase quotation item by indent_id ID:', err);
      throw new Error('Error fetching purchase quotation item by indent_id ID');
    }
  }

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('sq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM sales_quotation AS A
      //             JOIN sales_quotation_items AS B ON A.id = B.quotation_id
      //             WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, B.base_id`


      let query = `SELECT concat('sq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
        FROM vw_sales_quotation AS A
        
        WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
        GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase quotation item by indent_id ID:', err);
      throw new Error('Error fetching purchase quotation item by indent_id ID');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT A.[id],
              A.[customer_id],
              A.[quotation_no],
              A.[status],
              FORMAT(A.quotation_date, 'yyyy-MM-dd') AS [quotation_date],
              FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
              FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
              FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
              A.[name],
              A.[contact_person_id],
              A.[payment_term_id],
              A.[bp_project_id],
              A.[sales_emp_id],
              A.[owner_id],
              A.[sub_total],
            
              A.[discount_percent],
              A.[discount],
              A.[tax],
              A.[total],
              A.[remarks],
              A.[narration],
              A.[created_by],
              A.[created_at],
              A.[updated_by],
              A.[updated_at],
              A.[customer_ref_no],
              A.[round_off],
              A.[freight],
              A.[branch_id],
              A.[currency_id],
              A.[currency_type],
              A.[gross_amount],
              A.[freight_tax_amount],
              A.[sales_type],
              A.[project_name],
              A.[lead_time],
              A.[enquiry_id],
              A.[enquiry_no],
              A.[is_active],
              A.[revision_id],
              A.[convert_currency_id],
              A.[convert_currency_rate],
              A.[terms_conditions]
          ,A.exchange_rate, A.branch_showroom_id,
    A.special_discount_percent,
    A.special_discount,
     A.tele_caller_name,
    A.referred_by,
    A.referral_contact,
          ,B.branch_name AS BranchName
            ,C.name AS PaymentName
            ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
            ,E.name AS CurrencyName
            ,F.name AS ConvertCurrencyName
            FROM ${this.tablename} AS A
          LEFT JOIN branch AS B ON B.id=A.branch_id
          LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
          LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
          LEFT JOIN currency AS E ON E.id=A.currency_id
          LEFT JOIN currency AS F ON F.id = A.convert_currency_id

        WHERE A.quotation_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Sales Quotation' as document_name, A.id as document_id, A.quotation_no as document_no, A.quotation_date as document_date, A.total, A.discount_percent, A.tax
                    FROM ${this.tablename} AS A
                    WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    ORDER BY A.id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching ${this.tablename} item by  IDs:', err);
      throw new Error(`Error fetching ${this.tablename} item by IDs`);
    }
  }

  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      quotation_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      quotation_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      quotation_no AS last_document_no
                  FROM ${this.tablename}
                  ORDER BY id DESC
              ),
              document_format AS (
                  SELECT  
                      TOP 1 CONCAT(
                          prefix, 
                          CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                          seperator, 
                          RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                          CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                      ) AS document_no 
                  FROM document_numbering 
                  WHERE document_id = 36 ORDER BY id DESC
                  UNION ALL
                   SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 36 
                    ) ORDER BY id DESC
              ),
              -- Main query that handles empty results
              final_result AS (
                  SELECT 
                      doc.id AS current_id,
                      doc.current_document_no,
                      doc.prev_id AS previous_id,
                      doc.previous_document_no,
                      doc.next_id,
                      doc.next_document_no,
                      first.first_id,
                      first.first_document_no,
                      last.last_id,
                      last.last_document_no,
                      df.document_no as next_new_document_no
                      
                  FROM first_invoice first
                  CROSS JOIN last_invoice last
                  CROSS JOIN document_format df
                  LEFT JOIN (
                      SELECT 
                          curr.id,
                          curr.document_no as current_document_no,
                          prev.id AS prev_id,
                          prev.document_no AS previous_document_no,
                          nxt.id AS next_id,
                          nxt.document_no AS next_document_no
                      FROM ranked_invoices curr 
                      LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
                      LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
                      WHERE curr.id = @document_id
                  ) AS doc ON 1=1
              )
              SELECT 
                  current_id,
                  current_document_no,
                  previous_id,
                  previous_document_no,
                  next_id,
                  next_document_no,
                  first_id,
                  first_document_no,
                  last_id,
                  last_document_no,
                  next_new_document_no
                  
              FROM final_result`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


  static async cancelEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';

      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('narration', sql.NVarChar, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            updated_by = @updated_by
          WHERE id = @id
        `);
      // await pool.request()
      //   .input('id', sql.Int, id)
      //   .query(`
      //     UPDATE approval_inbox
      //     SET status = 'Cancelled'
      //     WHERE document_type='Sales Enquiry' and document_id = @id
      //   `);

      // await pool.request()
      //   .input('id', sql.Int, id)
      //   .query(`
      //     UPDATE [approval_inbox_authorizer]
      //     SET status = 'Cancelled'
      //     WHERE parent_id = (SELECT id from approval_inbox where document_type='Sales Enquiry' and document_id = @id)  
      //   `);

    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }


  static async closeEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';

      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('remarks', sql.NVarChar, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Closed',
            updated_by = @updated_by,
            remarks = @remarks
          WHERE id = @id AND  status = 'Open'
        `);

    } catch (error) {
      throw new Error(`Error closing entry in ${this.tablename}: ${error.message}`);
    }
  }



  static async getSalesQuotationByClientIdRevisionId(customer_id, project_id, sales_quotation_id = '', revisionIds, req) {
    try {
      // Input validation
      if (!customer_id || !Number.isInteger(customer_id)) {
        throw new Error('Invalid customer_id');
      }
      if (!Array.isArray(revisionIds)) {
        revisionIds = []; // Default to empty array if not provided
      }
      console.log("sales_quotation_id:", sales_quotation_id)

      const pool = await getConnection(req);
      const request = pool.request();

      // Base query with parameterized IN clause
      let query = `
            SELECT 
                A.*, 
                CASE WHEN revision_id = 0 THEN 'Original' 
                        ELSE CONCAT('Revision ', revision_id) 
                        END as revision_name, 
                (
                    SELECT enquiry_no 
                    FROM sales_enquiry 
                    WHERE id = (
                        SELECT DISTINCT base_id 
                        FROM sales_orders_items 
                        WHERE order_id = A.id 
                        AND base_type='Enquiry'
                    )
                ) as enquiry_no,
                 B.code as project_code

            FROM sales_orders As A LEFT JOIN bp_project AS B ON A.bp_project_id = B.id
            WHERE A.customer_id = @customer_id 
            AND A.sales_type = 'Project' 
            AND A.bp_project_id = @project_id
            AND A.status = 'Open'`;

      // Only add revision_id filter if we have revisionIds
      if (revisionIds.length > 0) {
        query += ` AND A.revision_id NOT IN (${revisionIds.map((_, index) => `@id${index}`).join(', ')})`;
        revisionIds.forEach((id, index) => {
          request.input(`id${index}`, sql.Int, id);
        });
      }

      if (sales_quotation_id != "") {
        query += ` AND A.id = @sales_quotation_id`;
        request.input('sales_quotation_id', sql.Int, sales_quotation_id);
      }
      else {
        //  query += ` AND A.id NOT IN (select sales_order_id from job_transmittal)`;
      }
      request.input('customer_id', sql.Int, customer_id);
      request.input('project_id', sql.Int, project_id);
      console.log("query:", query)
      const result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error in getSalesQuotationByClientIdRevisionId:', error);
      throw new Error(`Error fetching sales orders: ${error.message}`);
    }
  }

  /**
 * Check if all items of a quotation are closed and update quotation status if needed
 */
static async autoCloseQuotationIfAllItemsClosed(quotationId, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        
        // Check if there are any open items (status = 1)
        const result = await request
            .input('quotation_id', sql.Int, quotationId)
            .query(`
                SELECT COUNT(*) as openCount 
                FROM sales_quotation_items 
                WHERE quotation_id = @quotation_id 
                AND status = 1 
                AND (is_deleted = 0 OR is_deleted IS NULL)
            `);
        
        const openCount = result.recordset[0]?.openCount || 0;
        
        // If no open items, close the quotation
        if (openCount === 0) {
            await request
                .input('quotation_id', sql.Int, quotationId)
                .query(`
                    UPDATE sales_quotation 
                    SET status = 'Closed' 
                    WHERE id = @quotation_id 
                    AND status != 'Closed'
                `);
            return true;
        }
        return false;
    } catch (error) {
        console.error(`Error auto-closing quotation ${quotationId}:`, error);
        return false;
    }
}

  static async getSalesQuotationBranchReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const sql = require('mssql');
      const User = require('./User');

      let query = `
        SELECT 
          sq.id,
          sq.id AS quotation_id,
          sq.quotation_no,
          sq.quotation_date,
          sq.due_date,
          sq.status AS order_status,
          sq.sales_type,
          sq.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, sq.name) AS customer_name,
          sq.branch_showroom_id,
          bd.name AS branch_name,
          sq.branch_id,
          cd.company_name AS company_name,
          sq.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          CAST(ISNULL(sq.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(sq.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(sq.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(sq.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(sq.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(sq.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(sq.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(sq.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(sq.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(sq.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(sq.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          sq.remarks,
          CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity
        FROM sales_quotation sq
        LEFT JOIN businesspartners cust ON sq.customer_id = cust.id
        LEFT JOIN branch_details bd ON sq.branch_showroom_id = bd.id
        LEFT JOIN branch b ON sq.branch_id = b.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON sq.sales_emp_id = e.id
        OUTER APPLY (
          SELECT 
            SUM(sqi.quantity) AS total_quantity
          FROM sales_quotation_items sqi
          WHERE sqi.quotation_id = sq.id
        ) items_agg
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND sq.quotation_date >= @startDate AND sq.quotation_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND sq.quotation_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND sq.quotation_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
      }

      // Determine if current user has Management / Admin / Super access
      const currentUserId = Number(userId);
      let isManagementOrAdmin = false;
      let userEmpId = null;

      // Full access / management user IDs
      if ([1, 21, 22, 23, 34, 35].includes(currentUserId)) {
        isManagementOrAdmin = true;
      }

      // Check user, employee and department details
      try {
        const userResult = await pool.request()
          .input('checkUserId', sql.Int, currentUserId)
          .query(`
            SELECT 
              u.id, 
              u.emp_id, 
              u.is_super_user, 
              u.department_id, 
              d.name AS dept_name,
              e.department_id AS emp_dept_id, 
              ed.name AS emp_dept_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN employee e ON u.emp_id = e.id
            LEFT JOIN departments ed ON e.department_id = ed.id
            WHERE u.id = @checkUserId
          `);

        const userRow = userResult?.recordset?.[0];
        userEmpId = userRow?.emp_id;

        if (userRow) {
          const deptName = (userRow.dept_name || '').trim().toLowerCase();
          const empDeptName = (userRow.emp_dept_name || '').trim().toLowerCase();
          const userDeptId = Number(userRow.department_id);
          const empDeptId = Number(userRow.emp_dept_id);
          const isSuperUser = userRow.is_super_user === 1 || userRow.is_super_user === true;
          const isSpecialEmp = Number(userRow.emp_id) === 563;

          if (
            isSuperUser ||
            isSpecialEmp ||
            [1002, 1016].includes(userDeptId) ||
            [1002, 1016].includes(empDeptId) ||
            deptName === 'admin' || deptName === 'management' ||
            empDeptName === 'admin' || empDeptName === 'management'
          ) {
            isManagementOrAdmin = true;
          }
        }
      } catch (userCheckErr) {
        console.error('Error checking user access level:', userCheckErr);
      }

      if (isManagementOrAdmin) {
        // Management / Admin / Super User:
        // Filter by sales_emp_id ONLY if a specific employee was selected;
        // otherwise (All Employees / empty), show all employee quotation documents.
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND sq.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        // Regular employees: only see their corresponding employee's sales quotations
        if (!userEmpId) {
          const userRec = await User.getById(currentUserId, req);
          userEmpId = userRec?.emp_id;
        }
        if (userEmpId) {
          query += ` AND sq.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          query += ` AND (sq.created_by = @currentUserId OR sq.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND sq.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
        query += ` AND sq.branch_id = @company_id`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND sq.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND sq.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (sq.quotation_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR sq.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY sq.quotation_date DESC, sq.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesQuotationBranchReport:', err);
      throw new Error('Error retrieving sales quotation branch report: ' + err.message);
    }
  }

}

module.exports = SalesQuotation;
