const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');

const CompanyDetails = require('../models/CompanyDetails');
const BranchDetails = require('../models/BranchDetails');
const User = require('../models/User');
const getBranches = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const data = await BranchDetails.getAll(req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}
const getBranch = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const data = await BranchDetails.getById(branch_id, req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const addBranch = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic


      try {
        var branch_id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;
        const existingData = await BranchDetails.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.name}'   already exists.`
          });
        }
        const id = await BranchDetails.insertOrUpdate(data, userId, req);
        const result = await BranchDetails.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Branch added successfully', data: result });
      } catch (error) {
        // Check if error message contains "Branch with the same name already exists"
        if (error.message.includes('Branch with the same name already exists')) {
          return res.status(201).json({ status: 'error', message: 'Branch with the same name already exists' });
        } else {
          // Handle other errors
          console.error('Error:', error);
          return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
        }
      }
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const updateBranch = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      try {
        var id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;
        const oldData = await BranchDetails.getById(id, req);

        const existingData = await BranchDetails.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.name}'   already exists.`
          });
        }

        // Create the new shift
        const branch_id = await BranchDetails.insertOrUpdate(data, userId, req);
        const changes = [];

        if ((oldData?.name || '') !== (data?.name || '')) {
            changes.push(
                `Name changed from ${oldData?.name || 'empty'} to ${data?.name || 'empty'}`
            );
        }

        if ((oldData?.code || '') !== (data?.code || '')) {
            changes.push(
                `Code changed from ${oldData?.code || 'empty'} to ${data?.code || 'empty'}`
            );
        }

        if (Boolean(oldData?.is_active) !== Boolean(data?.is_active)) {
            changes.push(
                `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${data?.is_active ? 'Active' : 'Inactive'}`
            );
        }
        const branch = await BranchDetails.getAll(req); 
        if (changes.length > 0) {
        const pool = await getConnection(req);
        const request = pool.request();

         const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

        const updatedByUser = await User.getById(userId, req);

        request.input('document_type', sql.NVarChar(100), 'Branch Details');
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
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Branch updated successfully', data: branch });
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
      const company_list = await BranchDetails.getAllDropDown(req);

      var data = {

        company_list,

      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}


module.exports = {
  getBranches,
  getBranch,
  addBranch,
  updateBranch,
  getDropdownData
}