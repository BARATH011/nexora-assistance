const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class SalesOrder {
  static tablename = 'sales_orders';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('customer_id', sql.Int, data.customer_id)
        .input('order_no', sql.NVarChar, data.order_no)
        .input('status', sql.NVarChar, data.status)
        .input('order_date', sql.Date, data.order_date)
        .input('valid_until', sql.Date, data.valid_until || null)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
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
        .input('freight', sql.Float, data.freight || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('convert_currency_id', sql.Int, data.convert_currency_id || null)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('special_discount_percent', sql.Float, parseFloat(data.special_discount_percent) || 0)
        .input('special_discount', sql.Float, parseFloat(data.special_discount) || 0)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('tele_caller_name', sql.NVarChar, data.tele_caller_name || null)
        .input('referred_by', sql.NVarChar, data.referred_by || null)
        .input('referral_contact', sql.NVarChar, data.referral_contact || null)
        .input('future_gst_no', sql.NVarChar, data.future_gst_no || null)
        .input('attach_document_type', sql.NVarChar, data.attach_document_type || null)
        .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .input('pms_visit_details', sql.Int, data.pms_visit_details || null)
        .query(`INSERT INTO sales_orders (
          customer_id, order_no, status, order_date, valid_until, name, contact_person_id, customer_ref_no, customer_order_no,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, narration, created_by, freight, sales_type, branch_id, currency_id, convert_currency_id, gross_amount, 
          freight_tax_amount, project_name, posting_date, due_date, currency_type,exchange_rate, special_discount_percent, special_discount, branch_showroom_id,
              tele_caller_name, referred_by, referral_contact, future_gst_no, attach_document_type, tax_rate_id,
          motor_warranty,other_parts_warranty,consumable_warranty,pms_visit_details
        ) VALUES (
          @customer_id, @order_no, @status, @order_date, @valid_until, @name, @contact_person_id, @customer_ref_no, @customer_order_no,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @freight, @sales_type, @branch_id, @currency_id, @convert_currency_id, @gross_amount, 
          @freight_tax_amount, @project_name, @posting_date, @due_date, @currency_type,@exchange_rate, @special_discount_percent, @special_discount,  @branch_showroom_id,
            @tele_caller_name, @referred_by, @referral_contact, @future_gst_no, @attach_document_type, @tax_rate_id,
            @motor_warranty,@other_parts_warranty,@consumable_warranty,@pms_visit_details
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales order: ${error.message}`);
    }
  }

  

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM sales_orders');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }
  static async getAll_Open(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM sales_orders where status ='Open'`);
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
        .query(`SELECT * FROM sales_orders where customer_id=@customer_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_quotation: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT order_no FROM sales_orders   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales order: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      console.log('Executing getById with ID:', id); // log the parameter

      const pool = await getConnection(req);

      const query = `
    SELECT 
      A.[id], 
      A.[customer_id], 
      A.[order_no], 
      A.[status],
      FORMAT(A.order_date, 'yyyy-MM-dd') AS [order_date],
      FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
      FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
      FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
      A.[name], 
      A.[contact_person_id], 
      A.[customer_ref_no], 
         A.[customer_order_no],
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
      A.[round_off], 
      A.[freight], 
      A.[branch_id], 
      A.[currency_id], 
      A.[sales_type],
      A.[gross_amount], 
       A.special_discount_percent,
      A.special_discount,
      A.[freight_tax_amount], 
      A.[project_name],
      A.[revision_id], 
      A.[is_active], 
      A.[currency_type],
       A.tele_caller_name,
      A.referred_by,
      A.referral_contact,
      A.future_gst_no,
      A.[attach_document_type],
 A.[convert_currency_id], A.branch_showroom_id,
 A.motor_warranty,A.other_parts_warranty,A.consumable_warranty
      ,A.pms_visit_details
         ,A.exchange_rate
	,B.company_name AS Company_Name
	,C.name AS PaymentName
  ,CONCAT(ISNULL(D.first_name, ''), ' ', ISNULL(D.last_name, '')) AS ContactPersonName
  ,E.name AS CurrencyName
  ,A.tax_rate_id
FROM sales_orders AS A
LEFT JOIN company_details AS B ON B.id=A.branch_id
LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
LEFT JOIN currency AS E ON E.id=A.currency_id


WHERE A.id = @id;

    `;

      console.log('SQL Query to execute:\n', query);

      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset[0];
    } catch (error) {
      console.error('Error in getById:', error.message);
      throw new Error(`Error fetching sales order: ${error.message}`);
    }
  }


  static async getByIds(orderIds, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // 1. Build parameterized query
      const query = `
            SELECT [id], [customer_id]
                ,[order_no]
                ,[status]
                ,FORMAT(order_date, 'yyyy-MM-dd') as [order_date]
                ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
                 ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
                ,[name]
      ,[contact_person_id]
      ,[customer_ref_no]
      ,[payment_term_id]
      ,[bp_project_id]
      ,[sales_emp_id]
      ,[owner_id]
      ,[sub_total]
      ,[discount_percent]
      ,[discount]
      ,[tax]
      ,[total]
      ,[remarks]
      ,[is_active]
      ,[created_by]
      ,[created_at]
      ,[updated_by]
      ,[updated_at]
      ,[round_off]
      ,[freight]
      ,[branch_id]
      ,[currency_id]
      ,[sales_type]
      ,[gross_amount]
      ,[special_discount_percent]
      ,[special_discount]
      ,[freight_tax_amount],
      motor_warranty,
      other_parts_warranty,
      consumable_warranty,
        ,tele_caller_name
        ,referred_by
        ,referral_contact
        ,future_gst_no
        ,[attach_document_type]
        ,[tax_rate_id]
      ,[project_name]
      ,[revision_id]
      ,[currency_type], branch_showroom_id, convert_currency_id, exchange_rate,pms_visit_details
            FROM sales_orders AS A  
            WHERE A.id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})`;

      // 2. Add parameters BEFORE executing
      orderIds.forEach((id, i) => {
        request.input(`id${i}`, sql.Int, id);
      });

      // 3. Execute query with parameters
      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching sales orders by IDs:', err);
      throw new Error('Error fetching sales orders by IDs');
    }
  }

  static async update(id, data, req, transaction) {
    try {
      console.log("data:", data);
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request //pool.request()
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('order_no', sql.NVarChar, data.order_no)
        .input('status', sql.NVarChar, data.status)
        .input('order_date', sql.Date, data.order_date || null)
        .input('valid_until', sql.Date, data.valid_until || null)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name || null)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || 0.0)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || 0.0)
        .input('tax', sql.Float, data.tax || 0.0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, parseFloat(data.freight) || 0)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('revision_id', sql.Int, data.revision_id || 0)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('special_discount_percent', sql.Float, parseFloat(data.special_discount_percent) || 0)
        .input('special_discount', sql.Float, parseFloat(data.special_discount) || 0)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('tele_caller_name', sql.NVarChar, data.tele_caller_name || null)
        .input('referred_by', sql.NVarChar, data.referred_by || null)
        .input('referral_contact', sql.NVarChar, data.referral_contact || null)
        .input('future_gst_no', sql.NVarChar, data.future_gst_no || null)
        .input('attach_document_type', sql.NVarChar, data.attach_document_type || null)
        .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .input('pms_visit_details', sql.Int, data.pms_visit_details || null)
        .query(`UPDATE sales_orders SET
          customer_id = @customer_id, order_no = @order_no, status = @status, order_date = @order_date,
          valid_until = @valid_until, name = @name, contact_person_id = @contact_person_id, customer_ref_no = @customer_ref_no,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, narration = @narration, is_active = @is_active,
          customer_order_no = @customer_order_no, updated_by = @updated_by, freight=@freight, sales_type = @sales_type, branch_id = @branch_id, currency_id = @currency_id , 
          gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount, project_name = @project_name, revision_id = @revision_id,
          posting_date = @posting_date, due_date = @due_date, currency_type = @currency_type, exchange_rate = @exchange_rate,   special_discount_percent = @special_discount_percent, special_discount = @special_discount, branch_showroom_id = @branch_showroom_id,
           tele_caller_name = @tele_caller_name, referred_by = @referred_by, referral_contact = @referral_contact, future_gst_no = @future_gst_no, attach_document_type = @attach_document_type, tax_rate_id = @tax_rate_id,pms_visit_details=@pms_visit_details,
          motor_warranty=@motor_warranty,other_parts_warranty=@other_parts_warranty,consumable_warranty=@consumable_warranty
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales order: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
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

  static async updateRevisionId(id, revision_id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('revision_id', sql.Int, revision_id)
        .input('status', sql.NVarChar, status)
        .input('updated_by', sql.Int, userId)

        .query(`UPDATE ${this.tablename} SET
          revision_id = @revision_id,  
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
        .query('DELETE FROM sales_orders WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting sales order: ${error.message}`);
    }
  }






  // static async getAllSearch(dataFilter, req) {
  //   const startTime = Date.now();
  //   console.log("⏱️ getAllSearch (Sales Orders) START at:", new Date().toISOString());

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
  //       isAdminOrManagement =
  //         [1, 1002, 1016].includes(Number(departmentId)) ||
  //         Number(dataFilter.employee_id) === 563;
  //       console.log(`🔐 Is Admin/Management: ${isAdminOrManagement}`);
  //     }

  //     let query = `
  //       SELECT 
  //         so.*,
  //         ISNULL(doc_stats.document_count, 0) AS document_count,
  //         doc_stats.document_types,
  //         doc_stats.document_type_list,
  //         CASE 
  //           WHEN so.status = 'Closed' THEN 'No document Required'
  //           WHEN ISNULL(doc_stats.document_count, 0) = 0 THEN 'Documents upload pending'
  //           WHEN ISNULL(doc_stats.document_count, 0) = 1 THEN 
  //             CASE 
  //               WHEN doc_stats.document_type_list LIKE '%gst%' THEN 'GST Certificate is uploaded'
  //               WHEN doc_stats.document_type_list LIKE '%pan%' THEN 'PAN Card is uploaded'
  //               WHEN doc_stats.document_type_list LIKE '%rental_agreement%' THEN 'Rental Agreement is uploaded'
  //               ELSE CONCAT(REPLACE(doc_stats.document_type_list, '_', ' '), ' is uploaded')
  //             END
  //           ELSE CONCAT(
  //             CAST(ISNULL(doc_stats.document_count, 0) AS VARCHAR), 
  //             ' documents uploaded (', 
  //             REPLACE(REPLACE(REPLACE(doc_stats.document_type_list, 'gst', 'GST'), 'pan', 'PAN'), 'rental_agreement', 'Rental Agreement'),
  //             ')'
  //           )
  //         END AS upload_status,
  //         -- Branch details
  //         bd.name AS branch_name,
  //         bd.code AS branch_code,
  //         bd.is_active AS branch_is_active,
  //         -- Company details
  //         cd.company_name AS company_name,
  //         cd.address AS company_address,
  //         cd.city AS company_city,
  //         cd.zip_code AS company_zip_code,
  //         cd.county AS company_county,
  //         cd.telephone1 AS company_telephone,
  //         cd.email AS company_email,
  //         -- Sales Employee details
  //         CONCAT(e.first_name, ' ', ISNULL(e.middle_name, ''), ' ', ISNULL(e.last_name, '')) AS sales_employee_name,
  //         e.job_title AS sales_employee_job_title,
  //         e.mobile_no AS sales_employee_mobile,
  //         e.email_id AS sales_employee_email,
  //         e.emp_code AS sales_employee_code
  //       FROM ${this.tablename} so
  //       LEFT JOIN (
  //         SELECT 
  //           document_id,
  //           COUNT(*) AS document_count,
  //           STRING_AGG(document_type, ',') WITHIN GROUP (ORDER BY document_type) AS document_types,
  //           STRING_AGG(document_type, ',') WITHIN GROUP (ORDER BY document_type) AS document_type_list
  //         FROM sales_order_attachments
  //         GROUP BY document_id
  //       ) doc_stats ON so.id = doc_stats.document_id
  //       LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
  //       LEFT JOIN company_details cd ON so.branch_id = cd.id  
  //       LEFT JOIN employee e ON so.sales_emp_id = e.id
  //       WHERE so.status NOT IN ('Closed', 'Cancelled')
  //     `;

  //     let countQuery = `
  //       SELECT COUNT(*) AS totalRecords 
  //       FROM ${this.tablename} 
  //       WHERE status NOT IN ('Closed', 'Cancelled')
  //     `;

  //     let request = pool.request();

  //     // Add employee_id filter ONLY if NOT Management (1002) or Admin (1016)
  //     if (
  //       !isAdminOrManagement &&
  //       dataFilter.employee_id &&
  //       dataFilter.employee_id !== null
  //     ) {
  //       query += ` AND so.sales_emp_id = @employeeId`;
  //       countQuery += ` AND sales_emp_id = @employeeId`;
  //       request.input("employeeId", sql.Int, dataFilter.employee_id);
  //       console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
  //     } else if (isAdminOrManagement) {
  //       console.log("✅ Admin/Management user — returning all sales orders");
  //     }

  //     // Apply order_no filter
  //     if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
  //       query += ` AND so.order_no = @order_no`;
  //       countQuery += ` AND order_no = @order_no`;
  //       request.input("order_no", sql.NVarChar, dataFilter.search);
  //       console.log("✅ Added search filter:", dataFilter.search);
  //     }

  //     // Apply status filter (only if status is not 'All'/'Closed', since we already exclude Closed/Cancelled)
  //     if (dataFilter.status && dataFilter.status !== 'All' && dataFilter.status !== 'Closed') {
  //       query += ` AND so.status = @status`;
  //       countQuery += ` AND status = @status`;
  //       request.input("status", sql.NVarChar, dataFilter.status);
  //       console.log("✅ Added status filter:", dataFilter.status);
  //     }

  //     // Apply date range filter
  //     if (dataFilter.startDate && dataFilter.endDate) {
  //       query += ` AND (so.order_date BETWEEN @startDate AND @endDate)`;
  //       countQuery += ` AND (order_date BETWEEN @startDate AND @endDate)`;
  //       request
  //         .input("startDate", sql.Date, dataFilter.startDate)
  //         .input("endDate", sql.Date, dataFilter.endDate);
  //       console.log("✅ Added date range filter:", dataFilter.startDate, "to", dataFilter.endDate);
  //     }

  //     console.log("⏱️ About to execute COUNT query at:", new Date().toISOString());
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

  //     // Pagination
  //     const perPage = dataFilter.perPage || 50;
  //     const currentPage = dataFilter.currentPage || 1;
  //     const offset = (currentPage - 1) * perPage;

  //     query += ` ORDER BY so.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
  //     request
  //       .input("offset", sql.Int, offset)
  //       .input("perPage", sql.Int, perPage);

  //     console.log("⏱️ About to execute MAIN query at:", new Date().toISOString());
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
  //     console.error('Error retrieving sales orders:', err);
  //     console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
  //     throw new Error('Error retrieving sales orders');
  //   }
  // }

  static async getAllSearch(dataFilter, req) {
    const startTime = Date.now();
    console.log("⏱️ getAllSearch (Sales Orders) START at:", new Date().toISOString());

    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);

      // Fetch employee's department to check if they are Admin/Management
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
          [1, 1002, 1016].includes(Number(departmentId)) ||
          Number(dataFilter.employee_id) === 563;
        console.log(`🔐 Is Admin/Management: ${isAdminOrManagement}`);
      }

      let query = `
      SELECT 
        so.*,
        ISNULL(doc_stats.document_count, 0) AS document_count,
        doc_stats.document_types,
        doc_stats.document_type_list,
        CASE 
          WHEN so.status = 'Closed' THEN 'No document Required'
          WHEN ISNULL(doc_stats.document_count, 0) = 0 THEN 'Documents upload pending'
          WHEN ISNULL(doc_stats.document_count, 0) = 1 THEN 
            CASE 
              WHEN doc_stats.document_type_list LIKE '%gst%' THEN 'GST Certificate is uploaded'
              WHEN doc_stats.document_type_list LIKE '%pan%' THEN 'PAN Card is uploaded'
              WHEN doc_stats.document_type_list LIKE '%rental_agreement%' THEN 'Rental Agreement is uploaded'
              ELSE CONCAT(REPLACE(doc_stats.document_type_list, '_', ' '), ' is uploaded')
            END
          ELSE CONCAT(
            CAST(ISNULL(doc_stats.document_count, 0) AS VARCHAR), 
            ' documents uploaded (', 
            REPLACE(REPLACE(REPLACE(doc_stats.document_type_list, 'gst', 'GST'), 'pan', 'PAN'), 'rental_agreement', 'Rental Agreement'),
            ')'
          )
        END AS upload_status,
        -- Branch details
        bd.name AS branch_name,
        bd.code AS branch_code,
        bd.is_active AS branch_is_active,
        -- Company details
        cd.company_name AS company_name,
        cd.address AS company_address,
        cd.city AS company_city,
        cd.zip_code AS company_zip_code,
        cd.county AS company_county,
        cd.telephone1 AS company_telephone,
        cd.email AS company_email,
        -- Sales Employee details
        CONCAT(e.first_name, ' ', ISNULL(e.middle_name, ''), ' ', ISNULL(e.last_name, '')) AS sales_employee_name,
        e.job_title AS sales_employee_job_title,
        e.mobile_no AS sales_employee_mobile,
        e.email_id AS sales_employee_email,
        e.emp_code AS sales_employee_code,
        -- Owner details
       CAST(so.owner_id AS NVARCHAR(MAX)) AS owner_id,
        LTRIM(RTRIM(CONCAT(ISNULL(oe.first_name, ''), ' ', ISNULL(oe.last_name, '')))) AS owner_name,
        bp.code AS customer_code
      FROM ${this.tablename} so
      LEFT JOIN (
        SELECT 
          document_id,
          COUNT(*) AS document_count,
          STRING_AGG(document_type, ',') WITHIN GROUP (ORDER BY document_type) AS document_types,
          STRING_AGG(document_type, ',') WITHIN GROUP (ORDER BY document_type) AS document_type_list
        FROM sales_order_attachments
        GROUP BY document_id
      ) doc_stats ON so.id = doc_stats.document_id
      LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
      LEFT JOIN company_details cd ON so.branch_id = cd.id  
      LEFT JOIN employee e ON so.sales_emp_id = e.id
      LEFT JOIN employee oe ON so.owner_id = oe.id
      LEFT JOIN businesspartners bp ON so.customer_id = bp.id
      WHERE so.status NOT IN ('Closed', 'Cancelled')
    `;

      // let countQuery = `
      //   SELECT COUNT(*) AS totalRecords 
      //   FROM ${this.tablename} 
      //   WHERE status NOT IN ('Closed', 'Cancelled')
      // `;
      let countQuery = `
      SELECT COUNT(*) AS totalRecords 
      FROM ${this.tablename} so
      LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
      LEFT JOIN company_details cd ON so.branch_id = cd.id
      LEFT JOIN employee e ON so.sales_emp_id = e.id
      LEFT JOIN employee oe ON so.owner_id = oe.id
      LEFT JOIN businesspartners bp ON so.customer_id = bp.id
      WHERE so.status NOT IN ('Closed', 'Cancelled')
    `;

      let request = pool.request();

      // Add employee_id filter ONLY if NOT Management (1002) or Admin (1016)
      if (
        !isAdminOrManagement &&
        dataFilter.employee_id &&
        dataFilter.employee_id !== null
      ) {
        query += ` AND so.sales_emp_id = @employeeId`;
        countQuery += ` AND so.sales_emp_id = @employeeId`;
        request.input("employeeId", sql.Int, dataFilter.employee_id);
        console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
      } else if (isAdminOrManagement) {
        console.log("✅ Admin/Management user — returning all sales orders");
      }

      // Apply order_no filter
      // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      //   query += ` AND so.order_no = @order_no`;
      //   countQuery += ` AND order_no = @order_no`;
      //   request.input("order_no", sql.NVarChar, dataFilter.search);
      //   console.log("✅ Added search filter:", dataFilter.search);
      // }
      // Search across order_no, customer order no, customer name, company, branch, sales employee, owner
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
        const searchClause = `
    AND (
      so.order_no LIKE @search
      OR so.customer_order_no LIKE @search
      OR so.name LIKE @search
      OR bp.code LIKE @search
      OR cd.company_name LIKE @search
      OR bd.name LIKE @search
      OR CONCAT(e.first_name, ' ', e.last_name) LIKE @search
      OR CONCAT(oe.first_name, ' ', oe.last_name) LIKE @search
    )
  `;
        query += searchClause;
        countQuery += searchClause;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
        console.log("✅ Added search filter:", dataFilter.search);
      }

      // Apply status filter (only if status is not 'All'/'Closed', since we already exclude Closed/Cancelled)
      if (dataFilter.status && dataFilter.status !== 'All' && dataFilter.status !== 'Closed') {
        query += ` AND so.status = @status`;
        countQuery += ` AND so.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
        console.log("✅ Added status filter:", dataFilter.status);
      }

      // Apply date range filter
      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND (so.order_date BETWEEN @startDate AND @endDate)`;
        countQuery += ` AND (so.order_date BETWEEN @startDate AND @endDate)`;
        request
          .input("startDate", sql.Date, dataFilter.startDate)
          .input("endDate", sql.Date, dataFilter.endDate);
        console.log("✅ Added date range filter:", dataFilter.startDate, "to", dataFilter.endDate);
      }

      console.log("⏱️ About to execute COUNT query at:", new Date().toISOString());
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

      // Pagination
      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY so.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      console.log("⏱️ About to execute MAIN query at:", new Date().toISOString());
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
      console.error('Error retrieving sales orders:', err);
      console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
      throw new Error('Error retrieving sales orders');
    }
  }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('so', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM sales_orders AS A
      //             JOIN sales_orders_items AS B ON A.id = B.order_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.order_no, A.order_date, A.total, B.base_id`

      let query = `SELECT concat('so', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                    FROM vw_sales_orders AS A
                   
                    WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY A.id, A.order_no, A.order_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching sales order item by  ID:', err);
      throw new Error('Error fetching sales order item by  ID');
    }
  }

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('so', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM sales_orders AS A
      //             JOIN sales_orders_items AS B ON A.id = B.order_id
      //             WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.order_no, A.order_date, A.total, B.base_id`

      let query = `SELECT concat('so', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                FROM vw_sales_orders AS A
                WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                GROUP BY A.id, A.order_no, A.order_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase order item by indent_id ID:', err);
      throw new Error('Error fetching purchase order item by indent_id ID');
    }
  }



  // static async getSalesOrderReport(dataFilter, req) {
  //   try {
  //     console.log("dataFilter:", dataFilter);
  //     const pool = await getConnection(req);
  //     const sql = require('mssql');
  //     let query = `
  //     ;WITH LatestStock AS (
  //       SELECT 
  //         item_id,
  //         warehouse_id,
  //         SUM(in_qty) - SUM(CASE WHEN document_type <> 'sales_delivery' THEN out_qty ELSE 0 END) AS stock_available
  //       FROM stocks
  //       GROUP BY item_id, warehouse_id
  //     ),
  //     OrderLines AS (
  //       SELECT 
  //         so.order_no,
  //         so.order_date,
  //         so.name as customer_name,
  //         so.customer_id,  -- ADD THIS LINE
  //         so.status as order_status,
  //         so.sales_type,
  //         so.project_name,
  //         so.due_date,
  //         so.is_active,
  //         soi.item_no,
  //         i.name as item_name,
  //         pv.name as preferred_vendor,
  //         soi.quantity,
  //         soi.unit_price,
  //         soi.tax_rate,
  //         soi.tax_amount,
  //         soi.total as line_total,
  //         bd.name as branch_name, 
  //         cd.company_name as company_name,
  //         (e.first_name + ' ' + e.last_name) as sales_employee_name,
  //         w.warehouse_name as warehouse_name,
  //         ls.stock_available as base_stock,
  //         soi.item_id,
  //         soi.warehouse_id,
  //         so.order_date as order_date_sort,  -- For ordering
  //         so.id as so_id,
  //         soi.id as soi_id
  //       FROM sales_orders so
  //       LEFT JOIN sales_orders_items soi ON so.id = soi.order_id
  //       LEFT JOIN items i ON soi.item_no = i.item_no
  //       LEFT JOIN businesspartners pv ON i.p_prefered_vendor_id = pv.id
  //       LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
  //       LEFT JOIN branch b ON so.branch_id = b.id
  //       LEFT JOIN company_details cd ON b.company_id = cd.id
  //       LEFT JOIN employee e ON so.sales_emp_id = e.id
  //       LEFT JOIN warehouses w ON soi.warehouse_id = w.id
  //       LEFT JOIN LatestStock ls ON ls.item_id = soi.item_id AND ls.warehouse_id = soi.warehouse_id
  //       WHERE (so.order_date BETWEEN @startDate AND @endDate)
  //         AND soi.id IS NOT NULL
  //     ),
  //     OrderedLines AS (
  //       SELECT 
  //         order_no,
  //         order_date,
  //         customer_name,
  //         customer_id,  -- ADD THIS LINE
  //         order_status,
  //         sales_type,
  //         project_name,
  //         due_date,
  //         is_active,
  //         item_no,
  //         item_name,
  //         preferred_vendor,
  //         quantity,
  //         unit_price,
  //         tax_rate,
  //         tax_amount,
  //         line_total,
  //         branch_name,
  //         company_name,
  //         sales_employee_name,
  //         warehouse_name,
  //         base_stock,
  //         item_id,
  //         warehouse_id,
  //         order_date_sort,
  //         so_id,
  //         soi_id,
  //         -- Calculate running totals with proper ordering
  //         SUM(quantity) OVER (
  //           PARTITION BY item_id, warehouse_id 
  //           ORDER BY order_date_sort ASC, so_id ASC, soi_id ASC 
  //           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  //         ) AS running_qty_incl
  //       FROM OrderLines
  //     )
  //     SELECT 
  //       order_no,
  //       order_date,
  //       customer_name,
  //       order_status,
  //       sales_type,
  //       project_name,
  //       due_date,
  //       is_active,
  //       item_no,
  //       item_name,
  //       preferred_vendor,
  //       -- Format decimal values to 2 decimal places
  //       CAST(quantity AS DECIMAL(18, 2)) AS quantity,
  //       CAST(unit_price AS DECIMAL(18, 2)) AS unit_price,
  //       CAST(tax_rate AS DECIMAL(18, 2)) AS tax_rate,
  //       CAST(tax_amount AS DECIMAL(18, 2)) AS tax_amount,
  //       CAST(line_total AS DECIMAL(18, 2)) AS line_total,
  //       branch_name,
  //       company_name,
  //       sales_employee_name,
  //       warehouse_name,
  //       CAST((base_stock - (running_qty_incl - quantity)) AS DECIMAL(18, 2)) as stock,
  //       CAST((base_stock - running_qty_incl) AS DECIMAL(18, 2)) as available
  //     FROM OrderedLines
  //     WHERE 1 = 1
  //   `;

  //   let request = pool.request();

  //   // Apply filters
  //   if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
  //     query += ` AND order_no = @order_no`;
  //     request.input("order_no", sql.NVarChar, dataFilter.search);
  //   }

  //   if (dataFilter.item_no !== null && dataFilter.item_no !== undefined && dataFilter.item_no !== '') {
  //     query += ` AND item_no = @item_no`;
  //     request.input("item_no", sql.NVarChar, dataFilter.item_no);
  //   }

  //   // FIXED: Now we can reference customer_id directly in the final SELECT
  //   if (dataFilter.customer_id !== null && dataFilter.customer_id !== undefined && dataFilter.customer_id !== '') {
  //     query += ` AND customer_id = @customer_id`;
  //     request.input("customer_id", sql.Int, dataFilter.customer_id);
  //   }

  //   if (dataFilter.status !== 'All') {
  //     let statusValue;
  //     if (dataFilter.status === 'Open') {
  //       statusValue = 'Open';
  //     } else if (dataFilter.status === 'Closed') {
  //       statusValue = 'Closed';
  //     } else if (dataFilter.status === 'Cancelled') {
  //       statusValue = 'Cancelled';
  //     } else {
  //       statusValue = dataFilter.status;
  //     }

  //     query += ` AND order_status = @status`;
  //     request.input("status", sql.NVarChar, statusValue);
  //   }
  //     if (dataFilter.type && dataFilter.type !== 'All') {
  //       let salesTypeValue;
  //       if (dataFilter.type === 'Trading') {
  //         salesTypeValue = 'Trading';
  //       } else if (dataFilter.type === 'Service') {
  //         salesTypeValue = 'Service';
  //       } else {
  //         salesTypeValue = dataFilter.type;
  //       }

  //       query += ` AND sales_type = @sales_type`;
  //       request.input("sales_type", sql.NVarChar, salesTypeValue);
  //     }

  //     if (dataFilter.sales_emp_id !== null && dataFilter.sales_emp_id !== undefined && dataFilter.sales_emp_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE sales_emp_id = @sales_emp_id)`;
  //       request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
  //     }

  //     if (dataFilter.company_id !== null && dataFilter.company_id !== undefined && dataFilter.company_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_id = @company_id)`;
  //       request.input("company_id", sql.Int, dataFilter.company_id);
  //     }

  //     if (dataFilter.branch_id !== null && dataFilter.branch_id !== undefined && dataFilter.branch_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_showroom_id = @branch_id)`;
  //       request.input("branch_id", sql.Int, dataFilter.branch_id);
  //     }

  //     request
  //       .input("startDate", sql.Date, dataFilter.startDate)
  //       .input("endDate", sql.Date, dataFilter.endDate);

  //     // Proper ordering - by order date and then by order ID
  //     query += ` ORDER BY order_date_sort DESC, so_id DESC, soi_id ASC`;

  //     const result = await request.query(query);
  //     return result.recordset;

  //   } catch (err) {
  //     console.error('Error retrieving sales orders:', err);
  //     throw new Error('Error retrieving sales orders: ' + err.message);
  //   }
  // }
  static async getSalesOrderReport(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      const sql = require('mssql');
      let query = `
     ;WITH LatestStock AS (
  SELECT 
    item_id,
    warehouse_id,
    SUM(ISNULL(in_qty, 0)) - SUM(ISNULL(out_qty, 0)) AS stock_available
  FROM stocks
  GROUP BY item_id, warehouse_id
),
DeliveredQuantities AS (
  SELECT 
    sdi.order_id,
    sdi.base_line_id,
    SUM(sdi.quantity) AS delivered_qty
  FROM sales_delivery_items sdi
  WHERE sdi.is_deleted = 0 OR sdi.is_deleted IS NULL
  GROUP BY sdi.order_id, sdi.base_line_id
),
OpenCommitments AS (
  SELECT 
    soi2.item_id,
    soi2.warehouse_id,
    SUM(soi2.quantity - ISNULL(dq2.delivered_qty, 0)) AS total_remaining
  FROM sales_orders_items soi2
  JOIN sales_orders so2 ON so2.id = soi2.order_id
  LEFT JOIN DeliveredQuantities dq2 
    ON dq2.order_id = so2.id AND dq2.base_line_id = soi2.id
  WHERE so2.status = 'Open'
    AND ISNULL(soi2.is_deleted, 0) <> 1
  GROUP BY soi2.item_id, soi2.warehouse_id
),
OrderLines AS (
  SELECT 
    so.order_no,
    so.order_date,
    so.name as customer_name,
    so.customer_id,
    so.status as order_status,
    so.sales_type,
    so.project_name,
    so.due_date,
    so.is_active,
    soi.item_no,
    i.name as item_name,
    pv.name as preferred_vendor,
    soi.quantity,
    soi.unit_price,
    soi.sold_price,
    soi.tax_rate,
    soi.tax_amount,
    soi.total as line_total,
    bd.name as branch_name, 
    cd.company_name as company_name,
    LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) as sales_employee_name,
    w.warehouse_name as warehouse_name,
    ls.stock_available as base_stock,
    soi.item_id,
    soi.warehouse_id,
    so.order_date as order_date_sort,
    so.id as so_id,
    soi.id as soi_id,
    CASE 
      WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN 'Fully Delivered'
      WHEN ISNULL(dq.delivered_qty, 0) > 0 THEN 'Partially Delivered'
      ELSE 'Not Delivered'
    END AS delivery_status,
    (soi.quantity - CASE 
      WHEN ISNULL(dq.delivered_qty, 0) > soi.quantity THEN soi.quantity
      ELSE ISNULL(dq.delivered_qty, 0)
    END) AS delivery_remaining_qty,
        ISNULL(dq.delivered_qty, 0) AS delivered_qty,
    CASE 
      WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN 1 
      ELSE 0 
    END AS is_fully_delivered,
    CASE 
      WHEN ISNULL(dq.delivered_qty, 0) > soi.quantity THEN soi.quantity
      ELSE ISNULL(dq.delivered_qty, 0)
    END AS stock_reduction_qty
  FROM sales_orders so
  LEFT JOIN sales_orders_items soi ON so.id = soi.order_id
  LEFT JOIN items i ON soi.item_no = i.item_no
  LEFT JOIN businesspartners pv ON i.p_prefered_vendor_id = pv.id
  LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
  LEFT JOIN branch b ON so.branch_id = b.id
  LEFT JOIN company_details cd ON b.company_id = cd.id
  LEFT JOIN employee e ON so.sales_emp_id = e.id
  LEFT JOIN warehouses w ON soi.warehouse_id = w.id
  OUTER APPLY (
  SELECT TOP 1 s.stock_available
  FROM stocks s
  WHERE s.item_id = soi.item_id 
    AND s.warehouse_id = soi.warehouse_id
    AND s.document_date <= so.order_date
  ORDER BY s.created_at DESC
) ls
  LEFT JOIN DeliveredQuantities dq ON dq.order_id = so.id AND dq.base_line_id = soi.id
    WHERE so.order_date <= @endDate
    AND soi.id IS NOT NULL
    AND ISNULL(soi.is_deleted, 0) <> 1
),
OrderedLines AS (
  SELECT 
    *,
    FIRST_VALUE(base_stock) OVER (
      PARTITION BY item_id, warehouse_id
      ORDER BY order_date_sort ASC, so_id ASC, soi_id ASC
    ) AS anchor_stock,
    SUM(delivery_remaining_qty) OVER (
      PARTITION BY item_id, warehouse_id 
      ORDER BY order_date_sort ASC, so_id ASC, soi_id ASC 
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_reduction
  FROM OrderLines
)
SELECT 
  order_no,
  order_date,
  customer_name,
  order_status,
  sales_type,
  project_name,
  due_date,
  is_active,
  item_no,
  item_name,
  preferred_vendor,
  CAST(quantity AS DECIMAL(18, 2)) AS quantity,
  CAST(unit_price AS DECIMAL(18, 2)) AS unit_price,
  CAST(ISNULL(NULLIF(sold_price, 0), CASE WHEN ISNULL(quantity, 0) > 0 THEN line_total / quantity ELSE ISNULL(unit_price, 0) END) AS DECIMAL(18, 2)) AS sold_price,
  CAST(tax_rate AS DECIMAL(18, 2)) AS tax_rate,
  CAST(tax_amount AS DECIMAL(18, 2)) AS tax_amount,
  CAST(line_total AS DECIMAL(18, 2)) AS line_total,
  branch_name,
  company_name,
  sales_employee_name,
  warehouse_name,
  delivery_status,
  CAST(delivery_remaining_qty AS DECIMAL(18, 2)) AS delivery_remaining_qty,
  CAST(delivered_qty AS DECIMAL(18, 2)) AS delivered_qty,
  CASE 
    WHEN is_fully_delivered = 1 THEN 'Fully Delivered'
    WHEN delivered_qty > 0 THEN 'Partially Delivered'
    ELSE 'Not Delivered'
  END AS delivery_status_text,
  CAST(ISNULL(base_stock, 0) AS DECIMAL(18, 2)) as stock,
  CAST(ISNULL(ls2.stock_available, 0) - ISNULL(oc.total_remaining, 0) AS DECIMAL(18, 2)) as available
  ,CAST(ISNULL(anchor_stock, 0) + (ISNULL(anchor_stock, 0) - ISNULL(running_reduction, 0)) AS DECIMAL(18, 2)) as current_available
FROM OrderedLines
LEFT JOIN OpenCommitments oc ON oc.item_id = OrderedLines.item_id AND oc.warehouse_id = OrderedLines.warehouse_id
LEFT JOIN LatestStock ls2 ON ls2.item_id = OrderedLines.item_id AND ls2.warehouse_id = OrderedLines.warehouse_id
WHERE order_date_sort >= @startDate
    `;

      let request = pool.request();

      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND order_no = @order_no`;
        request.input("order_no", sql.NVarChar, dataFilter.search);
      }

      if (dataFilter.item_no !== null && dataFilter.item_no !== undefined && dataFilter.item_no !== '') {
        query += ` AND item_no = @item_no`;
        request.input("item_no", sql.NVarChar, dataFilter.item_no);
      }

      if (dataFilter.customer_id !== null && dataFilter.customer_id !== undefined && dataFilter.customer_id !== '') {
        query += ` AND customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.status !== 'All') {
        let statusValue;
        if (dataFilter.status === 'Open') {
          statusValue = 'Open';
        } else if (dataFilter.status === 'Closed') {
          statusValue = 'Closed';
        } else if (dataFilter.status === 'Cancelled') {
          statusValue = 'Cancelled';
        } else {
          statusValue = dataFilter.status;
        }
        query += ` AND order_status = @status`;
        request.input("status", sql.NVarChar, statusValue);
      }

      if (dataFilter.type && dataFilter.type !== 'All') {
        let salesTypeValue;
        if (dataFilter.type === 'Trading') {
          salesTypeValue = 'Trading';
        } else if (dataFilter.type === 'Service') {
          salesTypeValue = 'Service';
        } else {
          salesTypeValue = dataFilter.type;
        }
        query += ` AND sales_type = @sales_type`;
        request.input("sales_type", sql.NVarChar, salesTypeValue);
      }

      if (dataFilter.sales_emp_id !== null && dataFilter.sales_emp_id !== undefined && dataFilter.sales_emp_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE sales_emp_id = @sales_emp_id)`;
        request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
      }

      if (dataFilter.company_id !== null && dataFilter.company_id !== undefined && dataFilter.company_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_id = @company_id)`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id !== null && dataFilter.branch_id !== undefined && dataFilter.branch_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_showroom_id = @branch_id)`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.warehouse_id !== null && dataFilter.warehouse_id !== undefined && dataFilter.warehouse_id !== '') {
        query += ` AND OrderedLines.warehouse_id = @warehouse_id`;
        request.input("warehouse_id", sql.Int, dataFilter.warehouse_id);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      query += ` ORDER BY order_date_sort DESC, so_id DESC, soi_id ASC`;

      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving sales orders:', err);
      console.error('Full error object:', err);
      console.error('Original error:', err.originalError);
      throw new Error('Error retrieving sales orders: ' + err.message);
    }
  }

  // static async getSalesOrderReport(dataFilter, req) {
  //     try {
  //       console.log("dataFilter:", dataFilter);
  //       const pool = await getConnection(req);
  //       const sql = require('mssql');
  //       let query = `
  //      ;WITH LatestStock AS (
  //   SELECT 
  //     item_id,
  //     warehouse_id,
  //     SUM(in_qty) - SUM(CASE WHEN document_type <> 'sales_delivery' THEN out_qty ELSE 0 END) AS stock_available
  //   FROM stocks
  //   GROUP BY item_id, warehouse_id
  // ),
  // -- Calculate total delivered quantity per order line
  // DeliveredQuantities AS (
  //   SELECT 
  //     sdi.order_id,
  //     sdi.base_line_id,
  //     SUM(sdi.quantity) AS delivered_qty
  //   FROM sales_delivery_items sdi
  //   WHERE sdi.is_deleted = 0 OR sdi.is_deleted IS NULL
  //   GROUP BY sdi.order_id, sdi.base_line_id
  // ),
  // OrderLines AS (
  //   SELECT 
  //     so.order_no,
  //     so.order_date,
  //     so.name as customer_name,
  //     so.customer_id,
  //     so.status as order_status,
  //     so.sales_type,
  //     so.project_name,
  //     so.due_date,
  //     so.is_active,
  //     soi.item_no,
  //     i.name as item_name,
  //     pv.name as preferred_vendor,
  //     soi.quantity,
  //     soi.unit_price,
  //     soi.tax_rate,
  //     soi.tax_amount,
  //     soi.total as line_total,
  //     bd.name as branch_name, 
  //     cd.company_name as company_name,
  //     (e.first_name + ' ' + e.last_name) as sales_employee_name,
  //     w.warehouse_name as warehouse_name,
  //     ls.stock_available as base_stock,
  //     soi.item_id,
  //     soi.warehouse_id,
  //     so.order_date as order_date_sort,
  //     so.id as so_id,
  //     soi.id as soi_id,
  //     soi.delivery_status,
  //     soi.delivery_remaining_qty,
  //     -- Get delivered quantity
  //     ISNULL(dq.delivered_qty, 0) AS delivered_qty,
  //     -- Determine if order line is fully delivered
  //     CASE 
  //       WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN 1 
  //       ELSE 0 
  //     END AS is_fully_delivered,
  //     -- Stock reduction logic:
  //     -- Only reduce stock for FULLY DELIVERED orders
  //     -- For partially delivered or not delivered, do NOT reduce stock
  //     CASE 
  //       WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN soi.quantity
  //       ELSE 0  -- No stock reduction for non-fully-delivered orders
  //     END AS stock_reduction_qty
  //   FROM sales_orders so
  //   LEFT JOIN sales_orders_items soi ON so.id = soi.order_id
  //   LEFT JOIN items i ON soi.item_no = i.item_no
  //   LEFT JOIN businesspartners pv ON i.p_prefered_vendor_id = pv.id
  //   LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
  //   LEFT JOIN branch b ON so.branch_id = b.id
  //   LEFT JOIN company_details cd ON b.company_id = cd.id
  //   LEFT JOIN employee e ON so.sales_emp_id = e.id
  //   LEFT JOIN warehouses w ON soi.warehouse_id = w.id
  //   LEFT JOIN LatestStock ls ON ls.item_id = soi.item_id AND ls.warehouse_id = soi.warehouse_id
  //   LEFT JOIN DeliveredQuantities dq ON dq.order_id = so.id AND dq.base_line_id = soi.id
  //   WHERE (so.order_date BETWEEN @startDate AND @endDate)
  //     AND soi.id IS NOT NULL
  // ),
  // OrderedLines AS (
  //   SELECT 
  //     order_no,
  //     order_date,
  //     customer_name,
  //     customer_id,
  //     order_status,
  //     sales_type,
  //     project_name,
  //     due_date,
  //     is_active,
  //     item_no,
  //     item_name,
  //     preferred_vendor,
  //     quantity,
  //     unit_price,
  //     tax_rate,
  //     tax_amount,
  //     line_total,
  //     branch_name,
  //     company_name,
  //     sales_employee_name,
  //     warehouse_name,
  //     base_stock,
  //     item_id,
  //     warehouse_id,
  //     order_date_sort,
  //     so_id,
  //     soi_id,
  //     delivery_status,
  //     delivery_remaining_qty,
  //     delivered_qty,
  //     is_fully_delivered,
  //     stock_reduction_qty,
  //     -- Running total of stock reductions
  //     SUM(stock_reduction_qty) OVER (
  //       PARTITION BY item_id, warehouse_id 
  //       ORDER BY order_date_sort ASC, so_id ASC, soi_id ASC 
  //       ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  //     ) AS running_reduction
  //   FROM OrderLines
  // )
  // SELECT 
  //   order_no,
  //   order_date,
  //   customer_name,
  //   order_status,
  //   sales_type,
  //   project_name,
  //   due_date,
  //   is_active,
  //   item_no,
  //   item_name,
  //   preferred_vendor,
  //   CAST(quantity AS DECIMAL(18, 2)) AS quantity,
  //   CAST(unit_price AS DECIMAL(18, 2)) AS unit_price,
  //   CAST(tax_rate AS DECIMAL(18, 2)) AS tax_rate,
  //   CAST(tax_amount AS DECIMAL(18, 2)) AS tax_amount,
  //   CAST(line_total AS DECIMAL(18, 2)) AS line_total,
  //   branch_name,
  //   company_name,
  //   sales_employee_name,
  //   warehouse_name,
  //   delivery_status,
  //   CAST(delivery_remaining_qty AS DECIMAL(18, 2)) AS delivery_remaining_qty,
  //   CAST(delivered_qty AS DECIMAL(18, 2)) AS delivered_qty,
  //   CASE 
  //     WHEN is_fully_delivered = 1 THEN 'Fully Delivered'
  //     WHEN delivered_qty > 0 THEN 'Partially Delivered'
  //     ELSE 'Not Delivered'
  //   END AS delivery_status_text,
  //   -- Stock calculation: Only reduce for fully delivered orders
  //   CAST((base_stock - running_reduction) AS DECIMAL(18, 2)) as stock,
  //   CAST((base_stock - running_reduction) AS DECIMAL(18, 2)) as available
  // FROM OrderedLines
  // WHERE 1 = 1
  //     `;

  //     let request = pool.request();

  //     // Apply filters
  //     if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
  //       query += ` AND order_no = @order_no`;
  //       request.input("order_no", sql.NVarChar, dataFilter.search);
  //     }

  //     if (dataFilter.item_no !== null && dataFilter.item_no !== undefined && dataFilter.item_no !== '') {
  //       query += ` AND item_no = @item_no`;
  //       request.input("item_no", sql.NVarChar, dataFilter.item_no);
  //     }

  //     if (dataFilter.customer_id !== null && dataFilter.customer_id !== undefined && dataFilter.customer_id !== '') {
  //       query += ` AND customer_id = @customer_id`;
  //       request.input("customer_id", sql.Int, dataFilter.customer_id);
  //     }

  //     if (dataFilter.status !== 'All') {
  //       let statusValue;
  //       if (dataFilter.status === 'Open') {
  //         statusValue = 'Open';
  //       } else if (dataFilter.status === 'Closed') {
  //         statusValue = 'Closed';
  //       } else if (dataFilter.status === 'Cancelled') {
  //         statusValue = 'Cancelled';
  //       } else {
  //         statusValue = dataFilter.status;
  //       }

  //       query += ` AND order_status = @status`;
  //       request.input("status", sql.NVarChar, statusValue);
  //     }

  //     if (dataFilter.type && dataFilter.type !== 'All') {
  //       let salesTypeValue;
  //       if (dataFilter.type === 'Trading') {
  //         salesTypeValue = 'Trading';
  //       } else if (dataFilter.type === 'Service') {
  //         salesTypeValue = 'Service';
  //       } else {
  //         salesTypeValue = dataFilter.type;
  //       }

  //       query += ` AND sales_type = @sales_type`;
  //       request.input("sales_type", sql.NVarChar, salesTypeValue);
  //     }

  //     if (dataFilter.sales_emp_id !== null && dataFilter.sales_emp_id !== undefined && dataFilter.sales_emp_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE sales_emp_id = @sales_emp_id)`;
  //       request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
  //     }

  //     if (dataFilter.company_id !== null && dataFilter.company_id !== undefined && dataFilter.company_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_id = @company_id)`;
  //       request.input("company_id", sql.Int, dataFilter.company_id);
  //     }

  //     if (dataFilter.branch_id !== null && dataFilter.branch_id !== undefined && dataFilter.branch_id !== '') {
  //       query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_showroom_id = @branch_id)`;
  //       request.input("branch_id", sql.Int, dataFilter.branch_id);
  //     }

  //     request
  //       .input("startDate", sql.Date, dataFilter.startDate)
  //       .input("endDate", sql.Date, dataFilter.endDate);

  //     query += ` ORDER BY order_date_sort DESC, so_id DESC, soi_id ASC`;

  //     const result = await request.query(query);
  //     return result.recordset;

  //   } catch (err) {
  //     console.error('Error retrieving sales orders:', err);
  //     throw new Error('Error retrieving sales orders: ' + err.message);
  //   }
  // }

  static async getSalesOrderRegisterReport(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      const sql = require('mssql');
      let query = `
     ;WITH LatestStock AS (
  SELECT 
    item_id,
    warehouse_id,
    SUM(ISNULL(in_qty, 0)) - SUM(ISNULL(out_qty, 0)) AS stock_available
  FROM stocks
  GROUP BY item_id, warehouse_id
),
DeliveredQuantities AS (
  SELECT 
    sdi.order_id,
    sdi.base_line_id,
    SUM(sdi.quantity) AS delivered_qty
  FROM sales_delivery_items sdi
  WHERE (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
  GROUP BY sdi.order_id, sdi.base_line_id
),
OpenCommitments AS (
  SELECT 
    soi2.item_id,
    soi2.warehouse_id,
    SUM(soi2.delivery_remaining_qty) AS total_remaining
  FROM sales_orders_items soi2
  INNER JOIN sales_orders so2 ON so2.id = soi2.order_id
  WHERE 
    (soi2.is_deleted = 0 OR soi2.is_deleted IS NULL)
    AND soi2.delivery_status <> 2
    AND soi2.delivery_remaining_qty > 0
    AND so2.status <> 'Cancelled'   
  GROUP BY soi2.item_id, soi2.warehouse_id
),
OrderLines AS (
  SELECT 
    so.order_no,
    so.order_date,
    so.name as customer_name,
    cust.code as customer_code,
    so.customer_id,
    so.status as order_status,
    so.sales_type,
    so.project_name,
    so.valid_until AS delivery_date,
    so.is_active,
    soi.item_no,
    i.name as item_name,
    pv.name as preferred_vendor,
    soi.quantity,
    soi.unit_price,
    soi.tax_rate,
    soi.tax_amount,
    soi.total as line_total,
    bd.name as branch_name, 
    cd.company_name as company_name,
    LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) as sales_employee_name,
    w.warehouse_name as warehouse_name,
    ls.stock_available as base_stock,
    soi.item_id,
    soi.warehouse_id,
    so.order_date as order_date_sort,
    so.id as so_id,
    soi.id as soi_id,
    soi.delivery_status,
    soi.delivery_remaining_qty,
    ISNULL(dq.delivered_qty, 0) AS delivered_qty,
    CASE 
      WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN 'Fully Delivered'
      WHEN ISNULL(dq.delivered_qty, 0) > 0 THEN 'Partially Delivered'
      ELSE 'Not Delivered'
    END AS delivery_status_text,
    CASE 
      WHEN ISNULL(dq.delivered_qty, 0) >= soi.quantity THEN 1 
      ELSE 0 
    END AS is_fully_delivered
  FROM sales_orders so
  INNER JOIN sales_orders_items soi ON so.id = soi.order_id
  LEFT JOIN items i ON soi.item_no = i.item_no
  LEFT JOIN businesspartners pv ON i.p_prefered_vendor_id = pv.id
  LEFT JOIN businesspartners cust ON so.customer_id = cust.id
  LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
  LEFT JOIN branch b ON so.branch_id = b.id
  LEFT JOIN company_details cd ON b.company_id = cd.id
  LEFT JOIN employee e ON so.sales_emp_id = e.id
  LEFT JOIN warehouses w ON soi.warehouse_id = w.id
  OUTER APPLY (
    SELECT TOP 1 s.stock_available
    FROM stocks s
    WHERE s.item_id = soi.item_id 
      AND s.warehouse_id = soi.warehouse_id
      AND s.document_date <= so.order_date
    ORDER BY s.created_at DESC
  ) ls
  LEFT JOIN DeliveredQuantities dq ON dq.order_id = so.id AND dq.base_line_id = soi.id
  WHERE so.order_date <= @endDate
    AND soi.id IS NOT NULL

    AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)  -- Exclude deleted records
    AND soi.delivery_status <> 2
    AND soi.delivery_remaining_qty > 0
)
SELECT 
  order_no,
  order_date,
  customer_name,
  customer_code,
  order_status,
  sales_type,
  project_name,
  delivery_date,
  is_active,
  item_no,
  item_name,
  preferred_vendor,
  CAST(quantity AS DECIMAL(18, 2)) AS quantity,
  CAST(unit_price AS DECIMAL(18, 2)) AS unit_price,
  CAST(tax_rate AS DECIMAL(18, 2)) AS tax_rate,
  CAST(tax_amount AS DECIMAL(18, 2)) AS tax_amount,
  CAST(line_total AS DECIMAL(18, 2)) AS line_total,
  branch_name,
  company_name,
  sales_employee_name,
  warehouse_name,
  delivery_status_text AS delivery_status,
  CAST(delivery_remaining_qty AS DECIMAL(18, 2)) AS delivery_remaining_qty,
  CAST(delivered_qty AS DECIMAL(18, 2)) AS delivered_qty,
  CAST(ISNULL(ls2.stock_available, 0) AS DECIMAL(18, 2)) as stock,
  -- Available = stock - delivery_remaining_qty for this specific line
  CAST(ISNULL(ls2.stock_available, 0) - ISNULL(OrderLines.delivery_remaining_qty, 0) AS DECIMAL(18, 2)) as available,
  -- Total committed qty for this item and warehouse (should be 41)
  ISNULL(oc.total_remaining, 0) AS total_committed_qty,
  -- Available against total committed
  CAST(ISNULL(ls2.stock_available, 0) - ISNULL(oc.total_remaining, 0) AS DECIMAL(18, 2)) as available_against_total
FROM OrderLines
LEFT JOIN OpenCommitments oc ON oc.item_id = OrderLines.item_id AND oc.warehouse_id = OrderLines.warehouse_id
LEFT JOIN LatestStock ls2 ON ls2.item_id = OrderLines.item_id AND ls2.warehouse_id = OrderLines.warehouse_id
WHERE order_date_sort >= @startDate
    `;

      let request = pool.request();

      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND order_no = @order_no`;
        request.input("order_no", sql.NVarChar, dataFilter.search);
      }

      if (dataFilter.item_no !== null && dataFilter.item_no !== undefined && dataFilter.item_no !== '') {
        query += ` AND item_no = @item_no`;
        request.input("item_no", sql.NVarChar, dataFilter.item_no);
      }

      if (dataFilter.customer_id !== null && dataFilter.customer_id !== undefined && dataFilter.customer_id !== '') {
        query += ` AND customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.status !== 'All') {
        let statusValue;
        if (dataFilter.status === 'Open') {
          statusValue = 'Open';
        } else if (dataFilter.status === 'Closed') {
          statusValue = 'Closed';
        } else if (dataFilter.status === 'Cancelled') {
          statusValue = 'Cancelled';
        } else {
          statusValue = dataFilter.status;
        }
        query += ` AND order_status = @status`;
        request.input("status", sql.NVarChar, statusValue);
      }

      if (dataFilter.type && dataFilter.type !== 'All') {
        let salesTypeValue;
        if (dataFilter.type === 'Trading') {
          salesTypeValue = 'Trading';
        } else if (dataFilter.type === 'Service') {
          salesTypeValue = 'Service';
        } else {
          salesTypeValue = dataFilter.type;
        }
        query += ` AND sales_type = @sales_type`;
        request.input("sales_type", sql.NVarChar, salesTypeValue);
      }

      if (dataFilter.sales_emp_id !== null && dataFilter.sales_emp_id !== undefined && dataFilter.sales_emp_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE sales_emp_id = @sales_emp_id)`;
        request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
      }

      if (dataFilter.company_id !== null && dataFilter.company_id !== undefined && dataFilter.company_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_id = @company_id)`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id !== null && dataFilter.branch_id !== undefined && dataFilter.branch_id !== '') {
        query += ` AND so_id IN (SELECT id FROM sales_orders WHERE branch_showroom_id = @branch_id)`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.warehouse_id !== null && dataFilter.warehouse_id !== undefined && dataFilter.warehouse_id !== '') {
        query += ` AND OrderLines.warehouse_id = @warehouse_id`;
        request.input("warehouse_id", sql.Int, dataFilter.warehouse_id);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      query += ` ORDER BY order_date_sort DESC, so_id DESC, soi_id ASC`;

      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving sales orders:', err);
      console.error('Full error object:', err);
      console.error('Original error:', err.originalError);
      throw new Error('Error retrieving sales orders: ' + err.message);
    }
  }
  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT  A.[id], 
                  A.[customer_id], 
                  A.[order_no], 
                  A.[status],
                  FORMAT(A.order_date, 'yyyy-MM-dd') AS [order_date],
                  FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
                  FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
                  FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
                  A.[name], 
                  A.[contact_person_id], 
                  A.[customer_ref_no], 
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
                  A.[round_off], 
                  A.[freight], 
                  A.[branch_id], 
                  A.[currency_id], 
                  A.[sales_type],
                  A.[gross_amount], 
                  A.[freight_tax_amount], 
                  A.[project_name],
                  A.[revision_id], 
                  A.[is_active], 
                  A.[currency_type],
                  A.[tax_rate_id],
                  A.pms_visit_details,
              A.[convert_currency_id] ,
          A.motor_warranty,A.other_parts_warranty,A.consumable_warranty
                      ,A.exchange_rate, A.branch_showroom_id, A.tele_caller_name,
                A.referred_by,
                A.referral_contact,
                A.future_gst_no, A.attach_document_type
              ,B.branch_name AS BranchName
              ,C.name AS PaymentName
              ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
              ,E.name AS CurrencyName
              FROM sales_orders AS A
              LEFT JOIN branch AS B ON B.id=A.branch_id
              LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
              LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
              LEFT JOIN currency AS E ON E.id=A.currency_id
              WHERE A.order_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Sales Order' as document_name, A.id as document_id, A.order_no as document_no, A.order_date as document_date, A.total, A.discount_percent, A.tax,     A.tele_caller_name,
                      A.referred_by,
                      A.referral_contact,
                      A.future_gst_no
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

  static async getBySalesTypeCustId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)

        //.query(`SELECT * FROM sales_orders where customer_id=@customer_id AND sales_type='Project' and status ='Open'`);
        .query(`SELECT A.*, (SELECT enquiry_no from sales_enquiry where id = (SELECT DISTINCT base_id from sales_orders_items where order_id = A.id AND base_type='Enquiry')) as  enquiry_no FROM sales_orders As A where A.customer_id=@customer_id AND sales_type='Project' and status ='Open'`)
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_quotation: ${error.message}`);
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
                      order_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      order_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      order_no AS last_document_no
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
                  WHERE document_id = 37 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 37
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

  static async getSalesOrderByProject(project_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('project_id', sql.Int, project_id)
        .query(` select SUM(A.quantity) as total_qty, SUM(A.total) as total_amount  from sales_orders_items as A
            LEFT JOIN sales_orders AS B ON A.order_id=B.id
            WHERE B.bp_project_id = @project_id group by B.bp_project_id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByIdRevisionIds(document_id, revisionIds, req) {
    try {
      // Validate input
      if (!document_id || !revisionIds || !Array.isArray(revisionIds)) {
        throw new Error('Invalid input parameters');
      }

      const pool = await getConnection(req);
      const request = pool.request();

      // Return empty array if no revision IDs provided
      if (revisionIds.length === 0) {
        return [];
      }

      // Create parameterized query
      // const query = `
      //       SELECT 
      //           *, CASE WHEN revision_id = 0 THEN 'Original' 
      //                   ELSE CONCAT('Revision ', revision_id) 
      //                   END as revision_name 
      //       FROM ${this.tablename} AS A
      //       WHERE A.id = @document_id 
      //       AND A.revision_id IN (${revisionIds.map((_, index) => `@id${index}`).join(', ')})
      //       ORDER BY A.id`;
      const query = `  SELECT A.*, CASE WHEN B.revision_id = 0 THEN 'Original' 
                         ELSE CONCAT('Revision ', B.revision_id) 
                         END as revision_name,
                           C.code as project_code
                             from sales_orders AS A
                    JOIN ( SELECT
                      order_id,
                      revision_id,
                      COUNT(id) as item_count,
                      SUM(quantity) as total_quantity
                  FROM  
                  sales_orders_items 
                  WHERE order_id = @document_id
                      AND revision_id IN (${revisionIds.map((_, index) => `@id${index}`).join(', ')})
                  GROUP BY order_id, revision_id
                  ) AS B  ON A.id = B.order_id  
                    LEFT JOIN bp_project AS C ON A.bp_project_id = C.id  ORDER BY B.revision_id`;
      // Bind parameters
      request.input('document_id', sql.Int, document_id);
      revisionIds.forEach((id, index) => {
        console.log(`id${index}:`, id)
        request.input(`id${index}`, sql.Int, id);
      });
      console.log("query:", query)
      // Execute query
      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error(`Error fetching ${this.tablename} items by IDs:`, err);
      throw new Error(`Error fetching ${this.tablename} items by IDs: ${err.message}`);
    }
  }


  static async getSalesOrderByClientIdRevisionId(customer_id, project_id, sales_order_id = '', revisionIds, req) {
    try {
      // Input validation
      if (!customer_id || !Number.isInteger(customer_id)) {
        throw new Error('Invalid customer_id');
      }
      if (!Array.isArray(revisionIds)) {
        revisionIds = []; // Default to empty array if not provided
      }
      console.log("sales_order_id:", sales_order_id)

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

      if (sales_order_id != "") {
        query += ` AND A.id = @sales_order_id`;
        request.input('sales_order_id', sql.Int, sales_order_id);
      }
      else {
        query += ` AND A.id NOT IN (select sales_order_id from job_transmittal)`;
      }
      request.input('customer_id', sql.Int, customer_id);
      request.input('project_id', sql.Int, project_id);
      console.log("query:", query)
      const result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error in getSalesOrderByClientIdRevisionId:', error);
      throw new Error(`Error fetching sales orders: ${error.message}`);
    }
  }

  static async UpdateVisit(id,visitdays, userId, req, transaction) {
     try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('pms_visit_details', sql.Int, visitdays)
        .input('updated_by', sql.Int, userId)
        .input('narration', sql.NVarChar, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            pms_visit_details = @pms_visit_details,
            updated_by = @updated_by
          WHERE id = @id
        `);
         } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }
  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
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

  static async getSalesOrderBranchReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const sql = require('mssql');
      const User = require('./User');

      let query = `
        SELECT 
          so.id,
          so.id AS so_id,
          so.order_no,
          so.order_date,
          so.posting_date,
          so.due_date,
          so.valid_until AS delivery_date,
          so.status AS order_status,
          so.sales_type,
          so.project_name,
          so.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, so.name) AS customer_name,
          so.branch_showroom_id,
          bd.name AS branch_name,
          so.branch_id,
          cd.company_name AS company_name,
          so.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          CAST(ISNULL(so.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(so.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(so.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(so.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(so.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(so.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(so.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(so.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(so.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(so.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(so.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          so.remarks,
          so.narration,
          CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity,
          CAST(ISNULL(items_agg.remaining_qty, 0) AS DECIMAL(18, 2)) AS remaining_qty,
          CAST(ISNULL(deliv_agg.delivered_qty, 0) AS DECIMAL(18, 2)) AS delivered_qty,
          CASE 
            WHEN so.status = 'Cancelled' THEN 'Cancelled'
            WHEN ISNULL(deliv_agg.delivered_qty, 0) >= ISNULL(items_agg.total_quantity, 0) AND ISNULL(items_agg.total_quantity, 0) > 0 THEN 'Fully Delivered'
            WHEN ISNULL(deliv_agg.delivered_qty, 0) > 0 THEN 'Partially Delivered'
            ELSE 'Not Delivered'
          END AS delivery_status
        FROM sales_orders so
        LEFT JOIN businesspartners cust ON so.customer_id = cust.id
        LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
        LEFT JOIN branch b ON so.branch_id = b.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON so.sales_emp_id = e.id
        OUTER APPLY (
          SELECT 
            SUM(soi.quantity) AS total_quantity,
            SUM(soi.delivery_remaining_qty) AS remaining_qty
          FROM sales_orders_items soi
          WHERE soi.order_id = so.id AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
        ) items_agg
        OUTER APPLY (
          SELECT 
            SUM(sdi.quantity) AS delivered_qty
          FROM sales_delivery_items sdi
          WHERE sdi.order_id = so.id AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
        ) deliv_agg
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND so.order_date >= @startDate AND so.order_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND so.order_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND so.order_date <= @endDate`;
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
        // otherwise (All Employees / empty), show all employee order documents.
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND so.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        // Regular employees: only see their corresponding employee's sales orders
        if (!userEmpId) {
          const userRec = await User.getById(currentUserId, req);
          userEmpId = userRec?.emp_id;
        }
        if (userEmpId) {
          query += ` AND so.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          // If no emp_id attached to user, fallback to created_by or empty
          query += ` AND (so.created_by = @currentUserId OR so.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND so.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
        query += ` AND so.branch_id = @company_id`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND so.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND so.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.type && dataFilter.type !== 'All') {
        query += ` AND so.sales_type = @sales_type`;
        request.input("sales_type", sql.NVarChar, dataFilter.type);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (so.order_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR so.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY so.order_date DESC, so.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesOrderBranchReport:', err);
      throw new Error('Error retrieving sales order branch report: ' + err.message);
    }
  }

  static async getSalesOrderConsolidateReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const sql = require('mssql');
      const User = require('./User');

      let query = `
        SELECT 
          so.id,
          so.id AS so_id,
          so.order_no,
          so.order_date,
          so.posting_date,
          so.due_date,
          so.status AS order_status,
          so.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, so.name) AS customer_name,
          so.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          so.branch_showroom_id,
          bd.name AS branch_name,
          CAST(ISNULL(so.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(so.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(so.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(so.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(so.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(so.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(so.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(so.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(so.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(so.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(so.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          so.remarks
        FROM sales_orders so
        LEFT JOIN businesspartners cust ON so.customer_id = cust.id
        LEFT JOIN employee e ON so.sales_emp_id = e.id
        LEFT JOIN branch_details bd ON so.branch_showroom_id = bd.id
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND so.order_date >= @startDate AND so.order_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND so.order_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND so.order_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND so.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      // User ID 1 and 21 bypass employee restriction
      const currentUserId = Number(userId);
      if (currentUserId === 1 || currentUserId === 21) {
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND so.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        const userRec = await User.getById(currentUserId, req);
        const userEmpId = userRec?.emp_id;
        if (userEmpId) {
          query += ` AND so.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          query += ` AND (so.created_by = @currentUserId OR so.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND so.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (so.order_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR e.first_name LIKE @searchPattern OR e.last_name LIKE @searchPattern OR bd.name LIKE @searchPattern OR so.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY so.order_date DESC, so.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesOrderConsolidateReport:', err);
      throw new Error('Error retrieving sales order consolidate report: ' + err.message);
    }
  }
}

module.exports = SalesOrder;
