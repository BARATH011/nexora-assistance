const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const JobWorkDelivery = require('../models/JobWorkDelivery');
const JobWorkDeliveryItems = require('../models/JobWorkDeliveryItems');
const JobWorkDeliveryBomItems = require('../models/JobWorkDeliveryBomItems');
const DocumentNumbering = require('../models/DocumentNumbering');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const JobWorkOrder = require('../models/JobWorkOrder');
const JobWorkOrderItems = require('../models/JobWorkOrderItems');

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("Job Work Delivery data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();


      const nextItem = await DocumentNumbering.getByDocIdType(4177, null, req);
      if (nextItem) {
        data.job_delivery_no = nextItem;
      }

      const id = await JobWorkDelivery.create(data, req, transaction);

      // Insert job work delivery items
      if (data.items && data.items.length > 0) {
        await JobWorkDeliveryItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
        await JobWorkOrderItems.updateDeliveryStatus(data.items, userId, req, transaction);
      }

      // Insert BOM details if exists
      // if (data.bom_details && data.bom_details.length > 0) {
      //   await JobWorkDeliveryBomItems.insertMultiple(id, data.bom_details, userId, req, transaction);
      // }


      if (id) {
        await DocumentNumbering.updateNextNo(4177, null, req, transaction);
      }

      await transaction.commit();
      console.log('Job Work Delivery transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Job Work Delivery created successfully',
        data: { id: id, job_delivery_no: data.job_delivery_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating job work delivery:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating job work delivery"
    });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobWorkDelivery.getAllSearch(dataFilter, req);

      res.status(200).json({
        status: 'success',
        data: data
      });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobWorkOrders = await JobWorkDelivery.getAll(req);
      console.log("jobWorkOrders", jobWorkOrders);

      res.status(200).json({ status: 'success', data: jobWorkOrders });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const jobWorkOrder = await JobWorkDelivery.getById(id, req);

      if (jobWorkOrder) {
        jobWorkOrder.customer = await BusinessPartner.getById(jobWorkOrder.company_code, req);
        jobWorkOrder.job_workorder = await JobWorkOrder.getById(jobWorkOrder.job_work_order_id, req);
        const items = await JobWorkDeliveryItems.getByOrderId(id, req);
        jobWorkOrder.items = items;

        // const bomItems = await JobWorkDeliveryBomItems.getByOrderId(id, req);
        jobWorkOrder.bom_items = [];//bomItems;
        if (jobWorkOrder.prepared_by) {
          const preparedBy = await Employee.getById(jobWorkOrder.prepared_by, req);
          jobWorkOrder.preparedBy = preparedBy;
        }

        res.status(200).json({ status: 'success', data: jobWorkOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Work Order not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body.orderId;
      console.log(orderIds);
      const parent_id = orderIds[0];
      const parentData = await JobWorkDelivery.getById(parent_id, req);

      const items = await JobWorkDeliveryItems.getBySelectedId(orderIds, req);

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


const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware


      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      //   const existingBillMaterial = await BillMaterial.getByCode(data.code);
      //   if (existingBillMaterial && existingBillMaterial.id !== parseInt(id)) {
      //     return res.status(201).json({
      //       status: 'error',
      //       message: `BillMaterial with code '${data.code}' already exists.`
      //     });
      //   }

      await JobWorkDelivery.update(id, data, req, transaction);
      if (data.items) {
        console.log(data.items);
        await JobWorkDeliveryItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allReceipts = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Job Work Order Updated successfully',
        data: allReceipts
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getAllSearchDetails = async (req, res) => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const startDate = now.toISOString().slice(0, 10);

  let dataFilter = {
    search_based_on: '',
    search: '',


    startDate: startDate,
    endDate: new Date().toISOString().slice(0, 10),
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };

  const data = await JobWorkDelivery.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }
  console.log("data:", data);
  return data;
}


const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const oldItems = await JobWorkDeliveryItems.getById(id, req);
      console.log(oldItems);
      const oldParent = await JobWorkDelivery.getById(oldItems.order_id, req);

      //oldParent.items = oldItems;
      //await PurchaseEnquiry.delete(id);
      await JobWorkDeliveryItems.delete(id, req);
      // const logData = {
      //   parent_id: oldItems.order_id,
      //   action: "Delete",
      //   description: "Job work order No : " + oldParent.order_no + " delete the item " + id + ".",
      //   // description : JSON.stringify(changeLog, null, 2),
      //   created_by: userId
      // };
      // await PurchaseOrderLog.create(logData, req);
      res.status(200).json({ status: 'success', message: 'Jobwork Delivery items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



module.exports = {
  create,
  getAll,
  search,
  getById,
  getBySelectedId,
  update,
  deleteItem

}