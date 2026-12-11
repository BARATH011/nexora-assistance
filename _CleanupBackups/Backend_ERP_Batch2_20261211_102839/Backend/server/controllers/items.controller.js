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
const Items = require('../models/Items');

const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');
const WareHouse = require('../models/WareHouse');
const Stocks = require('../models/Stocks');
const ItemGroups = require('../models/ItemGroups');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const DocumentNumbering = require('../models/DocumentNumbering');
const Vehicles = require('../models/Vehicles');
const UomGroup = require('../models/UomGroup');
const ItemLevelAccounting = require('../models/ItemLevelAccounting');
const CostCenter = require('../models/CostCenter');
const Department = require('../models/Department');
const Location = require('../models/Location');
const multer = require('multer');
const SerialnoSetup = require('../models/SerialnoSetup');
const BatchesSetup = require('../models/BatchesSetup');
const XLSX = require('xlsx');
const path = require('path');
const SubGroup1 = require('../models/SubGroup1');
const SubGroup2 = require('../models/SubGroup2');
const SubGroup3 = require('../models/SubGroup3');
const User = require('../models/User');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');





// newely created for the optimization
// const getAll = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const pageNumber = parseInt(req.query.pageNumber) || 1;
//       const pageSize = parseInt(req.query.pageSize) || 50;
//       const search = req.query.search || "";

//       const pool = await getConnection(req);

//       const result = await pool
//         .request()
//         .input("PageNumber", sql.Int, pageNumber)
//         .input("PageSize", sql.Int, pageSize)
//         .input("Search", sql.VarChar, search)
//         .execute("dbo.GetItemsMaster");

//       const totalRecords = result.recordsets[0][0]?.TotalRecords || 0;

//       const items = result.recordsets[1].map((item) => ({
//         ...item,

//         itemgroups: item.group_name
//           ? {
//               id: item.item_group_id,
//               name: item.group_name,
//             }
//           : null,

//         uomgroup: item.uom_name
//           ? {
//               id: item.uom_group_id,
//               name: item.uom_name,
//             }
//           : null,
//       }));

//       res.status(200).json({
//         status: "success",
//         totalRecords,
//         pageNumber,
//         pageSize,
//         data: items,
//       });
//     });
//   } catch (error) {
//     console.error("GetItemsMaster Error:", error);

//     res.status(500).json({
//       status: "error",
//       message: error.message,
//     });
//   }
// };

// newely created for the optimization
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pageNumber = parseInt(req.query.pageNumber) || 1;
      const pageSize = parseInt(req.query.pageSize) || 50;
      const search = req.query.search || "";

      const pool = await getConnection(req);

      const result = await pool
        .request()
        .input("PageNumber", sql.Int, pageNumber)
        .input("PageSize", sql.Int, pageSize)
        .input("Search", sql.VarChar, search)
        .input("IncludeInactive", sql.Bit, 1)
        .execute("dbo.GetItemsMaster");

      // Check if recordsets exist and have data
      let items = [];
      let totalRecords = 0;

      if (result.recordsets && result.recordsets.length > 0) {
        const firstRecordset = result.recordsets[0];
        
        if (firstRecordset && firstRecordset.length > 0) {
          totalRecords = firstRecordset[0]?.TotalRecords || 0;
          items = firstRecordset;
        }
      }

      // Map items to the desired format
      const formattedItems = items.map((item) => ({
        ...item,
        
        itemgroups: item.group_name
          ? {
              id: item.item_group_id,
              name: item.group_name,
            }
          : null,
        uomgroup: item.uom_name
          ? {
              id: item.uom_group_id,
              name: item.uom_name,
            }
          : null,
      }));

      res.status(200).json({
        status: "success",
        totalRecords,
        pageNumber,
        pageSize,
        data: formattedItems,
      });
    });
  } catch (error) {
    console.error("GetItemsMaster Error:", error);

    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// const getByItemlistId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;

//       const pool = await getConnection(req);

//       const result = await pool
//         .request()
//         .input("ItemListedId", sql.VarChar, id)
//         .execute("dbo.GetItemDetails_old2");

//       res.status(200).json({
//         status: "success",
//         data: result.recordset,
//       });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getByItemlistId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      const pool = await getConnection(req);
      const request = pool.request();
      request.input('ItemListedId', sql.Int, id);
      console.log("ItemListedId:", id);

      const result = await request.execute('dbo.GetItemDetails_old2'); // Make sure to use the updated procedure name

      // Result Set 1 → main item details
      const items = result.recordsets[0];

      // Result Set 2 → warehouse-wise stock (only warehouses with stock > 0)
      const warehouseStock = result.recordsets[1];

      console.log("items:", items);
      console.log("warehouseStock:", warehouseStock);

      // Build a lookup map: item_id → [warehouse stock rows]
      const stockMap = {};
      warehouseStock.forEach(row => {
        if (!stockMap[row.item_id]) stockMap[row.item_id] = [];
        stockMap[row.item_id].push({
          warehouse_id:    row.warehouse_id,
          warehouse_name:  row.warehouse_name,
          is_default:      row.is_default,
          stock_available: row.stock_available,
          item_cost:       row.item_cost,
        });
      });

      // Attach warehouse_stocks array to each item
      const enrichedItems = items.map(item => ({
        ...item,
        warehouse_stocks: stockMap[item.id] || [],
      }));

      res.status(200).json({ status: 'success', data: enrichedItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/*
// const getByItemlistId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const items = await Items.getByItemlistId(id);
//       for (let i = 0; i < items.length; i++) {
//         const element = items[i];
//         element.prefered_vendor = await BusinessPartner.getById(element.p_prefered_vendor_id);
//         const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(element.id);
//         // element.warehouse = warehouse;
//         let warehouse_id = defaultwarehouse?.warehouse_id;
//         //console.log("warehouse_id:", warehouse_id);
//         //console.log("element.id:", element.id);
//         element.warehouse_id = warehouse_id;
//         element.warehouse = await WareHouse.getById(warehouse_id);
//         if (warehouse_id != "" && warehouse_id != undefined) {
//           const stock_details = await Stocks.getStockById(element.id, warehouse_id);
//          // console.log("stock_details:", stock_details)
//           element.stock_available = stock_details?.stock_available;
//           element.item_cost = stock_details?.item_cost;
//         }

//         const group_list = await ItemGroups.getById(element.item_group_id);
//         element.itemgroups = group_list;
//         const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4);
//        // console.log("itemgroupAccount:", itemgroupAccount)
//         element.accounts = itemgroupAccount;
//         element.inventory_account_id = itemgroupAccount?.ca_account_id || '';
//       }

//       res.status(200).json({ status: 'success', data: items });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };



// const getByItemlistId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;

      // const pool = await getConnection(req);

      // // Create a new request object
      // const request = pool.request();
      // request.input('ItemListedId', sql.Int, id);
      // console.log("ItemListedId:", id)
      // const result = await request.execute('dbo.GetItemDetails');
      // const items = result.recordset;
      // console.log("items:", items)
      // const groupIds = [...new Set(items.map(item => item.item_group_id).filter(Boolean))];
      // console.log("groupIds:", groupIds)
      // // Fetch all related data in parallel
      // const [itemGroupAccounts] = await Promise.all([

      //   ItemGroupsAccounting.getCAByGroupIds(groupIds, 4, req), // Get all accounts at once
      // ]);
      // console.log("itemGroupAccounts:", itemGroupAccounts)
      // // Convert fetched data into lookup objects for quick access

      // const accountMap = Object.fromEntries(itemGroupAccounts.map(a => [a.item_group_id, a]));
      // console.log("accountMap:", accountMap)
      // // Assign fetched data to items
      // const enrichedItems = items.map(item => {


      //   return {
      //     ...item,

      //     accounts: accountMap[item.item_group_id] || null,

      //   };
      // });
      const pool = await getConnection(req);
      const request = pool.request();
      request.input('ItemListedId', sql.Int, id);
      console.log("ItemListedId:", id);

      const result = await request.execute('dbo.GetItemDetails');

      // Result Set 1 → main item details
      const items = result.recordsets[0];

      // Result Set 2 → warehouse-wise stock (only warehouses with stock > 0)
      const warehouseStock = result.recordsets[1];

      console.log("items:", items);
      console.log("warehouseStock:", warehouseStock);

      // Build a lookup map: item_id → [warehouse stock rows]
      const stockMap = {};
      warehouseStock.forEach(row => {
        if (!stockMap[row.item_id]) stockMap[row.item_id] = [];
        stockMap[row.item_id].push({
          warehouse_id:    row.warehouse_id,
          warehouse_name:  row.warehouse_name,
          is_default:      row.is_default,
          stock_available: row.stock_available,
          item_cost:       row.item_cost,
        });
      });

      // Attach warehouse_stocks array to each item
      const enrichedItems = items.map(item => ({
        ...item,
        warehouse_stocks: stockMap[item.id] || [],
      }));

//       res.status(200).json({ status: 'success', data: enrichedItems });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };
*/

const getAllSalesOrders = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();


      const result = await request.query(`SELECT * FROM dbo.sales_orders WHERE is_active = 1`);
      const orders = result.recordset;

      if (!orders.length) {
        return res.status(200).json({ status: 'success', data: [] });
      }


      const customerIds = [...new Set(orders.map(o => o.customer_id).filter(Boolean))];
      const paymentTermIds = [...new Set(orders.map(o => o.payment_term_id).filter(Boolean))];
      const projectIds = [...new Set(orders.map(o => o.bp_project_id).filter(Boolean))];
      const salesEmpIds = [...new Set(orders.map(o => o.sales_emp_id).filter(Boolean))];
      const ownerIds = [...new Set(orders.map(o => o.owner_id).filter(Boolean))];
      const currencyIds = [...new Set(orders.map(o => o.currency_id).filter(Boolean))];


      const [
        customers,
        paymentTerms,
        projects,
        salesEmployees,
        owners,
        currencies
      ] = await Promise.all([
        BusinessPartner.getByIds(customerIds, req),
        // PaymentTerms.getByIds(paymentTermIds, req),
        // Projects.getByIds(projectIds, req),
        // Employees.getByIds(salesEmpIds, req),
        // Employees.getByIds(ownerIds, req),
        // Currencies.getByIds(currencyIds, req),
      ]);

      // Convert to lookup maps
      // const customerMap = Object.fromEntries(customers.map(c => [c.id, c]));
      // const paymentTermMap = Object.fromEntries(paymentTerms.map(p => [p.id, p]));
      // const projectMap = Object.fromEntries(projects.map(p => [p.id, p]));
      // const salesEmpMap = Object.fromEntries(salesEmployees.map(e => [e.id, e]));
      // const ownerMap = Object.fromEntries(owners.map(o => [o.id, o]));
      // const currencyMap = Object.fromEntries(currencies.map(c => [c.id, c]));

      // Enrich and return orders
      const enrichedOrders = orders.map(order => ({
        id: order.id,
        order_no: order.order_no,
        status: order.status,
        order_date: order.order_date,
        valid_until: order.valid_until,
        name: order.name,
        // customer: customerMap[order.customer_id] || null,
        // payment_term: paymentTermMap[order.payment_term_id] || null,
        // project: projectMap[order.bp_project_id] || null,
        // sales_employee: salesEmpMap[order.sales_emp_id] || null,
        // owner: ownerMap[order.owner_id] || null,
        sub_total: order.sub_total,
        discount_percent: order.discount_percent,
        discount: order.discount,
        tax: order.tax,
        total: order.total,
        round_off: order.round_off,
        freight: order.freight,
        // currency: currencyMap[order.currency_id] || null,
        remarks: order.remarks,
        created_at: order.created_at,
        sales_type: order.sales_type
      }));

      res.status(200).json({ status: 'success', data: enrichedOrders });
    });
  } catch (error) {
    console.error("Error in getAllSalesOrders:", error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getByItemlistId_New = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Execute stored procedure
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemListedId', sql.VarChar, id)
        .execute('GetItemDetails'); // Assuming you've created a stored procedure

      // Fetch results from stored procedure
      const items = result.recordset;

      // Transform data into lookup maps for faster access
      const vendorMap = new Map(items.map(item => [item.p_prefered_vendor_id, { name: item.prefered_vendor_name }]));
      const warehouseMap = new Map(items.map(item => [item.warehouse_id, { id: item.warehouse_id, name: item.warehouse_name }]));
      const stockMap = new Map(items.map(item => [`${item.item_id}_${item.warehouse_id}`, { stock_available: item.stock_available, item_cost: item.item_cost }]));
      const groupMap = new Map(items.map(item => [item.item_group_id, { name: item.group_name }]));
      const accountMap = new Map(items.map(item => [item.item_group_id, { ca_account_id: item.inventory_account_id }]));

      // Map results to the desired format
      const enrichedItems = items.map(item => {
        const warehouse = warehouseMap.get(item.warehouse_id) || null;
        const stock = stockMap.get(`${item.item_id}_${item.warehouse_id}`) || {};

        return {
          ...item,
          prefered_vendor: vendorMap.get(item.p_prefered_vendor_id) || null,
          warehouse_id: warehouse?.id || null,
          warehouse, // Already fetched, no need to call getById() again
          stock_available: stock.stock_available || 0,
          item_cost: stock.item_cost || 0,
          itemgroups: groupMap.get(item.item_group_id) || null,
          accounts: accountMap.get(item.item_group_id) || null,
          inventory_account_id: accountMap.get(item.item_group_id)?.ca_account_id || ''
        };
      });



      // Send response
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByItemlistId_BOM = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Execute stored procedure
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemListedId', sql.VarChar, id)
        .execute('GetItemDetails_BOM'); // Assuming you've created a stored procedure

      // Fetch results from stored procedure
      const items = result.recordset;

      // Transform data into lookup maps for faster access
      const vendorMap = new Map(items.map(item => [item.p_prefered_vendor_id, { name: item.prefered_vendor_name }]));
      const warehouseMap = new Map(items.map(item => [item.warehouse_id, { id: item.warehouse_id, name: item.warehouse_name }]));
      const stockMap = new Map(items.map(item => [`${item.item_id}_${item.warehouse_id}`, { stock_available: item.stock_available, item_cost: item.item_cost }]));
      const groupMap = new Map(items.map(item => [item.item_group_id, { name: item.group_name }]));
      const accountMap = new Map(items.map(item => [item.item_group_id, { ca_account_id: item.inventory_account_id }]));

      // Map results to the desired format
      const enrichedItems = items.map(item => {
        const warehouse = warehouseMap.get(item.warehouse_id) || null;
        const stock = stockMap.get(`${item.item_id}_${item.warehouse_id}`) || {};

        return {
          ...item,
          prefered_vendor: vendorMap.get(item.p_prefered_vendor_id) || null,
          warehouse_id: warehouse?.id || null,
          warehouse, // Already fetched, no need to call getById() again
          stock_available: stock.stock_available || 0,
          item_cost: stock.item_cost || 0,
          itemgroups: groupMap.get(item.item_group_id) || null,
          accounts: accountMap.get(item.item_group_id) || null,
          inventory_account_id: accountMap.get(item.item_group_id)?.ca_account_id || ''
        };
      });



      // Send response
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByItemlistId_OperationOnly = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Execute stored procedure
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemListedId', sql.VarChar, id)
        .execute('GetItemDetails_OperaitonOnly'); // Assuming you've created a stored procedure

      // Fetch results from stored procedure
      const items = result.recordset;

      // Transform data into lookup maps for faster access
      const vendorMap = new Map(items.map(item => [item.p_prefered_vendor_id, { name: item.prefered_vendor_name }]));
      const warehouseMap = new Map(items.map(item => [item.warehouse_id, { id: item.warehouse_id, name: item.warehouse_name }]));
      const stockMap = new Map(items.map(item => [`${item.item_id}_${item.warehouse_id}`, { stock_available: item.stock_available, item_cost: item.item_cost }]));
      const groupMap = new Map(items.map(item => [item.item_group_id, { name: item.group_name }]));
      const accountMap = new Map(items.map(item => [item.item_group_id, { ca_account_id: item.inventory_account_id }]));

      // Map results to the desired format
      const enrichedItems = items.map(item => {
        const warehouse = warehouseMap.get(item.warehouse_id) || null;
        const stock = stockMap.get(`${item.item_id}_${item.warehouse_id}`) || {};

        return {
          ...item,
          prefered_vendor: vendorMap.get(item.p_prefered_vendor_id) || null,
          warehouse_id: warehouse?.id || null,
          warehouse, // Already fetched, no need to call getById() again
          stock_available: stock.stock_available || 0,
          item_cost: stock.item_cost || 0,
          itemgroups: groupMap.get(item.item_group_id) || null,
          accounts: accountMap.get(item.item_group_id) || null,
          inventory_account_id: accountMap.get(item.item_group_id)?.ca_account_id || ''
        };
      });



      // Send response
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByItemlistId_BOMOnly = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Execute stored procedure
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemListedId', sql.VarChar, id)
        .execute('GetItemDetails_BOMOnly'); // Assuming you've created a stored procedure

      // Fetch results from stored procedure
      const items = result.recordset;

      // Transform data into lookup maps for faster access
      const vendorMap = new Map(items.map(item => [item.p_prefered_vendor_id, { name: item.prefered_vendor_name }]));
      const warehouseMap = new Map(items.map(item => [item.warehouse_id, { id: item.warehouse_id, name: item.warehouse_name }]));
      const stockMap = new Map(items.map(item => [`${item.item_id}_${item.warehouse_id}`, { stock_available: item.stock_available, item_cost: item.item_cost }]));
      const groupMap = new Map(items.map(item => [item.item_group_id, { name: item.group_name }]));
      const accountMap = new Map(items.map(item => [item.item_group_id, { ca_account_id: item.inventory_account_id }]));

      // Map results to the desired format
      const enrichedItems = items.map(item => {
        const warehouse = warehouseMap.get(item.warehouse_id) || null;
        const stock = stockMap.get(`${item.item_id}_${item.warehouse_id}`) || {};

        return {
          ...item,
          prefered_vendor: vendorMap.get(item.p_prefered_vendor_id) || null,
          warehouse_id: warehouse?.id || null,
          warehouse, // Already fetched, no need to call getById() again
          stock_available: stock.stock_available || 0,
          item_cost: stock.item_cost || 0,
          itemgroups: groupMap.get(item.item_group_id) || null,
          accounts: accountMap.get(item.item_group_id) || null,
          inventory_account_id: accountMap.get(item.item_group_id)?.ca_account_id || ''
        };
      });



      // Send response
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const GetAllItemDetails = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Execute stored procedure
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemListedId', sql.VarChar, id)
        .execute('GetALLItemDetails'); // Assuming you've created a stored procedure

      // Fetch results from stored procedure
      const items = result.recordset;

      // Transform data into lookup maps for faster access
      const vendorMap = new Map(items.map(item => [item.p_prefered_vendor_id, { name: item.prefered_vendor_name }]));
      const warehouseMap = new Map(items.map(item => [item.warehouse_id, { id: item.warehouse_id, name: item.warehouse_name }]));
      const stockMap = new Map(items.map(item => [`${item.item_id}_${item.warehouse_id}`, { stock_available: item.stock_available, item_cost: item.item_cost }]));
      const groupMap = new Map(items.map(item => [item.item_group_id, { name: item.group_name }]));
      const accountMap = new Map(items.map(item => [item.item_group_id, { ca_account_id: item.inventory_account_id }]));

      // Map results to the desired format
      const enrichedItems = items.map(item => {
        const warehouse = warehouseMap.get(item.warehouse_id) || null;
        const stock = stockMap.get(`${item.item_id}_${item.warehouse_id}`) || {};

        return {
          ...item,
          prefered_vendor: vendorMap.get(item.p_prefered_vendor_id) || null,
          warehouse_id: warehouse?.id || null,
          warehouse, // Already fetched, no need to call getById() again
          stock_available: stock.stock_available || 0,
          item_cost: stock.item_cost || 0,
          itemgroups: groupMap.get(item.item_group_id) || null,
          accounts: accountMap.get(item.item_group_id) || null,
          inventory_account_id: accountMap.get(item.item_group_id)?.ca_account_id || ''
        };
      });



      // Send response
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByItemGroupId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const items = await Items.getByItemGroupId(id, req);
      for (let i = 0; i < items.length; i++) {
        const element = items[i];
        const group_list = await ItemGroups.getById(element.item_group_id, req);
        element.itemgroups = group_list;
        element.prefered_vendor = await BusinessPartner.getById(element.p_prefered_vendor_id, req);
        const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(element.id, req);
        // element.warehouse = warehouse;
        let warehouse_id = defaultwarehouse?.warehouse_id;
        console.log("warehouse_id:", warehouse_id);
        console.log("element.id:", element.id);
        element.warehouse_id = warehouse_id;
        element.warehouse = await WareHouse.getById(warehouse_id, req);
        if (warehouse_id != "" && warehouse_id != undefined) {
          const stock_details = await Stocks.getStockById(element.id, warehouse_id, req);
          console.log("stock_details:", stock_details)
          element.stock_available = stock_details?.stock_available;
          element.item_cost = stock_details?.item_cost;
        }
        const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4, req);
        element.inventory_account_id = itemgroupAccount?.ca_account_id || '';

      }

      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByExculdeItemGroupId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
     
      const pool = await getConnection(req);
      console.log('selected getByExculdeItemGroupId')
      // Create a new request object
      const request = pool.request();
      request.input('ItemListedId', sql.Int, 3);

      const result = await request.execute('dbo.getByExculdeItemGroupId');
      const items = result.recordset;
      // res.status(200).json({ status: 'success', data: items });
      if (!items.length) {
        return res.status(200).json({ status: 'success', data: [] });
      }

      // Collect IDs to fetch in bulk
      const vendorIds = [...new Set(items.map(item => item.p_prefered_vendor_id).filter(Boolean))];
      const itemIds = items.map(item => item.id);
      const itemWarehouses = await ItemWarehouse.getDefaultWhseByItemIds(itemIds, req);
      const warehouseIds = [...new Set(itemWarehouses.map(wh => wh.warehouse_id).filter(Boolean))];
      const groupIds = [...new Set(items.map(item => item.item_group_id).filter(Boolean))];

      // Fetch all related data in parallel
      const [itemGroups, vendors, warehouses, stocks, itemGroupAccounts] = await Promise.all([
        ItemGroups.getByIds(groupIds, req),       // Get all item groups at once
        BusinessPartner.getByIds(vendorIds, req), // Get all vendors at once
        WareHouse.getByIds(warehouseIds, req),    // Get all warehouses at once
        Stocks.getStockByItemIds(itemIds, warehouseIds, req), // Get all stock details at once
        ItemGroupsAccounting.getCAByGroupIds(groupIds, 4, req), // Get all accounts at once
      ]);

      // Convert fetched data into lookup objects for quick access
      //const vendorMap = Object.fromEntries(vendors.map(v => [v.id, v]));
      const warehouseMap = Object.fromEntries(warehouses.map(w => [w.id, w]));
      const stockMap = Object.fromEntries(stocks.map(s => [`${s.item_id}_${s.warehouse_id}`, s]));
      const groupMap = Object.fromEntries(itemGroups.map(g => [g.id, g]));
      const accountMap = Object.fromEntries(itemGroupAccounts.map(a => [a.item_group_id, a]));

      // Assign fetched data to items
      const enrichedItems = items.map(item => {
        const defaultWarehouse = itemWarehouses.find(w => w.item_id === item.id) || {};
        const warehouse = warehouseMap[defaultWarehouse?.warehouse_id] || null;
        const warehouse_id = warehouse?.id || null;
        const stock = stockMap[`${item.id}_${warehouse_id}`] || {};

        return {
          ...item,
          // prefered_vendor: vendorMap[item.p_prefered_vendor_id] || null,
          warehouse_id,
          warehouse, // Already fetched, no need to call getById() again
          // stock_available: stock.stock_available || 0,
          // item_cost: stock.item_cost || 0,
          stock_available: (item.stock_available !== undefined && item.stock_available !== null) ? item.stock_available : (stock.stock_available || 0),
          item_cost: (item.item_cost !== undefined && item.item_cost !== null && item.item_cost > 0) ? item.item_cost : (stock.item_cost || 0),
          itemgroups: groupMap[item.item_group_id] || null,
          accounts: accountMap[item.item_group_id] || null,
          inventory_account_id: accountMap[item.item_group_id]?.ca_account_id || '',
        };
      });

      res.status(200).json({ status: 'success', data: enrichedItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByMachineExculdeItemGroupId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const items = await Items.getByMachineExculdeItemGroupId(id, req);
     
      for (let i = 0; i < items.length; i++) {
        const element = items[i];
        const group_list = await ItemGroups.getById(element.item_group_id, req);
        element.itemgroups = group_list;
      
      }

      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }


};



const getByVehcileExculdeItemGroupId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const items = await Items.getByVehcileExculdeItemGroupId(id, req);
      for (let i = 0; i < items.length; i++) {
        const element = items[i];
        const group_list = await ItemGroups.getById(element.item_group_id, req);
        element.itemgroups = group_list;
        element.prefered_vendor = await BusinessPartner.getById(element.p_prefered_vendor_id, req);
        const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(element.id, req);
        // element.warehouse = warehouse;
        let warehouse_id = defaultwarehouse?.warehouse_id;
        console.log("warehouse_id:", warehouse_id);
        console.log("element.id:", element.id);
        element.warehouse_id = warehouse_id;
        element.warehouse = await WareHouse.getById(warehouse_id, req);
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

const getStockByWarehouse = async (req, res) => {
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

      res.status(200).json({ status: 'success', data: stock_details || {}, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}

const getStockByFuelType = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      // If authentication is successful, continue with the controller logic
      // Access user information from req.user
      var fuel_type = req.body.fuel_type;
      var warehouse_id = req.body.warehouse_id || '';

      // console.log("branchId:",req.params.id);
      const userId = req.user.id;
      var stock_details = {};
      var items = {};

      var item_id = await Items.getByName(fuel_type, req);
      if (item_id) {
        items = await Items.getById(item_id, req);
        if (warehouse_id == "") {
          const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(item_id, req);
          // element.warehouse = warehouse;
          warehouse_id = defaultwarehouse?.warehouse_id;
        }
        items.warehouse_id = warehouse_id;
        if (warehouse_id != "" && warehouse_id != undefined) {
          stock_details = await Stocks.getStockById(item_id, warehouse_id, req);
          console.log("stock_details:", stock_details)
          items.stock_available = stock_details?.stock_available || '';
        }
        const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(items.item_group_id, 4, req);
        console.log("itemgroupAccount:", itemgroupAccount)
        items.inventory_account_id = itemgroupAccount.ca_account_id;
      }


      res.status(200).json({ status: 'success', data: items || {}, });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }

}



// const getId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const item_id = req.params.id;
      
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('ItemId', sql.Int, item_id)
//         .execute('sp_GetSingleItemById');
      
//       // Result set 0: Main item data (SINGLE object, not array)
//       const mainData = result.recordsets[0][0];
//       if (!mainData) throw new Error('Data not found');
      
//       // Result set 1: Attachments
//       const attachments_list = result.recordsets[1] || [];
      
//       // Result set 2: Warehouse list with stock (Simplified format - matching GetItemDetails_old2)
//       const warehouseStock = result.recordsets[2] || [];
      
//       // Result set 3: Item level accounts
//       const itemLevelAccounts = result.recordsets[3] || [];
      
//       // Result set 4: Committed quantities warehouse-wise
//       const committedQty = result.recordsets[4] || [];

//       const orderedQty   = result.recordsets[5] || [];

//       // Build committed map: warehouse_id → committed_qty
//       const committedMap = {};
//       committedQty.forEach(row => {
//         committedMap[row.warehouse_id] = row.committed_qty;
//       });

//       // Build ordered map
//       const orderedMap = {};
//       orderedQty.forEach(row => {
//         orderedMap[row.warehouse_id] = row.ordered_qty;
//       });

      
//       // Build response (simplified structure matching GetItemDetails_old2 pattern)
//       const data = {
//         ...mainData,
//         attachments_list: attachments_list,
//         warehouse_stocks: warehouseStock.map(w => ({
//           warehouse_id: w.warehouse_id,
//           warehouse_name: w.warehouse_name,
//           is_default: w.is_default,
//           stock_available: w.stock_available,
//           item_cost: w.item_cost,
//           committed_qty: committedMap[w.warehouse_id] || 0,
//           ordered_qty: orderedMap[w.warehouse_id] || 0
//         })),
//         accounts: itemLevelAccounts.map(acc => ({
//           id: acc.id,
//           name: acc.name,
//           account_id: acc.account_id,
//           ca_account_id: acc.ca_account_id,
//           account_no: acc.account_no,
//           account_name: acc.account_name
//         }))
//       };
      
//       // Find default warehouse
//       const defaultWh = warehouseStock.find(w => w.is_default === 1);
//       if (defaultWh) {
//         data.warehouse_id = defaultWh.warehouse_id;
//         data.stock_available = defaultWh.stock_available;
//         data.item_cost = defaultWh.item_cost;
//         data.default_warehouse_id = defaultWh.warehouse_id;
//       }
      
//       // Handle item_code if "Auto"
//       if (data.item_code == "Auto") {
//         data.item_code = data.item_group_id;
//       }
      
//       // Set itemgroups
//       if (mainData.group_id) {
//         data.itemgroups = {
//           id: mainData.group_id,
//           name: mainData.group_name
//         };
//       }
      
//       data.inventory_account_id = mainData.inventory_account_id || '';
      
//       res.status(200).json({ status: 'success', data: data });
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// }
// const getId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const item_id = req.params.id;
      
//       const pool = await getConnection(req);
//       const result = await pool.request()
//         .input('ItemId', sql.Int, item_id)
//         .execute('sp_GetSingleItemById');
      
//       // Result set 0: Main item data (SINGLE object, not array)
//       const mainData = result.recordsets[0][0];
//       if (!mainData) throw new Error('Data not found');
      
//       // Result set 1: Attachments
//       const attachments_list = result.recordsets[1] || [];
      
//       // Result set 2: Warehouse list with stock (ALL warehouses)
//       const warehouse_list = result.recordsets[2] || [];
      
//       // Result set 3: Item level accounts
//       const itemLevelAccounts = result.recordsets[3] || [];
      
//       // Build response (same structure as before)
//       const data = {
//         ...mainData,
//         attachments_list: attachments_list,
//         cost_center: {
//           id: mainData.cost_center_id,
//           name: mainData.cost_center_name,
//           cost_center: mainData.cost_center_code
//         },
//         cost_center_name: mainData.cost_center_name || '',
//         cost_center_code: mainData.cost_center_code || '',
//         warehouse_list: warehouse_list.map(w => ({
//           id: w.item_warehouse_id,
//           item_id: w.item_id,
//           warehouse_id: w.warehouse_id,
//           is_locked: w.is_locked,
//           is_default: w.is_default,
//           stock_available: w.stock_available,
//           item_cost: w.item_cost,
//           warehouse: {
//             id: w.warehouse_id,
//             warehouse_code: w.warehouse_code,
//             warehouse_name: w.warehouse_name,
//             location_id: w.location_id,
//             is_active: w.warehouse_is_active
//           }
//         })),
//         accounts: itemLevelAccounts.map(acc => ({
//           id: acc.id,
//           name: acc.name,
//           account_id: acc.account_id,
//           ca_account_id: acc.ca_account_id,
//           account_no: acc.account_no,
//           account_name: acc.account_name
//         }))
//       };
      
//       // Find default warehouse
//       const defaultWh = warehouse_list.find(w => w.is_default === 1);
//       if (defaultWh) {
//         data.warehouse_id = defaultWh.warehouse_id;
//         data.warehouse = {
//           id: defaultWh.warehouse_id,
//           warehouse_code: defaultWh.warehouse_code,
//           warehouse_name: defaultWh.warehouse_name
//         };
//         data.stock_available = defaultWh.stock_available;
//         data.item_cost = defaultWh.item_cost;
//         data.default_warehouse_id = defaultWh.warehouse_id;
//       }
      
//       // Handle item_code if "Auto"
//       if (data.item_code == "Auto") {
//         data.item_code = data.item_group_id;
//       }
      
//       // Set itemgroups
//       if (mainData.group_id) {
//         data.itemgroups = {
//           id: mainData.group_id,
//           name: mainData.group_name
//         };
//       }
      
//       data.inventory_account_id = mainData.inventory_account_id || '';
      
//       res.status(200).json({ status: 'success', data: data });
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// }


const getId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const item_id = parseInt(req.params.id, 10);

      if (!item_id || isNaN(item_id)) {
        return res.status(400).json({ status: 'error', message: 'Invalid or missing Item ID' });
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('ItemId', sql.Int, item_id)
        .execute('sp_GetSingleItemById');
      
      // Result set 0: Main item data (SINGLE object, not array)
      const mainData = result.recordsets[0][0];
      if (!mainData) throw new Error('Data not found');
      
      // Result set 1: Attachments
      const attachments_list = result.recordsets[1] || [];
      
      // Result set 2: Warehouse list with stock (Simplified format - matching GetItemDetails_old2)
      const warehouseStock = result.recordsets[2] || [];
      
      // Result set 3: Item level accounts
      const itemLevelAccounts = result.recordsets[3] || [];


      const committedQty = result.recordsets[4] || [];

      const orderedQty = result.recordsets[5] || [];

      // Build committed map: warehouse_id → committed_qty
      const committedMap = {};
      committedQty.forEach(row => {
        committedMap[row.warehouse_id] = row.committed_qty;
      });

      // Build ordered map
      const orderedMap = {};
      orderedQty.forEach(row => {
        orderedMap[row.warehouse_id] = row.ordered_qty;
      });

      // Sailing Qty: sum of sailing_qty entered on Purchase Order items (adjusted for active GRPO receipts), grouped by warehouse
      const sailingResult = await pool.request()
        .input('SailingItemId', sql.Int, item_id)
        .query(`
          SELECT
            poi.id AS poi_id,
            poi.order_id AS order_id,
            poi.warehouse_id AS warehouse_id,
            poi.quantity AS quantity,
            poi.ready_stock AS ready_stock,
            poi.sailing_qty AS sailing_qty,
            poi.sailing_qty_1 AS sailing_qty_1,
            poi.sailing_qty_2 AS sailing_qty_2,
            ISNULL(R.received_qty, 0) AS received_qty,
            FORMAT(po.container_dispatch_date_1, 'yyyy-MM-dd') AS container_dispatch_date_1,
            FORMAT(po.container_arrival_date_1, 'yyyy-MM-dd') AS container_arrival_date_1,
            FORMAT(po.container_dispatch_date_2, 'yyyy-MM-dd') AS container_dispatch_date_2,
            FORMAT(po.container_arrival_date_2, 'yyyy-MM-dd') AS container_arrival_date_2
          FROM purchase_orders_items poi
          INNER JOIN purchase_orders po ON po.id = poi.order_id
          OUTER APPLY (
            SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
            FROM purchase_receipt_items pri
            INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
            WHERE pri.base_type = 'Orders'
              AND pri.base_id = poi.order_id
              AND pri.base_line_id = poi.id
              AND ISNULL(pr.status, '') <> 'Cancelled'
              AND ISNULL(pr.is_active, 1) = 1
          ) R
          WHERE poi.item_id = @SailingItemId
            AND ISNULL(poi.is_deleted, 0) = 0
            AND ISNULL(po.is_active, 1) = 1
            AND po.status NOT IN ('Closed', 'Cancelled')
        `);
      const sailingQty = sailingResult.recordset || [];

      // Build sailing map
      const sailingMap = {};
      const maxIsoDate = (a, b) => {
        if (!a) return b || null;
        if (!b) return a || null;
        return a >= b ? a : b;
      };
      sailingQty.forEach(rawRow => {
        const row = PurchaseOrderItems.capSailingByOpenQty(rawRow);
        const s1 = Number(row.sailing_qty_1 != null ? row.sailing_qty_1 : (row.sailing_qty_2 == null ? row.sailing_qty : 0)) || 0;
        const s2 = Number(row.sailing_qty_2) || 0;
        const sTotal = s1 + s2;

        if (!sailingMap[row.warehouse_id]) {
          sailingMap[row.warehouse_id] = {
            sailing_qty: 0,
            sailing_qty_1: 0,
            sailing_qty_2: 0,
            container_dispatch_date_1: null,
            container_arrival_date_1: null,
            container_dispatch_date_2: null,
            container_arrival_date_2: null
          };
        }
        const entry = sailingMap[row.warehouse_id];
        entry.sailing_qty += sTotal;
        entry.sailing_qty_1 += s1;
        entry.sailing_qty_2 += s2;
        if (s1 > 0) {
          entry.container_dispatch_date_1 = maxIsoDate(entry.container_dispatch_date_1, rawRow.container_dispatch_date_1);
          entry.container_arrival_date_1 = maxIsoDate(entry.container_arrival_date_1, rawRow.container_arrival_date_1);
        }
        if (s2 > 0) {
          entry.container_dispatch_date_2 = maxIsoDate(entry.container_dispatch_date_2, rawRow.container_dispatch_date_2);
          entry.container_arrival_date_2 = maxIsoDate(entry.container_arrival_date_2, rawRow.container_arrival_date_2);
        }
      });

      // Build response (simplified structure matching GetItemDetails_old2 pattern)
      const data = {
        ...mainData,

        attachments_list: attachments_list,
        warehouse_stocks: warehouseStock.map(w => {
          const s = sailingMap[w.warehouse_id] || {};
          const totalSailing = s.sailing_qty || ((s.sailing_qty_1 || 0) + (s.sailing_qty_2 || 0)) || 0;
          return {
            warehouse_id: w.warehouse_id,
            warehouse_name: w.warehouse_name,
            is_default: w.is_default,
            stock_available: w.stock_available,
            item_cost: w.item_cost,
            committed_qty: w.committed_qty || 0,   // ← direct from the row
            ordered_qty: Math.max((w.ordered_qty || 0) - totalSailing, 0),   // ← balance after sailing
            sailing_qty: totalSailing,   // ← summed from purchase order items
            sailing_qty_1: s.sailing_qty_1 || 0,
            sailing_qty_2: s.sailing_qty_2 || 0,
            container_dispatch_date_1: s.container_dispatch_date_1 || null,
            container_arrival_date_1: s.container_arrival_date_1 || null,
            container_dispatch_date_2: s.container_dispatch_date_2 || null,
            container_arrival_date_2: s.container_arrival_date_2 || null
          };
        }),
  accounts: itemLevelAccounts.map(acc => ({
    id: acc.id,
    name: acc.name,
    account_id: acc.account_id,
    ca_account_id: acc.ca_account_id,
    account_no: acc.account_no,
    account_name: acc.account_name
  }))
};
      
      // Find default warehouse
      const defaultWh = warehouseStock.find(w => w.is_default === 1);
      if (defaultWh) {
        data.warehouse_id = defaultWh.warehouse_id;
        data.stock_available = defaultWh.stock_available;
        data.item_cost = defaultWh.item_cost;
        data.default_warehouse_id = defaultWh.warehouse_id;
      }
      
      // Handle item_code if "Auto"
      if (data.item_code == "Auto") {
        data.item_code = data.item_group_id;
      }
      
      // Set itemgroups
      if (mainData.group_id) {
        data.itemgroups = {
          id: mainData.group_id,
          name: mainData.group_name
        };
      }
      
      data.inventory_account_id = mainData.inventory_account_id || '';
      
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    console.error('getId Error:', error);
    if (res.headersSent) return;
    return res.status(500).json({ status: 'error', message: error.message || "Failed to fetch item" });
  }
}

const getHistory = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const item_id = req.params.id;

      const itemData = await Items.getById(item_id, req);
      if (!itemData) {
        return res.status(200).json({ status: 'error', message: 'Item not found' });
      }

      const historyList = await Items.getHistory(item_id, req);

      res.status(200).json({ status: 'success', data: historyList });
    });
  } catch (error) {
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
};
// const getHistory = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const item_id = req.params.id;
//       const { from_date, to_date, warehouse_id, doc_type } = req.query;

//       const itemData = await Items.getById(item_id, req);
//       if (!itemData) {
//         return res.status(200).json({ status: 'error', message: 'Item not found' });
//       }

//       const historyList = await Items.getHistory(item_id, from_date, to_date, warehouse_id, doc_type, req);

//       res.status(200).json({ status: 'success', data: historyList });
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: 'Unauthorized' });
//   }
// };

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/items/') // Files will be stored in the 'uploads' directory
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname) // Keep the original file name
  }
});

// Set 10MB limit (10 * 1024 * 1024 bytes)
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB in bytes
  },
  fileFilter: (req, file, cb) => {
    // Optional: Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

const addNew = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      var branch_id = req.params.id;
      console.log("branchId:", req.params.id);
      const userId = req.user.id;
      let item_data = req.body;
      
      try {
        console.log('Form data:-----', item_data);
        
        // Parse JSON strings back to objects
        const jsonFields = ['warehouse_list', 'accounts', 'itemgroups', 'uomgroup'];
        jsonFields.forEach(field => {
          if (item_data[field] && typeof item_data[field] === 'string') {
            try {
              item_data[field] = JSON.parse(item_data[field]);
            } catch (parseError) {
              console.warn(`Failed to parse ${field}:`, parseError);
            }
          }
        });

        // ✅ Map product_image_url to product_image for database
        if (item_data.product_image_url) {
          item_data.product_image = item_data.product_image_url;
        }

        console.log('Form data:-----', item_data['warehouse_list']);
        
        const existingData = await Items.checkDuplicate(item_data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `Items with name '${item_data.name}' and code '${item_data.item_no}' already exists.`
          });
        }

        const nextItem = await DocumentNumbering.getByDocIdType(14, item_data.item_group_id, req);
        if (nextItem) {
          item_data.item_no = nextItem;
        }

        // Execute the stored procedure
        const item_id = await Items.create(item_data, userId, req);
        
        if (item_id && item_data.warehouse_list) {
          if (item_data.item_code != "Manual") {
            await DocumentNumbering.updateNextNo(14, item_data.item_group_id, req);
          }
          
          let warehouse_list = item_data.warehouse_list;
          for (const item of warehouse_list) {
            console.log("item.warehouse::", item.warehouse);
            if (item.id == "") {
              if (item.warehouse.id != "") {
                let itemWarehouseData = { item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
                await ItemWarehouse.insert(itemWarehouseData, userId, req);
              }
            } else {
              let itemWarehouseData = { id: item.id, item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
              await ItemWarehouse.update(itemWarehouseData, userId, req);
            }
          }
        }
        
        const result1 = await Items.getAll(req);
        return res.status(200).json({ status: 'success', message: 'Item added successfully', data: result1 });
        
      } catch (error) {
        if (error.message.includes('Item with the same name already exists')) {
          return res.status(400).json({ status: 'error', message: 'Item with the same name already exists' });
        } else {
          console.error('Error:', error);
          return res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
        }
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
}
// const update = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       try {
//         console.log('req.body:', req.body); // This will now have data
      
//       var id = req.params.id;
//       const userId = req.user.id;
//       let updateData = req.body;
//         // Parse JSON strings back to objects
//         const jsonFields = ['warehouse_list', 'accounts', 'itemgroups', 'uomgroup'];
//         jsonFields.forEach(field => {
//           if (updateData[field] && typeof updateData[field] === 'string') {
//             try {
//               updateData[field] = JSON.parse(updateData[field]);
//             } catch (parseError) {
//               console.warn(`Failed to parse ${field}:`, parseError);
//             }
//           }
//         });

//         // ✅ Map product_image_url to product_image for database
//         if (updateData.product_image_url) {
//           updateData.product_image = updateData.product_image_url;
//         }

//         const existingData = await Items.checkDuplicate(updateData, req);
//         if (existingData) {
//           return res.status(201).json({
//             status: 'error',
//             message: `Items with name '${updateData.name}' and code '${updateData.item_no}' already exists.`
//           });
//         }

//         const result = await Items.update(id, updateData, userId, req);
//         let item_id = req.body.id;
        
//         console.log("item_data.accounts ::", updateData.accounts);
//         if (item_id && updateData.accounts) {
//           await ItemLevelAccounting.insertMultiple(item_id, updateData.accounts, userId, req);
//         }

//         let warehouse_list = updateData.warehouse_list;
//         for (const item of warehouse_list) {
//           if (item.id == "" || item.id == null) {
//             if (item.warehouse.id != "") {
//               let itemWarehouseData = { item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
//               await ItemWarehouse.insert(itemWarehouseData, userId, req);
//             }
//           } else {
//             let itemWarehouseData = { id: item.id, item_id: item_id, warehouse_id: item.warehouse.id, is_locked: (item.is_locked), is_default: (item.is_default) };
//             await ItemWarehouse.update(itemWarehouseData, userId, req);
//           }
//         }

//         const result2 = await Items.getAll(req);
//         return res.status(200).json({ status: 'success', message: 'Item updated successfully', data: result2 });
        
//       } catch (error) {
//         console.log(error);
//         return res.status(500).json({ status: 'error', message: error.message });
//       }
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// }

const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      try {
        console.log('req.body:', req.body);
        
        const id = req.params.id;
        const userId = req.user.id;
        let updateData = req.body;
        const oldData = await Items.getById(id, req);

        const jsonFields = ['warehouse_list', 'accounts', 'itemgroups', 'uomgroup'];
        jsonFields.forEach(field => {
          if (updateData[field] && typeof updateData[field] === 'string') {
            try {
              updateData[field] = JSON.parse(updateData[field]);
            } catch (parseError) {
              console.warn(`Failed to parse ${field}:`, parseError);
            }
          }
        });
        
   
        if (updateData.product_image_url) {
          updateData.product_image = updateData.product_image_url;
        }

        updateData.id = id;
        
        const pool = await getConnection(req);
        const result = await pool.request()
          .input('id', sql.Int, id)
          .input('userId', sql.Int, userId)
          .input('updateData', sql.NVarChar(sql.MAX), JSON.stringify(updateData))
          .output('success', sql.Bit)
          .output('message', sql.NVarChar(500))
          .execute('sp_UpdateItem');
        
        if (result.output.success === 0) {
          return res.status(201).json({
            status: 'error',
            message: result.output.message
          });
        }
  
        const itemsList = result.recordset;

        const changes = [];
        const compareFields = [
          { field: 'item_no', label: 'Item No' },
          { field: 'name', label: 'Name' },
          { field: 'foreign_name', label: 'Foreign Name' },
          { field: 'item_type_id', label: 'Item Type' },
          { field: 'item_group_id', label: 'Item Group' },
          { field: 'uom_group_id', label: 'UOM Group' },
          { field: 'unit_price', label: 'Unit Price' },
          { field: 'manufacturer_id', label: 'Manufacturer' },
          { field: 'shipping_type_id', label: 'Shipping Type' },
          { field: 'manage_itemby_id', label: 'Manage Item By' },
          { field: 'manage_method', label: 'Manage Method' },
          { field: 'p_prefered_vendor_id', label: 'Preferred Vendor' },
          { field: 'cost_center_id', label: 'Cost Center' },
          { field: 'is_active', label: 'Status' },
          { field: 'sub_group_1_id', label: 'Sub Group 1' },
          { field: 'sub_group_2_id', label: 'Sub Group 2' },
          { field: 'sub_group_3_id', label: 'Sub Group 3' },
          { field: 'specification', label: 'Specification' },
          { field: 'installation_required', label: 'Installation Required' }
        ];

        compareFields.forEach(({ field, label }) => {
          const oldValue = oldData?.[field] ?? '';
          const newValue = updateData?.[field] ?? '';

          if (String(oldValue) !== String(newValue)) {
            changes.push(
              `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
            );
          }
        });
        
        if (changes.length > 0) {
          const request = pool.request();
           const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

          const updatedByUser = await User.getById(userId, req);

          request.input('document_type', sql.NVarChar(100), 'Items');
          request.input('document_no', sql.NVarChar(100), String(id));
          request.input('updated_date', sql.Date, updatedAt);
          request.input('updated_time', sql.Time, updatedAt);
          request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
          request.input('user_id', sql.Int, userId);
          request.input(
            'change_message',
            sql.NVarChar(sql.MAX),
            changes.join('; ')
          );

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

        return res.status(200).json({ 
          status: 'success', 
          message: result.output.message, 
          // data: itemsList
          data: updateData
        });
        
      } catch (error) {
        console.log(error);
        return res.status(500).json({ status: 'error', message: error.message });
      }
    });
  } catch (error) {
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
          `SELECT id, CONCAT(code, ' - ', name) as name from businesspartners as a where is_active=1 AND code1 = 'Supplier'`
        );
      const vendor_list = result17.recordset;

      const result18 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from item_groups as a where is_active=1`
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
          `SELECT a.id, a.name from manage_item_by as a where a.is_active=1`
        );
        
      const manage_itemby_list = result21.recordset;
      console.log('manage_itemby_list:', result21.recordset);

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
        (await getConnection(req)).request().query(`SELECT id, name, account_code, account_name, sort_order FROM accounting WHERE is_active=1`),
        // Add other dropdown data queries here
      ]);
      const accounting_list = result30[0].recordset;


      const warehouse_list = await WareHouse.getAll(req);
      const location_list = await Location.getAllDropDown(req);
      const department_list = await Department.getAllDropDown(req);
      const Spares = await Items.getSpares(req);

    const sub_group_1_list = await SubGroup1.getAllDropDown(req);
      const sub_group_2_list = await SubGroup2.getAllDropDown(req);
            const sub_group_3_list = await SubGroup3.getAllDropDown(req);


      var data = {
        sub_group_1_list,
        sub_group_2_list,
        sub_group_3_list,
        warehouse_list: warehouse_list,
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
        location_list: location_list,
        department_list: department_list,
        spares_list: Spares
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

const getItemDetailsById = async (item_id, req) => {
  try {

    const data = await Items.getById(item_id, req);
    if (!data) throw new Error('Data not found');
    if (data) {
      const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(item_id, req);
      // element.warehouse = warehouse;
      let warehouse_id = defaultwarehouse?.warehouse_id;
      console.log("warehouse_id:", warehouse_id);

      data.warehouse_id = warehouse_id;
      data.warehouse = await WareHouse.getById(warehouse_id, req);
      if (warehouse_id != "" && warehouse_id != undefined) {
        const stock_details = await Stocks.getStockById(item_id, warehouse_id, req);
        console.log("stock_details:", stock_details)
        data.stock_available = stock_details?.stock_available;
        data.item_cost = stock_details?.item_cost;
      }


      data.default_warehouse_id = defaultwarehouse?.warehouse_id;
      if (data.item_group_id) {
        const group_list = await ItemGroups.getById(data.item_group_id, req);
        data.itemgroups = group_list;
        const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(data.item_group_id, 4, req);
        console.log("itemgroupAccount:", itemgroupAccount)
        data.inventory_account_id = itemgroupAccount.ca_account_id;
      }
    }

    return data;

  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    throw error;
  }

}


const GetAllSpareItemDetails = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      const pool = await getConnection(req);
      const request = pool.request();
      request.input('ItemListedId', sql.Int, id);
      console.log("ItemListedId:", id);

      const result = await request.execute('dbo.GetSpareItemDetails'); // Make sure to use the updated procedure name

      // Result Set 1 → main item details
      const items = result.recordsets[0];

      // Result Set 2 → warehouse-wise stock (only warehouses with stock > 0)
      const warehouseStock = result.recordsets[1];

      console.log("items:", items);
      console.log("warehouseStock:", warehouseStock);

      // Build a lookup map: item_id → [warehouse stock rows]
      const stockMap = {};
      warehouseStock.forEach(row => {
        if (!stockMap[row.item_id]) stockMap[row.item_id] = [];
        stockMap[row.item_id].push({
          warehouse_id:    row.warehouse_id,
          warehouse_name:  row.warehouse_name,
          is_default:      row.is_default,
          stock_available: row.stock_available,
          item_cost:       row.item_cost,
        });
      });

      // Attach warehouse_stocks array to each item
      const enrichedItems = items.map(item => ({
        ...item,
        warehouse_stocks: stockMap[item.id] || [],
      }));

      res.status(200).json({ status: 'success', data: enrichedItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getByItemlistIdWithVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { item_listed, vendor_id } = req.params;
      
      const pool = await getConnection(req);
      const request = pool.request();
      
      request.input('ItemListedId', sql.Int, item_listed);
      request.input('VendorId', sql.Int, vendor_id);
      
      console.log("ItemListedId:", item_listed, "VendorId:", vendor_id);
      
      const result = await request.execute('dbo.GetItemDetailsWithVendor');
      const items = result.recordset;
      
      // console.log("items with vendor prices:", items);
      
      const groupIds = [...new Set(items.map(item => item.item_group_id).filter(Boolean))];
      
      
      const [itemGroupAccounts] = await Promise.all([
        ItemGroupsAccounting.getCAByGroupIds(groupIds, 4, req),
      ]);
      
      const accountMap = Object.fromEntries(itemGroupAccounts.map(a => [a.item_group_id, a]));
      
      // Enrich items with account data
      const enrichedItems = items.map(item => {
        return {
          ...item,
          accounts: accountMap[item.item_group_id] || null,
        };
      });
      
      res.status(200).json({ status: 'success', data: enrichedItems });
    });
  } catch (error) {
    console.error('Error in getByItemlistIdWithVendor:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getDetailsByItemCodes = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { itemCodes } = req.body;
      
      if (!itemCodes || !Array.isArray(itemCodes) || itemCodes.length === 0) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Item codes array is required' 
        });
      }
      
      const pool = await getConnection(req);
      const request = pool.request();
      
      
      const itemCodesString = itemCodes.join(',');
      request.input('ItemCodes', sql.NVarChar, itemCodesString);
      
    
      
      const result = await request.execute('dbo.GetItemDetailsByCodes');
      const items = result.recordset;
      
      res.status(200).json({ 
        status: 'success', 
        data: items,
        message: 'Item details fetched successfully'
      });
    });
  } catch (error) {
    console.error('Error in getDetailsByItemCodes:', error);
    res.status(500).json({ 
      status: 'error', 
      message: error.message 
    });
  }
};



const getItemSerialNumber = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { item_id, warehouse_id } = req.body;
      const items = await SerialnoSetup.getItemSerialNumber(item_id, warehouse_id, req);
      res.status(200).json({ status: 'success', data: items });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getItemBatchNumber = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { item_id, warehouse_id } = req.body;
      const items = await BatchesSetup.getItemBatchNumber(item_id, warehouse_id, req);
      res.status(200).json({ status: 'success', data: items });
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

            if (tableName !== 'items') {
                return res.status(400).json({ message: 'Unsupported table name' });
            }
            
            // Process and get results with status
            const result = await Items.insertExcelData(data, userId, req);
            
            // Generate Excel file with status column
            const outputExcelBuffer = await Items.generateExcelWithStatus(data, result.results);
            
            // Send Excel file as blob/buffer
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename=items_import_result_${Date.now()}.xlsx`);
            res.setHeader('Content-Length', outputExcelBuffer.length);
            res.send(outputExcelBuffer);
        });
    } catch (error) {
        console.error('Error uploading items data:', error);
        res.status(500).json({ message: 'Failed to upload items data' });
    }
};


const getWarehouseStocksByItemId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { itemId } = req.params;
            
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('ItemId', sql.Int, itemId)
                .execute('GetWarehouseStocksByItemId');
            
            const warehouseStocks = result.recordset.map(row => ({
                warehouse_id: row.warehouse_id,
                warehouse_name: row.warehouse_name,
                is_default: row.is_default || 0,
                stock_available: row.stock_available || 0,
                item_cost: row.item_cost || 0
            }));
            
            res.status(200).json({ 
                status: 'success', 
                data: warehouseStocks 
            });
        });
    } catch (error) {
        console.error('Error fetching warehouse stocks:', error);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    }
};

const uploadImage = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const multerUpload = upload.single('product_image_url');
      
      multerUpload(req, res, async (err) => {
        if (err) {
          return res.status(400).json({ status: 'error', message: err.message });
        }
        
        if (!req.file) {
          return res.status(400).json({ status: 'error', message: 'No file uploaded' });
        }
        
    
        res.status(200).json({
          status: 'success',
          data: { 
            image_path: req.file.path,
            image_url: `/uploads/items/${req.file.filename}`
          }
        });
      });
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getSearchList = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      
      // ✅ Only item_no and name — these are the only fields used in fetchSuggestions()
      const result = await pool.request().query(`
        SELECT 
          i.item_no,
          i.name
        FROM items i
        WHERE 1=1
        ORDER BY i.item_no ASC
      `);

      // ✅ Keep same response format so frontend fetchSuggestions() works unchanged
      res.status(200).json(result.recordset);
    });
  } catch (error) {
    console.error('getSearchList Error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};



module.exports = {
  getAll,
  getId,
  addNew,
  update,
  getDropdownData,
  getByItemlistId,
  getByItemGroupId,
  getByExculdeItemGroupId,
  getByMachineExculdeItemGroupId,
  getItemCostById,
  getByVehcileExculdeItemGroupId,
  getStockByWarehouse,
  getStockByFuelType,
  getItemDetailsById,

  getByItemlistId_New,
  getByItemlistId_BOM,
  getByItemlistId_OperationOnly,
  getByItemlistId_BOMOnly,
  GetAllItemDetails,
  getAllSalesOrders,
  getByItemlistIdWithVendor,
  getItemSerialNumber,
  getDetailsByItemCodes,
  getItemBatchNumber,
  uploadexcel,
  getWarehouseStocksByItemId,
  uploadImage,
  getSearchList,
  getHistory,
  GetAllSpareItemDetails
}