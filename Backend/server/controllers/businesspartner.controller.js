const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const strftime = require('strftime');
const BusinessPartner = require('../models/BusinessPartner');
const BPContactPerson = require('../models/BPContactPerson');
const Files = require('../models/Files');
const DocumentNumbering = require('../models/DocumentNumbering');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const ChartAccount = require('../models/ChartAccount');
const path = require('path');
const XLSX = require('xlsx');
const User = require('../models/User');


const getAll = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      if (req.query.page) {
        const result = await BusinessPartner.getAllPaged(
          req.query.search,
          parseInt(req.query.page) || 1,
          parseInt(req.query.page_size) || 50,
          req
        );
        return res.status(200).json({ status: 'success', data: result.data, total_count: result.total_count });
      }
      if (req.query.list) {
        const slim = await BusinessPartner.getAllList(req);
        return res.status(200).json({ status: 'success', data: slim });
      }
      const data = await getAllDetails(req);
      req.user = data;
      res.locals.user = data;
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const getAllDetails = async (req, res) => {
  const data = await BusinessPartner.getAll(req);
  //console.log("currentUser : ", req.url);
  if (!data) throw new Error('Data not found');

  // for (let i = 0; i < data.length; i++) {
  //   const element = data[i];

  //   if (element.group_id != "" && element.group_id != null) {

  //     const result3 = await (await getConnection(req))
  //       .request()
  //       .query(
  //         `SELECT id,name from groups where id= '${element.group_id}'`
  //       );
  //     const group_list = result3.recordset[0];
  //     element.groups = group_list;
  //   }
  //   const contactPersons = await BPContactPerson.getByBpId(element.id, req);
  //   element.contactPersons = contactPersons;
  //   element.contact_person_name = contactPersons[0]?.name || ''
  //   element.contact_no = contactPersons[0]?.mobile || ''

  //   const billing_addresses = await BusinesspartnerAddress.getByBpId(element.id, 'billing_address', req) || [];
  //   element.address = billing_addresses[0]?.address || '';
  //   //element.shipping_addresses = await BusinesspartnerAddress.getByBpId(element.id, 'shipping_address') || [];
  //   const payment_term = await PaymentTerm.getById(element.payment_terms_id, req);
  //   element.payment_term_name = payment_term?.name || '';
  // }
  return data;
}
// const getId = async (req, res) => {
//   try {
//     // Call the verifyToken middleware to authenticate the request
//     await verifyToken(req, res, async () => {
//       // If authentication is successful, continue with the controller logic
//       // Access user information from req.user
//       var bp_id = req.params.id;
//       // console.log("branchId:",req.params.id);
//       const userId = req.user.id;
//       const data = await BusinessPartner.getById(bp_id, req)
//       if (data) {
//         const attachments_list = await Files.getByParentId('businesspartner', bp_id, req);
//         data.attachments_list = attachments_list;

//         const sales_emp = await Employee.getById(data.sales_emp_id, req);
//         data.sales_emp = sales_emp;
//         const contactPersons = await BPContactPerson.getByBpId(bp_id, req);
//         data.contactPersons = contactPersons;

//         const accounts_receivable = await ChartAccount.getById(data.accounts_receivable_id, req);
//         data.accounts_receivable = accounts_receivable;
//         data.accounts_receivable_no = accounts_receivable?.account_no || '';
//         data.accounts_receivable_name = accounts_receivable?.account_name || '';

//         const accounts_downpayment = await ChartAccount.getById(data.accounts_downpayment_id, req);
//         data.accounts_downpayment = accounts_downpayment;
//         data.accounts_downpayment_no = accounts_downpayment?.account_no || '';
//         data.accounts_downpayment_name = accounts_downpayment?.account_name || '';

//         data.billing_addresses = await BusinesspartnerAddress.getByBpId(bp_id, 'billing_address', req) || [];
//         data.shipping_addresses = await BusinesspartnerAddress.getByBpId(bp_id, 'shipping_address', req) || [];

//         // data.account_balance = await BusinessPartner.getAccountBalance(bp_id, req);
//         // req.user = data;
//         // res.locals.user = data;
//       }
//       res.status(200).json({ status: 'success', data: data, });
//     });
//   } catch (error) {
//     // Handle any errors from the verifyToken middleware
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }

// }


///////////////////////////////BP BALANCE QUERY/////////////////////////////////////////////



const getId = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var bp_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const data = await BusinessPartner.getById(bp_id, req)
      if (data) {
        const attachments_list = await Files.getByParentId('businesspartner', bp_id, req);
        data.attachments_list = attachments_list;

        const sales_emp = await Employee.getById(data.sales_emp_id, req);
        data.sales_emp = sales_emp;
        const contactPersons = await BPContactPerson.getByBpId(bp_id, req);
        data.contactPersons = contactPersons;

        const accounts_receivable = await ChartAccount.getById(data.accounts_receivable_id, req);
        data.accounts_receivable = accounts_receivable;
        data.accounts_receivable_no = accounts_receivable?.account_no || '';
        data.accounts_receivable_name = accounts_receivable?.account_name || '';

        const accounts_downpayment = await ChartAccount.getById(data.accounts_downpayment_id, req);
        data.accounts_downpayment = accounts_downpayment;
        data.accounts_downpayment_no = accounts_downpayment?.account_no || '';
        data.accounts_downpayment_name = accounts_downpayment?.account_name || '';

        data.billing_addresses = await BusinesspartnerAddress.getByBpId(bp_id, 'billing_address', req) || [];
        data.shipping_addresses = await BusinesspartnerAddress.getByBpId(bp_id, 'shipping_address', req) || [];

        // ADD THIS LINE - Get account balance
        console.log("Getting account balance for BP ID:", bp_id, "and Accounts Receivable ID:", data.accounts_receivable_id);
        let account_balance = await BusinessPartner.getAccountBalance(bp_id, data.accounts_receivable_id, req);
        console.log("Account balance for BP ID", bp_id, "is:", account_balance);
        data.account_balance = account_balance
        // req.user = data;
        // res.locals.user = data;
      }
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
}

function validateMobile(mobile) {

  if (!mobile || !mobile.trim()) {
    return "Mobile Number is required.";
  }

  mobile = mobile.replace(/\s+/g, '');

  // Only numbers and /
  if (!/^[0-9/]+$/.test(mobile)) {
    return "Only numbers and '/' are allowed.";
  }

  if (mobile.startsWith('/')) {
    return "Mobile number cannot start with '/'.";
  }

  if (mobile.endsWith('/')) {
    return "Mobile number cannot end with '/'.";
  }

  if (mobile.includes('//')) {
    return "Multiple '/' are not allowed together.";
  }

  const numbers = mobile.split('/');
  // Check duplicate numbers in same field
  const uniqueNumbers = new Set(numbers);

  if (uniqueNumbers.size !== numbers.length) {
    return "Duplicate mobile numbers are not allowed. Please enter each mobile number only once.";
  }

  for (const num of numbers) {

    if (num.length !== 10) {
      return `Invalid mobile number '${num}'. It contains ${num.length} digits. Each mobile number must contain exactly 10 digits.`;
    }
  }

  return null;
}

const addNew = async (req, res) => {
  let transaction;
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      let { name } = req.body;
      let { website } = req.body;
      const exp_date1 = req.body.exp_date;
      const jsDate = new Date(exp_date1);
      //console.log(" req.body.interest_arrears:",  req.body.interest_arrears)
      // Format the date as 'YYYY-MM-DD'
      const exp_date = strftime('%F', jsDate);
      //req.body.exp_date = exp_date;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      let bpData = req.body;
      if (bpData.code1 && bpData.code1 !== 'Manual') {
        bpData.code = await DocumentNumbering.reserveNextNo(18, bpData.code1, req, transaction);
      }


      // Check if country_id is 2 (India) - apply validation only for India
      if (bpData.country_id === 2) {
        const mobileError = validateMobile(bpData.mobile);
        if (mobileError) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: mobileError
          });
        }
        // Save without spaces
        bpData.mobile = bpData.mobile.replace(/\s+/g, '');
      } else {
        // For non-India countries, skip validation but still clean the number if present
        if (bpData.mobile) {
          bpData.mobile = bpData.mobile.replace(/\s+/g, '');
        }
      }

      console.log('bpData:', bpData);

      const existingName = await BusinessPartner.checkDuplicate(bpData, req);
      if (existingName) {
        await transaction.rollback();
        // return res.status(201).json({
        //   status: 'error',
        //   message: `BusinessPartner with name '${bpData.name}' and code '${bpData.code}' already exists.`
        // });
        return res.status(201).json({
          status: 'error',
          message: `BusinessPartner with name '${bpData.name}', code '${bpData.code}' or mobile '${bpData.mobile}' already exists.`
        });
      }
      const result = await BusinessPartner.create(bpData, userId, req, transaction);
      let bp_id = result.recordset[0].id;
      let contactPersons = req.body.contactPersons;
      // contactPersons.created_by = userId;
      //console.log('contactPersons:',contactPersons);
      if (bp_id && contactPersons) {
        const result1 = await BPContactPerson.insertMultiple(bp_id, contactPersons, userId, req, transaction);
      }

      let billing_address = bpData.billing_addresses;
      let shipping_address = bpData.shipping_addresses;
      if (bp_id && billing_address) {

        const result1 = await BusinesspartnerAddress.insertMultiple(bp_id, billing_address, userId, req, transaction);
      }
      if (bp_id && shipping_address) {
        console.log(shipping_address)
        const result1 = await BusinesspartnerAddress.insertMultiple(bp_id, shipping_address, userId, req, transaction);
      }
      if (bp_id && bpData.attachments_list) {
        const attachments = bpData.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('businesspartner', bp_id, attachmentIds, req, transaction);
      }

      // await DocumentNumbering.updateNextNo(18, bpData.code1, req, transaction);
      // Commit transaction if everything is successful
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      //const result2 = await BusinessPartner.getAll();
      const result2 = await getAllDetails(req);

      // If successful, return success message
      return res.status(200).json({ status: 'success', message: 'Business partner added successfully', data: result2 });

    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const update = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      try {
        var id = req.params.id;
        console.log("id:", req.params.id);
        const userId = req.user.id;
        console.log(" userId:", userId)

        // Merge with the existing record so partial payloads (e.g. BP Opening's
        // account-only update) don't null out required fields like `code`.
        const existingBp = await BusinessPartner.getById(id, req);
        if (!existingBp) {
          return res.status(404).json({ status: 'error', message: 'Business partner not found' });
        }
        let bpData = { ...existingBp, ...req.body };

        const changes = [];
        const compareFields = [
          ['code', 'Code'],
          ['code1', 'Code 1'],
          ['name', 'Name'],
          ['salutation', 'Salutation'],
          ['ordering_no', 'Ordering No'],
          ['foreign_name', 'Foreign Name'],
          ['group_id', 'Group'],
          ['currency_id', 'Currency'],
          ['federal_tax_id', 'Federal Tax ID'],
          ['telephone', 'Telephone'],
          ['mobile', 'Mobile'],
          ['fax', 'Fax'],
          ['email', 'Email'],
          ['website', 'Website'],
          ['shippingtype_id', 'Shipping Type'],
          ['industry_id', 'Industry'],
          ['businesspartner_type_id', 'Business Partner Type'],
          ['payment_terms_id', 'Payment Terms'],
          ['price_list_id', 'Price List'],
          ['total_discount', 'Total Discount'],
          ['credit_limit', 'Credit Limit'],
          ['commitment_limit', 'Commitment Limit'],
          ['dunning_term_id', 'Dunning Term'],
          ['effective_discount_group_id', 'Effective Discount Group'],
          ['effective_price_id', 'Effective Price'],
          ['bank_country_id', 'Bank Country'],
          ['bank_name', 'Bank Name'],
          ['bank_code', 'Bank Code'],
          ['account', 'Account'],
          ['swift_code', 'SWIFT Code'],
          ['bank_account_name', 'Bank Account Name'],
          ['branch', 'Branch'],
          ['ctrl_int_id', 'Control Int ID'],
          ['iban', 'IBAN'],
          ['mandate_id', 'Mandate ID'],
          ['signature_date', 'Signature Date'],
          ['credit_card_type_id', 'Credit Card Type'],
          ['credit_card_no', 'Credit Card No'],
          ['exp_date', 'Expiry Date'],
          ['id_no', 'ID No'],
          ['avg_delay', 'Average Delay'],
          ['priority_id', 'Priority'],
          ['default_iban', 'Default IBAN'],
          ['holidays_id', 'Holidays'],
          ['payment_dates', 'Payment Dates'],
          ['hb_country_id', 'HB Country'],
          ['hb_bank_id', 'HB Bank'],
          ['hb_account_no', 'HB Account No'],
          ['hb_branch', 'HB Branch'],
          ['hb_iban', 'HB IBAN'],
          ['hb_swift_code', 'HB SWIFT Code'],
          ['hb_control_no', 'HB Control No'],
          ['reference_details', 'Reference Details'],
          ['payment_block', 'Payment Block'],
          ['payment_block_id', 'Payment Block ID'],
          ['single_payment', 'Single Payment'],
          ['collection_authorization', 'Collection Authorization'],
          ['bank_charges_allocation_code_id', 'Bank Charges Allocation Code'],
          ['remarks', 'Remarks'],
          ['partner_type', 'Partner Type'],
          ['lead_time', 'Lead Time'],
          ['tax_applicable', 'Tax Applicable'],
          ['vat_no', 'VAT No'],
          ['sales_emp_id', 'Sales Employee'],
          ['branch_showroom_id', 'Branch Showroom'],
          ['cr_no', 'CR No'],
          ['accounts_downpayment_id', 'Accounts Downpayment'],
          ['accounts_receivable_id', 'Accounts Receivable'],
          ['vat_expiry_date', 'VAT Expiry Date'],
          ['cr_expiry_date', 'CR Expiry Date'],
          ['selected_level1_id', 'Level 1'],
          ['selected_level2_id', 'Level 2'],
          ['selected_level3_id', 'Level 3'],
          ['selected_level4_id', 'Level 4'],
          ['selected_level5_id', 'Level 5']
        ];

        for (const [field, label] of compareFields) {
          const oldValue = existingBp?.[field] ?? '';
          const newValue = bpData?.[field] ?? '';

          if (String(oldValue) !== String(newValue)) {
            changes.push(
              `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
            );
          }
        }

        // const mobileError = validateMobile(bpData.mobile);

        // if (mobileError) {
        //   return res.status(201).json({
        //   status: 'error',
        //   message: mobileError
        //   });
        // }
        // // Save without spaces
        // bpData.mobile = bpData.mobile.replace(/\s+/g, '');

        // let bp_id = id;
        // let contactPersons = req.body.contactPersons;
        // // contactPersons.created_by = userId;
        // console.log('contactPersons:', contactPersons);

        if (bpData.country_id === 2) {
          const mobileError = validateMobile(bpData.mobile);
          if (mobileError) {
            return res.status(201).json({
              status: 'error',
              message: mobileError
            });
          }
          // Save without spaces
          bpData.mobile = bpData.mobile.replace(/\s+/g, '');
        } else {
          // For non-India countries, skip validation but still clean the number if present
          if (bpData.mobile) {
            bpData.mobile = bpData.mobile.replace(/\s+/g, '');
          }
        }

        let bp_id = id;
        let contactPersons = req.body.contactPersons;
        console.log('contactPersons:', contactPersons);
        // const existingCode = await BusinessPartner.checkDuplicateCode(bpData, req);
        // const existingMobile = await BusinessPartner.checkDuplicateMobile(bpData, req);

        // if (existingCode > 0 && existingMobile > 0) {
        //   return res.status(201).json({
        //     status: 'error',
        //     message: `BusinessPartner with code '${bpData.code}' and mobile '${bpData.mobile}' already exists.`
        //   });
        // } else if (existingCode > 0) {
        //   return res.status(201).json({
        //     status: 'error',
        //     message: `BusinessPartner with code '${bpData.code}' already exists.`
        //   });
        // } else if (existingMobile > 0) {
        //   return res.status(201).json({
        //     status: 'error',
        //     message: `BusinessPartner with mobile '${bpData.mobile}' already exists.`
        //   });
        // }
        //  else if (existingMobile > 0) {
        //   return res.status(201).json({
        //     status: 'error',
        //     message: `BusinessPartner with mobile '${bpData.mobile}' already exists.`
        //   });
        // }
        let billing_addresses = bpData.billing_addresses;
        let shipping_addresses = bpData.shipping_addresses;

        if (bp_id && contactPersons) {
          const result1 = await BPContactPerson.insertMultiple(bp_id, contactPersons, userId, req);
        }

        if (bp_id && billing_addresses) {
          const result2 = await BusinesspartnerAddress.insertMultiple(bp_id, billing_addresses, userId, req);
        }
        if (bp_id && shipping_addresses) {
          const result1 = await BusinesspartnerAddress.insertMultiple(bp_id, shipping_addresses, userId, req);
        }

        const exp_date1 = req.body.exp_date;
        const jsDate = new Date(exp_date1);

        // Format the date as 'YYYY-MM-DD'
        const exp_date = strftime('%F', jsDate);
        //req.body.exp_date = exp_date;

        const result = await BusinessPartner.update(bp_id, bpData, userId, req);
        if (changes.length > 0) {
          const pool = await getConnection(req);
          const request = pool.request();

          const { getISTDate } = require('../utils/documentAudit');
          const updatedAt = getISTDate();

          const updatedByUser = await User.getById(userId, req);

          request.input('document_type', sql.NVarChar(100), 'Business Partner');
          request.input('document_no', sql.NVarChar(100), String(id));
          request.input('updated_date', sql.Date, updatedAt);
          request.input('updated_time', sql.Time, updatedAt);
          request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
          request.input('user_id', sql.Int, userId);
          request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

          await request.query(`
          INSERT INTO document_edit_log
          (
            document_type,
            document_no,
            updated_date,
            updated_time,
            updated_by,
            user_id,
            change_message
          )
          VALUES
          (
            @document_type,
            @document_no,
            @updated_date,
            @updated_time,
            @updated_by,
            @user_id,
            @change_message
          )
        `);
        }
        //  let bp_id = id;
        //  let contactPersons =  req.body.contactPersons;
        //  contactPersons.created_by = userId;
        //  console.log(userId);
        //     const result1 = await BPContactPerson.insertMultiple(bp_id,contactPersons);
        // If successful, return success message
        const result2 = await getAllDetails(req);
        return res.status(200).json({ status: 'success', message: 'Business partner updated successfully', data: result2 });
      }
      catch (error) {
        console.log(error);
      }
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
}

const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const result = await (await getConnection(req))
        .request()
        .query(
          `SELECT id,name from shipping_type where is_active=1`
        );
      const shippingtype_list = result.recordset;
      //console.log("currentUser : ", data);

      const result1 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id,name from currency where is_active=1`
        );
      const currency_list = result1.recordset;

      const result2 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id,name from businesspartner_type where is_active=1`
        );
      const bp_type_list = result2.recordset;

      const result3 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id,name from groups as a where is_active=1`
        );
      const group_list = result3.recordset;

      const result4 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, CONCAT(code, '-', name) as name1, name from payment_terms as a where is_active=1`
        );
      const payment_term_list = result4.recordset;

      const result5 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, cc_name as name from credit_card_type as a where is_active=1`
        );
      const cc_type_list = result5.recordset;

      //   const result6 = await (await getConnection(req))
      //   .request()
      //   .query(
      //     `SELECT id, cc_name as name from dunning_terms as a where is_active=1`
      //   );
      // const dunning_term_list = result6.recordset;

      const dunning_term_list = [];

      const result7 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from effective_discount_group as a where is_active=1`
        );
      const effective_discount_group_list = result7.recordset;

      const result8 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from effective_price as a where is_active=1`
        );
      const effective_price_list = result8.recordset;

      const result9 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from price_list as a where is_active=1`
        );
      const price_list = result9.recordset;

      const result10 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from priorities as a where is_active=1`
        );
      const priority_list = result10.recordset;

      const result11 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, branch_name as name, branch_code from branch as a where is_active=1`
        );
      const branch_list = result11.recordset;

      const result12 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from industry as a where is_active=1`
        );
      const industry_list = result12.recordset;


      const result13 = await (await getConnection(req)).request().query(`SELECT id, name FROM country WHERE is_active = 1`);
      const country_list = result13.recordset;

      await Promise.all(country_list.map(async (element) => {
        const connection = await getConnection(req);
        const result = await connection.request().query(
          `SELECT id, bank_name as name, bank_code, swift_code, post_office, account_no, branch, gl_account_id 
     FROM banks WHERE country_id = ${element.id}`
        );

        element.bank_list = await Promise.all(result.recordset.map(async (belement) => {
          belement.gl_accounts = await ChartAccount.getById(belement.gl_account_id, req);
          return belement;
        }));
      }));

      const result15 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from payment_block as a where is_active=1`
        );
      const payment_block_list = result15.recordset;

      const result16 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, code as name from allocation_code as a where is_active=1`
        );
      const allocation_code_list = result16.recordset;

      const result17 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, group_name as name, level, parent_id from bp_group where is_active=1 ORDER BY group_name`
        );
      const bp_group_list = result17.recordset;

      const result18 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name FROM departments WHERE is_active = 1 ORDER BY name`
        );
      const department_list = result18.recordset;

      var data = {
        bp_group_list: bp_group_list,
        shippingtype_list: shippingtype_list,
        currency_list: currency_list,
        bp_type_list: bp_type_list,
        group_list: group_list,
        price_list: price_list,
        payment_term_list: payment_term_list,
        cc_type_list: cc_type_list,
        dunning_term_list: dunning_term_list,
        effective_discount_group_list: effective_discount_group_list,
        effective_price_list: effective_price_list,
        priority_list: priority_list,
        branch_list: branch_list,
        industry_list: industry_list,
        country_list: country_list,
        payment_block_list: payment_block_list,
        allocation_code_list: allocation_code_list,
        department_list: department_list
      }
      req.data = data;
      res.locals.data = data;
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}
const searchByPartnertypePaged = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const partner_type = req.params.id;
      const { search = '', page = 1, page_size = 50 } = req.query;
      if (req.query.slim) {
        const slim = await BusinessPartner.getByPartnertypeSlim(partner_type, req);
        return res.status(200).json({ status: 'success', data: slim, total_count: slim.length });
      }
      const result = await BusinessPartner.searchByPartnertypePaged(
        partner_type, search, parseInt(page), parseInt(page_size), req
      );
      res.status(200).json({ status: 'success', data: result.data, total_count: result.total_count });
    });
  } catch (error) {
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getByPartnertype = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var partner_type = req.params.id;
      console.log("partner_type:", partner_type);
      const userId = req.user.id;
      const result = await BusinessPartner.getByPartnertype(partner_type, req);
      // for (const data of result) {
      //   const contactPersons = await BPContactPerson.getByBpId(data.id, req);
      //   data.contactPersons = contactPersons;
      // }
      res.status(200).json({ status: 'success', data: result });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      //const  code_type  = req.params.id;
      const code_type = req.body.code_type;
      const document_id = req.body.menu_id;
      const nextItem = await DocumentNumbering.getByDocIdType(document_id, code_type, req);

      // console.log("docNum:",docNum); 
      // const docFNumber = [];
      //   docFNumber.push(docNum.prefix);
      //   docFNumber.push(docNum.next_no);
      //   if (docNum.suffix) {
      //     docFNumber.push(docNum.suffix);
      //   }
      //   const seperator = docNum.seperator;
      //   const first_no =  docFNumber.join(seperator);
      //  const salesOrder = await BusinessPartner.getLastItem(code_type);
      //  let nextItem = docNum;
      //   if (salesOrder) {
      //     const docNNumber = [];
      //     docNNumber.push(docNum.prefix);
      //     const next_no = parseInt(docNum.next_no) + 1;
      //     docNNumber.push(next_no);
      //     if (docNum.suffix) {
      //       docNNumber.push(docNum.suffix);
      //     }
      //     nextItem =  docNNumber.join(seperator);
      //  //  nextItem =  nextItem;
      //   }
      res.status(200).json({ status: 'success', data: nextItem || '' });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const deleteAddress = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { address_id, address_type, bp_id } = req.body;

      await BusinesspartnerAddress.delete(address_id, req);

      const data = await BusinesspartnerAddress.getByBpId(bp_id, address_type, req);
      res.status(200).json({ status: 'success', message: 'Address deleted successfully', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteContactperson = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { contact_id, bp_id } = req.body;

      await BPContactPerson.delete(contact_id, req);

      const data = await BPContactPerson.getByBpId(bp_id, req);
      res.status(200).json({ status: 'success', message: 'Contact Person deleted successfully', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const uploadexcel = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      const data = req.body.data;
      const tableName = req.body.tableName;

      let excelFilePath;
      if (tableName === 'businesspartner') {
        excelFilePath = path.join('uploads', 'excel', 'business_partner_list.xlsx');
        console.log('Excel file path:', excelFilePath);
      } else {
        return res.status(400).json({ message: 'Unsupported table name' });
      }

      // Process and get results with status
      const result = await BusinessPartner.insertExcelData(data, tableName, userId, excelFilePath, req);

      // Generate Excel file with status column as buffer
      const outputExcelBuffer = await BusinessPartner.generateExcelWithStatus(data, result.results);

      // Send Excel file as blob/buffer
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=business_partner_import_result_${Date.now()}.xlsx`);
      res.setHeader('Content-Length', outputExcelBuffer.length);
      res.send(outputExcelBuffer);

    });
  } catch (error) {
    console.error('Error uploading data:', error);
    res.status(500).json({ message: 'Failed to upload data' });
  }
};

const auditAllBalances = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);

      const bpResult = await pool.request().query(`
                SELECT id, code, name, partner_type, accounts_receivable_id
                FROM businesspartners
                WHERE partner_type IN ('Customer', 'Supplier')
                  AND accounts_receivable_id IS NOT NULL
            `);
      const allBps = bpResult.recordset;

      const mismatches = [];

      for (const bp of allBps) {
        // Ledger-side total (same logic as getAccountBalance, post-fix)
        const ledgerResult = await pool.request()
          .input('bp_id', sql.Int, bp.id)
          .input('control_account_id', sql.Int, bp.accounts_receivable_id)
          .query(`
                        SELECT COALESCE(SUM(ISNULL(jea.debit,0) - ISNULL(jea.credit,0)), 0) AS ledger_balance
                        FROM journal_entry_accounting jea
                        WHERE jea.gl_account_id = @bp_id
                          AND jea.control_account_id = @control_account_id
                    `);
        const ledgerBalance = ledgerResult.recordset[0]?.ledger_balance || 0;

        // Document-side total (same sources getHistory pulls from, totals only)
        const docResult = await pool.request()
          .input('bp_id', sql.Int, bp.id)
          .query(`
                        SELECT
                          COALESCE((SELECT SUM(total) FROM sales_invoice WHERE customer_id = @bp_id), 0)
                          - COALESCE((SELECT SUM(total * ISNULL(exchange_rate,1)) FROM purchase_invoice WHERE vendor_id = @bp_id), 0)
                          - COALESCE((SELECT SUM(total) FROM sales_creditmemo WHERE customer_id = @bp_id), 0)
                          - COALESCE((SELECT SUM(total) FROM sales_adv_pay WHERE customer_id = @bp_id), 0)
                          + COALESCE((SELECT SUM(total) FROM purchase_advancepay WHERE vendor_id = @bp_id), 0)
                          - COALESCE((SELECT SUM(total_amount) FROM incoming_payments WHERE vendor_id = @bp_id AND ISNULL(status, '') <> 'Cancelled'), 0)
                          + COALESCE((SELECT SUM(total_amount) FROM outgoing_payments WHERE vendor_id = @bp_id), 0)
                          AS doc_balance_partial
                    `);
        const docBalancePartial = docResult.recordset[0]?.doc_balance_partial || 0;

        // Opening balance total, sign-corrected per bp_type (matches the fixed getHistory rule)
        const openingResult = await pool.request()
          .input('bp_id', sql.Int, bp.id)
          .query(`
                        SELECT COALESCE(SUM(bpoi.opening_balance), 0) AS raw_opening
                        FROM bp_opening_items bpoi
                        INNER JOIN bp_opening bpo ON bpo.id = bpoi.bp_opening_id
                        WHERE bpoi.bp_id = @bp_id AND bpo.is_active = 1
                    `);
        const rawOpening = openingResult.recordset[0]?.raw_opening || 0;
        const openingSigned = bp.partner_type === 'Customer' ? -rawOpening : rawOpening;

        const docBalance = docBalancePartial + openingSigned;
        const diff = Math.round((ledgerBalance - docBalance) * 100) / 100;

        if (Math.abs(diff) > 1) {
          mismatches.push({
            bp_id: bp.id,
            code: bp.code,
            name: bp.name,
            partner_type: bp.partner_type,
            ledger_balance: ledgerBalance,
            doc_balance: docBalance,
            diff: diff
          });
        }
      }

      mismatches.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

      res.status(200).json({
        status: 'success',
        total_bps_checked: allBps.length,
        total_mismatches: mismatches.length,
        mismatches
      });
    });
  } catch (error) {
    console.error('Audit error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getHistory = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const bp_id = req.params.id;

      const bpData = await BusinessPartner.getById(bp_id, req);
      if (!bpData) {
        return res.status(200).json({ status: 'error', message: 'Business partner not found' });
      }

      // Determine if this BP is a customer or vendor
      const bpType = bpData.type; // Assuming you have a 'type' field: 'customer' or 'vendor'
      const gl_account_id = bpData.accounts_receivable_id || null;

      const glAccount = gl_account_id ? await ChartAccount.getById(gl_account_id, req) : null;
      const gl_account_name = glAccount?.account_name || '';

      const pool = await getConnection(req);
      let rows = [];

      // ============================================================
      // 1. Sales Invoice
      // ============================================================
      // const siResult = await pool.request()
      //   .input('bp_id', sql.Int, bp_id)
      //   .query(`
      //     SELECT
      //       'Sales Invoice'                          AS doc_type,
      //       si.id                                    AS doc_id,
      //       CAST(si.invoice_no AS NVARCHAR(50))       AS doc_no,
      //       si.posting_date                          AS posting_date,
      //       si.due_date                              AS due_date,
      //       si.customer_order_no                             AS customer_order_no,
      //       CAST(si.customer_ref_no AS NVARCHAR(255)) AS reference,
      //       CAST(si.total AS FLOAT)                  AS total_amount,
      //       CAST(si.balance_amount AS FLOAT)         AS balance_amount,
      //       CAST(si.status AS NVARCHAR(50))          AS status,
      //       CAST(si.remarks AS NVARCHAR(MAX))        AS remarks,
      //       CAST(si.total AS FLOAT)                  AS debit,
      //       CAST(0 AS FLOAT)                         AS credit,
      //       CAST(si.id AS NVARCHAR(50))              AS document_key,
      //       'SI'                                     AS doc_code,
      //       si.posting_date                          AS posting_date_for_sort
      //     FROM sales_invoice si
      //     WHERE si.customer_id = @bp_id
      //   `);
      // rows = rows.concat(siResult.recordset);

      // ============================================================
      // 1. Sales Invoice (with reconciliation status)
      // ============================================================
      const siResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
    SELECT
      'Sales Invoice'                          AS doc_type,
      si.id                                    AS doc_id,
      CAST(si.invoice_no AS NVARCHAR(50))       AS doc_no,
      si.posting_date                          AS posting_date,
      si.due_date                              AS due_date,
      si.invoice_date                          AS document_date,
      si.customer_order_no                             AS customer_order_no,
      CAST(si.customer_ref_no AS NVARCHAR(255)) AS reference,
      CAST(si.total AS FLOAT)                  AS total_amount,
      CAST(si.balance_amount AS FLOAT)         AS balance_amount,
      CAST(si.status AS NVARCHAR(50))          AS status,
      CAST(
        CASE 
          WHEN ISNULL(si.balance_amount, 0) <= 0.001 THEN 'Reconciled'
          WHEN ISNULL(si.balance_amount, 0) < si.total AND si.is_internal_reconsilation = 1 THEN 'Partially Reconciled'
          ELSE 'Unreconciled'
        END
      AS NVARCHAR(20))                         AS reconcile_status,
      CAST(si.remarks AS NVARCHAR(MAX))        AS remarks,
      CAST(si.total AS FLOAT)                  AS debit,
      CAST(0 AS FLOAT)                         AS credit,
      CAST(si.id AS NVARCHAR(50))              AS document_key,
      'SI'                                     AS doc_code,
      si.posting_date                          AS posting_date_for_sort,
      -- Optional: Add original status and reconciliation flag for reference
      si.status AS original_status,
      si.is_internal_reconsilation AS is_reconciled
    FROM sales_invoice si
    WHERE si.customer_id = @bp_id
  `);
      rows = rows.concat(siResult.recordset);

      // ============================================================
      // 2. Purchase Invoice
      // ============================================================
      const piResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Purchase Invoice'                        AS doc_type,
            pi.id                                     AS doc_id,
            CAST(pi.invoice_no AS NVARCHAR(50))        AS doc_no,
            pi.posting_date                           AS posting_date,
            pi.due_date                               AS due_date,
            pi.invoice_date                           AS document_date,
            CAST(pi.vendor_ref_no AS NVARCHAR(255))    AS reference,
            CAST(pi.bill_no AS NVARCHAR(255))          AS bill_do_no,
            CAST(pi.total * ISNULL(pi.exchange_rate, 1) AS FLOAT) AS total_amount,
            CAST(pi.balance_amount AS FLOAT)          AS balance_amount,
            CAST(pi.status AS NVARCHAR(50))           AS status,
            CAST(
              CASE WHEN pi.is_internal_reconsilation = 1 THEN 'Reconciled' ELSE 'Unreconciled' END
            AS NVARCHAR(20))                          AS reconcile_status,
            CAST(pi.remarks AS NVARCHAR(MAX))         AS remarks,
            CAST(0 AS FLOAT)                          AS debit,
            CAST(ISNULL(jea_vp.credit, pi.total * ISNULL(pi.exchange_rate, 1)) AS FLOAT) AS credit,
            CAST(pi.id AS NVARCHAR(50))               AS document_key,
            'PI'                                      AS doc_code,
            pi.posting_date                          AS posting_date_for_sort
          FROM purchase_invoice pi
          OUTER APPLY (
            SELECT TOP 1 jea2.credit
            FROM journal_entry je2
            INNER JOIN journal_entry_accounting jea2 ON jea2.journal_id = je2.id
            WHERE je2.origin = 'PI' AND je2.origin_no = pi.id
              AND CAST(jea2.remarks AS NVARCHAR(MAX)) = 'vendor-payable'
              AND jea2.gl_account_id = @bp_id
            ORDER BY jea2.id DESC
          ) jea_vp
          WHERE pi.vendor_id = @bp_id
        `);
      rows = rows.concat(piResult.recordset);

      // ============================================================
      // 3. Sales Credit Memo
      // ============================================================
      // const scmResult = await pool.request()
      //   .input('bp_id', sql.Int, bp_id)
      //   .query(`
      //     SELECT
      //       'Sales Credit Memo'                       AS doc_type,
      //       scm.id                                    AS doc_id,
      //       CAST(scm.credit_no AS NVARCHAR(50))        AS doc_no,
      //       scm.posting_date                          AS posting_date,
      //       scm.due_date                              AS due_date,
      //       CAST(scm.customer_ref_no AS NVARCHAR(255)) AS reference,
      //       CAST(scm.total AS FLOAT)                  AS total_amount,
      //       CAST(scm.balance_amount AS FLOAT)         AS balance_amount,
      //       CAST(scm.status AS NVARCHAR(50))          AS status,
      //       CAST(scm.remarks AS NVARCHAR(MAX))        AS remarks,
      //       CAST(0 AS FLOAT)                          AS debit,
      //       CAST(scm.total AS FLOAT)                  AS credit,
      //       CAST(scm.id AS NVARCHAR(50))              AS document_key,
      //       'SCM'                                     AS doc_code,
      //       scm.posting_date                          AS posting_date_for_sort
      //     FROM sales_creditmemo scm
      //     WHERE scm.customer_id = @bp_id
      //   `);
      // rows = rows.concat(scmResult.recordset);
      // ============================================================
      // 3. Sales Credit Memo (with reconciliation status)
      // ============================================================
      const scmResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
    SELECT
      'Sales Credit Memo'                       AS doc_type,
      scm.id                                    AS doc_id,
      CAST(scm.credit_no AS NVARCHAR(50))        AS doc_no,
      scm.posting_date                          AS posting_date,
      scm.due_date                              AS due_date,
      scm.credit_date                           AS document_date,
      CAST(scm.customer_ref_no AS NVARCHAR(255)) AS reference,
      CAST(scm.total AS FLOAT)                  AS total_amount,
      CAST(scm.balance_amount AS FLOAT)         AS balance_amount,
      CAST(scm.status AS NVARCHAR(50))          AS status,
      CAST(scm.status AS NVARCHAR(50))          AS original_status,
      CAST(
        CASE 
          WHEN ISNULL(ScmRecons.total_reconciled, 0) <= 0.001 THEN 'Unreconciled'
          WHEN ISNULL(ScmRecons.total_reconciled, 0) >= scm.total - 0.001 THEN 'Reconciled'
          ELSE 'Partially Reconciled'
        END
      AS NVARCHAR(20))                         AS reconcile_status,
      CAST(scm.remarks AS NVARCHAR(MAX))        AS remarks,
      scm.customer_order_no                     AS customer_order_no,
      CAST(0 AS FLOAT)                          AS debit,
      CAST(scm.total AS FLOAT)                  AS credit,
      CAST(scm.id AS NVARCHAR(50))              AS document_key,
      'SCM'                                     AS doc_code,
      scm.posting_date                          AS posting_date_for_sort
    FROM sales_creditmemo scm
    OUTER APPLY (
      SELECT SUM(ABS(IRI.amount_to_reconcile)) AS total_reconciled
      FROM internal_reconciliation_items IRI
      INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
      WHERE IRI.origin IN ('CM', 'SCM')
        AND IRI.origin_no = CAST(scm.credit_no AS NVARCHAR(50))
        AND ISNULL(IR.status, '') != 'Cancelled'
    ) ScmRecons
    WHERE scm.customer_id = @bp_id
  `);
      rows = rows.concat(scmResult.recordset);
      console.log('SCM DEBUG — bp_id used:', bp_id, '| rows found:', scmResult.recordset.length, scmResult.recordset);

      // ============================================================
      // 4. Sales Advance Payment
      // ============================================================
      // const sapResult = await pool.request()
      //   .input('bp_id', sql.Int, bp_id)
      //   .query(`
      //     SELECT
      //       'Sales Advance Payment'                   AS doc_type,
      //       sap.id                                    AS doc_id,
      //       CAST(sap.invoice_no AS NVARCHAR(50))       AS doc_no,
      //       sap.posting_date                          AS posting_date,
      //       sap.due_date                              AS due_date,
      //       CAST(sap.customer_ref_no AS NVARCHAR(255)) AS reference,
      //       CAST(sap.total AS FLOAT)                  AS total_amount,
      //       CAST(sap.balance_amount AS FLOAT)         AS balance_amount,
      //       CAST(sap.status AS NVARCHAR(50))          AS status,
      //       CAST(sap.remarks AS NVARCHAR(MAX))        AS remarks,
      //       CAST(0 AS FLOAT)                          AS debit,
      //       CAST(sap.total AS FLOAT)                  AS credit,
      //       CAST(sap.id AS NVARCHAR(50))              AS document_key,
      //       'SAP'                                     AS doc_code,
      //       sap.posting_date                          AS posting_date_for_sort
      //     FROM sales_adv_pay sap
      //     WHERE sap.customer_id = @bp_id
      //   `);
      // rows = rows.concat(sapResult.recordset);
      // ============================================================
      // 4. Sales Advance Payment (with reconciliation status)
      // ============================================================
      const sapResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
    SELECT
      'Sales Advance Payment'                   AS doc_type,
      sap.id                                    AS doc_id,
      CAST(sap.invoice_no AS NVARCHAR(50))       AS doc_no,
      sap.posting_date                          AS posting_date,
      sap.due_date                              AS due_date,
      sap.invoice_date                          AS document_date,
      CAST(sap.customer_ref_no AS NVARCHAR(255)) AS reference,
      CAST(sap.total AS FLOAT)                  AS total_amount,
      CAST(sap.balance_amount AS FLOAT)         AS balance_amount,
      CAST(sap.status AS NVARCHAR(50))          AS status,
      CAST(
        CASE WHEN sap.is_internal_reconsilation = 1 THEN 'Reconciled' ELSE 'Unreconciled' END
      AS NVARCHAR(20))                         AS reconcile_status,
      CAST(sap.remarks AS NVARCHAR(MAX))        AS remarks,
      CAST(0 AS FLOAT)                          AS debit,
      CAST(sap.total AS FLOAT)                  AS credit,
      CAST(sap.id AS NVARCHAR(50))              AS document_key,
      'SAP'                                     AS doc_code,
      sap.posting_date                          AS posting_date_for_sort
    FROM sales_adv_pay sap
    WHERE sap.customer_id = @bp_id
  `);
      rows = rows.concat(sapResult.recordset);

      // ============================================================
      // 5. Purchase Advance Payment
      // ============================================================
      const papResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Purchase Advance Payment'                AS doc_type,
            pap.id                                    AS doc_id,
            CAST(pap.invoice_no AS NVARCHAR(50))       AS doc_no,
            pap.posting_date                          AS posting_date,
            pap.due_date                              AS due_date,
            pap.invoice_date                          AS document_date,
            CAST(pap.vendor_ref_no AS NVARCHAR(255))   AS reference,
            CAST(pap.total AS FLOAT)                  AS total_amount,
            CAST(pap.balance_amount AS FLOAT)         AS balance_amount,
            CAST(pap.status AS NVARCHAR(50))          AS status,
            CAST(pap.remarks AS NVARCHAR(MAX))        AS remarks,
            CAST(pap.total AS FLOAT)                  AS debit,
            CAST(0 AS FLOAT)                          AS credit,
            CAST(pap.id AS NVARCHAR(50))              AS document_key,
            'PAP'                                     AS doc_code,
            pap.posting_date                          AS posting_date_for_sort
          FROM purchase_advancepay pap
          WHERE pap.vendor_id = @bp_id
        `);
      rows = rows.concat(papResult.recordset);

      // ============================================================
      // 6. Incoming Payment
      // ============================================================
      const ipResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Incoming Payment'                        AS doc_type,
            ip.id                                     AS doc_id,
            CAST(ip.incoming_no AS NVARCHAR(50))       AS doc_no,
            ip.posting_date                           AS posting_date,
            ip.due_date                               AS due_date,
            ip.document_date                          AS document_date,
            CAST(ip.reference AS NVARCHAR(255))        AS reference,
            CAST(ip.total_amount AS FLOAT)             AS total_amount,
            CAST(ip.open_balance AS FLOAT)             AS balance_amount,
            CAST(ip.status AS NVARCHAR(50))            AS status,
            CAST(
              CASE 
                WHEN calc.reconciled_amount <= 0.001 THEN 'Unreconciled'
                WHEN calc.reconciled_amount >= ip.total_amount - 0.001 THEN 'Reconciled'
                ELSE 'Partially Reconciled'
              END
            AS NVARCHAR(20))                           AS reconcile_status,
            CAST(ip.remarks AS NVARCHAR(MAX))          AS remarks,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(ip.remarks AS NVARCHAR(MAX)))) LIKE 'Incoming Payments - Cancel%'
                      THEN ip.total_amount ELSE 0 END AS FLOAT) AS debit,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(ip.remarks AS NVARCHAR(MAX)))) LIKE 'Incoming Payments - Cancel%'
                      THEN 0 ELSE ip.total_amount END AS FLOAT) AS credit,
            CAST(ip.id AS NVARCHAR(50))                AS document_key,
            'IP'                                      AS doc_code,
            ip.posting_date                          AS posting_date_for_sort,
            gl_ids.gl_account_ids                     AS gl_account_ids,
            CAST(CASE WHEN calc.reconciled_amount >= ip.total_amount - 0.001 THEN 1 ELSE 0 END AS INT) AS is_reconciled,
            CAST(CASE WHEN ip.total_amount - calc.reconciled_amount > 0.001
                THEN ip.total_amount - calc.reconciled_amount ELSE 0 END AS FLOAT) AS remaining_reconcile_amount,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(ip.remarks AS NVARCHAR(MAX)))) LIKE 'Incoming Payments - Cancel%'
                      THEN 1 ELSE 0 END AS INT) AS is_reversal
          FROM incoming_payments ip
          OUTER APPLY (
            SELECT STRING_AGG(CAST(jea_ip.gl_account_id AS NVARCHAR(20)), ',') AS gl_account_ids
            FROM (
              SELECT DISTINCT jea2.gl_account_id
              FROM journal_entry je2
              INNER JOIN journal_entry_accounting jea2 ON jea2.journal_id = je2.id
              WHERE je2.origin = 'IP' AND je2.origin_no = ip.id
                AND jea2.gl_account_id IS NOT NULL
                AND jea2.control_account_id = jea2.gl_account_id
            ) jea_ip
          ) gl_ids
          OUTER APPLY (
            SELECT SUM(ABS(IRI.amount_to_reconcile)) AS total_reconciled
            FROM internal_reconciliation_items IRI
            INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
            WHERE IRI.origin = 'IP'
              AND IRI.origin_no = CAST(ip.id AS NVARCHAR(50))
              AND ISNULL(IR.status, '') != 'Cancelled'
          ) Recons
           CROSS APPLY (
            SELECT CAST(
              CASE 
                WHEN ISNULL(ip.payment_on_account, 0) = 1
                  THEN ISNULL(Recons.total_reconciled, 0)
                ELSE ISNULL(ip.applied_amount, 0) + ISNULL(Recons.total_reconciled, 0)
              END AS FLOAT) AS reconciled_amount
          ) calc
          WHERE ip.vendor_id = @bp_id
        `);
      rows = rows.concat(ipResult.recordset);

      // ============================================================
      // 7. Outgoing Payment
      // ============================================================
      const opResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Outgoing Payment'                        AS doc_type,
            op.id                                     AS doc_id,
            CAST(op.outgoing_no AS NVARCHAR(50))       AS doc_no,
            op.posting_date                           AS posting_date,
            op.due_date                               AS due_date,
            op.document_date                          AS document_date,
            CAST(op.reference AS NVARCHAR(255))        AS reference,
            CAST(op.total_amount AS FLOAT)              AS total_amount,
            CAST(op.open_balance AS FLOAT)             AS balance_amount,
            CAST(
              CASE
                WHEN ISNULL(op.status, '') = 'Cancelled' THEN 'Cancelled'
                WHEN ISNULL(Recons.total_reconciled, 0) >= op.total_amount THEN 'Closed'
                WHEN ISNULL(Recons.total_reconciled, 0) > 0.001 THEN 'Posted'
                ELSE ISNULL(op.status, '')
              END
            AS NVARCHAR(50))                           AS status,
            CAST(
              CASE 
                WHEN ISNULL(op.payment_on_account, 0) = 1 THEN
                  CASE 
                    WHEN ISNULL(Recons.total_reconciled, 0) <= 0.001 THEN 'Unreconciled'
                    WHEN ISNULL(Recons.total_reconciled, 0) >= op.total_amount THEN 'Reconciled'
                    ELSE 'Partially Reconciled'
                  END
                ELSE
                  CASE 
                    WHEN ISNULL(op.applied_amount, 0) <= 0.001 THEN 'Unreconciled'
                    WHEN ISNULL(op.applied_amount, 0) >= op.total_amount THEN 'Reconciled'
                    ELSE 'Partially Reconciled'
                  END
              END
            AS NVARCHAR(20))                           AS reconcile_status,
            CAST(op.remarks AS NVARCHAR(MAX))          AS remarks,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(op.remarks AS NVARCHAR(MAX)))) LIKE 'Outgoing Payments - Cancel%'
                      THEN 0 ELSE op.total_amount END AS FLOAT) AS debit,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(op.remarks AS NVARCHAR(MAX)))) LIKE 'Outgoing Payments - Cancel%'
                      THEN op.total_amount ELSE 0 END AS FLOAT) AS credit,
            CAST(op.id AS NVARCHAR(50))                AS document_key,
            'OP'                                      AS doc_code,
            op.posting_date                          AS posting_date_for_sort,
            gl_ids.gl_account_ids                     AS gl_account_ids,
            CAST(CASE WHEN LTRIM(RTRIM(CAST(op.remarks AS NVARCHAR(MAX)))) LIKE 'Outgoing Payments - Cancel%'
                      THEN 1 ELSE 0 END AS INT)        AS is_reversal
          FROM outgoing_payments op
          OUTER APPLY (
            SELECT STRING_AGG(CAST(jea_op.gl_account_id AS NVARCHAR(20)), ',') AS gl_account_ids
            FROM (
              SELECT DISTINCT jea2.gl_account_id
              FROM journal_entry je2
              INNER JOIN journal_entry_accounting jea2 ON jea2.journal_id = je2.id
              WHERE je2.origin = 'OP' AND je2.origin_no = op.id
                AND jea2.gl_account_id IS NOT NULL
                AND jea2.control_account_id = jea2.gl_account_id
            ) jea_op
          ) gl_ids
          OUTER APPLY (
            -- FIX: match on op.id (unique), not op.outgoing_no (not guaranteed
            -- unique across outgoing_payments) — see internalreconciliation.controller.js
            SELECT SUM(IRI.amount_to_reconcile) AS total_reconciled
            FROM internal_reconciliation_items IRI
            INNER JOIN internal_reconciliation IR ON IR.id = IRI.parent_id
            WHERE IRI.origin = 'OP'
              AND IRI.origin_no = CAST(op.id AS NVARCHAR(50))
              AND ISNULL(IR.status, '') != 'Cancelled'
          ) Recons
          WHERE op.vendor_id = @bp_id
        `);
      rows = rows.concat(opResult.recordset);

      // ============================================================
      // 8. BP Opening Balance
      // ============================================================
      const bpoResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .input('bp_type', sql.NVarChar, bpData.partner_type)
        .query(`
          SELECT
            'BP Opening Balance'                       AS doc_type,
            bpo.id                                     AS doc_id,
            CAST(bpo.document_no AS NVARCHAR(50))       AS doc_no,
            bpo.posting_date                           AS posting_date,
            NULL                                       AS due_date,
            bpo.document_date                          AS document_date,
            CAST(bpo.ref_no1 AS NVARCHAR(255))          AS reference,
            CAST(bpoi.original_opening_balance AS FLOAT)         AS total_amount,
            CAST(bpoi.opening_balance AS FLOAT)         AS balance_amount,
            CAST(
              CASE WHEN ABS(ISNULL(bpoi.opening_balance, 0)) <= 0.001 THEN 'Closed' ELSE 'Posted' END
            AS NVARCHAR(50))                            AS status,
            CAST(
              CASE 
                WHEN ABS(ISNULL(bpoi.opening_balance, 0)) <= 0.001 THEN 'Reconciled'
                WHEN ABS(ISNULL(bpoi.opening_balance, 0)) < ABS(ISNULL(bpoi.original_opening_balance, bpoi.opening_balance)) THEN 'Partially Reconciled'
                ELSE 'Unreconciled'
              END
            AS NVARCHAR(20))                            AS reconcile_status,
            CAST(bpo.remarks AS NVARCHAR(MAX))          AS remarks,
            CAST(CASE WHEN @bp_type = 'Customer' THEN -bpoi.original_opening_balance ELSE bpoi.original_opening_balance END AS FLOAT) AS debit,
            CAST(0 AS FLOAT)                           AS credit,
            CAST(bpo.id AS NVARCHAR(50))               AS document_key,
            'BPO'                                      AS doc_code,
            bpo.posting_date                          AS posting_date_for_sort
          FROM bp_opening bpo
          INNER JOIN bp_opening_items bpoi ON bpoi.bp_opening_id = bpo.id
          WHERE bpoi.bp_id = @bp_id
            AND bpo.is_active = 1
        `);
      rows = rows.concat(bpoResult.recordset);

      // ============================================================
      // 8a. Purchase Order (Vendor History tab only — Suppliers only)
      // ============================================================
      let poRows = [];
      if (bpData.partner_type === 'Supplier') {
        const poResult = await pool.request()
          .input('bp_id', sql.Int, bp_id)
          .query(`
            SELECT
              'Purchase Order'                          AS doc_type,
              po.id                                     AS doc_id,
              CAST(po.order_no AS NVARCHAR(50))          AS doc_no,
              po.posting_date                           AS posting_date,
              po.due_date                               AS due_date,
              po.order_date                             AS document_date,
              CAST(po.vendor_ref_no AS NVARCHAR(255))    AS reference,
              CAST(po.total AS FLOAT)                   AS total_amount,
              CAST(po.total AS FLOAT)                   AS balance_amount,
              CAST(po.status AS NVARCHAR(50))           AS status,
              CAST(po.remarks AS NVARCHAR(MAX))         AS remarks,
              CAST(0 AS FLOAT)                          AS debit,
              CAST(0 AS FLOAT)                          AS credit,
              CAST(po.id AS NVARCHAR(50))               AS document_key,
              'PO'                                      AS doc_code,
              po.posting_date                          AS posting_date_for_sort
            FROM purchase_orders po
            WHERE po.vendor_id = @bp_id
          `);
        poRows = poResult.recordset;
      }
      rows = rows.concat(poRows);

      // ============================================================
      // 8b. Sales Order (Sales Order History tab only — Customers only)
      // ============================================================
      let soRows = [];
      if (bpData.partner_type === 'Customer') {
        const soResult = await pool.request()
          .input('bp_id', sql.Int, bp_id)
          .query(`
            SELECT
              'Sales Order'                             AS doc_type,
              so.id                                     AS doc_id,
              CAST(so.order_no AS NVARCHAR(50))          AS doc_no,
              so.posting_date                           AS posting_date,
              so.due_date                               AS due_date,
              so.order_date                             AS document_date,
              CAST(so.customer_ref_no AS NVARCHAR(255))  AS reference,
              CAST(so.total AS FLOAT)                   AS total_amount,
              CAST(so.total AS FLOAT)                   AS balance_amount,
              CAST(so.status AS NVARCHAR(50))           AS status,
              CAST(so.remarks AS NVARCHAR(MAX))         AS remarks,
              CAST(0 AS FLOAT)                          AS debit,
              CAST(0 AS FLOAT)                          AS credit,
              CAST(so.id AS NVARCHAR(50))               AS document_key,
              'SO'                                      AS doc_code,
              so.posting_date                          AS posting_date_for_sort
            FROM sales_orders so
            WHERE so.customer_id = @bp_id
          `);
        soRows = soResult.recordset;
      }
      rows = rows.concat(soRows);
      // ============================================================
      // 8c. Sales Return (Customer) — table: sales_returnrequest
      // ============================================================
      const srResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Sales Return'                            AS doc_type,
            sr.id                                     AS doc_id,
            CAST(sr.return_no AS NVARCHAR(50))         AS doc_no,
            sr.posting_date                           AS posting_date,
            sr.due_date                               AS due_date,
            sr.return_date                            AS document_date,
            CAST(sr.customer_ref_no AS NVARCHAR(255))  AS reference,
            CAST(sr.total AS FLOAT)                   AS total_amount,
            CAST(sr.total AS FLOAT)                   AS balance_amount,
            CAST(sr.status AS NVARCHAR(50))           AS status,
            'Unreconciled'                            AS reconcile_status,
            CAST(sr.remarks AS NVARCHAR(MAX))         AS remarks,
            CAST(0 AS FLOAT)                          AS debit,
            CAST(sr.total AS FLOAT)                   AS credit,
            CAST(sr.id AS NVARCHAR(50))                AS document_key,
            'SR'                                      AS doc_code,
            sr.posting_date                          AS posting_date_for_sort
          FROM sales_returnrequest sr
          WHERE sr.customer_id = @bp_id
            AND sr.is_active = 1
        `);
      rows = rows.concat(srResult.recordset);

      // ============================================================
      // 8d. Purchase Credit Memo (Supplier) — table: purchase_creditmemo
      // ============================================================
      const pcmResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Purchase Credit Memo'                    AS doc_type,
            pcm.id                                    AS doc_id,
            CAST(pcm.credit_no AS NVARCHAR(50))        AS doc_no,
            pcm.posting_date                          AS posting_date,
            pcm.due_date                              AS due_date,
            pcm.credit_date                           AS document_date,
            CAST(pcm.vendor_ref_no AS NVARCHAR(255))   AS reference,
            CAST(pcm.total * ISNULL(pcm.exchange_rate, 1) AS FLOAT) AS total_amount,
            CAST(pcm.balance_amount AS FLOAT)         AS balance_amount,
            CAST(pcm.status AS NVARCHAR(50))          AS status,
            'Unreconciled'                            AS reconcile_status,
            CAST(pcm.remarks AS NVARCHAR(MAX))        AS remarks,
            CAST(ISNULL(jea_vp.debit, pcm.total * ISNULL(pcm.exchange_rate, 1)) AS FLOAT) AS debit,
            CAST(0 AS FLOAT)                          AS credit,
            CAST(pcm.id AS NVARCHAR(50))               AS document_key,
            'PCM'                                     AS doc_code,
            pcm.posting_date                          AS posting_date_for_sort
          FROM purchase_creditmemo pcm
          OUTER APPLY (
            SELECT TOP 1 jea2.debit
            FROM journal_entry je2
            INNER JOIN journal_entry_accounting jea2 ON jea2.journal_id = je2.id
            WHERE je2.origin = 'PCM' AND je2.origin_no = pcm.id
              AND CAST(jea2.remarks AS NVARCHAR(MAX)) = 'vendor-payable - Credit Memo'
              AND jea2.gl_account_id = @bp_id
            ORDER BY jea2.id DESC
          ) jea_vp
          WHERE pcm.vendor_id = @bp_id
            AND pcm.is_active = 1
        `);
      rows = rows.concat(pcmResult.recordset);

      // ============================================================
      // 8e. Purchase Return (Supplier) — table: purchase_return
      // ============================================================
      const prResult = await pool.request()
        .input('bp_id', sql.Int, bp_id)
        .query(`
          SELECT
            'Purchase Return'                         AS doc_type,
            pr.id                                     AS doc_id,
            CAST(pr.return_no AS NVARCHAR(50))         AS doc_no,
            pr.posting_date                           AS posting_date,
            pr.due_date                               AS due_date,
            pr.return_date                            AS document_date,
            CAST(pr.vendor_ref_no AS NVARCHAR(255))    AS reference,
            CAST(pr.total * ISNULL(pr.exchange_rate, 1) AS FLOAT) AS total_amount,
            CAST(pr.total * ISNULL(pr.exchange_rate, 1) AS FLOAT) AS balance_amount,
            CAST(pr.status AS NVARCHAR(50))           AS status,
            'Unreconciled'                            AS reconcile_status,
            CAST(pr.remarks AS NVARCHAR(MAX))         AS remarks,
            CAST(pr.total * ISNULL(pr.exchange_rate, 1) AS FLOAT) AS debit,
            CAST(0 AS FLOAT)                          AS credit,
            CAST(pr.id AS NVARCHAR(50))                AS document_key,
            'PR'                                      AS doc_code,
            pr.posting_date                          AS posting_date_for_sort
          FROM purchase_return pr
          WHERE pr.vendor_id = @bp_id
            AND pr.is_active = 1
        `);
      rows = rows.concat(prResult.recordset);

      // ============================================================
      // 9. Journal Entry (Direct JE postings only, not system-generated ones)
      // ============================================================
      // let jeRows = [];
      // if (gl_account_id) {
      //   const remarkPattern = bpType === 'customer' ? 'Customer' : 'Vendor';

      //   const jeResult = await pool.request()
      //     .input('gl_account_id', sql.Int, gl_account_id)
      //     .input('remarkPattern', sql.NVarChar, `%${remarkPattern}%`)
      //     .query(`
      //       SELECT
      //         'Journal Entry'                           AS doc_type,
      //         je.id                                     AS doc_id,
      //         CAST(je.journal_no AS NVARCHAR(50))        AS doc_no,
      //         je.posting_date                           AS posting_date,
      //         je.due_date                               AS due_date,
      //         CAST(je.ref1 AS NVARCHAR(255))             AS reference,
      //         CAST(jea.debit + jea.credit AS FLOAT)      AS total_amount,
      //         CAST(jea.balance_amount AS FLOAT)          AS balance_amount,
      //         CAST(jea.reconcile_status AS NVARCHAR(50)) AS status,
      //         CAST(jea.remarks AS NVARCHAR(MAX))         AS remarks,
      //         CAST(jea.debit AS FLOAT)                   AS debit,
      //         CAST(jea.credit AS FLOAT)                  AS credit,
      //         CAST(jea.id AS NVARCHAR(50))               AS document_key,
      //         'JE'                                      AS doc_code,
      //         je.posting_date                          AS posting_date_for_sort
      //       FROM journal_entry_accounting jea
      //       INNER JOIN journal_entry je ON je.id = jea.journal_id
      //       WHERE jea.gl_account_id = @gl_account_id
      //         AND (jea.remarks LIKE @remarkPattern OR je.remarks LIKE @remarkPattern)
      //     `);

      //   jeRows = jeResult.recordset.filter(row => {
      //     const remarks = (row.remarks || '').toLowerCase();
      //     const bpName = (bpData.name || '').toLowerCase();
      //     const bpCode = (bpData.code || '').toLowerCase();

      //     return remarks.includes(bpName) || 
      //            remarks.includes(bpCode) || 
      //            remarks.includes(remarkPattern.toLowerCase());
      //   });
      // }
      // rows = rows.concat(jeRows);

      // ============================================================
      // 9. Journal Entry (Direct JE postings only, not system-generated ones)
      // ============================================================
      let jeRows = [];
      if (gl_account_id) {
        const jeResult = await pool.request()
          .input('gl_account_id', sql.Int, gl_account_id)
          .input('bp_id', sql.Int, bp_id)
          .query(`
      SELECT
        'Journal Entry'                           AS doc_type,
        je.id                                     AS doc_id,
        CAST(je.journal_no AS NVARCHAR(50))        AS doc_no,
        je.posting_date                           AS posting_date,
        je.due_date                               AS due_date,
        je.document_date                          AS document_date,
        CAST(je.ref1 AS NVARCHAR(255))             AS reference,
        CAST(jea.debit + jea.credit AS FLOAT)      AS total_amount,
        CAST(jea.balance_amount AS FLOAT)          AS balance_amount,
        CAST(
          CASE WHEN ISNULL(jea.is_internal_reconsilation, 0) = 1 THEN 'Closed' ELSE 'Open' END
        AS NVARCHAR(50))                           AS status,
        CAST(
          CASE WHEN ISNULL(jea.is_internal_reconsilation, 0) = 1 THEN 'Reconciled' ELSE 'Unreconciled' END
        AS NVARCHAR(20))                           AS reconcile_status,
        CAST(jea.remarks AS NVARCHAR(MAX))         AS remarks,
        CAST(jea.debit AS FLOAT)                   AS debit,
        CAST(jea.credit AS FLOAT)                  AS credit,
        CAST(jea.id AS NVARCHAR(50))               AS document_key,
        'JE'                                       AS doc_code,
        je.posting_date                            AS posting_date_for_sort
      FROM journal_entry_accounting jea
      INNER JOIN journal_entry je ON je.id = jea.journal_id
      WHERE jea.gl_account_id = @bp_id
        AND jea.control_account_id = @gl_account_id
        AND je.origin = 'JE'
        AND ISNULL(je.is_active, 1) = 1
    `);

        jeRows = jeResult.recordset;
      }
      rows = rows.concat(jeRows);

      // ============================================================
      // 10. Internal Reconciliation
      // ============================================================
      // const irResult = await pool.request()
      //   .input('bp_id', sql.Int, bp_id)
      //   .query(`
      //     SELECT
      //       'Internal Reconciliation'                 AS doc_type,
      //       ir.id                                     AS doc_id,
      //       CAST(ir.reconcile_no AS NVARCHAR(50))      AS doc_no,
      //       ir.reconciliation_date                    AS posting_date,
      //       NULL                                       AS due_date,
      //       NULL                                       AS reference,
      //       CAST(ir.total_reconciled AS FLOAT)         AS total_amount,
      //       CAST(0 AS FLOAT)                           AS balance_amount,
      //       CAST(ir.status AS NVARCHAR(50))            AS status,
      //       CAST(ir.review_notes AS NVARCHAR(MAX))     AS remarks,
      //       CAST(0 AS FLOAT)                           AS debit,
      //       CAST(0 AS FLOAT)                           AS credit,
      //       CAST(ir.id AS NVARCHAR(50))                AS document_key,
      //       'IR'                                      AS doc_code,
      //       ir.reconciliation_date                    AS posting_date_for_sort
      //     FROM internal_reconciliation ir
      //     WHERE ir.bp_id = @bp_id
      //   `);
      // rows = rows.concat(irResult.recordset);

      // ============================================================
      // Resolve G/L Account name for Outgoing/Incoming Payment rows
      // (each payment-mode line item can carry its own G/L account)
      // ============================================================
      const glAccountNameCache = {};
      for (const row of rows) {
        if ((row.doc_type === 'Outgoing Payment' || row.doc_type === 'Incoming Payment') && row.gl_account_ids) {
          const ids = [...new Set(row.gl_account_ids.split(',').filter(Boolean))];
          const names = [];
          for (const idStr of ids) {
            const accId = parseInt(idStr, 10);
            if (!(accId in glAccountNameCache)) {
              const acc = await ChartAccount.getById(accId, req);
              glAccountNameCache[accId] = acc?.account_name || '';
            }
            if (glAccountNameCache[accId]) names.push(glAccountNameCache[accId]);
          }
          row.gl_account_name = names.join(', ');
        }
      }

      // ============================================================
      // Normalize display Status from Reconcile Status
      // Reconciled           -> Closed
      // Partially Reconciled -> Posted
      // Unreconciled         -> '' (blank)
      // Only touches rows that actually carry a reconcile_status
      // (financial docs); rows without one (e.g. Purchase Order,
      // Sales Order) are left untouched.
      // ============================================================
      // Incoming Payments that have a reversal row: keep the original amounts so the reversal nets it out
      const reversedIncomingNos = new Set(
        rows.filter(r => r.doc_type === 'Incoming Payment' && r.is_reversal === 1).map(r => r.doc_no)
      );
      const reversedOutgoingNos = new Set(
        rows.filter(r => r.doc_type === 'Outgoing Payment' && r.is_reversal === 1).map(r => r.doc_no)
      );

      rows = rows.map(row => {
        // Cancelled documents: keep status as "Cancelled" and exclude from balance
        if (row.status === 'Cancelled') {
          const hasReversal =
            (row.doc_type === 'Incoming Payment' && reversedIncomingNos.has(row.doc_no)) ||
            (row.doc_type === 'Outgoing Payment' && reversedOutgoingNos.has(row.doc_no));
          if (!hasReversal) {
            row.debit = 0;
            row.credit = 0;
          }
          return row;
        }
        if (row.reconcile_status === 'Reconciled') {
          row.status = 'Closed';
        } else if (row.reconcile_status === 'Partially Reconciled') {
          row.status = 'Posted';
        } else if (row.reconcile_status === 'Unreconciled') {
          row.status = '';
        }
        return row;
      });

      // ============================================================
      // Sort combined history and compute running balance
      // ============================================================
      rows.sort((a, b) => {
        const dateA = new Date(a.document_date);
        const dateB = new Date(b.document_date);
        if (dateA - dateB !== 0) return dateA - dateB;
        return a.doc_id - b.doc_id;
      });

      let runningBalance = 0;
      const historyList = rows.map(row => {
        runningBalance += (row.debit || 0) - (row.credit || 0);
        return {
          ...row,
          gl_account_name: row.gl_account_name || gl_account_name,
          running_balance: runningBalance,
          document_summary: {
            type: row.doc_type,
            code: row.doc_code,
            id: row.doc_id,
            number: row.doc_no,
            amount: row.total_amount,
            balance: row.balance_amount,
            status: row.status,
            date: row.posting_date,
            due_date: row.due_date
          }
        };
      });

      // ============================================================
      // Group by document type for breakup analysis
      // ============================================================
      const documentBreakup = rows.reduce((acc, row) => {
        const key = row.doc_type;
        if (!acc[key]) {
          acc[key] = {
            doc_type: key,
            doc_code: row.doc_code,
            count: 0,
            total_amount: 0,
            total_balance: 0,
            documents: []
          };
        }
        acc[key].count++;
        acc[key].total_amount += (row.total_amount || 0);
        acc[key].total_balance += (row.balance_amount || 0);
        acc[key].documents.push({
          id: row.doc_id,
          number: row.doc_no,
          amount: row.total_amount,
          balance: row.balance_amount,
          status: row.status,
          date: row.posting_date,
          due_date: row.due_date
        });
        return acc;
      }, {});

      const breakupArray = Object.values(documentBreakup).sort((a, b) => a.doc_type.localeCompare(b.doc_type));

      res.status(200).json({
        status: 'success',
        data: historyList,
        document_breakup: breakupArray,
        summary: {
          total_documents: rows.length,
          total_debit: rows.reduce((sum, row) => sum + (row.debit || 0), 0),
          total_credit: rows.reduce((sum, row) => sum + (row.credit || 0), 0),
          final_balance: runningBalance,
          document_types: breakupArray.map(b => b.doc_type)
        }
      });
    });
  } catch (error) {
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
};
module.exports = {
  getAll,
  getId,
  addNew,
  update,
  getDropdownData,
  getByPartnertype,
  getNextItem,
  deleteAddress,
  deleteContactperson,
  uploadexcel,
  getHistory,
  searchByPartnertypePaged,
  auditAllBalances
}