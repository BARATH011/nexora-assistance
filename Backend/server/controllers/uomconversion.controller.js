const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const UomConversion = require('../models/UomConversion');
const CompanyDetails = require('../models/CompanyDetails');
const getAll = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const data = await UomConversion.getAll(req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}
const getById = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const data = await UomConversion.getById(branch_id, req);
      res.status(200).json({ status: 'success', data: data, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const create = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic


      try {
        var branch_id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;
        const existingData = await UomConversion.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `UomConversion with name '${data.base_uom_name}'   already exists.`
          });
        }
        const id = await UomConversion.insertOrUpdate(data, userId, req);
        const result = await UomConversion.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'UomConversion added successfully', data: result });
      } catch (error) {
        // Check if error message contains "UomConversion with the same name already exists"
        if (error.message.includes('UomConversion with the same name already exists')) {
          return res.status(201).json({ status: 'error', message: 'UomConversion with the same name already exists' });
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

const update = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      try {
        var id = req.params.id;
        //console.log("branchId:",req.params.id);
        const userId = req.user.id;
        let data = req.body;

        const existingData = await UomConversion.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `UomConversion with name '${data.base_uom_name}'   already exists.`
          });
        }

        // Create the new shift
        const branch_id = await UomConversion.insertOrUpdate(data, userId, req);
        const branch = await UomConversion.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'UomConversion updated successfully', data: branch });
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
 
const getByBaseUom = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const conversions = await UomConversion.getAll(req);
      //const grouped = groupByBaseUomId(conversions);
      const grouped = groupConversionsNested(conversions);
      if (res.headersSent) return;
      res.status(200).json({ status: 'success', data: grouped, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

function groupConversionsNested(data) {
  return data.reduce((acc, conversion) => {
    const baseId = conversion.base_uom_id;
    const additionalId = conversion.additional_uom_id;
    
    // Initialize base_uom_id object if it doesn't exist
    if (!acc[baseId]) {
      acc[baseId] = {};
    }
    
    // Store the conversion under both IDs
    acc[baseId][additionalId] = conversion;
    
    return acc;
  }, {});
}

function groupByBaseUomId(data) {
  return data.reduce((acc, conversion) => {
    const baseId = conversion.base_uom_id;
    if (!acc[baseId]) {
      acc[baseId] = [];
    }
    acc[baseId].push(conversion);
    return acc;
  }, {});
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  getByBaseUom,
}