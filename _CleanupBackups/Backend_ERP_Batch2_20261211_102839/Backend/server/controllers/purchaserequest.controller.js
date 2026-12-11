
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const SalesOrderItems = require('../models/SalesOrderItems');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const SalesDelivery = require('../models/SalesDelivery');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const PurchaseRequest = require('../models/PurchaseRequest');
const PurchaseRequestItems = require('../models/PurchaseRequestItems');
const Branch = require('../models/Branch');
const Department = require('../models/Department');
const TaxGroups = require('../models/TaxGroups');
const User = require('../models/User');
const Files = require('../models/Files');
const WareHouse = require('../models/WareHouse');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const UsersBranch = require('../models/UsersBranch');
const document_type = "Purchase Request";
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const id = await PurchaseRequest.create(data, req);
      const result2 = await PurchaseRequestItems.insertMultiple(id, data.items, userId, req);
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_request', id, attachmentIds, req);
      }
      const menu_id = await MenuSettings.getIdByName(document_type, req)
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails.template_id != null) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;

        await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
        await PurchaseRequest.updateParentStatus(id, 'Pending', userId, req);

        const authorizer_ids = approvalDetails.authorizer_ids.split(",");
        if (authorizer_ids.length > 0) {
          for (let index = 0; index < authorizer_ids.length; index++) {
            const element = authorizer_ids[index];
            const msgData = {
              "from_id": userId,
              "to_id": element,
              "subject": "Request for Document Approval ",
              "message": "Request for Document Approval in " + document_type,
              "sender_type": "User",
              "message_type": "Approval",
              "document_type": "Approval",
              "document_ids": id
            }
            await Message.insert(msgData, req);
          }
        }
      }
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({ status: 'success', message: 'Purchase Request created successfully', data: result1 });
    });
  } catch (error) {
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseRequest = await PurchaseRequest.getAll(req);
      for (let index = 0; index < purchaseRequest.length; index++) {
        const element = purchaseRequest[index];
        element.items = await PurchaseRequestItems.getByRequestId(element.id, req);
      }
      res.status(200).json({ status: 'success', data: purchaseRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseRequest = await PurchaseRequest.getById(id, req);
      if (purchaseRequest) {
        const owner = await Employee.getById(purchaseRequest.owner_id, req);
        purchaseRequest.owner = owner;
        let requester;
        if (purchaseRequest.requester_type == "User") {
          requester = await User.getById(purchaseRequest.requester_id, req);
        }
        else if (purchaseRequest.requester_type == "Employee") {
          requester = await Employee.getById(purchaseRequest.requester_id, req);
        }
        purchaseRequest.requester = requester;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseRequest.customer_id);
        // customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseRequest.bp_project_id, req);


        purchaseRequest.bp_project = bp_project;
        const items = await PurchaseRequestItems.getByRequestId(id, req);
        for (let i = 0; i < items.length; i++) {
          const element = items[i];
          element.vendor = await BusinessPartner.getById(element.vendor_id, req);
        }


        purchaseRequest.items = items;
        const attachments_list = await Files.getByParentId('purchase_request', id, req);
        purchaseRequest.attachments_list = attachments_list;

        res.status(200).json({ status: 'success', data: purchaseRequest });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Request not found' });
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
      const purchaseRequest = await PurchaseRequest.getLastItem(req);
      let nextItem = 1;
      if (purchaseRequest) {
        nextItem = purchaseRequest.request_no + 1;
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
      data.updated_by = userId // Assuming you have user authentication middleware
      const result = await PurchaseRequest.update(id, data, req);
      const result2 = await PurchaseRequestItems.insertMultiple(id, data.items, userId, req);
      // const result3 = await SalesOrderItems.updateStatus(data.items, userId);
      const menu_id = await MenuSettings.getIdByName(document_type, req)
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails.template_id != null) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;

        await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
        // await PurchaseRequest.updateParentStatus(id, 'Pending', userId);
      }
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Request updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseRequest.delete(id, req);
      await PurchaseRequestItems.delete(id, req);
      const result = await PurchaseRequest.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Request deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log(id);
      //await PurchaseEnquiry.delete(id);
      await PurchaseRequestItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase request items deleted successfully' });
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
      const branch_list = await Branch.getAllDropDown(req);
      const department_list = await Department.getAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
        warehouse_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        branch_list,
        department_list,
        tax_group_list,
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseRequest.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const company = await UsersBranch.getByBranchId(element.branch_id, req);
        element.company_name = company?.company_name || ''
      }
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const purchaseRequest = await PurchaseRequest.getSearchDocumentNo(document_no, req);
      if (purchaseRequest) {
        const owner = await Employee.getById(purchaseRequest.owner_id, req);
        purchaseRequest.owner = owner;
        let requester;
        if (purchaseRequest.requester_type == "User") {
          requester = await User.getById(purchaseRequest.requester_id, req);
        }
        else if (purchaseRequest.requester_type == "Employee") {
          requester = await Employee.getById(purchaseRequest.requester_id, req);
        }
        purchaseRequest.requester = requester;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseRequest.customer_id);
        // customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseRequest.bp_project_id, req);


        purchaseRequest.bp_project = bp_project;
        const items = await PurchaseRequestItems.getByRequestId(purchaseRequest.id, req);
        for (let i = 0; i < items.length; i++) {
          const element = items[i];
          element.vendor = await BusinessPartner.getById(element.vendor_id, req);
        }


        purchaseRequest.items = items;
        const attachments_list = await Files.getByParentId('purchase_request', purchaseRequest.id, req);
        purchaseRequest.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: purchaseRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseRequest.cancelEntry(id, userId, req);

      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Request cancelled successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseRequest.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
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

  const data = await PurchaseRequest.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  console.log("data:", data);
  return data;
}


module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  search,
  searchDocumentNo,
  cancelEntry,
  getFirstLastNextPrevDocumentNo
};
