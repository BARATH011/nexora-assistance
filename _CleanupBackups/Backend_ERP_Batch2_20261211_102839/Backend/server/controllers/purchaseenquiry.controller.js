const PurchaseEnquiry = require('../models/PurchaseEnquiry');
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
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const PurchaseEnquirySupplier = require('../models/PurchaseEnquirySupplier');
const WareHouse = require('../models/WareHouse');
const FreightCharges = require('../models/FreightCharges');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const PurchaseIndentItems = require('../models/PurchaseIndentItems');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const document_type = "Purchase Enquiry";
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const nextItem = await DocumentNumbering.getByDocIdType(43, null, req); //data.branch_id
      if (nextItem) {
        data.enquiry_no = nextItem;
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      console.log('Starting transaction...');
      const id = await PurchaseEnquiry.create(data, req, transaction);
      const result2 = await PurchaseEnquiryItems.insertMultiple(id, data.items, userId, req, transaction)
      if (data.suppliers.length > 0) {
        const result3 = await PurchaseEnquirySupplier.insertMultiple(id, data.suppliers, userId, req, transaction)
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_enquiry", id, data.freight_charges, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_enquiry', id, attachmentIds, req, transaction);
      }

      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        //approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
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

        await PurchaseEnquiry.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        //await DocumentNumbering.updateNextNo(43, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(43, null, req, transaction);
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({ status: 'success', message: 'Purchase enquiry created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseEnquiries = await PurchaseEnquiry.getByCustomerId(id, req);
      if (purchaseEnquiries.length > 0) {
        for (let index = 0; index < purchaseEnquiries.length; index++) {
          const element = purchaseEnquiries[index];
          element.locations = await Location.getById(element.location_id, req);
          element.suppliers = await BusinessPartner.getById(element.supplier_id, req);
        }
      }
      res.status(200).json({ status: 'success', data: purchaseEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseEnquiries = await PurchaseEnquiry.getAll(req);
      for (let index = 0; index < purchaseEnquiries.length; index++) {
        const element = purchaseEnquiries[index];
        element.locations = await Location.getById(element.location_id, req);
      }
      res.status(200).json({ status: 'success', data: purchaseEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseEnquiry = await PurchaseEnquiry.getById(id, req);
      if (purchaseEnquiry) {
        const preferedBy = await Employee.getById(purchaseEnquiry.prefered_by, req);
        purchaseEnquiry.preferedBy = preferedBy;
        // const vendor = await BusinessPartner.getById(purchaseEnquiry.vendor_id);
        //purchaseEnquiry.vendor = vendor;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseEnquiry.vendor_id);
        // vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseEnquiry.bp_project_id, req);
        purchaseEnquiry.bp_project = bp_project;

        const items = await PurchaseEnquiryItems.getByEnquiryId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const itemDetails = await Items.getById(element.item_id, req);
          element.item_name = itemDetails?.name;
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
        purchaseEnquiry.items = items;

        const attachments_list = await Files.getByParentId('purchase_enquiry', id, req);
        purchaseEnquiry.attachments_list = attachments_list;

        const suppliers = await PurchaseEnquirySupplier.getByParentId(id, req);
        purchaseEnquiry.suppliers = suppliers;

        const freight_charges = await FreightCharges.getFreightCharges("purchase_enquiry", id, req);
        purchaseEnquiry.freight_charges = freight_charges;


        res.status(200).json({ status: 'success', data: purchaseEnquiry });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase enquiry not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const enquiryIds = req.body;
      console.log("enquiryIds:", enquiryIds);
      const parent_id = enquiryIds[0];
      const parentData = await PurchaseEnquiry.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("purchase_enquiry", parent_id, req);
        console.log("freight_charges:", freight_charges)
        parentData.freight_charges = freight_charges;
      }
      if(parentData){
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
              parentData.bp_project = bp_project;
      }
        
      const items = await PurchaseEnquiryItems.getBySelectedId(enquiryIds, req);
      // purchaseEnquiry.items = items;
      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase enquiry items not found' });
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
      const purchaseEnquiry = await PurchaseEnquiry.getLastItem(req);
      let nextItem = 1;
      if (purchaseEnquiry) {
        nextItem = purchaseEnquiry.enquiry_no + 1;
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
//       const result = await PurchaseEnquiry.update(id, data, req);
//       console.log(data.items);
//       const result2 = await PurchaseEnquiryItems.insertMultiple(id, data.items, userId, req)
//       const result3 = await PurchaseEnquirySupplier.insertMultiple(id, data.suppliers, userId, req)
//       //const result4 = await PurchaseIndentItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_enquiry", id, data.freight_charges, userId, req);
//       }

//       const result1 = await getAllSearchDetails(req)
//       res.status(201).json({ status: 'success', message: 'Purchase enquiry updated successfully', data: result1 });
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

      // Get old data for logging
      const oldParent = await PurchaseEnquiry.getById(id, req);
      const oldItems = await PurchaseEnquiryItems.getByEnquiryId(id, req);
      const oldSuppliers = await PurchaseEnquirySupplier.getById(id, req);
      oldParent.items = oldItems;
      oldParent.suppliers = oldSuppliers;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting purchase enquiry items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseEnquiryItems.delete(itemId, req, transaction);
        }
      }

      // Handle supplier soft deletions
      if (data.suppliers_to_delete && data.suppliers_to_delete.length > 0) {
        console.log('Soft deleting purchase enquiry suppliers:', data.suppliers_to_delete);
        for (const supplierId of data.suppliers_to_delete) {
          await PurchaseEnquirySupplier.delete(supplierId, req, transaction);
        }
      }

      // Update parent record
      const result = await PurchaseEnquiry.update(id, data, req, transaction);
      
      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item => 
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseEnquiryItems.insertMultiple(id, activeItems, userId, req, transaction);

      // Insert/update suppliers (filter out deleted suppliers)
      const activeSuppliers = data.suppliers.filter(supplier => 
        !supplier.is_deleted || supplier.id === "" || supplier.id === null || supplier.id === undefined
      );
      const result3 = await PurchaseEnquirySupplier.insertMultiple(id, activeSuppliers, userId, req, transaction);

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_enquiry", id, data.freight_charges, userId, req, transaction);
      }

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Purchase Enquiry updated with ${activeItems.length} item(s) previously ${oldItems?.length} and ${activeSuppliers.length} supplier(s) previously ${oldSuppliers?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''} ${data.suppliers_to_delete?.length ? `Soft deleted ${data.suppliers_to_delete.length} supplier(s).` : ''}`,
        created_by: userId
      };
      // await PurchaseEnquiryLog.create(logData, req); // Uncomment if you have logging

      await transaction.commit();
      console.log('Purchase Enquiry transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase enquiry updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Enquiry transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteEnquiry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log(id);
      await PurchaseEnquiry.delete(id, req);
      await PurchaseEnquiryItems.delete(id, req);
      await PurchaseEnquirySupplier.delete(id, req);
      // const result = await PurchaseEnquiry.getAll(req);
      const result = await getAllSearchDetails(req)
      res.status(200).json({ status: 'success', message: 'Purchase enquiry deleted successfully', data: result });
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
      await PurchaseEnquiryItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase enquiry items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSupplier = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log(id);
      //await PurchaseEnquiry.delete(id);
      await PurchaseEnquirySupplier.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase enquiry supplier deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
        warehouse_list,
        location_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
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
      const data = await PurchaseEnquiry.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        element.locations = await Location.getById(element.location_id, req);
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
      const purchaseEnquiry = await PurchaseEnquiry.getSearchDocumentNo(document_no, req);
      if (purchaseEnquiry) {
        const preferedBy = await Employee.getById(purchaseEnquiry.prefered_by, req);
        purchaseEnquiry.preferedBy = preferedBy;
        // const vendor = await BusinessPartner.getById(purchaseEnquiry.vendor_id);
        //purchaseEnquiry.vendor = vendor;
        // const contactPersons = await BPContactPerson.getByBpId(purchaseEnquiry.vendor_id);
        // vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseEnquiry.bp_project_id, req);
        purchaseEnquiry.bp_project = bp_project;

        const items = await PurchaseEnquiryItems.getByEnquiryId(purchaseEnquiry.id, req);
        purchaseEnquiry.items = items;

        const attachments_list = await Files.getByParentId('purchase_enquiry', purchaseEnquiry.id, req);
        purchaseEnquiry.attachments_list = attachments_list;

        const suppliers = await PurchaseEnquirySupplier.getByParentId(purchaseEnquiry.id, req);
        purchaseEnquiry.suppliers = suppliers;

        const freight_charges = await FreightCharges.getFreightCharges("purchase_enquiry", purchaseEnquiry.id, req);
        purchaseEnquiry.freight_charges = freight_charges;
      }

      res.status(200).json({ status: 'success', data: purchaseEnquiry });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

// const cancelEntry = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       await PurchaseEnquiry.cancelEntry(id, userId, req);

//       const result = await PurchaseEnquiry.getAll(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Enquiry cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseEnquiry.getFirstLastNextPrevDocumentNo(document_id, req);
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
      await PurchaseEnquiry.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req)

      res.status(200).json({ status: 'success', message: 'Purchase Enquiry cancelled successfully', data: result });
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
      await PurchaseEnquiry.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req)
      res.status(200).json({ status: 'success', message: 'Purchase Enquiry closed successfully', data: result });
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

  const data = await PurchaseEnquiry.getAllSearch(dataFilter, req);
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
  getByCustomerId,
  getBySelectedId,
  getAll,
  getById,
  update,
  deleteEnquiry,
  deleteItem,
  deleteSupplier,
  getNextItem,
  search,
  searchDocumentNo,
  cancelEntry,
  getFirstLastNextPrevDocumentNo,
  closeEntry
};
