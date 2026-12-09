const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const JobWorkOrder = require('../models/JobWorkOrder');
const JobWorkOrderItems = require('../models/JobWorkOrderItems');
const JobWorkBomItems = require('../models/JobWorkBomItems');
const DocumentNumbering = require('../models/DocumentNumbering');

const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');

const document_type = "Job Work Orders";

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(4176, null, req);
      if (nextItem) {
        data.job_work_order_no = nextItem;
      }


      const id = await JobWorkOrder.create(data, req, transaction);

      // Insert job work order items
      if (data.items && data.items.length > 0) {
        await JobWorkOrderItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Insert BOM details if exists
      const bomDetails = data.items
        .filter(item => item.item_id && item.item_id !== '')
        .flatMap(item => item.bom_details || []) // Use flatMap to flatten the array
        .filter(bom => bom); // Remove any null/undefined entries


      if (bomDetails && bomDetails.length > 0) {
        await JobWorkBomItems.insertOrUpdateMultiple(id, bomDetails, userId, req, transaction);
      }

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('job_work_order', id, attachmentIds, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Job Work Order created successfully',
        data: { id: id, job_work_order_no: data.job_work_order_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating job work order:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating job work order"
    });
  }
};


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobWorkOrders = await JobWorkOrder.getAll(req);
      console.log("jobWorkOrders", jobWorkOrders);

      res.status(200).json({ status: 'success', data: jobWorkOrders });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobWorkOrder.getAllSearch(dataFilter, req);

      res.status(200).json({
        status: 'success',
        data: data
      });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const jobWorkOrder = await JobWorkOrder.getById(id, req);

      if (jobWorkOrder) {
        jobWorkOrder.customer = await BusinessPartner.getById(jobWorkOrder.company_code, req);
        const items = await JobWorkOrderItems.getByOrderId(id, req);
        jobWorkOrder.items = items;

        const bomItems = await JobWorkBomItems.getByOrderId(id, req);
        jobWorkOrder.bom_items = bomItems;


        if (jobWorkOrder.vendor_id) {
          const vendor = await BusinessPartner.getById(jobWorkOrder.vendor_id, req);
          jobWorkOrder.vendor = vendor;
        }


        if (jobWorkOrder.prepared_by) {
          const preparedBy = await Employee.getById(jobWorkOrder.prepared_by, req);
          jobWorkOrder.preparedBy = preparedBy;
        }

        const attachments_list = await Files.getByParentId('job_work_order', id, req);
        jobWorkOrder.attachments_list = attachments_list;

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
      const jtype = req.body.type;
      console.log(orderIds);
      const parent_id = orderIds[0];
      const parentData = await JobWorkOrder.getById(parent_id, req);

      const items = await JobWorkOrderItems.getBySelectedId(orderIds, jtype, req);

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
  let transaction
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

      await JobWorkOrder.update(id, data, req, transaction);
      if (data.items) {
        await JobWorkOrderItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);

        const bomDetails = data.items
          .filter(item => item.item_id && item.item_id !== '')
          .flatMap(item => item.bom_details || []) // Use flatMap to flatten the array
          .filter(bom => bom); // Remove any null/undefined entries


        if (bomDetails && bomDetails.length > 0) {
          await JobWorkBomItems.insertOrUpdateMultiple(id, bomDetails, userId, req, transaction);
        }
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

  const data = await JobWorkOrder.getAllSearch(dataFilter, req);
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
      const oldItems = await JobWorkOrderItems.getById(id, req);
      console.log(oldItems);
      const oldParent = await JobWorkOrder.getById(oldItems.order_id, req);

      //oldParent.items = oldItems;
      //await PurchaseEnquiry.delete(id);
      await JobWorkOrderItems.delete(id, req);
      // const logData = {
      //   parent_id: oldItems.order_id,
      //   action: "Delete",
      //   description: "Job work order No : " + oldParent.order_no + " delete the item " + id + ".",
      //   // description : JSON.stringify(changeLog, null, 2),
      //   created_by: userId
      // };
      // await PurchaseOrderLog.create(logData, req);
      res.status(200).json({ status: 'success', message: 'Purchase order items deleted successfully' });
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