const PurchaseQuotation = require('../models/PurchaseQuotation');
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
const PurchaseQuotationItems = require('../models/PurchaseQuotationItems');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const WareHouse = require('../models/WareHouse');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const FreightCharges = require('../models/FreightCharges');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ChartAccount = require('../models/ChartAccount');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
const PurchaseEnquirySupplier = require('../models/PurchaseEnquirySupplier');
//const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
const document_type = "Purchase Quotation";
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(44, data.branch_id || null, req);
      if (nextItem) {
        data.quotation_no = nextItem;
      }

      const id = await PurchaseQuotation.create(data, req, transaction);
      const result2 = await PurchaseQuotationItems.insertMultiple(id, data.items, userId, req, transaction);
      const enqItem = data.items.some(item => item.base_type === 'enquiry');
      if (enqItem) {
        const enquiryItems = data.items.filter(item => item.base_type === 'enquiry');
        // const result3 = await PurchaseEnquiryItems.updateStatus(enquiryItems, userId, req, transaction);
      }
      //const result3 = await PurchaseEnquiryItems.updateStatus(data.items, userId);
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_quotation', id, attachmentIds, req, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_quotation", id, data.freight_charges, userId, req, transaction);
      }
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        // approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        
        approvalData.stage_id = stage_data[0]?.stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
            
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

        await PurchaseQuotation.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        await DocumentNumbering.updateNextNo(44, null, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({ status: 'success', message: 'Purchase Quotation created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseQuotation = await PurchaseQuotation.getAll(req);
      res.status(200).json({ status: 'success', data: purchaseQuotation });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseQuotation = await PurchaseQuotation.getById(id, req);
      if (purchaseQuotation) {
        const buyer = await Employee.getById(purchaseQuotation.sales_emp_id, req);
        purchaseQuotation.buyer = buyer;
        const owner = await Employee.getById(purchaseQuotation.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseQuotation.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseQuotation.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseQuotation.bp_project_id, req);
        purchaseQuotation.owner = owner;
        purchaseQuotation.vendor = vendor;
        purchaseQuotation.bp_project = bp_project;
        const items = await PurchaseQuotationItems.getByQuotationId(id, req);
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
          const accounts = await ChartAccount.getById(element.inventory_account_id, req);
          element.accounts = accounts || [];

        }
        purchaseQuotation.items = items;
        const attachments_list = await Files.getByParentId('purchase_quotation', id, req);
        purchaseQuotation.attachments_list = attachments_list;
        const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Quotation", purchaseQuotation.id, req);
        const freight_charges = await FreightCharges.getFreightCharges("purchase_quotation", id, req);
        purchaseQuotation.freight_charges = freight_charges;
        purchaseQuotation.approvedBy = inboxAuthorizer;
        res.status(200).json({ status: 'success', data: purchaseQuotation });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Quotation not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByBaseId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      // console.log(" req.params:", req.params);
      const { base_type, base_id } = req.params;
      // const { base_id } = req.params. base_id;
      // console.log(" base_type:", base_type);
      // console.log(" base_id:", base_id);

      let purchaseEnquiries;
      let purchaseQuotation;
      let purchaseQuotation1;
      if (base_type == "enquiry") {
        purchaseEnquiries = await PurchaseEnquiry.getById(base_id, req);
        let peUom = await UomGroup.getById(purchaseEnquiries.enquiry_uom, req);
        purchaseEnquiries.uom_name = peUom?.name || '';
        let enquirySuppliers = await PurchaseEnquirySupplier.getByParentId(base_id, req);

        const supplierIds = enquirySuppliers
          .filter(supplier => supplier.supplier_id)
          .map(supplier => supplier.supplier_id);
        purchaseQuotation1 = await PurchaseQuotation.getQutoationByBaseIdSupplierId(base_type, base_id, supplierIds, req);
       
        // console.log("purchaseQuotation1:",purchaseQuotation1);

        purchaseEnquiries.suppliers = enquirySuppliers || [];
        purchaseEnquiries.enquiry_id = base_id;
        purchaseEnquiries.enquiry = { enquiry_no: purchaseEnquiries.enquiry_no };
        purchaseEnquiries.items = await PurchaseEnquiryItems.getByEnquiryId(base_id, req)
        // purchaseQuotation = await PurchaseQuotation.getByBaseId(base_type, base_id, req);
        // const grouped = {};
        // const supplier_gross_amount = {};
        // purchaseQuotation.forEach(row => {
        //   const itemKey = row.item_id;
        //   const supplier_name = row.name.trim();
        //   if (!grouped[itemKey]) {
        //     grouped[itemKey] = {
        //       item_id: row.item_id,
        //       item_no: row.item_no,
        //       item_name: row.item_name,
        //       enquiry_quantity: row.enquiry_quantity,
        //       enquiry_uom: row.enquiry_uom,
        //       uom_name: row.uom_name,
        //       supplier: [],
        //       supplier_gross_amount: []
        //     };
        //   }

        //   // Push supplier info
        //   let supplier_arr = {};
        //   supplier_arr = {
        //     quotation_id: row.quotation_id,
        //     supplier_id: row.supplier_id,
        //     supplier_name: supplier_name,
        //     quoted_qty: row.quantity,
        //     quoted_uom: row.uom_code,
        //     unit_price: row.unit_price,
        //     total: row.total,
        //     gross_amount: row.gross_amount,
        //     tax_amount: row.tax_amount,
        //     grand_total: row.grand_total,
        //     is_lowest_price: row.is_lowest_price
        //   }
        //   grouped[itemKey].supplier.push(supplier_arr);
        //   let gross_amount = row.gross_amount;
        //   //   supplier_gross_amount.push(gross_amount);
        // });

        // const result = Object.values(grouped);
        // console.table(result);



        //console.table(purchaseQuotation)
        // for (let index = 0; index < purchaseQuotation.length; index++) {
        //   const element = purchaseQuotation[index];
        //   const items = await Items.getById(element.item_id, req);
        //   element.items = items;
        //   const quotations = await PurchaseQuotation.getById(element.quotation_id, req);
        //   element.quotations = quotations;
        //   element.quotation_no = quotations.quotation_no;
        //   element.vendor_id = quotations.vendor_id;
        //   element.name = quotations.name;
        //   element.vendor_ref_no = quotations.vendor_ref_no;
        //   element.quotation_date = quotations.quotation_date;
        //   element.requested_qty = element.quantity;
        //   element.quoted_qty = element.quantity;
        //   element.vendor_type = quotations?.vendor_type;
        //   element.contract_rate = element.unit_price;
        //   element.quoted_rate = element.total;
        // }
        //purchaseEnquiries.items = result;


      }
      // console.log("purchaseEnquiries:", purchaseEnquiries)
      res.status(200).json({ status: 'success', data: purchaseEnquiries, purchaseQuotation : purchaseQuotation1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseQuotation = await PurchaseQuotation.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: purchaseQuotation });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const quotationIds = req.body;
      // console.log(quotationIds);
      const parent_id = quotationIds.item_id[0];
      const parentData = await PurchaseQuotation.getById(parent_id, req);
         if(parentData){
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
              parentData.bp_project = bp_project;
      }
      // const purchaseQuotation = await PurchaseQuotation.getRemarksById(quotationIds);
      const items = await PurchaseQuotationItems.getBySelectedId(quotationIds.item_id, req);

      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        const itemsMaster = await Items.getById(element.item_id, req);
        element.item_name = itemsMaster.name;
        element.uom_code = itemsMaster.uom_group_id;
        //element.unit_price = itemsMaster.unit_price;
        element.tax_code = itemsMaster.p_tax_group_id;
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
const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseQuotation = await PurchaseQuotation.getLastItem(req);
      let nextItem = 1;
      if (purchaseQuotation) {
        nextItem = purchaseQuotation.quotation_no + 1;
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
//       const result = await PurchaseQuotation.update(id, data, req);
//       const result2 = await PurchaseQuotationItems.insertMultiple(id, data.items, userId, req);
//       //const result3 = await PurchaseEnquiryItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_quotation", id, data.freight_charges, userId, req);
//       }
//       // const menu_id = await MenuSettings.getIdByName(document_type);
//       // const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id);
//       // if (approvalDetails.template_id != null) {
//       //   const approvalData = {}
//       //   approvalData.document_type = document_type;
//       //   approvalData.document_id = id;
//       //   approvalData.template_id = approvalDetails.template_id;
//       //   approvalData.stage_id = approvalDetails.stage_id;
//       //   approvalData.authorizer_id = approvalDetails.authorizer_ids;
//       //   const authorizer_ids = approvalDetails.authorizer_ids.split(",");

//       //   const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id);
//       //   console.log("stage_data:", stage_data);
//       //   const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId);
//       //   if (approvalInbox) {
//       //     const document_ids = approvalInbox.id.toString();
//       //     if (stage_data) {
//       //       await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId)
//       //       const fisrt_stage = stage_data[0];
//       //       const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id);
//       //       console.log("stage_authorizer:", stage_authorizer)
//       //       if (stage_authorizer.length > 0) {
//       //         const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
//       //         await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId);

//       //         for (let index = 0; index < stage_authorizer.length; index++) {
//       //           const element = stage_authorizer[index];
//       //           const msgData = {
//       //             "from_id": userId,
//       //             "to_id": element.authorizer_id,
//       //             "subject": "Request for Document Approval ",
//       //             "message": "Request for Document Approval in " + document_type,
//       //             "sender_type": "User",
//       //             "message_type": "Approval",
//       //             "document_type": "Approval",
//       //             "document_ids": document_ids
//       //           }
//       //           await Message.insert(msgData);
//       //         }
//       //       }
//       //     }
//       //   }

//       //    await PurchaseQuotation.updateParentStatus(id, 'Pending', userId);

//       // }
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Quotation updated successfully', data: result1 });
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

      const oldParent = await PurchaseQuotation.getById(id, req);
      const oldItems = await PurchaseQuotationItems.getByQuotationId(id, req);
      oldParent.items = oldItems;

      if (data.items_to_delete && data.items_to_delete.length > 0) {
   
        for (const itemId of data.items_to_delete) {
          await PurchaseQuotationItems.delete(itemId, req, transaction);
        }
      }

      const result = await PurchaseQuotation.update(id, data, req, transaction);
      
      const activeItems = data.items.filter(item => 
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseQuotationItems.insertMultiple(id, activeItems, userId, req, transaction);


      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_quotation", id, data.freight_charges, userId, req, transaction);
      }

  
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Purchase Quotation updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      // await PurchaseQuotationLog.create(logData, req); 

      await transaction.commit();
     

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Quotation updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Quotation transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseQuotation.delete(id, req);
      await PurchaseQuotationItems.delete(id, req);
      const result = await PurchaseQuotation.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Quotation deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      // console.log(id);
      //await PurchaseEnquiry.delete(id);
      await PurchaseQuotationItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase quotation items deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax, req');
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
      const data = await PurchaseQuotation.getAllSearch(dataFilter, req);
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
      const purchaseQuotation = await PurchaseQuotation.getSearchDocumentNo(document_no, req);
      if (purchaseQuotation) {
        const owner = await Employee.getById(purchaseQuotation.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseQuotation.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseQuotation.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseQuotation.bp_project_id, req);
        purchaseQuotation.owner = owner;
        purchaseQuotation.vendor = vendor;
        purchaseQuotation.bp_project = bp_project;
        const items = await PurchaseQuotationItems.getByQuotationId(purchaseQuotation.id, req);
        purchaseQuotation.items = items;
        const attachments_list = await Files.getByParentId('purchase_quotation', purchaseQuotation.id, req);
        purchaseQuotation.attachments_list = attachments_list;

        const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Quotation", purchaseQuotation.id, req);
        const freight_charges = await FreightCharges.getFreightCharges("purchase_quotation", purchaseQuotation.id, req);
        purchaseQuotation.freight_charges = freight_charges;
        purchaseQuotation.approvedBy = inboxAuthorizer;
      }

      res.status(200).json({ status: 'success', data: purchaseQuotation });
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
//       await PurchaseQuotation.cancelEntry(id, userId, req);

//       const result = await PurchaseQuotation.getAll(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Quotation cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseQuotation.getFirstLastNextPrevDocumentNo(document_id, req);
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
      await PurchaseQuotation.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Quotation cancelled successfully', data: result });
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
      await PurchaseQuotation.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Quotation closed successfully', data: result });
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

  const data = await PurchaseQuotation.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  // console.log("data:", data);
  return data;
}

module.exports = {
  create,
  getDropdownData,
  getBySelectedId,
  getByCustomerId,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  getByBaseId,
  search,
  searchDocumentNo,
  cancelEntry,
  closeEntry,
  getFirstLastNextPrevDocumentNo
};
