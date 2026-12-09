// const getConnection = require("../server"); // Assuming you have a server module for database connection
// const sql = require("mssql");

// class SalesEnquiry {
//   static tablename = "sales_enquiry";
//   static async create(data, req, transaction) {
//     try {
//       const pool = await getConnection(req);
//       const request = transaction
//         ? new sql.Request(transaction)
//         : pool.request();
//       const result = await request
//         .input("customer_id", sql.Int, data.customer_id)
//         .input("enquiry_no", sql.NVarChar, data.enquiry_no)
//         .input("status", sql.NVarChar, data.status)
//         .input("enquiry_date", sql.Date, data.enquiry_date || null)
//         .input("valid_until", sql.Date, data.valid_until || null)
//         .input("name", sql.NVarChar, data.name || null)
//         .input("customer_ref_no", sql.NVarChar, data.customer_ref_no || null)
//         .input("posting_date", sql.Date, data.posting_date)
//         .input("due_date", sql.Date, data.due_date)
//         .input("contact_person_id", sql.Int, data.contact_person_id || null)
//         .input("payment_term_id", sql.Int, data.payment_term_id || null)
//         .input("bp_project_id", sql.Int, data.bp_project_id || null)
//         .input("sales_emp_id", sql.Int, data.sales_emp_id || null)
//         .input("owner_id", sql.Int, data.owner_id || null)
//         .input("sub_total", sql.Float, data.sub_total || null)
//         .input("discount_percent", sql.Float, data.discount_percent || null)
//         .input("discount", sql.Float, data.discount || null)
//         .input("tax", sql.Float, data.tax || null)
//         .input("round_off", sql.Float, data.round_off || 0.0)
//         .input("total", sql.Float, data.total || null)
//         .input("remarks", sql.Text, data.remarks || null)
//         .input("narration", sql.NVarChar(sql.MAX), data.narration || null)
//         .input("freight", sql.Float, data.freight || null)
//         .input("sales_type", sql.NVarChar, data.sales_type || null)
//         .input("is_bid", sql.NVarChar, data.is_bid || null)
//         .input("notbid_reasons", sql.NVarChar, data.notbid_reasons || null)
//         .input("branch_id", sql.Int, data.branch_id || null)
//         .input("currency_type", sql.NVarChar, data.currency_type || null)
//         .input("currency_id", sql.Int, data.currency_id || null)
//         .input("created_by", sql.Int, data.created_by)
//         .input("gross_amount", sql.Float, data.gross_amount || null)
//         .input("freight_tax_amount", sql.Float, data.freight_tax_amount || null)
//         .input("project_name", sql.NVarChar, data.project_name || null)
//         .input("exchange_rate", sql.Decimal, data.exchange_rate || null)
//         .input("branch_showroom_id", sql.Int, data.branch_showroom_id || null)

//         .input("type_of_call", sql.NVarChar(50), data.type_of_call || null)
//         .input("tele_caller_id", sql.Int, data.tele_caller_id || null)

//         .input(
//           "tele_caller_status",
//           sql.NVarChar(50),
//           data.tele_caller_status || null,
//         )
//         .input(
//           "tele_caller_remarks",
//           sql.NVarChar(sql.MAX),
//           data.tele_caller_remarks || null,
//         )
//         .input(
//           "executive_status",
//           sql.NVarChar(50),
//           data.executive_status || null,
//         )
//         .input("source", sql.NVarChar(255), data.source || null)
//         .input("enquiry_brand", sql.NVarChar(255), data.enquiry_brand || null)
//         .input("forward", sql.NVarChar(10), data.forward || null)
//         .input("enquiry_detail", sql.NVarChar(100), data.enquiry_detail || null)
//         .input("enquiry_details_id", sql.Int, data.enquiry_details_id || null)
//         .input("executive_id", sql.Int, data.executive_id || null)
//         .input("budget", sql.Decimal(18, 3), data.budget || null)
//         .input("next_followup_date", sql.Date, data.next_followup_date || null)
//         .input("response", sql.NVarChar(10), data.response || null)
//         .input(
//           "sales_exe_status",
//           sql.NVarChar(sql.MAX),
//           data.sales_exe_status || null,
//         )
//         .input("sr_visit", sql.NVarChar(255), data.sr_visit || null)
//         .input("value", sql.Decimal(18, 3), data.value || null)
//         .input("quote_value", sql.Decimal(18, 3), data.quote_value || null)
//         .input(
//           "order_lost_value",
//           sql.Decimal(18, 3),
//           data.order_lost_value || null,
//         )
//         .input("order_no", sql.NVarChar(100), data.order_no || null)
//         .input("model_no", sql.NVarChar(255), data.model_no || null)
//         .input(
//           "reason_for_cancel",
//           sql.NVarChar(sql.MAX),
//           data.reason_for_cancel || null,
//         )
//         .input(
//           "cold_before_price",
//           sql.NVarChar(sql.MAX),
//           data.cold_before_price || null,
//         )
//         .input(
//           "lost_compet_price",
//           sql.NVarChar(sql.MAX),
//           data.lost_compet_price || null,
//         )
//            .input("referred_by", sql.NVarChar(255), data.referred_by || null)
//       .input("referral_contact", sql.NVarChar(255), data.referral_contact || null)
//       .query(`INSERT INTO sales_enquiry (
//           customer_id, enquiry_no, status, enquiry_date, valid_until, name, contact_person_id, customer_ref_no,
//           payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
//           discount, tax, round_off, total, remarks, narration, created_by, freight, sales_type, is_bid, notbid_reasons,  
//           branch_id, currency_id, gross_amount, freight_tax_amount, project_name, posting_date, due_date, currency_type, exchange_rate,
//           type_of_call, tele_caller_id, tele_caller_status, tele_caller_remarks, executive_status, source, enquiry_brand, forward, enquiry_detail, enquiry_details_id, executive_id, budget, next_followup_date, response, sales_exe_status, sr_visit, 
//           value, quote_value, order_lost_value, order_no, model_no, reason_for_cancel, cold_before_price, lost_compet_price, branch_showroom_id,   referred_by, referral_contact
//         ) VALUES (
//           @customer_id, @enquiry_no, @status, @enquiry_date, @valid_until, @name, @contact_person_id, @customer_ref_no,
//           @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
//           @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @freight, @sales_type, @is_bid, @notbid_reasons, 
//           @branch_id, @currency_id, @gross_amount, @freight_tax_amount, @project_name, @posting_date, @due_date, @currency_type, @exchange_rate,
//           @type_of_call, @tele_caller_id, @tele_caller_status, @tele_caller_remarks, @executive_status, @source, @enquiry_brand, @forward, @enquiry_detail, @enquiry_details_id, @executive_id, @budget, @next_followup_date, @response, @sales_exe_status, @sr_visit,
//           @value, @quote_value, @order_lost_value, @order_no, @model_no, @reason_for_cancel, @cold_before_price, @lost_compet_price, @branch_showroom_id,  @referred_by, @referral_contact
//         ); SELECT SCOPE_IDENTITY() AS id`);

//       return result.recordset[0].id;
//     } catch (error) {
//       throw new Error(`Error creating sales enquiry: ${error.message}`);
//     }
//   }

//   static async getById(id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request().input("id", sql.Int, id)
//         .query(`SELECT 
//                 A.[id],
//                 A.[customer_id],
//                 A.[enquiry_no],
//                 A.[status],
//                 FORMAT(A.enquiry_date, 'yyyy-MM-dd') AS [enquiry_date],
//                 FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
//                 FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
//                 FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
//                 A.[name],
//                 A.[contact_person_id],
//                 A.[customer_ref_no],
//                 A.[payment_term_id],
//                 A.[bp_project_id],
//                 A.[sales_emp_id],
//                 A.[owner_id],
//                 A.[sub_total],
//                 A.[discount_percent],
//                 A.[discount],
//                 A.[tax],
//                 A.[round_off],
//                 A.[total],
//                 A.[freight],
//                 A.[remarks],
//                 A.[narration],
//                 A.[sales_type],
//                 A.[is_bid],
//                 A.[notbid_reasons],
//                 A.[branch_id],
//                 A.[currency_id],
//                 A.currency_type,
//                 A.gross_amount,
//                 A.freight_tax_amount,
//                 A.project_name,
//                 A.[is_active],
//                 A.exchange_rate,
//                 A.type_of_call,
//                 A.tele_caller_status,
//                 A.tele_caller_remarks,
//                 A.executive_status,
//                 A.executive_notification_sent, 
//                 A.source,
//                 A.enquiry_brand,
//                 A.forward,
//                 A.enquiry_detail,
//                 A.enquiry_details_id,
//                 A.executive_id,
//                 A.budget,
//                 FORMAT(A.next_followup_date, 'yyyy-MM-dd') AS [next_followup_date],
//                 A.response,
//                 A.sales_exe_status,
//                 A.sr_visit,
//                 A.value,
//                 A.quote_value,
//                 A.order_lost_value,
//                 A.order_no,
//                 A.model_no,
//                 A.reason_for_cancel,
//                 A.cold_before_price,
//                 A.lost_compet_price,
//                 A.tele_caller_id,  -- Add this field
//                 A.branch_showroom_id,  -- Add this field
//                      A.referred_by,
//               A.referral_contact,
//                 -- Joins for display names
//                 B.branch_name AS BranchName,
//                 C.name AS PaymentName,
//                 CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName,
//                 E.name AS CurrencyName,
//                 CONCAT(F.first_name, ' ', F.last_name) AS ExecutiveName,
//                 CONCAT(G.first_name, ' ', G.last_name) AS TeleCallerName  -- Add this join for tele caller name

//             FROM sales_enquiry AS A
//             LEFT JOIN branch AS B ON B.id = A.branch_id
//             LEFT JOIN payment_terms AS C ON C.id = A.[payment_term_id]
//             LEFT JOIN bp_contact_person AS D ON D.id = A.contact_person_id
//             LEFT JOIN currency AS E ON E.id = A.currency_id
//             LEFT JOIN employee AS F ON F.id = A.executive_id
//             LEFT JOIN employee AS G ON G.id = A.tele_caller_id  -- Add this join for tele caller
//             WHERE A.id = @id`);
//       const parentData = result.recordset[0];
//           if (parentData && parentData.customer_id) {
//             const customerResult = await pool.request()
//               .input("customer_id", sql.Int, parentData.customer_id)
//               .query(`SELECT bp.*, 
//               (SELECT * FROM bp_contact_person WHERE bp_id = bp.id FOR JSON PATH) AS contactPersonsJson
//               FROM businesspartners bp
//               WHERE bp.id = @customer_id`);

//             const customer = customerResult.recordset[0] || null;
//             if (customer) {
//               customer.contactPersons = customer.contactPersonsJson 
//               ? JSON.parse(customer.contactPersonsJson) 
//               : [];
//               delete customer.contactPersonsJson;
//             }
//            parentData.customer = customer;
//           } 
//     return parentData;
//   } catch (error) {
//     throw new Error(`Error fetching sales enquiry: ${error.message}`);
//   }
// }

//   static async getAll(req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request().query("SELECT * FROM sales_enquiry");
//       return result.recordset;
//     } catch (error) {
//       throw new Error(`Error fetching sales enquiries: ${error.message}`);
//     }
//   }

//   static async getAllOpenEnquiry(req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()

//         .query(
//           `SELECT * FROM sales_enquiry where   status ='Open'  AND (is_bid = 'Bid' OR is_bid IS NULL);`,
//         );
//       return result.recordset;
//     } catch (error) {
//       throw new Error(`Error fetching sales enquiries: ${error.message}`);
//     }
//   }

//   static async getByCustomerId(customer_id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()
//         .input("customer_id", sql.Int, customer_id)
//         .query(
//           `SELECT * FROM sales_enquiry where customer_id=@customer_id and status ='Open'  AND (is_bid = 'Bid' OR is_bid IS NULL);`,
//         );
//       return result.recordset;
//     } catch (error) {
//       throw new Error(`Error fetching sales enquiries: ${error.message}`);
//     }
//   }

//   static async getBidByCustId(customer_id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()
//         .input("customer_id", sql.Int, customer_id)
//         .query(
//           `SELECT * FROM sales_enquiry where customer_id=@customer_id and status ='Open' AND is_bid='Bid'`,
//         );
//       return result.recordset;
//     } catch (error) {
//       throw new Error(`Error fetching sales enquiries: ${error.message}`);
//     }
//   }

//   static async getLastItem(req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()

//         .query("SELECT enquiry_no FROM sales_enquiry   ORDER BY id DESC");
//       return result.recordset[0];
//     } catch (error) {
//       throw new Error(`Error fetching sales enquiry: ${error.message}`);
//     }
//   }
//   //   static async getById(id, req) {
//   //     try {
//   //       const pool = await getConnection(req);
//   //       const result = await pool.request()
//   //         .input('id', sql.Int, id)
//   //         .query(`SELECT
//   //     A.[id],
//   //     A.[customer_id],
//   //     A.[enquiry_no],
//   //     A.[status],
//   //     FORMAT(A.enquiry_date, 'yyyy-MM-dd') AS [enquiry_date],
//   //     FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
//   //     FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
//   //     FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
//   //     A.[name],
//   //     A.[contact_person_id],
//   //     A.[customer_ref_no],
//   //     A.[payment_term_id],
//   //     A.[bp_project_id],
//   //     A.[sales_emp_id],
//   //     A.[owner_id],
//   //     A.[sub_total],
//   //     A.[discount_percent],
//   //     A.[discount],
//   //     A.[tax],
//   //     A.[round_off],
//   //     A.[total],
//   //     A.[freight],
//   //     A.[remarks],
//   //     A.[narration],
//   //     A.[sales_type],
//   //     A.[is_bid],
//   //     A.[notbid_reasons],
//   //     A.[branch_id],
//   //     A.[currency_id],
//   //     A.currency_type,
//   //     A.gross_amount,
//   //     A.freight_tax_amount,
//   //     A.project_name,
//   //     A.[is_active]
//   //     ,A.exchange_rate
//   // 	,B.branch_name AS BranchName
//   // 	,C.name AS PaymentName
//   //   ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
//   //   ,E.name AS CurrencyName
//   // FROM sales_enquiry AS A
//   // LEFT JOIN branch AS B ON B.id=A.branch_id
//   // LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
//   // LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
//   // LEFT JOIN currency AS E ON E.id=A.currency_id

//   //  WHERE A.id = @id`);
//   //       return result.recordset[0];
//   //     } catch (error) {
//   //       throw new Error(`Error fetching sales enquiry: ${error.message}`);
//   //     }
//   //   }

//   static async update(id, data, req, transaction) {
//     try {
//       const pool = await getConnection(req);
//       const request = transaction
//         ? new sql.Request(transaction)
//         : pool.request();
//       const result = await request
//         .input("id", sql.Int, id)
//         .input("customer_id", sql.Int, data.customer_id)
//         .input("enquiry_no", sql.NVarChar, data.enquiry_no)
//         .input("status", sql.NVarChar, data.status)
//         .input("enquiry_date", sql.Date, data.enquiry_date || null)
//         .input("valid_until", sql.Date, data.valid_until || null)
//         .input("name", sql.NVarChar, data.name || null)
//         .input("customer_ref_no", sql.NVarChar, data.customer_ref_no || null)
//         .input("posting_date", sql.Date, data.posting_date)
//         .input("due_date", sql.Date, data.due_date)
//         .input("contact_person_id", sql.Int, data.contact_person_id || null)
//         .input("payment_term_id", sql.Int, data.payment_term_id || null)
//         .input("bp_project_id", sql.Int, data.bp_project_id || null)
//         .input("sales_emp_id", sql.Int, data.sales_emp_id || null)
//         .input("owner_id", sql.Int, data.owner_id || null)
//         .input("sub_total", sql.Float, data.sub_total || null)
//         .input("discount_percent", sql.Float, data.discount_percent || null)
//         .input("discount", sql.Float, data.discount || null)
//         .input("tax", sql.Float, data.tax || 0.0)
//         .input("round_off", sql.Float, data.round_off || 0.0)
//         .input("total", sql.Float, data.total || null)
//         .input("remarks", sql.Text, data.remarks || null)
//         .input("narration", sql.NVarChar(sql.MAX), data.narration || null)
//         .input("sales_type", sql.NVarChar, data.sales_type || null)
//         .input("is_bid", sql.NVarChar, data.is_bid || null)
//         .input("notbid_reasons", sql.NVarChar, data.notbid_reasons || null)
//         .input("branch_id", sql.Int, data.branch_id || null)
//         .input("currency_type", sql.NVarChar, data.currency_type || null)
//         .input("currency_id", sql.Int, data.currency_id || null)
//         .input("is_active", sql.TinyInt, data.is_active)
//         .input("updated_by", sql.Int, data.updated_by)
//         .input("freight", sql.Float, data.freight || null)
//         .input("gross_amount", sql.Float, data.gross_amount || null)
//         .input("freight_tax_amount", sql.Float, data.freight_tax_amount || null)
//         .input("project_name", sql.NVarChar, data.project_name || null)
//         .input("exchange_rate", sql.Float, data.exchange_rate || null)
//         .input("branch_showroom_id", sql.Int, data.branch_showroom_id || null)

//         .input("type_of_call", sql.NVarChar(50), data.type_of_call || null)
//         .input("tele_caller_id", sql.Int, data.tele_caller_id || null)
//         .input(
//           "tele_caller_status",
//           sql.NVarChar(50),
//           data.tele_caller_status || null,
//         )
//         .input(
//           "tele_caller_remarks",
//           sql.NVarChar(sql.MAX),
//           data.tele_caller_remarks || null,
//         )
//         .input(
//           "executive_status",
//           sql.NVarChar(50),
//           data.executive_status || null,
//         )
//         .input("source", sql.NVarChar(255), data.source || null)
//         .input("enquiry_brand", sql.NVarChar(255), data.enquiry_brand || null)
//         .input("forward", sql.NVarChar(10), data.forward || null)
//         .input("enquiry_detail", sql.NVarChar(100), data.enquiry_detail || null)
//         .input("enquiry_details_id", sql.Int, data.enquiry_details_id || null)
//         .input("executive_id", sql.Int, data.executive_id || null)
//         .input("budget", sql.Decimal(18, 3), data.budget || null)
//         .input("next_followup_date", sql.Date, data.next_followup_date || null)
//         .input("response", sql.NVarChar(10), data.response || null)
//         .input(
//           "sales_exe_status",
//           sql.NVarChar(sql.MAX),
//           data.sales_exe_status || null,
//         )
//         .input("sr_visit", sql.NVarChar(255), data.sr_visit || null)
//         .input("value", sql.Decimal(18, 3), data.value || null)
//         .input("quote_value", sql.Decimal(18, 3), data.quote_value || null)
//         .input(
//           "order_lost_value",
//           sql.Decimal(18, 3),
//           data.order_lost_value || null,
//         )
//         .input("order_no", sql.NVarChar(100), data.order_no || null)
//         .input("model_no", sql.NVarChar(255), data.model_no || null)
//         .input(
//           "reason_for_cancel",
//           sql.NVarChar(sql.MAX),
//           data.reason_for_cancel || null,
//         )
//         .input(
//           "cold_before_price",
//           sql.NVarChar(sql.MAX),
//           data.cold_before_price || null,
//         )
//         .input(
//           "lost_compet_price",
//           sql.NVarChar(sql.MAX),
//           data.lost_compet_price || null,
//         )
//             .input("referred_by", sql.NVarChar(255), data.referred_by || null)
//       .input("referral_contact", sql.NVarChar(255), data.referral_contact || null)
//       .query(`UPDATE sales_enquiry SET
//           customer_id = @customer_id, 
//           enquiry_no = @enquiry_no, 
//           status = @status, 
//           enquiry_date = @enquiry_date,
//           valid_until = @valid_until, 
//           name = @name, 
//           contact_person_id = @contact_person_id, 
//           customer_ref_no = @customer_ref_no,
//           payment_term_id = @payment_term_id, 
//           bp_project_id = @bp_project_id, 
//           sales_emp_id = @sales_emp_id,
//           owner_id = @owner_id, 
//           sub_total = @sub_total, 
//           discount_percent = @discount_percent, 
//           discount = @discount,
//           tax = @tax, 
//           round_off = @round_off,  
//           total = @total, 
//           remarks = @remarks, 
//           narration = @narration, 
//           is_active = @is_active,
//           updated_by = @updated_by, 
//           freight = @freight, 
//           sales_type = @sales_type, 
//           is_bid = @is_bid, 
//           notbid_reasons = @notbid_reasons, 
//           branch_id = @branch_id, 
//           currency_id = @currency_id, 
//           gross_amount = @gross_amount, 
//           freight_tax_amount = @freight_tax_amount,
//           project_name = @project_name, 
//           posting_date = @posting_date, 
//           due_date = @due_date, 
//           currency_type = @currency_type,
//           exchange_rate = @exchange_rate,
//           branch_showroom_id = @branch_showroom_id,

//           type_of_call = @type_of_call,
//           tele_caller_id = @tele_caller_id,
//           tele_caller_status = @tele_caller_status,
//           tele_caller_remarks = @tele_caller_remarks,
// executive_status = @executive_status,
//            source = @source,
//            enquiry_brand = @enquiry_brand,
//           forward = @forward,
//           enquiry_detail = @enquiry_detail,
// enquiry_details_id = @enquiry_details_id,
// executive_id = @executive_id,
//           budget = @budget,
//           next_followup_date = @next_followup_date,
//           response = @response,
//           sales_exe_status = @sales_exe_status,
//           sr_visit = @sr_visit,
//           value = @value,
//           quote_value = @quote_value,
// order_lost_value = @order_lost_value,
//           order_no = @order_no,
//           model_no = @model_no,
//           reason_for_cancel = @reason_for_cancel,
//           cold_before_price = @cold_before_price,
//           lost_compet_price = @lost_compet_price,
//                referred_by = @referred_by,
//         referral_contact = @referral_contact
//         WHERE id = @id`);
//     } catch (error) {
//       throw new Error(`Error updating sales enquiry: ${error.message}`);
//     }
//   }

//   static async getExecutiveList(req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .query(`SELECT id, CONCAT(first_name, ' ', last_name) as name, first_name, last_name 
//                 FROM employees 
//                 WHERE is_active = 1 
//                 ORDER BY first_name, last_name`);
//       return result.recordset;
//     } catch (error) {
//       throw new Error(`Error fetching executives: ${error.message}`);
//     }
//   }

//   static async updateParentStatus(id, status, userId, req, transaction) {
//     try {
//       const pool = await getConnection(req);
//       const request = transaction
//         ? new sql.Request(transaction)
//         : pool.request();
//       // await pool.request()
//       await request
//         .input("id", sql.Int, id)
//         .input("status", sql.NVarChar, status)
//         .input("updated_by", sql.Int, userId)
//         .query(`UPDATE ${this.tablename} SET
//           status = @status,  
//          updated_by = @updated_by
//        WHERE id = @id`);
//     } catch (error) {
//       throw new Error(`Error updating ${this.tablename}: ${error.message}`);
//     }
//   }

//   static async delete(id, req) {
//     try {
//       const pool = await getConnection(req);
//       await pool
//         .request()
//         .input("id", sql.Int, id)
//         .query("DELETE FROM sales_enquiry WHERE id = @id");
//     } catch (error) {
//       throw new Error(`Error deleting sales enquiry: ${error.message}`);
//     }
//   }

//   // static async getAllSearch(dataFilter, req) {
//   //   const startTime = Date.now();
//   //   console.log("⏱️ getAllSearch START at:", new Date().toISOString());

//   //   try {
//   //     console.log("dataFilter:", dataFilter);
//   //     const pool = await getConnection(req);

//   //     let query = `
//   //         SELECT
//   //             A.*,
//   //             CONCAT(F.first_name, ' ', F.last_name) AS executive_name,
//   //             CONCAT(G.first_name, ' ', G.last_name) AS tele_caller_name,
//   //             B.name AS customer_name,
//   //             B.mobile AS customer_mobile,
//   //                C.name AS city_name,
//   //                  S.source AS source_name
//   //         FROM ${this.tablename} A
//   //         LEFT JOIN employee F ON F.id = A.executive_id
//   //         LEFT JOIN employee G ON G.id = A.tele_caller_id
//   //         LEFT JOIN businesspartners B ON B.id = A.customer_id
//   //            LEFT JOIN businesspartners_address BA ON BA.bp_id = B.id AND BA.is_default = 1
//   //         LEFT JOIN city C ON C.id = BA.city_id
//   //            LEFT JOIN source S ON S.source_code = A.source
//   //         WHERE 1=1
//   //     `;

//   //     let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
//   //     let request = pool.request();

//   //     // Add employee_id filter
//   //     if (dataFilter.employee_id && dataFilter.employee_id !== null) {
//   //       query += ` AND (A.executive_id = @employeeId OR A.tele_caller_id = @employeeId)`;
//   //       countQuery += ` AND (executive_id = @employeeId OR tele_caller_id = @employeeId)`;
//   //       request.input("employeeId", sql.Int, dataFilter.employee_id);
//   //       console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
//   //     }

//   //     // Add date range filter
//   //     if (dataFilter.startDate && dataFilter.startDate !== '') {
//   //       query += ` AND A.enquiry_date >= @startDate`;
//   //       countQuery += ` AND enquiry_date >= @startDate`;
//   //       request.input("startDate", sql.Date, dataFilter.startDate);
//   //       console.log("✅ Added start date filter:", dataFilter.startDate);
//   //     }

//   //     if (dataFilter.endDate && dataFilter.endDate !== '') {
//   //       query += ` AND A.enquiry_date <= @endDate`;
//   //       countQuery += ` AND enquiry_date <= @endDate`;
//   //       request.input("endDate", sql.Date, dataFilter.endDate);
//   //       console.log("✅ Added end date filter:", dataFilter.endDate);
//   //     }

//   //     console.log("⏱️ About to execute COUNT query at:", new Date().toISOString());
//   //     const countStart = Date.now();
//   //     const countResult = await request.query(countQuery);
//   //     console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

//   //     const totalRecords = countResult.recordset[0].totalRecords;
//   //     console.log(`📊 Total records matching filter: ${totalRecords}`);

//   //     // If no records, return early
//   //     if (totalRecords === 0) {
//   //       console.log("⚠️ No records found, returning empty result");
//   //       return {
//   //         records: [],
//   //         totalPages: 0,
//   //         totalRecords: 0,
//   //         currentPage: dataFilter.currentPage || 1,
//   //         perPage: dataFilter.perPage || 50
//   //       };
//   //     }

//   //     // Calculate pagination
//   //     const perPage = dataFilter.perPage || 50;
//   //     const currentPage = dataFilter.currentPage || 1;
//   //     const offset = (currentPage - 1) * perPage;

//   //     query += ` ORDER BY A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
//   //     request
//   //       .input("offset", sql.Int, offset)
//   //       .input("perPage", sql.Int, perPage);

//   //     console.log("⏱️ About to execute MAIN query at:", new Date().toISOString());
//   //     const mainStart = Date.now();
//   //     const result = await request.query(query);
//   //     console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

//   //     console.log(`✅ Found ${result.recordset.length} records out of ${totalRecords} total`);
//   //     console.log(`⏱️ TOTAL getAllSearch time: ${Date.now() - startTime}ms`);

//   //     return {
//   //       records: result.recordset,
//   //       totalPages: Math.ceil(totalRecords / perPage),
//   //       totalRecords: totalRecords,
//   //       currentPage: currentPage,
//   //       perPage: perPage
//   //     };
//   //   } catch (err) {
//   //     console.error('Error retrieving sales enquiries:', err);
//   //     console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
//   //     throw new Error('Error retrieving sales enquiries');
//   //   }
//   // }

//   static async getAllSearch(dataFilter, req) {
//     const startTime = Date.now();
//     console.log("⏱️ getAllSearch START at:", new Date().toISOString());

//     try {
//       console.log("dataFilter:", dataFilter);
//       const pool = await getConnection(req);

//       // Fetch employee's department to check if they are Admin/Management
//            let isAdminOrManagement = false;
//       if (dataFilter.employee_id && dataFilter.employee_id !== null) {
//         const deptResult = await pool
//           .request()
//           .input("empId", sql.Int, dataFilter.employee_id)
//           .query(`SELECT department_id FROM employee WHERE id = @empId`);

//         const departmentId = deptResult.recordset[0]?.department_id;
//         console.log(
//           `👤 Employee ID: ${dataFilter.employee_id} | Department ID: ${departmentId}`,
//         );

//         // Allow Admin (1002), Management (1016), AND specific employee (563)
//         isAdminOrManagement = 
//           [1002, 1016].includes(Number(departmentId)) ||
//           Number(dataFilter.employee_id) === 563;
//         console.log(`🔐 Is Admin/Management/Special: ${isAdminOrManagement}`);
//       }


//       let query = `
//     SELECT 
//         A.*,
//         CONCAT(F.first_name, ' ', F.last_name) AS executive_name,
//         CONCAT(G.first_name, ' ', G.last_name) AS tele_caller_name,
//         B.name AS customer_name,
//         B.mobile AS customer_mobile,
//         C.name AS city_name,
//         S.source AS source_name
//     FROM ${this.tablename} A
//     LEFT JOIN employee F ON F.id = A.executive_id
//     LEFT JOIN employee G ON G.id = A.tele_caller_id
//     LEFT JOIN businesspartners B ON B.id = A.customer_id
//     OUTER APPLY (
//         SELECT TOP 1 city_id 
//         FROM businesspartners_address 
//         WHERE bp_id = B.id 
//         ORDER BY id ASC
//     ) BA
//     LEFT JOIN city C ON C.id = BA.city_id
//     LEFT JOIN source S ON S.source_code = A.source
//     WHERE 1=1
// `;

//       let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
//       let request = pool.request();

//       // Add employee_id filter ONLY if NOT Management (1002) or Admin (1016)
//       if (
//         !isAdminOrManagement &&
//         dataFilter.employee_id &&
//         dataFilter.employee_id !== null
//       ) {
//         query += ` AND (A.executive_id = @employeeId OR A.tele_caller_id = @employeeId)`;
//         countQuery += ` AND (executive_id = @employeeId OR tele_caller_id = @employeeId)`;
//         request.input("employeeId", sql.Int, dataFilter.employee_id);
//         console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
//       } else if (isAdminOrManagement) {
//         console.log("✅ Admin/Management user — returning all sales enquiries");
//       }

//       // Add date range filter
//       if (dataFilter.startDate && dataFilter.startDate !== "") {
//         query += ` AND A.enquiry_date >= @startDate`;
//         countQuery += ` AND enquiry_date >= @startDate`;
//         request.input("startDate", sql.Date, dataFilter.startDate);
//         console.log("✅ Added start date filter:", dataFilter.startDate);
//       }

//       if (dataFilter.endDate && dataFilter.endDate !== "") {
//         query += ` AND A.enquiry_date <= @endDate`;
//         countQuery += ` AND enquiry_date <= @endDate`;
//         request.input("endDate", sql.Date, dataFilter.endDate);
//         console.log("✅ Added end date filter:", dataFilter.endDate);
//       }

//  // Search filter
// if (dataFilter.search && dataFilter.search.trim() !== "") {
//   query += `
//     AND (
//       B.name LIKE @search
//       OR B.mobile LIKE @search
//       OR A.enquiry_no LIKE @search
//       OR A.tele_caller_remarks LIKE @search
//     )
//   `;

//   countQuery += `
//   AND (
//     customer_id IN (
//       SELECT id
//       FROM businesspartners
//       WHERE name LIKE @search
//          OR mobile LIKE @search
//     )
//     OR enquiry_no LIKE @search
//     OR tele_caller_remarks LIKE @search
//   )
// `;

//   request.input(
//     "search",
//     sql.NVarChar,
//     `%${dataFilter.search.trim()}%`
//   );

//   console.log("✅ Added search filter:", dataFilter.search);
//       }
//       if (
//   dataFilter.status &&
//   dataFilter.status !== "" &&
//   dataFilter.status !== "All"
// ) {
//   query += ` AND A.status = @status`;
//   countQuery += ` AND status = @status`;

//   request.input("status", sql.NVarChar, dataFilter.status);

//   console.log("✅ Added status filter:", dataFilter.status);
// }

//       console.log(
//         "⏱️ About to execute COUNT query at:",
//         new Date().toISOString(),
//       );
//       const countStart = Date.now();
//       const countResult = await request.query(countQuery);
//       console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

//       const totalRecords = countResult.recordset[0].totalRecords;
//       console.log(`📊 Total records matching filter: ${totalRecords}`);

//       // If no records, return early
//       if (totalRecords === 0) {
//         console.log("⚠️ No records found, returning empty result");
//         return {
//           records: [],
//           totalPages: 0,
//           totalRecords: 0,
//           currentPage: dataFilter.currentPage || 1,
//           perPage: dataFilter.perPage || 50,
//         };
//       }

//       // Calculate pagination
//       const perPage = dataFilter.perPage || 50;
//       const currentPage = dataFilter.currentPage || 1;
//       const offset = (currentPage - 1) * perPage;

//       query += ` ORDER BY A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
//       request
//         .input("offset", sql.Int, offset)
//         .input("perPage", sql.Int, perPage);

//       console.log(
//         "⏱️ About to execute MAIN query at:",
//         new Date().toISOString(),
//       );
//       const mainStart = Date.now();
//       const result = await request.query(query);
//       console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

//       console.log(
//         `✅ Found ${result.recordset.length} records out of ${totalRecords} total`,
//       );
//       console.log(`⏱️ TOTAL getAllSearch time: ${Date.now() - startTime}ms`);

//       return {
//         records: result.recordset,
//         totalPages: Math.ceil(totalRecords / perPage),
//         totalRecords: totalRecords,
//         currentPage: currentPage,
//         perPage: perPage,
//       };
//     } catch (err) {
//       console.error("Error retrieving sales enquiries:", err);
//       console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
//       throw new Error("Error retrieving sales enquiries");
//     }
//   }

//   static async getRelationsshipByParentId(baseIds, req) {
//     try {
//       const pool = await getConnection(req);

//       const request = await pool.request();
//       // let query = `SELECT concat('se', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
//       //             FROM sales_enquiry AS A
//       //             JOIN sales_enquiry_items AS B ON A.id = B.enquiry_id
//       //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
//       //             GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, B.base_id`

//       let query = `SELECT concat('se', id) as id, parent_id,  enquiry_no as data_id, enquiry_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
//                     FROM vw_sales_enquiry
//                     WHERE base_id IN (${baseIds.map((id, index) => "@id" + index).join(", ")})
//                     GROUP BY id, parent_id, enquiry_no, enquiry_date, total, base_id`;

//       // Bind the parameters dynamically
//       baseIds.forEach((id, index) => {
//         request.input("id" + index, sql.Int, id);
//       });

//       // Execute the query
//       let result = await request.query(query);
//       return result.recordset;
//     } catch (err) {
//       console.error(
//         "Error fetching purchase enquiry item by indent_id ID:",
//         err,
//       );
//       throw new Error("Error fetching purchase enquiry item by indent_id ID");
//     }
//   }

//   static async getRelationsshipById(ids, req) {
//     try {
//       const pool = await getConnection(req);

//       const request = await pool.request();
//       // let query = `SELECT concat('se', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
//       //             FROM sales_enquiry AS A
//       //             JOIN sales_enquiry_items AS B ON A.id = B.enquiry_id
//       //             WHERE A.id IN (${ids.map((id, index) => '@id' + index).join(', ')})
//       //             GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, B.base_id`

//       let query = `SELECT concat('se', id) as id, parent_id,  enquiry_no as data_id, enquiry_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
//         FROM vw_sales_enquiry
//         WHERE id IN (${ids.map((id, index) => "@id" + index).join(", ")})
//         GROUP BY id, parent_id, enquiry_no, enquiry_date, total, base_id`;

//       // Bind the parameters dynamically
//       ids.forEach((id, index) => {
//         request.input("id" + index, sql.Int, id);
//       });

//       // Execute the query
//       let result = await request.query(query);
//       return result.recordset;
//     } catch (err) {
//       console.error(
//         "Error fetching purchase enquiry item by indent_id ID:",
//         err,
//       );
//       throw new Error("Error fetching purchase enquiry item by indent_id ID");
//     }
//   }

//   static async getSearchDocumentNo(document_no, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()
//         .input("document_no", sql.NVarChar, document_no)
//         .query(`SELECT [id], [customer_id]
//         ,[enquiry_no]
//         ,[status]
//         ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
//         ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
//          ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
//         ,[name]
//         ,[contact_person_id]
//         ,[customer_ref_no]
//         ,[payment_term_id]
//         ,[bp_project_id]
//         ,[sales_emp_id]
//         ,[owner_id]
//         ,[sub_total]
//         ,[discount_percent]
//         ,[discount]
//         ,[tax]
//         ,[round_off]
//         ,[total]
//         ,[remarks]
//         ,[freight]
//         ,[sales_type]
//         ,[is_bid]
//         ,[notbid_reasons]
//          ,[branch_id]
//         ,[currency_id]
//         ,currency_type
//         ,exchange_rate
//         , gross_amount, freight_tax_amount, project_name, branch_showroom_id
//         ,[is_active] FROM ${this.tablename} WHERE enquiry_no = @document_no`);
//       return result.recordset[0];
//     } catch (error) {
//       throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
//     }
//   }

//   static async getByMultipleIds(baseIds, req) {
//     try {
//       const pool = await getConnection(req);
//       const request = await pool.request();
//       let query = `SELECT 'Sales Enquiry' as document_name, A.id as document_id, A.enquiry_no as document_no, A.enquiry_date as document_date, A.total, A.discount_percent, A.tax
//                     FROM ${this.tablename} AS A
//                     WHERE A.id IN (${baseIds.map((id, index) => "@id" + index).join(", ")})
//                     ORDER BY A.id`;

//       // Bind the parameters dynamically
//       baseIds.forEach((id, index) => {
//         request.input("id" + index, sql.Int, id);
//       });

//       // Execute the query
//       let result = await request.query(query);
//       return result.recordset;
//     } catch (err) {
//       console.error("Error fetching ${this.tablename} item by  IDs:", err);
//       throw new Error(`Error fetching ${this.tablename} item by IDs`);
//     }
//   }

//   static async getFirstLastNextPrevDocumentNo(document_id, req) {
//     try {
//       const pool = await getConnection(req);
//       const result = await pool
//         .request()
//         .input("document_id", sql.Int, document_id)
//         .query(` WITH ranked_invoices AS (
//                   SELECT 
//                       id,
//                       enquiry_no as document_no,
//                       ROW_NUMBER() OVER (ORDER BY id) AS row_num
//                   FROM ${this.tablename} 
//               ),
//               first_invoice AS (
//                   SELECT TOP 1 
//                       id AS first_id,
//                       enquiry_no AS first_document_no
//                   FROM ${this.tablename}
//                   ORDER BY id ASC
//               ),
//               last_invoice AS (
//                   SELECT TOP 1 
//                       id AS last_id,
//                       enquiry_no AS last_document_no
//                   FROM ${this.tablename}
//                   ORDER BY id DESC
//               ),
//               document_format AS (
//                   SELECT  
//                       TOP 1 CONCAT(
//                           prefix, 
//                           CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
//                           seperator, 
//                           RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
//                           CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
//                       ) AS document_no 
//                   FROM document_numbering 
//                   WHERE document_id = 35 ORDER BY id DESC
//                   UNION ALL
//                    SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
//                         SELECT 1 FROM document_numbering WHERE document_id = 35 
//                     ) ORDER BY id DESC
//               ),
//               -- Main query that handles empty results
//               final_result AS (
//                   SELECT 
//                       doc.id AS current_id,
//                       doc.current_document_no,
//                       doc.prev_id AS previous_id,
//                       doc.previous_document_no,
//                       doc.next_id,
//                       doc.next_document_no,
//                       first.first_id,
//                       first.first_document_no,
//                       last.last_id,
//                       last.last_document_no,
//                       df.document_no as next_new_document_no

//                   FROM first_invoice first
//                   CROSS JOIN last_invoice last
//                   CROSS JOIN document_format df
//                   LEFT JOIN (
//                       SELECT 
//                           curr.id,
//                           curr.document_no as current_document_no,
//                           prev.id AS prev_id,
//                           prev.document_no AS previous_document_no,
//                           nxt.id AS next_id,
//                           nxt.document_no AS next_document_no
//                       FROM ranked_invoices curr 
//                       LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
//                       LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
//                       WHERE curr.id = @document_id
//                   ) AS doc ON 1=1
//               )
//               SELECT 
//                   current_id,
//                   current_document_no,
//                   previous_id,
//                   previous_document_no,
//                   next_id,
//                   next_document_no,
//                   first_id,
//                   first_document_no,
//                   last_id,
//                   last_document_no,
//                   next_new_document_no

//               FROM final_result`);
//       return result.recordset[0];
//     } catch (error) {
//       throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
//     }
//   }

//   static async cancelEntry(id, userId, req) {
//     try {
//       const pool = await getConnection(req);
//       const comment = req.body.comment || "";

//       await pool
//         .request()
//         .input("id", sql.Int, id)
//         .input("updated_by", sql.Int, userId)
//         .input("narration", sql.NVarChar, comment).query(`
//           UPDATE ${this.tablename}
//           SET
//             status = 'Cancelled',
//             updated_by = @updated_by
//           WHERE id = @id
//         `);
//       // await pool.request()
//       //   .input('id', sql.Int, id)
//       //   .query(`
//       //     UPDATE approval_inbox
//       //     SET status = 'Cancelled'
//       //     WHERE document_type='Sales Enquiry' and document_id = @id
//       //   `);

//       // await pool.request()
//       //   .input('id', sql.Int, id)
//       //   .query(`
//       //     UPDATE [approval_inbox_authorizer]
//       //     SET status = 'Cancelled'
//       //     WHERE parent_id = (SELECT id from approval_inbox where document_type='Sales Enquiry' and document_id = @id)
//       //   `);
//     } catch (error) {
//       throw new Error(`Error updating ${this.tablename}: ${error.message}`);
//     }
//   }

//   static async closeEntry(id, userId, req) {
//     try {
//       const pool = await getConnection(req);
//       const comment = req.body.comment || "";

//       await pool
//         .request()
//         .input("id", sql.Int, id)
//         .input("updated_by", sql.Int, userId)
//         .input("remarks", sql.NVarChar, comment).query(`
//           UPDATE ${this.tablename}
//           SET
//             status = 'Closed',
//             updated_by = @updated_by,
//             remarks = @remarks
//           WHERE id = @id AND  status = 'Open'
//         `);
//     } catch (error) {
//       throw new Error(
//         `Error closing entry in ${this.tablename}: ${error.message}`,
//       );
//     }
//   }

//   static async getSaleEnquiryMonthlySummary(year, month, req) {
//     try {
//       const pool = await getConnection(req);

//       const query = `SELECT 
//       CONCAT(DATENAME(MONTH, DATEFROMPARTS(@year, @month, 1)), '-', @year) AS [MONTH],
//       (SELECT COUNT(*) FROM sales_enquiry WHERE YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL RECEIVED],
//       (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = @year AND MONTH(quotation_date) = @month) AS [TOTAL PARTICIPATED],
//       (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL REGRET],
//       (SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = @year AND MONTH(order_date) = @month) AS [TOTAL AWARDED],
//       (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL LOST],
//       CONCAT(
//         CAST(
//           CAST(
//             (SELECT COUNT(*) * 1.0 FROM sales_orders WHERE YEAR(order_date) = @year AND MONTH(order_date) = @month)
//             /
//             NULLIF((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = @year AND MONTH(quotation_date) = @month), 0)
//             * 100 AS DECIMAL(5,2)
//           ) AS VARCHAR
//         ),
//         '%'
//       ) AS [WINNING PROBABILITY]
//     `;

//       const request = pool
//         .request()
//         .input("year", sql.Int, year)
//         .input("month", sql.Int, month);

//       console.log("📆 Query Year:", year);
//       console.log("📅 Query Month:", month);
//       console.log("🧾 Executing SQL Query...");

//       const result = await request.query(query);

//       console.log("✅ Query Result:", result.recordset);

//       return result.recordset;
//     } catch (err) {
//       console.error("⛔ Error retrieving getSaleEnquiryMonthlySummary:", err);
//       throw new Error("Error retrieving getSaleEnquiryMonthlySummary");
//     }
//   }
//   static async getSaleEnquiryMonthlyYearlySummary(filters, req) {
//     try {
//       const { year, month, fromYear, toYear, groupBy } = filters;

//       const pool = await getConnection(req);
//       const request = pool.request();

//       // Always pass these safely
//       request.input("year", sql.Int, parseInt(year));
//       request.input("fromYear", sql.Int, parseInt(fromYear || year));
//       request.input("toYear", sql.Int, parseInt(toYear || year));

//       let query = "";

//       if (groupBy === "year" || groupBy === "yearly") {
//         query = `
//         WITH Years AS (
//           SELECT @fromYear AS [Year]
//           UNION ALL
//           SELECT Year + 1 FROM Years WHERE Year + 1 <= @toYear
//         )
//         SELECT 
//           y.Year AS [MONTH_YEAR],
//           ISNULL(r.total_received, 0) AS [TOTAL RECEIVED],
//           ISNULL(r.total_participated, 0) AS [TOTAL PARTICIPATED],
//           ISNULL(r.total_regret, 0) AS [TOTAL REGRET],
//           ISNULL(r.total_awarded, 0) AS [TOTAL AWARDED],
//           ISNULL(r.total_lost, 0) AS [TOTAL LOST],
//           CONCAT(
//             CAST(
//               CAST(
//                 CASE 
//                   WHEN r.total_participated = 0 THEN 0
//                   ELSE (r.total_awarded * 1.0 / r.total_participated) * 100
//                 END 
//               AS DECIMAL(5,2)) AS VARCHAR
//             ), '%'
//           ) AS [WINNING PROBABILITY]
//         FROM Years y
//         LEFT JOIN (
//           SELECT 
//             YEAR(e.enquiry_date) AS year,
//             COUNT(*) AS total_received,
//             (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = YEAR(e.enquiry_date)) AS total_participated,
//             (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = YEAR(e.enquiry_date)) AS total_regret,
//             (SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = YEAR(e.enquiry_date)) AS total_awarded,
//             (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = YEAR(e.enquiry_date)) AS total_lost
//           FROM sales_enquiry e
//           WHERE YEAR(enquiry_date) BETWEEN @fromYear AND @toYear
//           GROUP BY YEAR(e.enquiry_date)
//         ) r ON y.Year = r.year
//         ORDER BY y.Year
//         OPTION (MAXRECURSION 1000);
//       `;
//       } else {
//         // ✅ Only add input if month is provided
//         if (!month || isNaN(month)) {
//           throw new Error(
//             "Month is required and must be a valid number for monthly summary.",
//           );
//         }

//         request.input("month", sql.Int, parseInt(month));

//         query = `
//        WITH Years AS (
//   SELECT @fromYear AS [Year]
//   UNION ALL
//   SELECT Year + 1 FROM Years WHERE Year + 1 <= @toYear
// )
// SELECT 
//   CONCAT(DATENAME(MONTH, DATEFROMPARTS(y.Year, @month, 1)), '-', y.Year) AS [MONTH_YEAR],
//   ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL RECEIVED],
//   ISNULL((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month), 0) AS [TOTAL PARTICIPATED],
//   ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL REGRET],
//   ISNULL((SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = y.Year AND MONTH(order_date) = @month), 0) AS [TOTAL AWARDED],
//   ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL LOST],
//   CONCAT(
//     CAST(
//       CAST(
//         CASE 
//           WHEN (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month) = 0 THEN 0
//           ELSE (
//             (SELECT COUNT(*) * 1.0 FROM sales_orders WHERE YEAR(order_date) = y.Year AND MONTH(order_date) = @month)
//             /
//             NULLIF((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month), 0)
//           ) * 100
//         END AS DECIMAL(5,2)
//       ) AS VARCHAR
//     ), '%'
//   ) AS [WINNING PROBABILITY]
// FROM Years y
// ORDER BY y.Year
// OPTION (MAXRECURSION 1000)

//   `;
//       }

//       console.log("🔍 Executing Query with Filters:", filters);
//       const result = await request.query(query);
//       return result.recordset;
//     } catch (err) {
//       console.error("⛔ SQL ERROR:", err);
//       throw new Error("Error retrieving getSaleEnquiryMonthlyYearlySummary");
//     }
//   }

//   static async markExecutiveNotificationSent(id, req, transaction) {
//     try {
//       const pool = await getConnection(req);
//       const request = transaction
//         ? new sql.Request(transaction)
//         : pool.request();

//       await request.input("id", sql.Int, id).query(`
//         UPDATE ${this.tablename}
//         SET executive_notification_sent = 1
//         WHERE id = @id
//       `);
//     } catch (error) {
//       throw new Error(
//         `Error marking executive notification sent: ${error.message}`,
//       );
//     }
//   }

//   static async getSalesEnquiryMonthlyReport(dataFilter, req) {
//     try {
//       const pool = await getConnection(req);

//       const pageNumber = Number(
//         dataFilter.pageNumber || dataFilter.currentPage || 1,
//       );
//       // const pageSize = Number(dataFilter.pageSize || dataFilter.perPage || 50);
//       const pageSize = dataFilter.pageSize !== undefined && dataFilter.pageSize !== null
//         ? Number(dataFilter.pageSize)
//         : Number(dataFilter.perPage || 50);

//       const result = await pool
//         .request()
//         .input(
//           "FromDate",
//           sql.Date,
//           dataFilter.fromDate || dataFilter.startDate || null,
//         )
//         .input(
//           "ToDate",
//           sql.Date,
//           dataFilter.toDate || dataFilter.endDate || null,
//         )
//         .input(
//           "SourceCode",
//           sql.NVarChar(50),
//           dataFilter.sourceCode || dataFilter.source || null,
//         )
//         .input(
//           "CompanyId",
//           sql.Int,
//           dataFilter.companyId || dataFilter.company_id || null,
//         )
//         .input(
//           "CustomerId",
//           sql.Int,
//           dataFilter.customerId || dataFilter.customer_id || null,
//         )
//         .input(
//           "TeleCallerId",
//           sql.Int,
//           dataFilter.teleCallerId || dataFilter.tele_caller_id || null,
//         )
//         .input(
//           "SalesExecutiveId",
//           sql.Int,
//           dataFilter.salesExecutiveId ||
//             dataFilter.executive_id ||
//             dataFilter.sales_emp_id ||
//             null,
//         )
//         .input(
//           "BranchShowroomId",
//           sql.Int,
//           dataFilter.branchShowroomId || dataFilter.branch_showroom_id || null,
//         )
//         .input("Search", sql.NVarChar(100), dataFilter.search || null)
//         .input("ProductId", sql.Int, dataFilter.productId || null)
//         .input(
//           "EnquiryBrand",
//           sql.NVarChar(255),
//           dataFilter.enquiryBrand || null,
//         )
//         .input("PageNumber", sql.Int, pageNumber)
//         .input("PageSize", sql.Int, pageSize)
//         .execute("dbo.sp_SalesEnquiryMonthlyReport");

//       const records = result.recordsets?.[0] || [];
//       const totalRecords = result.recordsets?.[1]?.[0]?.totalRecords || 0;

//       return {
//         records,
//         totalRecords,
//         totalPages: Math.ceil(totalRecords / pageSize),
//         currentPage: pageNumber,
//         perPage: pageSize,
//       };
//     } catch (error) {
//       console.error("getSalesEnquiryMonthlyReport model error:", error);
//       throw new Error(
//         `Error fetching sales enquiry monthly report: ${error.message}`,
//       );
//     }
//   }
// }

// module.exports = SalesEnquiry;


const getConnection = require("../server");
const sql = require("mssql");
const deptCache = new Map();
class SalesEnquiry {
  static tablename = "sales_enquiry";
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction
        ? new sql.Request(transaction)
        : pool.request();
      const result = await request
        .input("customer_id", sql.Int, data.customer_id)
        .input("enquiry_no", sql.NVarChar, data.enquiry_no)
        .input("status", sql.NVarChar, data.status)
        .input("enquiry_date", sql.Date, data.enquiry_date || null)
        .input("valid_until", sql.Date, data.valid_until || null)
        .input("name", sql.NVarChar, data.name || null)
        .input("customer_ref_no", sql.NVarChar, data.customer_ref_no || null)
        .input("posting_date", sql.Date, data.posting_date || null)
        .input("due_date", sql.Date, data.due_date || null)
        .input("contact_person_id", sql.Int, data.contact_person_id || null)
        .input("payment_term_id", sql.Int, data.payment_term_id || null)
        .input("bp_project_id", sql.Int, data.bp_project_id || null)
        .input("sales_emp_id", sql.Int, data.sales_emp_id || null)
        .input("owner_id", sql.Int, data.owner_id || null)
        .input("sub_total", sql.Float, data.sub_total || null)
        .input("discount_percent", sql.Float, data.discount_percent || null)
        .input("discount", sql.Float, data.discount || null)
        .input("special_discount_percent", sql.Float, data.special_discount_percent || null)
        .input("special_discount", sql.Float, data.special_discount || null)
        .input("tax", sql.Float, data.tax || null)
        .input("round_off", sql.Float, data.round_off || 0.0)
        .input("total", sql.Float, data.total || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input("narration", sql.NVarChar(sql.MAX), data.narration || null)
        .input("freight", sql.Float, data.freight || null)
        .input("sales_type", sql.NVarChar, data.sales_type || null)
        .input("is_bid", sql.NVarChar, data.is_bid || null)
        .input("notbid_reasons", sql.NVarChar, data.notbid_reasons || null)
        .input("branch_id", sql.Int, data.branch_id || null)
        .input("currency_type", sql.NVarChar, data.currency_type || null)
        .input("currency_id", sql.Int, data.currency_id || null)
        .input("created_by", sql.Int, data.created_by)
        .input("gross_amount", sql.Float, data.gross_amount || null)
        .input("freight_tax_amount", sql.Float, data.freight_tax_amount || null)
        .input("project_name", sql.NVarChar, data.project_name || null)
        .input("exchange_rate", sql.Decimal, data.exchange_rate || null)
        .input("branch_showroom_id", sql.Int, data.branch_showroom_id || null)
        .input("type_of_call", sql.NVarChar(50), data.type_of_call || null)
        .input("tele_caller_id", sql.Int, data.tele_caller_id || null)
        .input(
          "tele_caller_status",
          sql.NVarChar(50),
          data.tele_caller_status || null,
        )
        .input(
          "tele_caller_remarks",
          sql.NVarChar(sql.MAX),
          data.tele_caller_remarks || null,
        )
        .input(
          "executive_status",
          sql.NVarChar(50),
          data.executive_status || null,
        )
        .input("source", sql.NVarChar(255), data.source || null)
        .input("enquiry_brand", sql.NVarChar(255), data.enquiry_brand || null)
        .input("forward", sql.NVarChar(10), data.forward || null)
        .input("enquiry_detail", sql.NVarChar(100), data.enquiry_detail || null)
        .input("enquiry_details_id", sql.Int, data.enquiry_details_id || null)
        .input("executive_id", sql.Int, data.executive_id || null)
        .input("budget", sql.Decimal(18, 3), data.budget || null)
        .input("next_followup_date", sql.Date, data.next_followup_date || null)
        .input("response", sql.NVarChar(10), data.response || null)
        .input(
          "sales_exe_status",
          sql.NVarChar(sql.MAX),
          data.sales_exe_status || null,
        )
        .input("sr_visit", sql.NVarChar(255), data.sr_visit || null)
        .input("value", sql.Decimal(18, 3), data.value || null)
        .input("quote_value", sql.Decimal(18, 3), data.quote_value || null)
        .input(
          "order_lost_value",
          sql.Decimal(18, 3),
          data.order_lost_value || null,
        )
        .input("order_no", sql.NVarChar(100), data.order_no || null)
        .input("model_no", sql.NVarChar(255), data.model_no || null)
        .input(
          "reason_for_cancel",
          sql.NVarChar(sql.MAX),
          data.reason_for_cancel || null,
        )
        .input(
          "cold_before_price",
          sql.NVarChar(sql.MAX),
          data.cold_before_price || null,
        )
        .input(
          "lost_compet_price",
          sql.NVarChar(sql.MAX),
          data.lost_compet_price || null,
        )
        .input("referred_by", sql.NVarChar(255), data.referred_by || null)
        .input("referral_contact", sql.NVarChar(255), data.referral_contact || null)
        .query(`INSERT INTO sales_enquiry (
          customer_id, enquiry_no, status, enquiry_date, valid_until, name, contact_person_id, customer_ref_no,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, special_discount_percent, special_discount, tax, round_off, total, remarks, narration, created_by, freight, sales_type, is_bid, notbid_reasons,  
          branch_id, currency_id, gross_amount, freight_tax_amount, project_name, posting_date, due_date, currency_type, exchange_rate,
          type_of_call, tele_caller_id, tele_caller_status, tele_caller_remarks, executive_status, source, enquiry_brand, forward, enquiry_detail, enquiry_details_id, executive_id, budget, next_followup_date, response, sales_exe_status, sr_visit, 
          value, quote_value, order_lost_value, order_no, model_no, reason_for_cancel, cold_before_price, lost_compet_price, branch_showroom_id, referred_by, referral_contact
        ) VALUES (
          @customer_id, @enquiry_no, @status, @enquiry_date, @valid_until, @name, @contact_person_id, @customer_ref_no,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @special_discount_percent, @special_discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @freight, @sales_type, @is_bid, @notbid_reasons, 
          @branch_id, @currency_id, @gross_amount, @freight_tax_amount, @project_name, @posting_date, @due_date, @currency_type, @exchange_rate,
          @type_of_call, @tele_caller_id, @tele_caller_status, @tele_caller_remarks, @executive_status, @source, @enquiry_brand, @forward, @enquiry_detail, @enquiry_details_id, @executive_id, @budget, @next_followup_date, @response, @sales_exe_status, @sr_visit,
          @value, @quote_value, @order_lost_value, @order_no, @model_no, @reason_for_cancel, @cold_before_price, @lost_compet_price, @branch_showroom_id, @referred_by, @referral_contact
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales enquiry: ${error.message}`);
    }
  }

  static async getExecutiveByCustomer(customerId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("customer_id", sql.Int, customerId)
        .query(`
        SELECT DISTINCT 
          e.id as executive_id,
          CONCAT(e.first_name, ' ', e.last_name) as executive_name
        FROM sales_enquiry se
        INNER JOIN employee e ON e.id = se.executive_id
        WHERE se.customer_id = @customer_id 
          AND se.is_active = 1 
          AND se.status NOT IN ('Cancelled', 'Closed')
          AND se.executive_id IS NOT NULL
          AND se.executive_id > 0
      `);

      return result.recordset[0] || null;
    } catch (error) {
      throw new Error(`Error checking executive assignment: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("id", sql.Int, id)
        .query(`SELECT 
                A.[id],
                A.[customer_id],
                A.[enquiry_no],
                A.[status],
                FORMAT(A.enquiry_date, 'yyyy-MM-dd') AS [enquiry_date],
                FORMAT(A.valid_until, 'yyyy-MM-dd') AS [valid_until],
                FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
                FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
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
                A.[special_discount_percent],
                A.[special_discount],
                A.[tax],
                A.[round_off],
                A.[total],
                A.[freight],
                A.[remarks],
                A.[narration],
                A.[sales_type],
                A.[is_bid],
                A.[notbid_reasons],
                A.[branch_id],
                A.[currency_id],
                A.currency_type,
                A.gross_amount,
                A.freight_tax_amount,
                A.project_name,
                A.[is_active],
                A.exchange_rate,
                A.type_of_call,
                A.tele_caller_status,
                A.tele_caller_remarks,
                A.executive_status,
                A.executive_notification_sent, 
                A.source,
                A.enquiry_brand,
                A.forward,
                A.enquiry_detail,
                A.enquiry_details_id,
                A.executive_id,
                A.budget,
                FORMAT(A.next_followup_date, 'yyyy-MM-dd') AS [next_followup_date],
                A.response,
                A.sales_exe_status,
                A.sr_visit,
                A.value,
                A.quote_value,
                A.order_lost_value,
                A.order_no,
                A.model_no,
                A.reason_for_cancel,
                A.cold_before_price,
                A.lost_compet_price,
                A.tele_caller_id,
                A.branch_showroom_id,
                A.referred_by,
                A.referral_contact,
                -- Joins for display names
                B.branch_name AS BranchName,
                C.name AS PaymentName,
                CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName,
                E.name AS CurrencyName,
                CONCAT(F.first_name, ' ', F.last_name) AS ExecutiveName,
                CONCAT(G.first_name, ' ', G.last_name) AS TeleCallerName
                
            FROM sales_enquiry AS A
            LEFT JOIN branch AS B ON B.id = A.branch_id
            LEFT JOIN payment_terms AS C ON C.id = A.[payment_term_id]
            LEFT JOIN bp_contact_person AS D ON D.id = A.contact_person_id
            LEFT JOIN currency AS E ON E.id = A.currency_id
            LEFT JOIN employee AS F ON F.id = A.executive_id
            LEFT JOIN employee AS G ON G.id = A.tele_caller_id
            WHERE A.id = @id`);
      const parentData = result.recordset[0];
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

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query("SELECT * FROM sales_enquiry");
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getAllOpenEnquiry(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(
          `SELECT * FROM sales_enquiry where status ='Open' AND (is_bid = 'Bid' OR is_bid IS NULL);`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("customer_id", sql.Int, customer_id)
        .query(
          `SELECT * FROM sales_enquiry where customer_id=@customer_id and status ='Open' AND (is_bid = 'Bid' OR is_bid IS NULL);`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getBidByCustId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("customer_id", sql.Int, customer_id)
        .query(
          `SELECT * FROM sales_enquiry where customer_id=@customer_id and status ='Open' AND is_bid='Bid'`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query("SELECT enquiry_no FROM sales_enquiry ORDER BY id DESC");
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales enquiry: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction
        ? new sql.Request(transaction)
        : pool.request();
      const result = await request
        .input("id", sql.Int, id)
        .input("customer_id", sql.Int, data.customer_id)
        .input("enquiry_no", sql.NVarChar, data.enquiry_no)
        .input("status", sql.NVarChar, data.status)
        .input("enquiry_date", sql.Date, data.enquiry_date || null)
        .input("valid_until", sql.Date, data.valid_until || null)
        .input("name", sql.NVarChar, data.name || null)
        .input("customer_ref_no", sql.NVarChar, data.customer_ref_no || null)
        .input("posting_date", sql.Date, data.posting_date || null)
        .input("due_date", sql.Date, data.due_date || null)
        .input("contact_person_id", sql.Int, data.contact_person_id || null)
        .input("payment_term_id", sql.Int, data.payment_term_id || null)
        .input("bp_project_id", sql.Int, data.bp_project_id || null)
        .input("sales_emp_id", sql.Int, data.sales_emp_id || null)
        .input("owner_id", sql.Int, data.owner_id || null)
        .input("sub_total", sql.Float, data.sub_total || null)
        .input("discount_percent", sql.Float, data.discount_percent || null)
        .input("discount", sql.Float, data.discount || null)
        .input("special_discount_percent", sql.Float, data.special_discount_percent || null)
        .input("special_discount", sql.Float, data.special_discount || null)
        .input("tax", sql.Float, data.tax || 0.0)
        .input("round_off", sql.Float, data.round_off || 0.0)
        .input("total", sql.Float, data.total || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input("narration", sql.NVarChar(sql.MAX), data.narration || null)
        .input("sales_type", sql.NVarChar, data.sales_type || null)
        .input("is_bid", sql.NVarChar, data.is_bid || null)
        .input("notbid_reasons", sql.NVarChar, data.notbid_reasons || null)
        .input("branch_id", sql.Int, data.branch_id || null)
        .input("currency_type", sql.NVarChar, data.currency_type || null)
        .input("currency_id", sql.Int, data.currency_id || null)
        .input("is_active", sql.TinyInt, data.is_active)
        .input("updated_by", sql.Int, data.updated_by)
        .input("freight", sql.Float, data.freight || null)
        .input("gross_amount", sql.Float, data.gross_amount || null)
        .input("freight_tax_amount", sql.Float, data.freight_tax_amount || null)
        .input("project_name", sql.NVarChar, data.project_name || null)
        .input("exchange_rate", sql.Float, data.exchange_rate || null)
        .input("branch_showroom_id", sql.Int, data.branch_showroom_id || null)
        .input("type_of_call", sql.NVarChar(50), data.type_of_call || null)
        .input("tele_caller_id", sql.Int, data.tele_caller_id || null)
        .input(
          "tele_caller_status",
          sql.NVarChar(50),
          data.tele_caller_status || null,
        )
        .input(
          "tele_caller_remarks",
          sql.NVarChar(sql.MAX),
          data.tele_caller_remarks || null,
        )
        .input(
          "executive_status",
          sql.NVarChar(50),
          data.executive_status || null,
        )
        .input("source", sql.NVarChar(255), data.source || null)
        .input("enquiry_brand", sql.NVarChar(255), data.enquiry_brand || null)
        .input("forward", sql.NVarChar(10), data.forward || null)
        .input("enquiry_detail", sql.NVarChar(100), data.enquiry_detail || null)
        .input("enquiry_details_id", sql.Int, data.enquiry_details_id || null)
        .input("executive_id", sql.Int, data.executive_id || null)
        .input("budget", sql.Decimal(18, 3), data.budget || null)
        .input("next_followup_date", sql.Date, data.next_followup_date || null)
        .input("response", sql.NVarChar(10), data.response || null)
        .input(
          "sales_exe_status",
          sql.NVarChar(sql.MAX),
          data.sales_exe_status || null,
        )
        .input("sr_visit", sql.NVarChar(255), data.sr_visit || null)
        .input("value", sql.Decimal(18, 3), data.value || null)
        .input("quote_value", sql.Decimal(18, 3), data.quote_value || null)
        .input(
          "order_lost_value",
          sql.Decimal(18, 3),
          data.order_lost_value || null,
        )
        .input("order_no", sql.NVarChar(100), data.order_no || null)
        .input("model_no", sql.NVarChar(255), data.model_no || null)
        .input(
          "reason_for_cancel",
          sql.NVarChar(sql.MAX),
          data.reason_for_cancel || null,
        )
        .input(
          "cold_before_price",
          sql.NVarChar(sql.MAX),
          data.cold_before_price || null,
        )
        .input(
          "lost_compet_price",
          sql.NVarChar(sql.MAX),
          data.lost_compet_price || null,
        )
        .input("referred_by", sql.NVarChar(255), data.referred_by || null)
        .input("referral_contact", sql.NVarChar(255), data.referral_contact || null)
        .input("tele_caller_notification_sent", sql.Bit, data.tele_caller_notification_sent !== undefined ? data.tele_caller_notification_sent : null)
        .query(`UPDATE sales_enquiry SET
          customer_id = @customer_id, 
          enquiry_no = @enquiry_no, 
          status = @status, 
          enquiry_date = @enquiry_date,
          valid_until = @valid_until, 
          name = @name, 
          contact_person_id = @contact_person_id, 
          customer_ref_no = @customer_ref_no,
          payment_term_id = @payment_term_id, 
          bp_project_id = @bp_project_id, 
          sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, 
          sub_total = @sub_total, 
          discount_percent = @discount_percent, 
          discount = @discount,
          special_discount_percent = @special_discount_percent,
          special_discount = @special_discount,
          tax = @tax, 
          round_off = @round_off,  
          total = @total, 
          remarks = @remarks, 
          narration = @narration, 
          is_active = @is_active,
          updated_by = @updated_by, 
          freight = @freight, 
          sales_type = @sales_type, 
          is_bid = @is_bid, 
          notbid_reasons = @notbid_reasons, 
          branch_id = @branch_id, 
          currency_id = @currency_id, 
          gross_amount = @gross_amount, 
          freight_tax_amount = @freight_tax_amount,
          project_name = @project_name, 
          posting_date = @posting_date, 
          due_date = @due_date, 
          currency_type = @currency_type,
          exchange_rate = @exchange_rate,
          branch_showroom_id = @branch_showroom_id,
          type_of_call = @type_of_call,
          tele_caller_id = @tele_caller_id,
          tele_caller_status = @tele_caller_status,
          tele_caller_remarks = @tele_caller_remarks,
          executive_status = @executive_status,
          source = @source,
          enquiry_brand = @enquiry_brand,
          forward = @forward,
          enquiry_detail = @enquiry_detail,
          enquiry_details_id = @enquiry_details_id,
          executive_id = @executive_id,
          budget = @budget,
          next_followup_date = @next_followup_date,
          response = @response,
          sales_exe_status = @sales_exe_status,
          sr_visit = @sr_visit,
          value = @value,
          quote_value = @quote_value,
          order_lost_value = @order_lost_value,
          order_no = @order_no,
          model_no = @model_no,
          reason_for_cancel = @reason_for_cancel,
          cold_before_price = @cold_before_price,
          lost_compet_price = @lost_compet_price,
          referred_by = @referred_by,
          referral_contact = @referral_contact,
          tele_caller_notification_sent = COALESCE(@tele_caller_notification_sent, tele_caller_notification_sent)
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales enquiry: ${error.message}`);
    }
  }

  static async getExecutiveList(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT id, CONCAT(first_name, ' ', last_name) as name, first_name, last_name 
                FROM employees 
                WHERE is_active = 1 
                ORDER BY first_name, last_name`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching executives: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction
        ? new sql.Request(transaction)
        : pool.request();
      await request
        .input("id", sql.Int, id)
        .input("status", sql.NVarChar, status)
        .input("updated_by", sql.Int, userId)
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
      await pool
        .request()
        .input("id", sql.Int, id)
        .query("DELETE FROM sales_enquiry WHERE id = @id");
    } catch (error) {
      throw new Error(`Error deleting sales enquiry: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    const startTime = Date.now();
    console.log("⏱️ getAllSearch START at:", new Date().toISOString());

    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);

      let isAdminOrManagement = false;
      // if (dataFilter.employee_id && dataFilter.employee_id !== null) {

      //   const deptResult = await pool
      //     .request()
      //     .input("empId", sql.Int, dataFilter.employee_id)
      //     .query(`SELECT department_id FROM employee WHERE id = @empId`);

      //   const departmentId = deptResult.recordset[0]?.department_id;
      //   console.log(
      //     `👤 Employee ID: ${dataFilter.employee_id} | Department ID: ${departmentId}`,
      //   );

      //   isAdminOrManagement = 
      //     [1002, 1016].includes(Number(departmentId)) ||
      //     Number(dataFilter.employee_id) === 563;
      //   console.log(`🔐 Is Admin/Management/Special: ${isAdminOrManagement}`);
      // }

      // let query = `
      //   SELECT 
      //       A.*,
      //       CONCAT(F.first_name, ' ', F.last_name) AS executive_name,
      if (dataFilter.employee_id && dataFilter.employee_id !== null) {
        const cacheKey = dataFilter.employee_id;
        const cached = deptCache.get(cacheKey);
        let departmentId;
        if (cached && cached.expires > Date.now()) {
          departmentId = cached.departmentId;
        } else {
          const deptResult = await pool
            .request()
            .input("empId", sql.Int, dataFilter.employee_id)
            .query(`SELECT department_id FROM employee WHERE id = @empId`);
          departmentId = deptResult.recordset[0]?.department_id;
          deptCache.set(cacheKey, { departmentId, expires: Date.now() + 10 * 60 * 1000 }); // 10 min
        }
        isAdminOrManagement =
          [1002, 1016].includes(Number(departmentId)) ||
          Number(dataFilter.employee_id) === 563;
      }
      let query = `
      SELECT
  A.id,
  A.enquiry_no,
  A.enquiry_date,
  A.status,
  A.customer_id,
  A.name,
  A.tele_caller_status,
  A.tele_caller_remarks,
  CONCAT(F.first_name, ' ', F.last_name) AS executive_name,
            CONCAT(G.first_name, ' ', G.last_name) AS tele_caller_name,
            B.name AS customer_name,
            B.code AS customer_code,
            B.mobile AS customer_mobile,
            C.name AS city_name,
            S.source AS source_name
        FROM ${this.tablename} A
        LEFT JOIN employee F ON F.id = A.executive_id
        LEFT JOIN employee G ON G.id = A.tele_caller_id
        LEFT JOIN businesspartners B ON B.id = A.customer_id
        OUTER APPLY (
            SELECT TOP 1 city_id 
            FROM businesspartners_address 
            WHERE bp_id = B.id 
            ORDER BY id ASC
        ) BA
        LEFT JOIN city C ON C.id = BA.city_id
        LEFT JOIN source S ON S.source_code = A.source
        WHERE 1=1
      `;

      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
      let request = pool.request();

      if (
        !isAdminOrManagement &&
        dataFilter.employee_id &&
        dataFilter.employee_id !== null
      ) {
        query += ` AND (A.executive_id = @employeeId OR A.tele_caller_id = @employeeId)`;
        countQuery += ` AND (executive_id = @employeeId OR tele_caller_id = @employeeId)`;
        request.input("employeeId", sql.Int, dataFilter.employee_id);
        console.log("✅ Added employee filter for ID:", dataFilter.employee_id);
      } else if (isAdminOrManagement) {
        console.log("✅ Admin/Management user — returning all sales enquiries");
      }

      if (dataFilter.startDate && dataFilter.startDate !== "") {
        query += ` AND A.enquiry_date >= @startDate`;
        countQuery += ` AND enquiry_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        console.log("✅ Added start date filter:", dataFilter.startDate);
      }

      if (dataFilter.endDate && dataFilter.endDate !== "") {
        query += ` AND A.enquiry_date <= @endDate`;
        countQuery += ` AND enquiry_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
        console.log("✅ Added end date filter:", dataFilter.endDate);
      }

      if (dataFilter.search && dataFilter.search.trim() !== "") {
        query += `
          AND (
            B.name LIKE @search
            OR B.mobile LIKE @search
            OR A.enquiry_no LIKE @search
            OR A.tele_caller_remarks LIKE @search
          )
        `;

        countQuery += `
          AND (
            customer_id IN (
              SELECT id
              FROM businesspartners
              WHERE name LIKE @search
                 OR mobile LIKE @search
            )
            OR enquiry_no LIKE @search
            OR tele_caller_remarks LIKE @search
          )
        `;

        request.input(
          "search",
          sql.NVarChar,
          `%${dataFilter.search.trim()}%`
        );

        console.log("✅ Added search filter:", dataFilter.search);
      }

      if (
        dataFilter.status &&
        dataFilter.status !== "" &&
        dataFilter.status !== "All"
      ) {
        query += ` AND A.status = @status`;
        countQuery += ` AND status = @status`;

        request.input("status", sql.NVarChar, dataFilter.status);

        console.log("✅ Added status filter:", dataFilter.status);
      }

      if (dataFilter.source && dataFilter.source !== "") {
        query += ` AND A.source = @source`;
        countQuery += ` AND source = @source`;

        request.input("source", sql.NVarChar(255), dataFilter.source);

        console.log("✅ Added source filter:", dataFilter.source);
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

      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      console.error("Error retrieving sales enquiries:", err);
      console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
      throw new Error("Error retrieving sales enquiries");
    }
  }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);

      const request = await pool.request();
      let query = `SELECT concat('se', id) as id, parent_id, enquiry_no as data_id, enquiry_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
                    FROM vw_sales_enquiry                    
                    WHERE base_id IN (${baseIds.map((id, index) => "@id" + index).join(", ")})
                    GROUP BY id, parent_id, enquiry_no, enquiry_date, total, base_id`;

      baseIds.forEach((id, index) => {
        request.input("id" + index, sql.Int, id);
      });

      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error(
        "Error fetching purchase enquiry item by indent_id ID:",
        err,
      );
      throw new Error("Error fetching purchase enquiry item by indent_id ID");
    }
  }

  static async getRelationsshipById(ids, req) {
    try {
      const pool = await getConnection(req);

      const request = await pool.request();
      let query = `SELECT concat('se', id) as id, parent_id, enquiry_no as data_id, enquiry_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
        FROM vw_sales_enquiry
        WHERE id IN (${ids.map((id, index) => "@id" + index).join(", ")})
        GROUP BY id, parent_id, enquiry_no, enquiry_date, total, base_id`;

      ids.forEach((id, index) => {
        request.input("id" + index, sql.Int, id);
      });

      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error(
        "Error fetching purchase enquiry item by indent_id ID:",
        err,
      );
      throw new Error("Error fetching purchase enquiry item by indent_id ID");
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("document_no", sql.NVarChar, document_no)
        .query(`SELECT [id], [customer_id]
        ,[enquiry_no]
        ,[status]
        ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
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
        ,[special_discount_percent]
        ,[special_discount]
        ,[tax]
        ,[round_off]
        ,[total]
        ,[remarks]
        ,[freight]
        ,[sales_type]
        ,[is_bid]
        ,[notbid_reasons]
        ,[branch_id]
        ,[currency_id]
        ,currency_type
        ,exchange_rate
        , gross_amount, freight_tax_amount, project_name, branch_showroom_id
        ,[is_active] FROM ${this.tablename} WHERE enquiry_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      let query = `SELECT 'Sales Enquiry' as document_name, A.id as document_id, A.enquiry_no as document_no, A.enquiry_date as document_date, A.total, A.discount_percent, A.tax, A.special_discount_percent, A.special_discount
                    FROM ${this.tablename} AS A
                    WHERE A.id IN (${baseIds.map((id, index) => "@id" + index).join(", ")})
                    ORDER BY A.id`;

      baseIds.forEach((id, index) => {
        request.input("id" + index, sql.Int, id);
      });

      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error("Error fetching ${this.tablename} item by IDs:", err);
      throw new Error(`Error fetching ${this.tablename} item by IDs`);
    }
  }

  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("document_id", sql.Int, document_id)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      enquiry_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      enquiry_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      enquiry_no AS last_document_no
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
                  WHERE document_id = 35 ORDER BY id DESC
                  UNION ALL
                   SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 35 
                    ) ORDER BY id DESC
              ),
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
      const comment = req.body.comment || "";

      await pool
        .request()
        .input("id", sql.Int, id)
        .input("updated_by", sql.Int, userId)
        .input("narration", sql.NVarChar, comment).query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            updated_by = @updated_by
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async closeEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || "";

      await pool
        .request()
        .input("id", sql.Int, id)
        .input("updated_by", sql.Int, userId)
        .input("remarks", sql.NVarChar, comment).query(`
          UPDATE ${this.tablename}
          SET
            status = 'Closed',
            updated_by = @updated_by,
            remarks = @remarks
          WHERE id = @id AND status = 'Open'
        `);
    } catch (error) {
      throw new Error(
        `Error closing entry in ${this.tablename}: ${error.message}`,
      );
    }
  }

  static async cancelItems(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction
        ? new sql.Request(transaction)
        : pool.request();
      await request
        .input("enquiry_id", sql.Int, id)
        .query(`UPDATE sales_enquiry_items
              SET remaining_qty = 0
              WHERE enquiry_id = @enquiry_id`);
    } catch (error) {
      throw new Error(`Error cancelling enquiry items: ${error.message}`);
    }
  }

  static async hasActiveQuotation(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("enquiry_id", sql.Int, id)
        .query(`SELECT COUNT(*) AS cnt
              FROM sales_quotation
              WHERE enquiry_id = @enquiry_id
                AND is_active = 1
                AND ISNULL(status, '') <> 'Cancelled'`);
      return result.recordset[0].cnt > 0;
    } catch (error) {
      throw new Error(`Error checking linked quotations: ${error.message}`);
    }
  }

  static async getSaleEnquiryMonthlySummary(year, month, req) {
    try {
      const pool = await getConnection(req);

      const query = `SELECT 
        CONCAT(DATENAME(MONTH, DATEFROMPARTS(@year, @month, 1)), '-', @year) AS [MONTH],
        (SELECT COUNT(*) FROM sales_enquiry WHERE YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL RECEIVED],
        (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = @year AND MONTH(quotation_date) = @month) AS [TOTAL PARTICIPATED],
        (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL REGRET],
        (SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = @year AND MONTH(order_date) = @month) AS [TOTAL AWARDED],
        (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = @year AND MONTH(enquiry_date) = @month) AS [TOTAL LOST],
        CONCAT(
          CAST(
            CAST(
              (SELECT COUNT(*) * 1.0 FROM sales_orders WHERE YEAR(order_date) = @year AND MONTH(order_date) = @month)
              /
              NULLIF((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = @year AND MONTH(quotation_date) = @month), 0)
              * 100 AS DECIMAL(5,2)
            ) AS VARCHAR
          ),
          '%'
        ) AS [WINNING PROBABILITY]
      `;

      const request = pool
        .request()
        .input("year", sql.Int, year)
        .input("month", sql.Int, month);

      console.log("📆 Query Year:", year);
      console.log("📅 Query Month:", month);
      console.log("🧾 Executing SQL Query...");

      const result = await request.query(query);

      console.log("✅ Query Result:", result.recordset);

      return result.recordset;
    } catch (err) {
      console.error("⛔ Error retrieving getSaleEnquiryMonthlySummary:", err);
      throw new Error("Error retrieving getSaleEnquiryMonthlySummary");
    }
  }

  static async getSaleEnquiryMonthlyYearlySummary(filters, req) {
    try {
      const { year, month, fromYear, toYear, groupBy } = filters;

      const pool = await getConnection(req);
      const request = pool.request();

      request.input("year", sql.Int, parseInt(year));
      request.input("fromYear", sql.Int, parseInt(fromYear || year));
      request.input("toYear", sql.Int, parseInt(toYear || year));

      let query = "";

      if (groupBy === "year" || groupBy === "yearly") {
        query = `
          WITH Years AS (
            SELECT @fromYear AS [Year]
            UNION ALL
            SELECT Year + 1 FROM Years WHERE Year + 1 <= @toYear
          )
          SELECT 
            y.Year AS [MONTH_YEAR],
            ISNULL(r.total_received, 0) AS [TOTAL RECEIVED],
            ISNULL(r.total_participated, 0) AS [TOTAL PARTICIPATED],
            ISNULL(r.total_regret, 0) AS [TOTAL REGRET],
            ISNULL(r.total_awarded, 0) AS [TOTAL AWARDED],
            ISNULL(r.total_lost, 0) AS [TOTAL LOST],
            CONCAT(
              CAST(
                CAST(
                  CASE 
                    WHEN r.total_participated = 0 THEN 0
                    ELSE (r.total_awarded * 1.0 / r.total_participated) * 100
                  END 
                AS DECIMAL(5,2)) AS VARCHAR
              ), '%'
            ) AS [WINNING PROBABILITY]
          FROM Years y
          LEFT JOIN (
            SELECT 
              YEAR(e.enquiry_date) AS year,
              COUNT(*) AS total_received,
              (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = YEAR(e.enquiry_date)) AS total_participated,
              (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = YEAR(e.enquiry_date)) AS total_regret,
              (SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = YEAR(e.enquiry_date)) AS total_awarded,
              (SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = YEAR(e.enquiry_date)) AS total_lost
            FROM sales_enquiry e
            WHERE YEAR(enquiry_date) BETWEEN @fromYear AND @toYear
            GROUP BY YEAR(e.enquiry_date)
          ) r ON y.Year = r.year
          ORDER BY y.Year
          OPTION (MAXRECURSION 1000);
        `;
      } else {
        if (!month || isNaN(month)) {
          throw new Error(
            "Month is required and must be a valid number for monthly summary.",
          );
        }

        request.input("month", sql.Int, parseInt(month));

        query = `
          WITH Years AS (
            SELECT @fromYear AS [Year]
            UNION ALL
            SELECT Year + 1 FROM Years WHERE Year + 1 <= @toYear
          )
          SELECT 
            CONCAT(DATENAME(MONTH, DATEFROMPARTS(y.Year, @month, 1)), '-', y.Year) AS [MONTH_YEAR],
            ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL RECEIVED],
            ISNULL((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month), 0) AS [TOTAL PARTICIPATED],
            ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL REGRET],
            ISNULL((SELECT COUNT(*) FROM sales_orders WHERE YEAR(order_date) = y.Year AND MONTH(order_date) = @month), 0) AS [TOTAL AWARDED],
            ISNULL((SELECT COUNT(*) FROM sales_enquiry WHERE is_bid = 'Not Bid' AND YEAR(enquiry_date) = y.Year AND MONTH(enquiry_date) = @month), 0) AS [TOTAL LOST],
            CONCAT(
              CAST(
                CAST(
                  CASE 
                    WHEN (SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month) = 0 THEN 0
                    ELSE (
                      (SELECT COUNT(*) * 1.0 FROM sales_orders WHERE YEAR(order_date) = y.Year AND MONTH(order_date) = @month)
                      /
                      NULLIF((SELECT COUNT(*) FROM sales_quotation WHERE YEAR(quotation_date) = y.Year AND MONTH(quotation_date) = @month), 0)
                    ) * 100
                  END AS DECIMAL(5,2)
                ) AS VARCHAR
              ), '%'
            ) AS [WINNING PROBABILITY]
          FROM Years y
          ORDER BY y.Year
          OPTION (MAXRECURSION 1000)
        `;
      }

      console.log("🔍 Executing Query with Filters:", filters);
      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error("⛔ SQL ERROR:", err);
      throw new Error("Error retrieving getSaleEnquiryMonthlyYearlySummary");
    }
  }

  static async markExecutiveNotificationSent(id, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction
        ? new sql.Request(transaction)
        : pool.request();

      await request.input("id", sql.Int, id).query(`
        UPDATE ${this.tablename}
        SET executive_notification_sent = 1
        WHERE id = @id
      `);
    } catch (error) {
      throw new Error(
        `Error marking executive notification sent: ${error.message}`,
      );
    }
  }


  // static async getClosedEnquiryCalls(dataFilter, req) {
  //     const startTime = Date.now();
  //     console.log("⏱️ getClosedEnquiryCalls START at:", new Date().toISOString());

  //     try {
  //       console.log("dataFilter:", dataFilter);
  //       const pool = await getConnection(req);

  //       let query = `
  //         SELECT 
  //           A.sr_visit,A.id,
  //           A.enquiry_no,
  //           A.enquiry_date,
  //           A.status,
  //           A.type_of_call,
  //           A.customer_id,
  //           A.name,
  //           A.source,
  //           A.total,
  //           A.value,
  //           A.quote_value,
  //           A.order_lost_value,
  //           A.reason_for_cancel,
  //           A.next_followup_date,
  //           A.tele_caller_status,
  //           A.tele_caller_remarks,
  //           A.executive_status,
  //           A.executive_id,
  //           A.tele_caller_id,
  //           A.branch_id,
  //           CONCAT(F.first_name, ' ', F.last_name) AS executive_name,
  //           CONCAT(G.first_name, ' ', G.last_name) AS tele_caller_name,
  //           B.name AS customer_name,
  //           B.mobile AS customer_mobile,
  //           B.email AS customer_email,
  //           BR.name AS branch_name,
  //           BR.code AS branch_code,
  //           S.source AS source_name,
  //            -- Get City and State from address table
  //           CASE 
  //             WHEN BA.city IS NOT NULL AND BA.city != '' THEN BA.city
  //             ELSE C.name 
  //           END AS city,
  //           ST.name AS state
  //         FROM ${this.tablename} A
  //         LEFT JOIN employee F ON F.id = A.executive_id
  //         LEFT JOIN employee G ON G.id = A.tele_caller_id
  //         LEFT JOIN businesspartners B ON B.id = A.customer_id
  //         LEFT JOIN branch_details BR ON BR.id = A.branch_id
  //         LEFT JOIN source S ON S.source_code = A.source
  //         -- Join for City and State using businesspartners_address table
  //         LEFT JOIN businesspartners_address BA ON BA.bp_id = B.id AND BA.is_default = 1
  //         LEFT JOIN city C ON C.id = BA.city_id
  //         LEFT JOIN states ST ON ST.id = BA.state_id
  //         WHERE A.is_active = 1
  //           AND A.executive_status IN ('CLOSED', 'CLOSED/BOOKED')
  //       `;

  //       let countQuery = `
  //         SELECT COUNT(*) AS totalRecords 
  //         FROM ${this.tablename} A 
  //         WHERE A.is_active = 1
  //           AND A.executive_status IN ('CLOSED', 'CLOSED/BOOKED')
  //       `;
  //       let request = pool.request();

  //       // NEW: filter by enquiry_no
  //       if (dataFilter.enquiry_no && dataFilter.enquiry_no !== "") {
  //         query += ` AND A.enquiry_no LIKE @enquiry_no`;
  //         countQuery += ` AND A.enquiry_no LIKE @enquiry_no`;
  //         request.input("enquiry_no", sql.NVarChar(100), `%${dataFilter.enquiry_no}%`);
  //         console.log("✅ Added enquiry_no filter:", dataFilter.enquiry_no);
  //       }

  //       if (dataFilter.startDate && dataFilter.startDate !== "") {
  //         query += ` AND A.enquiry_date >= @startDate`;
  //         countQuery += ` AND A.enquiry_date >= @startDate`;
  //         request.input("startDate", sql.Date, dataFilter.startDate);
  //         console.log("✅ Added start date filter:", dataFilter.startDate);
  //       }

  //       if (dataFilter.endDate && dataFilter.endDate !== "") {
  //         query += ` AND A.enquiry_date <= @endDate`;
  //         countQuery += ` AND A.enquiry_date <= @endDate`;
  //         request.input("endDate", sql.Date, dataFilter.endDate);
  //         console.log("✅ Added end date filter:", dataFilter.endDate);
  //       }

  //       if (dataFilter.customer_id) {
  //         query += ` AND A.customer_id = @customer_id`;
  //         countQuery += ` AND A.customer_id = @customer_id`;
  //         request.input("customer_id", sql.Int, dataFilter.customer_id);
  //         console.log("✅ Added customer filter:", dataFilter.customer_id);
  //       }

  //       if (dataFilter.type_of_call) {
  //         query += ` AND A.type_of_call = @type_of_call`;
  //         countQuery += ` AND A.type_of_call = @type_of_call`;
  //         request.input("type_of_call", sql.NVarChar(50), dataFilter.type_of_call);
  //         console.log("✅ Added type_of_call filter:", dataFilter.type_of_call);
  //       }

  //       if (dataFilter.executive_id) {
  //         query += ` AND A.executive_id = @executive_id`;
  //         countQuery += ` AND A.executive_id = @executive_id`;
  //         request.input("executive_id", sql.Int, dataFilter.executive_id);
  //         console.log("✅ Added executive filter:", dataFilter.executive_id);
  //       }

  //       if (dataFilter.tele_caller_id) {
  //         query += ` AND A.tele_caller_id = @tele_caller_id`;
  //         countQuery += ` AND A.tele_caller_id = @tele_caller_id`;
  //         request.input("tele_caller_id", sql.Int, dataFilter.tele_caller_id);
  //         console.log("✅ Added tele_caller filter:", dataFilter.tele_caller_id);
  //       }

  //       if (dataFilter.branch_id) {
  //         query += ` AND A.branch_id = @branch_id`;
  //         countQuery += ` AND A.branch_id = @branch_id`;
  //         request.input("branch_id", sql.Int, dataFilter.branch_id);
  //         console.log("✅ Added branch filter:", dataFilter.branch_id);
  //       }

  //       if (dataFilter.source) {
  //         query += ` AND A.source = @source`;
  //         countQuery += ` AND A.source = @source`;
  //         request.input("source", sql.NVarChar(255), dataFilter.source);
  //         console.log("✅ Added source filter:", dataFilter.source);
  //       }

  //       console.log("⏱️ About to execute COUNT query at:", new Date().toISOString());
  //       const countStart = Date.now();
  //       const countResult = await request.query(countQuery);
  //       console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

  //       const totalRecords = countResult.recordset[0].totalRecords;
  //       console.log(`📊 Total records matching filter: ${totalRecords}`);

  //       if (totalRecords === 0) {
  //         console.log("⚠️ No records found, returning empty result");
  //         return {
  //           records: [],
  //           totalPages: 0,
  //           totalRecords: 0,
  //           currentPage: dataFilter.currentPage || 1,
  //           perPage: dataFilter.perPage || 50,
  //         };
  //       }

  //       const perPage = dataFilter.perPage || 50;
  //       const currentPage = dataFilter.currentPage || 1;
  //       const offset = (currentPage - 1) * perPage;

  //       query += ` ORDER BY A.enquiry_date DESC, A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
  //       request
  //         .input("offset", sql.Int, offset)
  //         .input("perPage", sql.Int, perPage);

  //       console.log("⏱️ About to execute MAIN query at:", new Date().toISOString());
  //       const mainStart = Date.now();
  //       const result = await request.query(query);
  //       console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

  //       console.log(`✅ Found ${result.recordset.length} records out of ${totalRecords} total`);
  //       console.log(`⏱️ TOTAL getClosedEnquiryCalls time: ${Date.now() - startTime}ms`);

  //       return {
  //         records: result.recordset,
  //         totalPages: Math.ceil(totalRecords / perPage),
  //         totalRecords: totalRecords,
  //         currentPage: currentPage,
  //         perPage: perPage,
  //       };
  //     } catch (err) {
  //       console.error("Error retrieving closed enquiry calls:", err);
  //       console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
  //       throw new Error("Error retrieving closed enquiry calls");
  //     }
  //   }

  static async getClosedEnquiryCalls(dataFilter, req) {
    const startTime = Date.now();
    console.log("⏱️ getClosedEnquiryCalls START at:", new Date().toISOString());

    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);

      let query = `
        SELECT 
          MAX(A.sr_visit) AS sr_visit,
          A.id,
          A.enquiry_no,
          -- MAX(A.order_no) AS enquiry_order_no,
          COALESCE(
            NULLIF(MIN(CAST(SO.customer_order_no AS NVARCHAR(100))), ''),
            NULLIF(MAX(CAST(A.order_no AS NVARCHAR(100))), '')
          ) AS enquiry_order_no,
          A.enquiry_date,
          MAX(A.status) AS status,
          MAX(A.type_of_call) AS type_of_call,
          A.customer_id,
          MAX(A.name) AS name,
          MAX(A.source) AS source,
          MAX(A.total) AS total,
          MAX(A.value) AS value,
          MAX(A.quote_value) AS quote_value,
          MAX(A.order_lost_value) AS order_lost_value,
          MAX(A.reason_for_cancel) AS reason_for_cancel,
          MAX(A.next_followup_date) AS next_followup_date,
          MAX(A.tele_caller_status) AS tele_caller_status,
          MAX(A.tele_caller_remarks) AS tele_caller_remarks,
          MAX(A.executive_status) AS executive_status,
          MAX(A.executive_id) AS executive_id,
          MAX(A.tele_caller_id) AS tele_caller_id,
          MAX(A.branch_id) AS branch_id,
          MAX(CONCAT(F.first_name, ' ', F.last_name)) AS executive_name,
          MAX(CONCAT(G.first_name, ' ', G.last_name)) AS tele_caller_name,
          MAX(B.name) AS customer_name,
          MAX(B.mobile) AS customer_mobile,
          MAX(B.email) AS customer_email,
          MAX(BR.name) AS branch_name,
          MAX(BR.code) AS branch_code,
          MAX(S.source) AS source_name,
          MAX(COALESCE(C.name, BA.city)) AS city,
          MAX(ST.name) AS state,
          -- Get the first sales order (using STRING_AGG or MIN for multiple)
          MIN(SO.order_no) AS sales_order_no,
          MIN(SO.order_date) AS sales_order_date,
          MIN(SO.posting_date) AS sales_order_posting_date,
          SUM(SO.total) AS sales_order_total,
          MIN(SQ.quotation_no) AS quotation_number,
          SUM(SO.total) AS final_quote_value
        FROM ${this.tablename} A
        LEFT JOIN employee F ON F.id = A.executive_id
        LEFT JOIN employee G ON G.id = A.tele_caller_id
        LEFT JOIN businesspartners B ON B.id = A.customer_id
        LEFT JOIN branch_details BR ON BR.id = A.branch_showroom_id
        LEFT JOIN source S ON S.source_code = A.source
        LEFT JOIN businesspartners_address BA ON BA.bp_id = B.id AND BA.address_type = 'billing_address'
        LEFT JOIN city C ON C.id = BA.city_id
        LEFT JOIN states ST ON ST.id = BA.state_id
        -- Join with sales_quotation
        LEFT JOIN sales_quotation SQ ON SQ.enquiry_id = A.id AND SQ.is_active = 1
        -- Join with sales_orders_items
        LEFT JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
        -- Join with sales_orders
        LEFT JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
        WHERE A.is_active = 1
          AND SO.id IS NOT NULL
      `;

      let countQuery = `
        SELECT COUNT(DISTINCT A.id) AS totalRecords 
        FROM ${this.tablename} A
        LEFT JOIN sales_quotation SQ ON SQ.enquiry_id = A.id AND SQ.is_active = 1
        LEFT JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
        LEFT JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
        WHERE A.is_active = 1
          AND SO.id IS NOT NULL
      `;
      let request = pool.request();

      // Filter by enquiry_no
      if (dataFilter.enquiry_no && dataFilter.enquiry_no !== "") {
        query += ` AND A.enquiry_no LIKE @enquiry_no`;
        countQuery += ` AND A.enquiry_no LIKE @enquiry_no`;
        request.input("enquiry_no", sql.NVarChar(100), `%${dataFilter.enquiry_no}%`);
        console.log("✅ Added enquiry_no filter:", dataFilter.enquiry_no);
      }

      if (dataFilter.startDate && dataFilter.startDate !== "") {
        query += ` AND SO.posting_date >= @startDate`;
        countQuery += ` AND SO.posting_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        console.log("✅ Added start date filter:", dataFilter.startDate);
      }

      if (dataFilter.endDate && dataFilter.endDate !== "") {
        query += ` AND SO.posting_date <= @endDate`;
        countQuery += ` AND SO.posting_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
        console.log("✅ Added end date filter:", dataFilter.endDate);
      }

      if (dataFilter.customer_id) {
        query += ` AND A.customer_id = @customer_id`;
        countQuery += ` AND A.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
        console.log("✅ Added customer filter:", dataFilter.customer_id);
      }

      if (dataFilter.type_of_call) {
        query += ` AND A.type_of_call = @type_of_call`;
        countQuery += ` AND A.type_of_call = @type_of_call`;
        request.input("type_of_call", sql.NVarChar(50), dataFilter.type_of_call);
        console.log("✅ Added type_of_call filter:", dataFilter.type_of_call);
      }

      if (dataFilter.executive_id) {
        query += ` AND A.executive_id = @executive_id`;
        countQuery += ` AND A.executive_id = @executive_id`;
        request.input("executive_id", sql.Int, dataFilter.executive_id);
        console.log("✅ Added executive filter:", dataFilter.executive_id);
      }

      if (dataFilter.tele_caller_id) {
        query += ` AND A.tele_caller_id = @tele_caller_id`;
        countQuery += ` AND A.tele_caller_id = @tele_caller_id`;
        request.input("tele_caller_id", sql.Int, dataFilter.tele_caller_id);
        console.log("✅ Added tele_caller filter:", dataFilter.tele_caller_id);
      }

      if (dataFilter.branch_id) {
        query += ` AND A.branch_id = @branch_id`;
        countQuery += ` AND A.branch_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
        console.log("✅ Added branch filter:", dataFilter.branch_id);
      }

      if (dataFilter.source) {
        query += ` AND A.source = @source`;
        countQuery += ` AND A.source = @source`;
        request.input("source", sql.NVarChar(255), dataFilter.source);
        console.log("✅ Added source filter:", dataFilter.source);
      }

      // GROUP BY to get one row per enquiry
      query += `
        GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.customer_id
      `;

      console.log("⏱️ About to execute COUNT query at:", new Date().toISOString());
      const countStart = Date.now();
      const countResult = await request.query(countQuery);
      console.log(`⏱️ COUNT query took ${Date.now() - countStart}ms`);

      const totalRecords = countResult.recordset[0].totalRecords;
      console.log(`📊 Total records matching filter: ${totalRecords}`);

      if (totalRecords === 0) {
        console.log("⚠️ No records found, returning empty result");
        return {
          records: [],
          totalPages: 0,
          totalRecords: 0,
          currentPage: 1,
          perPage: 0,
        };
      }

      query += ` ORDER BY A.enquiry_date DESC, A.id DESC`;

      console.log("⏱️ About to execute MAIN query at:", new Date().toISOString());
      const mainStart = Date.now();
      const result = await request.query(query);
      console.log(`⏱️ MAIN query took ${Date.now() - mainStart}ms`);

      console.log(`✅ Found ${result.recordset.length} records out of ${totalRecords} total`);
      console.log(`⏱️ TOTAL getClosedEnquiryCalls time: ${Date.now() - startTime}ms`);

      return {
        records: result.recordset,
        totalPages: 1,
        totalRecords: totalRecords,
        currentPage: 1,
        perPage: totalRecords,
      };
    } catch (err) {
      console.error("Error retrieving closed enquiry calls:", err);
      console.error(`⏱️ Error occurred after ${Date.now() - startTime}ms`);
      throw new Error("Error retrieving closed enquiry calls");
    }
  }


  static async getSalesEnquiryMonthlyReport(dataFilter, req) {
    try {
      const pool = await getConnection(req);

      const pageNumber = Number(
        dataFilter.pageNumber || dataFilter.currentPage || 1,
      );
      const pageSize = dataFilter.pageSize !== undefined && dataFilter.pageSize !== null
        ? Number(dataFilter.pageSize)
        : Number(dataFilter.perPage || 50);

      const result = await pool
        .request()
        .input(
          "FromDate",
          sql.Date,
          dataFilter.fromDate || dataFilter.startDate || null,
        )
        .input(
          "ToDate",
          sql.Date,
          dataFilter.toDate || dataFilter.endDate || null,
        )
        .input(
          "SourceCode",
          sql.NVarChar(50),
          dataFilter.sourceCode || dataFilter.source || null,
        )
        .input(
          "CompanyId",
          sql.Int,
          dataFilter.companyId || dataFilter.company_id || null,
        )
        .input(
          "CustomerId",
          sql.Int,
          dataFilter.customerId || dataFilter.customer_id || null,
        )
        .input(
          "TeleCallerId",
          sql.Int,
          dataFilter.teleCallerId || dataFilter.tele_caller_id || null,
        )
        .input(
          "SalesExecutiveId",
          sql.Int,
          dataFilter.salesExecutiveId ||
          dataFilter.executive_id ||
          dataFilter.sales_emp_id ||
          null,
        )
        .input(
          "BranchShowroomId",
          sql.Int,
          dataFilter.branchShowroomId || dataFilter.branch_showroom_id || null,
        )
        .input("Search", sql.NVarChar(100), dataFilter.search || null)
        .input("ProductId", sql.Int, dataFilter.productId || null)
        .input(
          "EnquiryBrand",
          sql.NVarChar(255),
          dataFilter.enquiryBrand || null,
        )
        .input(
          "TeleCallerStatus",
          sql.NVarChar(255),
          dataFilter.teleCallerStatus || dataFilter.tele_caller_status || null,
        )
        .input(
          "ExecutiveStatus",
          sql.NVarChar(255),
          dataFilter.executiveStatus || dataFilter.executive_status || null,
        )
        .input("PageNumber", sql.Int, pageNumber)
        .input("PageSize", sql.Int, pageSize)
        .execute("dbo.sp_SalesEnquiryMonthlyReport");

      const records = result.recordsets?.[0] || [];
      const totalRecords = result.recordsets?.[1]?.[0]?.totalRecords || 0;

      return {
        records,
        totalRecords,
        totalPages: Math.ceil(totalRecords / pageSize),
        currentPage: pageNumber,
        perPage: pageSize,
      };
    } catch (error) {
      console.error("getSalesEnquiryMonthlyReport model error:", error);
      throw new Error(
        `Error fetching sales enquiry monthly report: ${error.message}`,
      );
    }
  }

  static async getSalesEnquiryBranchReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const sql = require('mssql');
      const User = require('./User');

      let query = `
        SELECT 
          se.id,
          se.id AS enquiry_id,
          se.enquiry_no,
          se.enquiry_date,
          se.due_date,
          se.status AS order_status,
          se.sales_type,
          se.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, se.name) AS customer_name,
          se.branch_showroom_id,
          bd.name AS branch_name,
          se.branch_id,
          cd.company_name AS company_name,
          se.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          CAST(ISNULL(se.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(se.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(se.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(se.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(se.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(se.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(se.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(se.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(se.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(se.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(se.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          se.remarks,
          CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity
        FROM sales_enquiry se
        LEFT JOIN businesspartners cust ON se.customer_id = cust.id
        LEFT JOIN branch_details bd ON se.branch_showroom_id = bd.id
        LEFT JOIN branch b ON se.branch_id = b.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON se.sales_emp_id = e.id
        OUTER APPLY (
          SELECT 
            SUM(sei.quantity) AS total_quantity
          FROM sales_enquiry_items sei
          WHERE sei.enquiry_id = se.id
        ) items_agg
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND se.enquiry_date >= @startDate AND se.enquiry_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND se.enquiry_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND se.enquiry_date <= @endDate`;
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
        // otherwise (All Employees / empty), show all employee enquiry documents.
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND se.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        // Regular employees: only see their corresponding employee's sales enquiries
        if (!userEmpId) {
          const userRec = await User.getById(currentUserId, req);
          userEmpId = userRec?.emp_id;
        }
        if (userEmpId) {
          query += ` AND se.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          query += ` AND (se.created_by = @currentUserId OR se.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND se.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
        query += ` AND se.branch_id = @company_id`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND se.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND se.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (se.enquiry_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR se.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY se.enquiry_date DESC, se.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesEnquiryBranchReport:', err);
      throw new Error('Error retrieving sales enquiry branch report: ' + err.message);
    }
  }

}

module.exports = SalesEnquiry;