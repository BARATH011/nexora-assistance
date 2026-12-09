const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const ItemGroups = require('../models/ItemGroups');
const User = require('../models/User');
const getAll = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      const data = await ItemGroups.getAll(req);
      res.status(200).json({ status: 'success', data: data, });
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
      const data = await ItemGroups.getById(branch_id, req);

      const accounts = await ItemGroupsAccounting.getByGroupId(branch_id, req);
      data.accounts = accounts;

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

const addNew = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var branch_id = req.params.id;
      console.log("branchId:", req.params.id);
      const userId = req.user.id;
      let { name } = req.body;
      let { website } = req.body;
      const data = req.body;
      try {
        
        const existingData = await ItemGroups.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Item group with name '${data.name}' already exists.`
          });
        }


        data.created_by = userId;
        const id = await ItemGroups.create(data, req);
        console.log("id:---------", id);
        const result1 = await ItemGroupsAccounting.insertMultiple(id, data.accounts, userId, req);
        const result = await ItemGroups.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Item Group added successfully', data: result });
      } catch (error) {
        // Check if error message contains "Branch with the same name already exists"
        if (error.message.includes('Item Group with the same name already exists')) {
          return res.status(400).json({ status: 'error', message: 'Item Group with the same name already exists' });
        } else {
          // Handle other errors
          console.error('Error:', error);
          return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
        }
      }
      // finally {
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
        //  console.log("req.body:",req.body);
        const userId = req.user.id;
        const data = req.body;
        const oldData = await ItemGroups.getById(id, req);
        let { website } = req.body;
       
        const existingData = await ItemGroups.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Item group with name '${data.name}' already exists.`
          });
        }

          data.updated_by = userId;

          const changes = [];

          const compareFields = [
            { field: 'name', label: 'Name' },
            { field: 'is_active', label: 'Status' },
            { field: 'uom_group_id', label: 'UOM Group' },
            { field: 'planning_method_id', label: 'Planning Method' },
            { field: 'procurement_method_id', label: 'Procurement Method' },
            { field: 'order_interval_id', label: 'Order Interval' },
            { field: 'order_multiple', label: 'Order Multiple' },
            { field: 'minimum_order_qty', label: 'Minimum Order Qty' },
            { field: 'lead_time', label: 'Lead Time' },
            { field: 'tolerance_days', label: 'Tolerance Days' },
            { field: 'valuation_method_id', label: 'Valuation Method' },
            { field: 'profit_percent', label: 'Profit Percent' }
          ];

          compareFields.forEach(({ field, label }) => {
            const oldValue = oldData?.[field] ?? '';
            const newValue = data?.[field] ?? '';

            if (String(oldValue) !== String(newValue)) {
              changes.push(
                `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
              );
            }
          });

          const result2 = await ItemGroups.update(id, data, req);

          if (changes.length > 0) {
            const pool = await getConnection(req);
             const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

            const updatedByUser = await User.getById(userId, req);

            await pool.request()
              .input('document_type', sql.NVarChar(100), 'Item Group')
              .input('document_no', sql.NVarChar(100), String(id))
              .input('updated_date', sql.Date, updatedAt)
              .input('updated_time', sql.Time, updatedAt)
              .input('updated_by', sql.NVarChar(150), updatedByUser?.name || '')
              .input('user_id', sql.Int, userId)
              .input('change_message', sql.NVarChar(sql.MAX), changes.join('; '))
              .query(`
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
        

        const result1 = await ItemGroupsAccounting.insertMultiple(id, data.accounts, userId, req);
        const result = await ItemGroups.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Item Group updated successfully', data: result });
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

const getGroupAccountDetails = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var item_group_id = req.body.item_group_id;
      var account_type = req.body.account_type;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const result = await (await getConnection(req))
        .request()

        .query(
          `SELECT * from accounting where name = '${account_type}'`
        );
      const account_type_id = result.recordset[0].id;


      const accounts = await ItemGroupsAccounting.getCAByGroupId(item_group_id, account_type_id, req);
      //accounts = accounts;


      res.status(200).json({ status: 'success', data: accounts, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const getItemGroupAccouting = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { year } = req.query;
      const currentYear = year || new Date().getFullYear();
      
      const pool = await getConnection(req);
      const request = pool.request();
      
      request.input('year', sql.Int, currentYear);
      
      const query = `
        SELECT 
            at.id,
            at.account_type,
            gad.account_no,
            gad.account_name,
            gad.gl_account_id
        FROM account_type AS at
        LEFT JOIN gl_account_determination AS gad 
            ON at.type_id = gad.type_id 
            AND at.id = gad.account_type_id
            AND gad.year = @year
      
        ORDER BY at.account_type
      `;
      
      const result = await request.query(query);
      
      res.status(200).json({ 
        status: 'success', 
        data: result.recordset
      });
    });
  } catch (error) {
    console.error('Error fetching inventory accounts:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Failed to fetch inventory accounts'
    });
  }
}


const removeAccountMapping = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      const { 
        item_group_id, 
        account_type_id, 
        ca_account_id, 
        gl_account_id, 
        account_no, 
        account_name 
      } = req.body;

      console.log('Removing account mapping request:', req.body);

      // Validate required fields
      if (!item_group_id || !account_type_id) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Item group ID and account type ID are required' 
        });
      }

      try {
        // Call the model method to remove the mapping
        const result = await ItemGroupsAccounting.removeByGroupAndAccountType(
          item_group_id, 
          account_type_id, 
          req
        );

        if (result) {
          return res.status(200).json({ 
            status: 'success', 
            message: 'Account mapping removed successfully',
            data: result
          });
        } else {
          return res.status(404).json({ 
            status: 'error', 
            message: 'Account mapping not found' 
          });
        }
      } catch (error) {
        console.error('Error removing account mapping:', error);
        return res.status(500).json({ 
          status: 'error', 
          message: 'Failed to remove account mapping' 
        });
      }
    });
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ 
      status: 'error', 
      message: "Unauthorized" 
    });
  }
};

module.exports = {
  getAll,
  getId,
  addNew,
  update,
  getGroupAccountDetails,
removeAccountMapping,
  getItemGroupAccouting
}