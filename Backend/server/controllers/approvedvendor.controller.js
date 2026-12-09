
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
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const Currency = require('../models/Currency');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const PurchaseQuotationItems = require('../models/PurchaseQuotationItems');
const ApprovedVendor = require('../models/ApprovedVendor');
const ApprovedVendorItems = require('../models/ApprovedVendorItems');
const TaxGroups = require('../models/TaxGroups');
const Location = require('../models/Location');
const WareHouse = require('../models/WareHouse');
const Files = require('../models/Files');

const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const data = req.body;
        let userId = req.user.id;
        data.created_by = userId; // Assuming you have user authentication middleware
        console.log("data:", data.items);
        const id = await ApprovedVendor.create(data, req);
        const result2 = await ApprovedVendorItems.insertMultiple(id, data.items, userId, req);
         
        //const result1 = await ApprovedVendor.getAll();
        const approvedVendor = await getAllDetails(req);
        res.status(201).json({ status: 'success', message: 'Approved Vendor created successfully', data: approvedVendor});
    });
  } catch (error) {
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

async function getAllDetails(req){
  const approvedVendor = await ApprovedVendor.getAll(req);
  for (let index = 0; index < approvedVendor.length; index++) {
    const element = approvedVendor[index];
    element.party = await BusinessPartner.getById(element.party_id, req);
    element.preferedBy = await Employee.getById(element.prefered_by, req);
    element.locations = await Location.getById(element.location_id, req);
  }
  return approvedVendor;
}

const getAll = async (req, res) => { 
  try {
    await verifyToken(req, res, async () => {
        // const approvedVendor = await ApprovedVendor.getAll();
        // for (let index = 0; index < approvedVendor.length; index++) {
        //   const element = approvedVendor[index];
        //   element.party = await BusinessPartner.getById(element.party_id);
        //   element.preferedBy = await Employee.getById(element.prefered_by);
        //   element.locations = await Location.getById(element.location_id);
        // }
        const approvedVendor = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: approvedVendor });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const { id } = req.params;
        const approvedVendor = await ApprovedVendor.getById(id, req);
      //  const owner = await Employee.getById(approvedVendor.owner_id, req);
        const party = await BusinessPartner.getById(approvedVendor.party_id, req);
      //  const contactPersons = await BPContactPerson.getByBpId(approvedVendor.vendor_id, req);
      //  vendor.contactPersons = contactPersons;
       const preferedBy = await Employee.getById(approvedVendor.prefered_by, req);
       const checkedBy = await Employee.getById(approvedVendor.checked_by, req);
        approvedVendor.checkedBy = checkedBy;
       approvedVendor.party = party;
        approvedVendor.preferedBy = preferedBy;
        const items = await ApprovedVendorItems.getByOrderId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          element.warehouses = await WareHouse.getById(element.warehouse_id, req);
        }
        approvedVendor.items = items;
        const attachments_list = await Files.getByParentId('approved_vendor', id, req);
        approvedVendor.attachments_list = attachments_list;
        if (approvedVendor) {
        res.status(200).json({ status: 'success', data: approvedVendor });
        } else {
        res.status(404).json({ status: 'error', message: 'Vendor not found' });
        }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getNextItem = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
          const { id } = req.params;
          const approvedVendor = await ApprovedVendor.getLastItem(req);
          let nextItem = 1;
          if (approvedVendor) {
           nextItem =  approvedVendor.order_no+1;
          }
         
          
          res.status(200).json({ status: 'success', data: nextItem });
          
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };

const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
    const { id } = req.params;
    const data = req.body;
    let userId = req.user.id;
    data.updated_by = userId; // Assuming you have user authentication middleware
    const result = await ApprovedVendor.update(id, data, req);
      const result2 = await ApprovedVendorItems.insertMultiple(id, data.items, userId, req)
   //   const result3 = await PurchaseQuotationItems.updateStatus(data.items, userId, req);
    const result1 = await getAllDetails();
    res.status(201).json({ status: 'success', message: 'Approved Vendor updated successfully', data: result1});
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
    const { id } = req.params;
    await ApprovedVendor.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Approved Vendor deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getDropdownData = async (req, res) => {  
    try {
      // Call the verifyToken middleware to authenticate the request
      await verifyToken(req, res, async () => {
        const payment_terms_list = await PaymentTerm.getAllDropDown(req);
        const sales_emp_list = await Employee.getAllDropDown(req);
        const cost_center_list = await CostCenter.getAllDropDown(req);
        const uom_group_list = await UomGroup.getAllDropDown(req);
        const item_list = await Items.getAllDropDown(req);
        const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
        const location_list = await Location.getAll(req);
          const currency_list = await Currency.getAllDropDown(req);
         var data = {
             
             sales_emp_list ,
             payment_terms_list,
             cost_center_list,
             uom_group_list,
             item_list,
             tax_group_list,
             location_list,
             currency_list
         }
        res.status(200).json({ status: 'success',   data : data });
      });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
}

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
        const approvedVendor = await ApprovedVendor.getByCustomerId(id, req);
        res.status(200).json({ status: 'success', data: approvedVendor });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const orderIds = req.body;
        console.log(orderIds);
        
        const items = await ApprovedVendorItems.getBySelectedId(orderIds, req);
        
        if (items) {
        res.status(200).json({ status: 'success', data: items });
        } else {
        res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
        }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByVendorId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { vendorId } = req.params;
      
   
      const approvedVendor = await ApprovedVendor.getByVendorId(vendorId, req);
      
      if (!approvedVendor) {
        return res.status(200).json({ 
          status: 'error', 
          message: 'Vendor is not an approved vendor' 
        });
      }
      
      // Get items for this approved vendor
      const items = await ApprovedVendorItems.getByOrderId(approvedVendor.id, req);
      
      // Enhance items with additional details
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        // Get warehouse details
        if (element.warehouse_id) {
          element.warehouses = await WareHouse.getById(element.warehouse_id, req);
        }
        // Get item details
        if (element.item_id) {
          const itemDetails = await Items.getById(element.item_id, req);
          element.item_name = itemDetails?.name;
          element.uom_group_id = itemDetails?.uom_group_id;
        }
      }
      
      const response = {
        ...approvedVendor,
        items: items
      };
      
      res.status(200).json({ 
        status: 'success', 
        data: response,
        message: 'Approved vendor found'
      });
    });
  } catch (error) {
    console.error('Error in getByVendorId:', error);
    res.status(500).json({ 
      status: 'error', 
      message: error.message || 'An unexpected error occurred' 
    });
  }
};


module.exports = {
  create,
  getDropdownData,
  getBySelectedId,
  getByCustomerId,
  getAll,
  getById,
  update,
  deleteSE,
  getNextItem,
  getByVendorId
};
