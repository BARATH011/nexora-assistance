const { verifyToken } = require('../middleware/authJwt');
const BillMaterial = require('../models/BillMaterial');
const BillMaterialItem = require('../models/BillMaterialItem');
const BpProject = require('../models/BpProject');
const ComponentRouting = require('../models/ComponentRouting');
const ComponentRoutingItems = require('../models/ComponentRoutingItems');
const Items = require('../models/Items');
const SalesOrder = require('../models/SalesOrder');
const SalesOrderItems = require('../models/SalesOrderItems');

// Create a new BillMaterial
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);
     
 
      const id = await BillMaterial.create(data, req);
      const result2 =await BillMaterialItem.insertOrUpdateMultiple(id, data.items, userId, req)
      
      const billMaterials = await BillMaterial.getAll(req);
      res.status(201).json({ status: 'success', id, message: 'BillMaterial created successfully', data: billMaterials });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all BillMaterials
const getAll = async (req, res) => {
  try {
    const billMaterials = await BillMaterial.getAll(req);
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getByBomType = async (req, res) => {
  try {
    const {bom_type} = req.body;
    const billMaterials = await BillMaterial.getByBomType(bom_type, req);
    for (let index = 0; index < billMaterials.length; index++) {
      const element = billMaterials[index];
      element.bom_items = await BillMaterialItem.getByBomId(element.id, req);
      const routing_details = await ComponentRouting.getByItemId(element.product_id, req);
      
      const routing = [];
      for (let index1 = 0; index1 < routing_details.length; index1++) {
        const element1 = routing_details[index1];
        const routing_items = await ComponentRoutingItems.getByRoutingId(element1.id, req);
        
        routing.push(...routing_items);
      }
      element.routing = routing;

      const order_details = await SalesOrderItems.getByItemId(element.product_id, req);
      element.order_details = order_details;
    }
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCRMType = async (req, res) => {
  try {
    const {bom_type} = req.body;
    const billMaterials = await BillMaterial.getByCRMType(bom_type, req);
    for (let index = 0; index < billMaterials.length; index++) {

      
      const element = billMaterials[index];
      console.log(element.routing_no)
      // element.bom_items = await BillMaterialItem.getByBomId(element.id, req);
      element.bom_items = await ComponentRouting.getByCRMBomId(element.routing_no, req);
      const routing_details = await ComponentRouting.getByItemId(element.product_id, req);
      
      const routing = [];
      for (let index1 = 0; index1 < routing_details.length; index1++) {
        const element1 = routing_details[index1];
        const routing_items = await ComponentRoutingItems.getByRoutingId(element1.id, req);
        
        routing.push(...routing_items);
      }
      element.routing = routing;

      const order_details = await SalesOrderItems.getByItemId(element.product_id, req);
      element.order_details = order_details;
    }
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all BillMaterials
const findAll = async (req, res) => {
  try {
    const billMaterials = await BillMaterialItem.getAll(req);
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
//get_Bom_List

const get_Bom_List = async (req, res) => {
 

  try {
    const { id } = req.params;
    const billMaterials = await BillMaterialItem.GetBomList(id, req);
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }

};

const findItems = async (req, res) => {
  try {
    const data = req.body;
    const billMaterials = await BillMaterialItem.findItems(data, req);
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get BillMaterial by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const billMaterial = await BillMaterial.getById(id, req);
    if (billMaterial) {
        billMaterial.product = await Items.getById(billMaterial.product_id, req);
        billMaterial.bp_project = await BpProject.getById(billMaterial.bp_project_id, req);
        billMaterial.items = await BillMaterialItem.getByBomId(billMaterial.id, req);
      res.status(200).json({ status: 'success', data: billMaterial });
    } else {
      res.status(404).json({ status: 'error', message: 'BillMaterial not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a BillMaterial by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

    //   const existingBillMaterial = await BillMaterial.getByCode(data.code);
    //   if (existingBillMaterial && existingBillMaterial.id !== parseInt(id)) {
    //     return res.status(201).json({
    //       status: 'error',
    //       message: `BillMaterial with code '${data.code}' already exists.`
    //     });
    //   }
 
      await BillMaterial.update(id, data, req);
      if(data.items)
      {
        await BillMaterialItem.insertOrUpdateMultiple(id, data.items, user_id, req)
      }
      const billMaterials = await BillMaterial.getAll(req);
      res.status(201).json({ status: 'success', message: 'BillMaterial updated successfully', data: billMaterials });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a BillMaterial by ID
const deleteBillMaterial = async (req, res) => {
  try {
    const { id } = req.params;
    await BillMaterial.delete(id, req);
    res.status(200).json({ status: 'success', message: 'BillMaterial deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const nextItem = await BillMaterial.getLastItem(req);
      // let nextItem = 1;
      // if (salesOrder) {
      //   nextItem = salesOrder.order_no + 1;
      // }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const productIds = req.body.product_ids;
      const bom_type = req.body.bom_type;
      console.log(productIds);
      const parent_id = productIds[0];
     // const parentData = await BillMaterial.getByProductIds(productIds, req);
let parentData = {};
      const items = await BillMaterialItem.getBySelectedId(productIds, bom_type, req);

      if (items) {
        // for (let index = 0; index < items.length; index++) {
        //   const element = items[index];
        //   const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4, req);
        //   console.log("itemgroupAccount:", itemgroupAccount)
        //   element.inventory_account_id = itemgroupAccount.ca_account_id;
        //   console.log(" element.inventory_account_id:", element.inventory_account_id);
        //   const accounts = await ChartAccount.getById(element.inventory_account_id, req);
        //   element.accounts = accounts || [];

        //   const cost_center = await CostCenter.getById(element.cost_center_id, req);
        //   element.cost_center = cost_center;
        //   element.cost_center_name = cost_center?.name || '';

        // }

        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'JobWork order items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteBillMaterial,
  getNextItem,
  findAll,
  findItems,
  getByBomType,
  get_Bom_List,
  getByCRMType,
  getBySelectedId
};
