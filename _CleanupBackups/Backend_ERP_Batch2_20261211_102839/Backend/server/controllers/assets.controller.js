const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ItemWarehouse = require('../models/ItemWarehouse');
const Asset = require('../models/Asset');
const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');
const WareHouse = require('../models/WareHouse');
const Stocks = require('../models/Stocks');
const ItemGroups = require('../models/ItemGroups');
const AssetGroups = require('../models/AssetGroups');
const getAll = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      const userId = req.user.id;
      const items = await Asset.getAll(req);
      for (let i = 0; i < items.length; i++) {
        const element = items[i];

        if (element.item_group_id != "" && element.item_group_id != null) {

          // const result3 = await (await getConnection(req))
          //   .request()
          //   .query(
          //     `SELECT id,name from item_groups where id= '${element.item_group_id}'`
          //   );
          // const group_list = result3.recordset[0];
          const group_list = await AssetGroups.getById(element.item_group_id, req);
          element.itemgroups = group_list;
        }

      }
      res.status(200).json({ status: 'success', data: items, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}


const getByItemlistId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const items = await Asset.getByItemlistId(id, req);
      for (let i = 0; i < items.length; i++) {
        const element = items[i];
        element.prefered_vendor = await BusinessPartner.getById(element.p_prefered_vendor_id, req);
        const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(element.id, req);
        // element.warehouse = warehouse;
        let warehouse_id = defaultwarehouse?.warehouse_id;
        console.log("warehouse_id:", warehouse_id);
        console.log("element.id:", element.id);
        element.warehouse_id = warehouse_id;
        element.warehouse = await WareHouse.getById(warehouse_id);
        if (warehouse_id != "" && warehouse_id != undefined) {
          const stock_details = await Stocks.getStockById(element.id, warehouse_id, req);
          console.log("stock_details:", stock_details)
          element.stock_available = stock_details?.stock_available;
          element.item_cost = stock_details?.item_cost;
        }

      }

      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getItemCostById = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var item_id = req.body.item_id;
      var warehouse_id = req.body.warehouse_id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;

      const stock_details = await Stocks.getStockById(item_id, warehouse_id, req);
      console.log("stock_details:", stock_details)
      // if(stock_details)
      // {
      //   element.stock_available = stock_details?.stock_available;
      //   element.item_cost = stock_details?.item_cost;
      // }

      res.status(200).json({ status: 'success', data: stock_details, });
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
      var item_id = req.params.id;
      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      const data = await Asset.getById(item_id, req);
      if (!data) throw new Error('Data not found');


      // const result2 = await (await getConnection(req))
      // .request()
      // .query(
      //   `SELECT * from item_attachments as a where item_id='${item_id}'`
      // );
      // const attachments_list = result2.recordset;
      const attachments_list = await Files.getByParentId('items', item_id, req);
      data.attachments_list = attachments_list;

      let warehouse_list = await ItemWarehouse.getByItemId(item_id, req);
      for (let index = 0; index < warehouse_list.length; index++) {
        const element = warehouse_list[index];
        const warehouse = await WareHouse.getById(element.warehouse_id, req);
        element.warehouse = warehouse;
        const stock_details = await Stocks.getStockById(item_id, element.warehouse_id, req);
        console.log("stock_details:", stock_details)
        if (stock_details) {
          element.stock_available = stock_details?.stock_available;
          element.item_cost = stock_details?.item_cost;
        }
      }
      // warehouse_list = await Promise.all(warehouse_list.map(async item => {
      //    // console.log("item.warehouse_id:", item.warehouse_id);
      //     const result3 = await (await getConnection(req)).request().query(`SELECT id,warehouse_code,warehouse_name FROM warehouses WHERE id = '${item.warehouse_id}'`);
      //     item.warehouse = result3.recordset[0];
      //    console.log("item.warehouse:", item.warehouse);
      //     return item;
      // }));

      warehouse_list.push({ id: '', item_id: item_id, warehouse_id: '', is_locked: '', warehouse: { id: '', warehouse_code: '', warehouse_name: '' } });

      data.warehouse_list = warehouse_list;
      //  req.user = data;
      //  res.locals.user = data;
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
      let item_data = req.body;
      let { website } = req.body;

      try {

        // Execute the stored procedure
        const result = await Asset.create(item_data, userId, req);
        const result1 = await Asset.getAll();
        //   let item_id = result.recordset[0].id;
        //   let warehouse_list = req.body.warehouse_list;

        //  warehouse_list.forEach(async item => {
        //   console.log("item.warehouse::",item.warehouse);
        //     if(item.id == "")
        //     {
        //       if(item.warehouse.id != "")
        //       {
        //         let itemWarehouseData = {item_id:item_id,warehouse_id :item.warehouse.id, is_locked:(item.is_locked)};
        //         const result1 = await ItemWarehouse.insert(itemWarehouseData, userId);
        //       }
        //     }
        //     else{
        //       let itemWarehouseData = {id:item.id, item_id:item_id,warehouse_id :item.warehouse.id,  is_locked:(item.is_locked)};
        //       const result1 = await ItemWarehouse.update(itemWarehouseData, userId);
        //     }


        //   });
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Asset added successfully', data: result1 });
      } catch (error) {
        // Check if error message contains "Branch with the same name already exists"
        if (error.message.includes('Asset with the same name already exists')) {
          return res.status(400).json({ status: 'error', message: 'Asset with the same name already exists' });
        } else {
          // Handle other errors
          console.error('Error:', error);
          return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
        }
      } finally {
        // Close connection pool
        //  await pool.close();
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
        console.log("branchId:", req.params.id);
        const userId = req.user.id;
        let item_data = req.body;
        const result = await Asset.update(id, item_data, userId, req);
        let item_id = req.body.id;
        let warehouse_list = req.body.warehouse_list;
        //const warehouseIds1 = warehouse_list.map(warehouse => warehouse.id);
        //const warehouseIds = warehouseIds1.filter(id => id !== '');
        // console.log("warehouseIds:",warehouseIds);
        warehouse_list.forEach(async item => {
          console.log("item.warehouse::", item.warehouse);
          if (item.id == "") {
            if (item.warehouse.id != "") {
              let itemWarehouseData = { item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
              const result1 = await ItemWarehouse.insert(itemWarehouseData, userId, req);
            }
          }
          else {
            let itemWarehouseData = { id: item.id, item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
            const result1 = await ItemWarehouse.update(itemWarehouseData, userId, req);
          }


        });

        const result2 = await Asset.getAll(req);
        // If successful, return success message
        return res.status(200).json({ status: 'success', message: 'Item updated successfully', data: result2 });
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
          `SELECT id, code as name from payment_terms as a where is_active=1`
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
        const result14 = await (await getConnection(req)).request().query(`SELECT id, bank_name as name, bank_code, swift_code, post_office,account_no,branch FROM banks WHERE country_id = ${element.id}`);
        element.bank_list = result14.recordset;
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
          `SELECT id, code as name from businesspartners as a where is_active=1`
        );
      const vendor_list = result17.recordset;

      const result18 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from asset_groups as a where is_active=1`
        );
      const item_groups_list = result18.recordset;

      const result19 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from uom_groups as a where is_active=1`
        );
      const uom_groups_list = result19.recordset;

      const result20 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from manufacturers as a where is_active=1`
        );
      const manufacturers_list = result20.recordset;

      const result21 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from manage_item_by as a where is_active=1`
        );
      const manage_itemby_list = result21.recordset;

      const result22 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from customs_groups as a where is_active=1`
        );
      const customs_groups_list = result22.recordset;

      const result23 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from tax_groups as a where is_active=1`
        );
      const tax_groups_list = result23.recordset;
      const result24 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from order_intervals as a where is_active=1`
        );
      const order_intervals_list = result24.recordset;
      const result25 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from planning_method as a where is_active=1`
        );
      const planning_method_list = result25.recordset;

      const result26 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from procurement_method as a where is_active=1`
        );
      const procurement_method_list = result26.recordset;

      const result27 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from issue_method as a where is_active=1`
        );
      const issue_method_list = result27.recordset;

      const result28 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from gl_accounts_by as a where is_active=1`
        );
      const gl_accounts_list = result28.recordset;

      const result29 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from valuation_method as a where is_active=1`
        );
      const valuation_method_list = result29.recordset;

      const result30 = await Promise.all([
        (await getConnection(req)).request().query(`SELECT id, name, account_code, account_name FROM accounting`),
        // Add other dropdown data queries here
      ]);
      const accounting_list = result30[0].recordset;

      var data = {
        accounting_list: accounting_list,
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
        vendor_list: vendor_list,
        item_groups_list: item_groups_list,
        uom_groups_list: uom_groups_list,
        manufacturers_list: manufacturers_list,
        manage_itemby_list: manage_itemby_list,
        customs_groups_list: customs_groups_list,
        tax_groups_list: tax_groups_list,
        order_intervals_list: order_intervals_list,
        planning_method_list: planning_method_list,
        procurement_method_list: procurement_method_list,
        issue_method_list: issue_method_list,
        gl_accounts_list: gl_accounts_list,
        valuation_method_list: valuation_method_list,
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



module.exports = {
  getAll,
  getId,
  addNew,
  update,
  getDropdownData,
  getByItemlistId,
  getItemCostById
}