const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const AssetGroupsAccounting = require('../models/AssetGroupsAccounting');
const AssetGroups = require('../models/AssetGroups');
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
              `SELECT * from asset_groups`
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
              `SELECT * from asset_groups where id = '${branch_id}'`
            );
          const data = result.recordset[0];
          //console.log("currentUser : ", data);
          if (!data) throw new Error('Data not found');
           
          const accounts = await AssetGroupsAccounting.getByGroupId(branch_id, req);
          data.accounts = accounts;
           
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
      const data = req.body;
        try {
          //  pool = await getConnection(req);

          // // Create a new request object
          // const request = pool.request();

          // // Set input parameters for the stored procedure
           
          // request.input('name', sql.NVarChar, req.body.name);
          // request.input('user_id', sql.Int, userId);
          // request.input('type', sql.NVarChar, "insert");
          // // Execute the stored procedure
          // const result = await request.execute('dbo.InsertAssetGroups');
          data.created_by = userId;
          const id = await AssetGroups.create(data, req);
          console.log("id:---------",id);
          const result1 = await AssetGroupsAccounting.insertMultiple(id, data.accounts, userId, req);
          const result = await AssetGroups.getAll();
          // If successful, return success message
          return res.status(200).json({ status: 'success', message: 'Asset Group added successfully', data : result });
      } catch (error) {
          // Check if error message contains "Branch with the same name already exists"
          if (error.message.includes('Asset Group with the same name already exists')) {
              return res.status(400).json({  status: 'error', message: 'Asset Group with the same name already exists' });
          } else {
              // Handle other errors
              console.error('Error:', error);
              return res.status(500).json({  status: 'error', message: 'An unexpected error occurred' });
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
      const   data   = req.body;
      let { website } = req.body;
    //   console.log("data:",data);
    //   let  pool = await getConnection(req);
    //   let  result = await  pool.request()
    //   .input('id', sql.Int, id)
    //   .input('name', sql.NVarChar, data.name)
    //   .input('user_id', sql.Int,userId)
    //   .input('type', sql.NVarChar, "update")
    //  // .query("UPDATE shipping_type SET website = @code, name =@name where Id = @id");
    //  .execute('dbo.InsertAssetGroups');

    data.updated_by = userId;
          const result2 = await AssetGroups.update(id, data, req);
     
          const result1 = await AssetGroupsAccounting.insertMultiple(id, data.accounts, userId, req);
          const result = await AssetGroups.getAll();
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Asset Group updated successfully', data : result });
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
            
             
            const accounts = await AssetGroupsAccounting.getCAByGroupId(item_group_id,account_type_id, req);
            //accounts = accounts;
             
             
            res.status(200).json({ status: 'success',   data : accounts, });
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
    update, 
    getGroupAccountDetails
  }