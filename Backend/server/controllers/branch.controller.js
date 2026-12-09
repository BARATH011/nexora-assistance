const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Branch = require('../models/Branch');
const CompanyDetails = require('../models/CompanyDetails');
const getBranches = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const data = await Branch.getAll(req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({ status: 'error', message: error.message || "Failed to fetch branches" });
    }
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
      const data = await Branch.getById(branch_id, req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({ status: 'error', message: error.message || "Failed to fetch branches" });
    }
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
        const existingData = await Branch.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.branch_name}'   already exists.`
          });
        }
        const id = await Branch.insertOrUpdate(data, userId, req);
        const result = await Branch.getAll(req);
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
    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({ status: 'error', message: error.message || "Failed to fetch branches" });
    }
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

        const existingData = await Branch.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.branch_name}'   already exists.`
          });
        }

        // Create the new shift
        const branch_id = await Branch.insertOrUpdate(data, userId, req);
        const branch = await Branch.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Branch updated successfully', data: branch });
      }
      catch (error) {
        console.log(error);
      }
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      return res.status(500).json({ status: 'error', message: error.message || "Failed to fetch branches" });
    }
  }
}

const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const company_list = await CompanyDetails.getAllDropDown(req);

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