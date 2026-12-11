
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

const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseIndentItems = require('../models/PurchaseIndentItems');
const PurchaseIndent = require('../models/PurchaseIndent');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Department = require('../models/Department');
const WareHouse = require('../models/WareHouse');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const SalesOrder = require('../models/SalesOrder');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const document_type = "Purchase Indent";
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const nextItem = await DocumentNumbering.getByDocIdType(42, null, req); data.branch_id
      if (nextItem) {
        data.indent_no = nextItem;
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      console.log('Starting transaction...');

      const id = await PurchaseIndent.create(data, req, transaction);
      const result2 = await PurchaseIndentItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_indent', id, attachmentIds, req, transaction);
      }
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      console.log("approvalDetails:", approvalDetails);
      if (approvalDetails) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
            console.log("stage_authorizer:", stage_authorizer)
            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);

              for (let index = 0; index < stage_authorizer.length; index++) {
                const element = stage_authorizer[index];
                const msgData = {
                  "from_id": userId,
                  "to_id": element.authorizer_id,
                  "subject": "Request for Document Approval ",
                  "message": "Request for Document Approval in " + document_type,
                  "sender_type": "User",
                  "message_type": "Approval",
                  "document_type": "Approval",
                  "document_ids": document_ids
                }
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await PurchaseIndent.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        //await DocumentNumbering.updateNextNo(42, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(42, null, req, transaction);
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Indent created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};


const getAllDetails = async (stat, req) => {
  const activity = await PurchaseIndent.getAll(stat, req);
  // for (let index = 0; index < activity.length; index++) {
  //   const element = activity[index];
  //   const category = await VehicleCategory.getById(element.category_id);
  //   element.category = category;
  //   const location = await Location.getById(element.location_id);
  //   element.location = location;

  // }
  return activity;
}

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseIndent = await getAllDetails('All', req);
      //const purchaseIndent = await PurchaseIndent.getAll();
      res.status(200).json({ status: 'success', data: purchaseIndent });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByStatusOpen = async (req, res) => {
  try {

    const purchaseIndent = await getAllDetails('Open', req);
    res.status(200).json({ status: 'success', data: purchaseIndent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseIndent = await PurchaseIndent.getById(id, req);
      if (purchaseIndent) {
        const supplier = await BusinessPartner.getById(purchaseIndent.supplier_id, req);
        purchaseIndent.supplier = supplier;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseIndent.vendor_id);
        // vendor.contactPersons = contactPersons;
        const sales_order = await SalesOrder.getById(purchaseIndent.sales_order_id, req);
        purchaseIndent.sales_order = sales_order;

        const requestedBy = await Employee.getById(purchaseIndent.requested_by, req);
        purchaseIndent.requestedBy = requestedBy;
        const preferedBy = await Employee.getById(purchaseIndent.prefered_by, req);
        purchaseIndent.preferedBy = preferedBy;
        const bp_project = await BpProject.getById(purchaseIndent.bp_project_id, req);
        purchaseIndent.bp_project = bp_project;
        const items = await PurchaseIndentItems.getByParentId(id, req);

        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const uom = await UomGroup.getById(element.uom_code, req);
          element.uom_name = uom?.name;
          const tax = await TaxGroups.getById(element.tax_code, req);
          element.tax_name = tax?.name;
          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center_code = cost_center?.cost_center || '';
          element.cost_center_name = cost_center?.name || '';
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse_name = warehouse?.name;


        }
        purchaseIndent.items = items;
        const attachments_list = await Files.getByParentId('purchase_indent', id, req);
        purchaseIndent.attachments_list = attachments_list;

        res.status(200).json({ status: 'success', data: purchaseIndent });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Indent not found' });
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
      const purchaseIndent = await PurchaseIndent.getLastItem(req);
      let nextItem = 1;
      if (purchaseIndent) {
        nextItem = purchaseIndent.indent_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware
//       const result = await PurchaseIndent.update(id, data, req);
//       const result2 = await PurchaseIndentItems.insertMultiple(id, data.items, userId, req);
//       //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       if (id) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         const result4 = await Files.updateParentId('purchase_indent', id, attachmentIds, req);
//       }

//       const now = new Date();
//       now.setMonth(now.getMonth() - 1);
//       const startDate = now.toISOString().slice(0, 10);

//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Indent updated successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      let userId = req.user.id;
      data.updated_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const oldParent = await PurchaseIndent.getById(id, req);
      const oldItems = await PurchaseIndentItems.getByParentId(id, req);
      oldParent.items = oldItems;

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting purchase indent items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseIndentItems.delete(itemId, req, transaction);
        }
      }

      const result = await PurchaseIndent.update(id, data, req, transaction);

      const activeItems = data.items.filter(item => 
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseIndentItems.insertMultiple(id, activeItems, userId, req, transaction);

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_indent', id, attachmentIds, req, transaction);
      }

      const logData = {
        parent_id: id,
        action: "Update",
        description: `Purchase Indent No: ${data.indent_no} updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      // await PurchaseIndentLog.create(logData, req);

      await transaction.commit();
      console.log('Purchase Indent transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Indent updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Indent transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseIndent.delete(id, req);
      await PurchaseIndentItems.delete(id, req);
      const result = await PurchaseIndent.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Indent deleted successfully', data: result });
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
      await PurchaseIndentItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase intent items deleted successfully' });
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
      const location_list = await Location.getAllgetAllDropDown(req);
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
        tax_group_list,
        location_list,
        department_list,
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}
const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body.item_id;
      const intent_type = req.body.intent_type;
      const parent_id = orderIds[0];
      console.log(orderIds, intent_type);
      const parentData = await PurchaseIndent.getById(parent_id, req);
if(parentData){
  const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
}
      const items = await PurchaseIndentItems.getBySelectedId(orderIds, intent_type, req);
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        const itemsMaster = await Items.getById(element.item_id, req);
        element.item_name = itemsMaster.name;
        element.uom_code = itemsMaster.uom_group_id;
        element.unit_price = itemsMaster.unit_price;
        element.tax_code = itemsMaster.p_tax_group_id;
        const cost_center = await CostCenter.getById(element.cost_center_id, req);
        element.cost_center = cost_center;
        element.cost_center_code = cost_center?.cost_center || '';
        element.cost_center_name = cost_center?.name || '';
      }
      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByIntentType = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { type } = req.params;
      console.log(type);

      const items = await PurchaseIndentItems.getByIntentType(type, req);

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

  const data = await PurchaseIndent.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  console.log("data:", data);
  return data;
}


const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseIndent.getAllSearch(dataFilter, req);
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
      const purchaseIndent = await PurchaseIndent.getSearchDocumentNo(document_no, req);
      if (purchaseIndent) {
        const supplier = await BusinessPartner.getById(purchaseIndent.supplier_id, req);
        purchaseIndent.supplier = supplier;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseIndent.vendor_id);
        // vendor.contactPersons = contactPersons;

        const requestedBy = await Employee.getById(purchaseIndent.requested_by, req);
        purchaseIndent.requestedBy = requestedBy;
        const bp_project = await BpProject.getById(purchaseIndent.bp_project_id, req);
        purchaseIndent.bp_project = bp_project;
        const items = await PurchaseIndentItems.getByParentId(purchaseIndent.id, req);
        purchaseIndent.items = items;
        const attachments_list = await Files.getByParentId('purchase_indent', purchaseIndent.id, req);
        purchaseIndent.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: purchaseIndent });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}



const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseIndent.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseIndent.cancelEntry(id, userId, req);

      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Indent cancelled successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseIndent.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Indent closed successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  getBySelectedId,
  getByIntentType,
  search,
  searchDocumentNo,
  cancelEntry,
  closeEntry,
  getByStatusOpen,
  getFirstLastNextPrevDocumentNo
};
