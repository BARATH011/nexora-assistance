const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const UomGroup = require('../models/UomGroup');
const User = require('../models/User');
const getAll = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      const userId = req.user.id;
      // const result = await (await getConnection())
      //       .request()
      //       .query(
      //         `SELECT * from uom_groups`
      //       );
      //     const data = result.recordset;
      const data = await UomGroup.getAll(req);
      //console.log("currentUser : ", data);
      if (!data) throw new Error('Data not found');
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
      var uom_group_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      // const result = await (await getConnection())
      //       .request()

      //       .query(
      //         `SELECT * from uom_groups where id = '${branch_id}'`
      //       );
      //     const data = result.recordset[0];
      const data = await UomGroup.getById(uom_group_id, req);
      console.log("currentUser : ", data);
      if (!data) throw new Error('Data not found');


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
        // pool = await getConnection();

        // // Create a new request object
        // const request = pool.request();

        // // Set input parameters for the stored procedure

        // request.input('name', sql.NVarChar, req.body.name);
        // request.input('user_id', sql.Int, userId);
        // request.input('type', sql.NVarChar, "insert");
        // // Execute the stored procedure
        // const result = await request.execute('dbo.InsertUomGroups');

        const existingData = await UomGroup.checkDuplicate(data, req);
          if (existingData) {
            return res.status(201).json({
              status: 'error',
              message: `Item group with name '${data.name}' already exists.`
            });
          }

          data.created_by = userId;
          const id = await UomGroup.create(data, req);
          console.log("id:---------",id);
        
          const result = await UomGroup.getAll(req);

        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'UoM Group added successfully', data: result });
      } catch (error) {
        // Check if error message contains "Branch with the same name already exists"
        if (error.message.includes('UoM Group with the same name already exists')) {
          return res.status(400).json({ status: 'error', message: 'UoM Group with the same name already exists' });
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
     
        const userId = req.user.id;
        const data = req.body;
        console.log("data:", data);
        const oldData = await UomGroup.getById(id, req);
        const existingData = await UomGroup.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Item group with name '${data.name}' already exists.`
          });
        }

        data.created_by = userId;
        const uom_group = await UomGroup.update(id, data, req);
        const changes = [];

        if ((oldData?.name || '') !== (data?.name || '')) {
            changes.push(
                `Name changed from ${oldData?.name || 'empty'} to ${data?.name || 'empty'}`
            );
        }

        if ((oldData?.unit_of_measurement || '') !== (data?.unit_of_measurement || '')) {
            changes.push(
                `Unit of Measurement changed from ${oldData?.unit_of_measurement || 'empty'} to ${data?.unit_of_measurement || 'empty'}`
            );
        }

        if (Boolean(oldData?.is_active) !== Boolean(data?.is_active)) {
            changes.push(
                `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${data?.is_active ? 'Active' : 'Inactive'}`
            );
        }
        
        if (changes.length > 0) {
            const pool = await getConnection(req);
            const request = pool.request();

             const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

            const updatedByUser = await User.getById(userId, req);

            request.input('document_type', sql.NVarChar(100), 'UOM Group');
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

        const result = await UomGroup.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Uom Group updated successfully', data: result });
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