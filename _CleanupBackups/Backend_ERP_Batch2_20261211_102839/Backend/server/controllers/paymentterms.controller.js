const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const User = require('../models/User');
const getAll = async (req, res) => {  
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const result = await (await getConnection(req))
            .request()
            .query(
              `SELECT * from payment_terms`
            );
          const data = result.recordset;
          //console.log("currentUser : ", data);
          if (!data) throw new Error('Data not found');
      
           
          req.user = data;
          res.locals.user = data;
          res.status(200).json({ status: 'success',   data : data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
   
}
const getId = async (req, res) => {  
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
     // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const result = await (await getConnection(req))
            .request()
            
            .query(
              `SELECT * from payment_terms where id = '${branch_id}'`
            );
          const data = result.recordset[0];
          console.log("currentUser : ", data);
          if (!data) throw new Error('Data not found');
      
           
          req.user = data;
          res.locals.user = data;
          res.status(200).json({ status: 'success',   data : data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
   
}

const addNew = async (req, res) => {  
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      console.log("branchId:",req.params.id);
      const userId = req.user.id;
      let { name } = req.body;
      let { website } = req.body;
      
        try {
          const data = req.body;
          const existingData = await PaymentTerm.checkDuplicate(data, req);
          if (existingData) {
              return res.status(201).json({
                  status: 'error',
                  message: `Payment trem with name '${data.name}' and code '${data.code}'   already exists.`
              });
          }
           pool = await getConnection(req);

          // Create a new request object
          const request = pool.request();

          // Set input parameters for the stored procedure
           
          request.input('code', sql.NVarChar(50), req.body.code);
          request.input('name', sql.NVarChar(sql.MAX), req.body.name);
          request.input('due_date_based_on', sql.NVarChar(sql.MAX), req.body.due_date_based_on);
          request.input('start_from', sql.NVarChar(sql.MAX), req.body.start_from);
          request.input('tolerance_days', sql.Int, req.body.tolerance_days);
          request.input('installments_no', sql.Int, req.body.installments_no);
          request.input('open_incoming_payment', sql.NVarChar(50), req.body.open_incoming_payment);
          request.input('cash_discount_id', sql.Int, req.body.cash_discount_id);
          request.input('total_discount_percentage', sql.Float, req.body.total_discount_percentage);
          request.input('interest_percentage', sql.Float, req.body.interest_percentage);
          request.input('price_list_id', sql.Int, req.body.price_list_id);
          request.input('max_credit', sql.Float, req.body.max_credit);
          request.input('commitment_limit', sql.Float, req.body.commitment_limit);
             request.input('payment_term_type', sql.NVarChar(50), req.body.payment_term_type);
                request.input('no_of_days', sql.Int, req.body.no_of_days);
          request.input('operation', sql.NVarChar(10), "insert"); // Assuming operation is always "insert"
          request.input('user_id', sql.Int, userId);
          // Execute the stored procedure
          const result = await request.execute('dbo.InsertPaymentTerms');
          const paymentTerm = await PaymentTerm.getAll(req);
          // If successful, return success message
          return res.status(200).json({ status: 'success', message: 'Payment terms added successfully', data : paymentTerm });
      } catch (error) {
          // Check if error message contains "Branch with the same name already exists"
          if (error.message.includes('Payment terms with the same name already exists')) {
              return res.status(400).json({  status: 'error', message: 'Payment terms with the same name already exists' });
          } else {
              // Handle other errors
              console.error('Error:', error);
              return res.status(500).json({  status: 'error', message: 'An unexpected error occurred' });
          }
      }
      //  finally {
      //     // Close connection pool
      //     await pool.close();
      // }
    });
  } catch (error) {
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
      console.log("branchId:",req.params.id);
      const userId = req.user.id;
      let { name } = req.body;
      let { website } = req.body;

      const data = req.body;
      const oldData = await PaymentTerm.getById(id, req);
      const existingData = await PaymentTerm.checkDuplicate(data, req);
      if (existingData) {
          return res.status(201).json({
              status: 'error',
              message: `Payment trem with name '${data.name}' and code '${data.code}'   already exists.`
          });
      }

      let  pool = await getConnection(req);
      let  request = await  pool.request();
      request.input('id', sql.Int, id)
      request.input('code', sql.NVarChar(50), req.body.code);
      request.input('name', sql.NVarChar(sql.MAX), req.body.name);
      request.input('due_date_based_on', sql.NVarChar(sql.MAX), req.body.due_date_based_on);
      request.input('start_from', sql.NVarChar(sql.MAX), req.body.start_from);
      request.input('tolerance_days', sql.Int, req.body.tolerance_days);
      request.input('installments_no', sql.Int, req.body.installments_no);
      request.input('open_incoming_payment', sql.NVarChar(50), req.body.open_incoming_payment);
      request.input('cash_discount_id', sql.Int, req.body.cash_discount_id);
      request.input('total_discount_percentage', sql.Float, req.body.total_discount_percentage);
      request.input('interest_percentage', sql.Float, req.body.interest_percentage);
      request.input('price_list_id', sql.Int, req.body.price_list_id);
      request.input('max_credit', sql.Float, req.body.max_credit);
      request.input('commitment_limit', sql.Float, req.body.commitment_limit);
         request.input('payment_term_type', sql.NVarChar(50), req.body.payment_term_type);
                request.input('no_of_days', sql.Int, req.body.no_of_days);
      request.input('operation', sql.NVarChar(10), "update"); 
      request.input('user_id', sql.Int, userId);
     
     const result = await request.execute('dbo.InsertPaymentTerms');
     const changes = [];

    const compareFields = [
        ['code', 'Code'],
        ['name', 'Name'],
        ['due_date_based_on', 'Due Date Based On'],
        ['start_from', 'Start From'],
        ['tolerance_days', 'Tolerance Days'],
        ['installments_no', 'Installments No'],
        ['open_incoming_payment', 'Open Incoming Payment'],
        ['cash_discount_id', 'Cash Discount'],
        ['total_discount_percentage', 'Total Discount Percentage'],
        ['interest_percentage', 'Interest Percentage'],
        ['price_list_id', 'Price List'],
        ['max_credit', 'Max Credit'],
        ['commitment_limit', 'Commitment Limit'],
        ['payment_term_type', 'Payment Term Type'],
        ['no_of_days', 'No Of Days']
    ];

    for (const [field, label] of compareFields) {
        const oldValue = oldData?.[field] ?? '';
        const newValue = data?.[field] ?? '';

        if (String(oldValue) !== String(newValue)) {
            changes.push(
                `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
            );
        }
    }
    if (changes.length > 0) {
         const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

        const updatedByUser = await User.getById(userId, req);

        const logRequest = pool.request();

        logRequest.input('document_type', sql.NVarChar(100), 'Payment Terms');
        logRequest.input('document_no', sql.NVarChar(100), String(id));
        logRequest.input('updated_date', sql.Date, updatedAt);
        logRequest.input('updated_time', sql.Time, updatedAt);
        logRequest.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
        logRequest.input('user_id', sql.Int, userId);
        logRequest.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

        await logRequest.query(`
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

     const paymentTerm = await PaymentTerm.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Payment terms updated successfully', data : paymentTerm });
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

  

  
module.exports = {
  getAll,
    getId,
    addNew,
    update
  }