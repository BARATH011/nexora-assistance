const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PurchaseReason = require('../models/PurchaseReason');
const CompanyDetails = require('../models/CompanyDetails');
const getPurchaseReasons = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const data = await PurchaseReason.getAll(req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}
const getPurchaseReason = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const data = await PurchaseReason.getById(branch_id, req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const addgetPurchaseReasons = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic


      try {
        var branch_id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;
        const existingData = await PurchaseReason.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.branch_name}'   already exists.`
          });
        }
        const id = await PurchaseReason.insertOrUpdate(data, userId, req);
        const result = await PurchaseReason.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Inco Terms added successfully', data: result });
      } catch (error) {
        // Check if error message contains "Branch with the same name already exists"
        if (error.message.includes('Inco Terms with the same name already exists')) {
          return res.status(201).json({ status: 'error', message: 'Inco Terms with the same name already exists' });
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

const updatePurchaseReasons = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      try {
        var id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;

        const existingData = await PurchaseReason.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Branch with name '${data.branch_name}'   already exists.`
          });
        }

        // Create the new shift
        const branch_id = await PurchaseReason.insertOrUpdate(data, userId, req);
        const branch = await PurchaseReason.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Inco Terms updated successfully', data: branch });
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
  getPurchaseReasons,
  getPurchaseReason,
  addgetPurchaseReasons,
  updatePurchaseReasons,
  getDropdownData
}