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

const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const PurchaseQuotationItems = require('../models/PurchaseQuotationItems');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseOrderSailing = require('../models/PurchaseOrderSailing');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const PurchaseQuotation = require('../models/PurchaseQuotation');
const PurchaseComparequoteItems = require('../models/PurchaseComparequoteItems');
const PurchaseComparequote = require('../models/PurchaseComparequote');
const WareHouse = require('../models/WareHouse');
const FreightCharges = require('../models/FreightCharges');
const CompanyDetails = require('../models/CompanyDetails');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const PurchaseOrderLog = require('../models/PurchaseOrderLog');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');

const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const Branch = require('../models/Branch');
const Currency = require('../models/Currency');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalStageSetup = require('../models/ApprovalStageSetup');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ChartAccount = require('../models/ChartAccount');
const UsersBranch = require('../models/UsersBranch');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const DocumentNumbering = require('../models/DocumentNumbering');
const PurchaseComparequotationItems = require('../models/PurchaseComparequotationItems');
const PurchaseAdvancepay = require('../models/PurchaseAdvancepay');
const PurchaseAdvancepayItems = require('../models/PurchaseAdvancepayItems');
const User = require('../models/User')
const document_type = "Purchase Orders";
const { compareDocumentChanges } = require('../utils/documentAudit');
const purchaseOrderAuditConfig = {
    parentFields: [
        { field: 'order_no', label: 'Order No' },
        { field: 'order_date', label: 'Order Date' },
        { field: 'valid_until', label: 'Delivery Date' },
        { field: 'status', label: 'Status' },
        { field: 'branch_id', label: 'Branch' },
        { field: 'currency_id', label: 'Currency' },
        { field: 'currency_type', label: 'Currency Type' },
        { field: 'sales_type', label: 'Purchase Type' },
        { field: 'business_type', label: 'Business Type' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'container_dispatch_date_1', label: 'Container Dispatch Date 1' },
        { field: 'container_arrival_date_1', label: 'Container Arrival Date 1' },
        { field: 'container_dispatch_date_2', label: 'Container Dispatch Date 2' },
        { field: 'container_arrival_date_2', label: 'Container Arrival Date 2' },
        { field: 'project_name', label: 'Project Name' },
        { field: 'remarks', label: 'Remarks' },
        { field: 'sub_total', label: 'Subtotal', numeric: true },
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'freight', label: 'Freight', numeric: true },
        { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
        { field: 'tax', label: 'Tax', numeric: true },
        { field: 'gross_amount', label: 'Gross Amount', numeric: true },
        { field: 'round_off', label: 'Round Off', numeric: true },
        { field: 'total', label: 'Total', numeric: true }
    ],
    itemFields: [
        { field: 'item_no', label: 'Item No' },
        { field: 'quantity', label: 'Quantity', numeric: true },
        { field: 'unit_price', label: 'Unit Price', numeric: true },
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'tax_code', label: 'Tax Code' },
        { field: 'tax_rate', label: 'Tax Rate', numeric: true },
        { field: 'tax_amount', label: 'Tax Amount', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'uom_code', label: 'UOM' },
        { field: 'warehouse_id', label: 'Warehouse' },
        { field: 'ready_stock', label: 'Ready Stock', numeric: true },
        { field: 'sailing_qty_1', label: 'Sailing Qty 1', numeric: true },
        { field: 'sailing_qty_2', label: 'Sailing Qty 2', numeric: true },
        { field: 'bin_id', label: 'Bin' },
        { field: 'remarks', label: 'Remarks' }
    ]
};
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(46, null, req);
      if (nextItem) {
        data.order_no = nextItem;
      }

      const id = await PurchaseOrder.create(data, req, transaction);
      const result2 = await PurchaseOrderItems.insertMultiple(id, data.items, userId, req, transaction);
      const quotItem = data.items.some(item => item.base_type === 'Quotation');
      if (quotItem) {
        const quotationItems = data.items.filter(item => item.base_type === 'Quotation');
        const result3 = await PurchaseQuotationItems.updateStatus(quotationItems, userId, req, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_order", id, data.freight_charges, userId, req, transaction);
      }
      if (data.sailing_items && Array.isArray(data.sailing_items)) {
        await PurchaseOrderSailing.saveForOrder(id, data.sailing_items, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_order', id, attachmentIds, req, transaction);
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
        //console.log("stage_data:", stage_data);
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        console.log("approvalInbox:", approvalInbox);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
            console.log("ApprovalInboxStage:", ApprovalInboxStage);
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
            console.log("stage_authorizer:", stage_authorizer)
            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);
              let message = "Request for Document Approval in " + document_type;
              //console.log("data.budget_deviation_flg:", data.budget_deviation_flg);
              if (data.budget_deviation_flg) {
                message = "Request for Document Approval in " + document_type + " (Budget Deviation)";
              }

              for (let index = 0; index < stage_authorizer.length; index++) {
                const element = stage_authorizer[index];
                const msgData = {
                  "from_id": userId,
                  "to_id": element.authorizer_id,
                  "subject": message,
                  "message": message,
                  "sender_type": "User",
                  "message_type": "Approval",
                  "document_type": "Approval",
                  "document_ids": document_ids
                }
                console.log("msgData:", msgData)
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await PurchaseOrder.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        await DocumentNumbering.updateNextNo(46, null, req, transaction);
      }


      // const logData = {
      //   parent_id: id,
      //   action: "Add",
      //   description: "Purchase order No : " + data.order_no + " newly created with " + (data.items?.length - 1) + " item(s).",
      //   created_by: userId
      // };
      // await PurchaseOrderLog.create(logData, req);

      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({ status: 'success', message: 'Purchase Order created successfully', data: result1 });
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
      const salesEnquiries = await PurchaseOrder.getAll(req);
      res.status(200).json({ status: 'success', data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseOrder = await PurchaseOrder.getById(id, req);
      if (purchaseOrder) {
        const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
        purchaseOrder.buyer = buyer;
        const owner = await Employee.getById(purchaseOrder.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.vendor_id, 'billing_address', req);
        let billing_address = '';
        if (bill_addresses && bill_addresses.length > 0) {
          billing_address = bill_addresses[0]?.address;
          vendor.city_name = bill_addresses[0]?.city_name || bill_addresses[0]?.city || '';
          vendor.country_name = bill_addresses[0]?.country_name || '';
          vendor.billing_addresses = bill_addresses;
        }
        vendor.billing_address = billing_address;
        const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
        purchaseOrder.owner = owner;
        purchaseOrder.vendor = vendor;
        purchaseOrder.bp_project = bp_project;
        purchaseOrder.project_name = bp_project?.name;
        purchaseOrder.project_value = bp_project?.project_value;
        const projectValue = await BpProject.getPurchaseValueByProjectId(req, purchaseOrder.bp_project_id, purchaseOrder.id);
        
        if (purchaseOrder.purchase_type == "Project" || purchaseOrder.purchase_type == "project") {
          purchaseOrder.total_purchase_value = projectValue?.total_purchase_value;

        }
        purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
        const items = await PurchaseOrderItems.getByOrderId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          if (!element.uom_name && element.uom_code) {
            const uom = await UomGroup.getById(element.uom_code, req);
            element.uom_name = uom?.name;
          }

          // const tax = await TaxGroups.getById(element.tax_code, req);
          // element.tax_name = tax?.name;
          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center_code = cost_center?.cost_center || '';
          element.cost_center_name = cost_center?.name || '';
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse_name = warehouse?.name;
          const accounts = await ChartAccount.getById(element.inventory_account_id, req);
          element.accounts = accounts || [];

        }
        purchaseOrder.items = items;
        const attachments_list = await Files.getByParentId('purchase_order', id, req);
        purchaseOrder.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_order", id, req);
        purchaseOrder.freight_charges = freight_charges;
        const sailing_items = await PurchaseOrderSailing.getByOrderId(id, req);
        purchaseOrder.sailing_items = sailing_items || [];

        const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        purchaseOrder.company = company_details;

        const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

        purchaseOrder.approvedBy = inboxAuthorizer;

        const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
        purchaseOrder.authorizer = Authorizer;

        purchaseOrder.currency = await Currency.getById(purchaseOrder.currency_id, req);

        res.status(200).json({ status: 'success', data: purchaseOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Order not found' });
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
      const purchaseOrder = await PurchaseOrder.getLastItem(req);
      let nextItem = 1;
      if (purchaseOrder) {
        nextItem = purchaseOrder.order_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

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
      let userId = req.user.id;
      data.updated_by = userId; // Assuming you have user authentication middleware

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      const oldParent = await PurchaseOrder.getById(id, req);
      const oldItems = await PurchaseOrderItems.getByOrderId(id, req);
      oldParent.items = oldItems;
      // const newParent = data;
      // delete newParent.items;

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Deleting items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseOrderItems.delete(itemId, req, transaction);
        }
      }
      //   if (data.items_to_delete && data.items_to_delete.length > 0) {
      //   console.log('Deleting multiple items:', data.items_to_delete);
      //   await PurchaseOrderItems.deleteMultiple(data.items_to_delete, req, transaction);
      // }


      const result = await PurchaseOrder.update(id, data, req, transaction);
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseOrderItems.insertMultiple(id, data.items, userId, req, transaction)
      const changes = await compareDocumentChanges(
        oldParent,
        oldItems,
        data,
        data.items,
        {
            ...purchaseOrderAuditConfig,
            deletedItemIds: data.items_to_delete || []
        }
      );
    if (changes.length > 0) {
        const changedByUser = await User.getById(userId, req);
         const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

        const changeMessage = changes.join('; ');

        await new sql.Request(transaction)
            .input('document_type', sql.NVarChar(100), document_type)
            .input('document_no', sql.NVarChar(100), oldParent.order_no)
            .input('updated_date', sql.Date, updatedAt)
            .input('updated_time', sql.Time, updatedAt)
            .input('updated_by', sql.NVarChar(150), changedByUser?.name || '')
            .input('user_id', sql.Int, userId)
            .input('change_message', sql.NVarChar(sql.MAX), changeMessage)
            .query(`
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
    }      const quotItem = data.items.some(item => item.base_type === 'Quotation');
      if (quotItem) {
        const quotationItems = data.items.filter(item => item.base_type === 'Quotation');
        const result3 = await PurchaseQuotationItems.updateStatus(quotationItems, userId, req, transaction, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_order", id, data.freight_charges, userId, req, transaction);
      }
      if (data.sailing_items && Array.isArray(data.sailing_items)) {
        await PurchaseOrderSailing.saveForOrder(id, data.sailing_items, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('purchase_order', id, attachmentIds, req, transaction);
      }
      // const menu_id = await MenuSettings.getIdByName(document_type);
      // const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id);
      // if (approvalDetails.template_id != null) {
      //   const approvalData = {}
      //   approvalData.document_type = document_type;
      //   approvalData.document_id = id;
      //   approvalData.template_id = approvalDetails.template_id;
      //   approvalData.stage_id = approvalDetails.stage_id;
      //   approvalData.authorizer_id = approvalDetails.authorizer_ids;
      //   const authorizer_ids = approvalDetails.authorizer_ids.split(",");

      //   const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id);
      //   console.log("stage_data:", stage_data);
      //   const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId);
      //   if (approvalInbox) {
      //     const document_ids = approvalInbox.id.toString();
      //     if (stage_data) {
      //       await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId)
      //       const fisrt_stage = stage_data[0];
      //       const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id);
      //       console.log("stage_authorizer:", stage_authorizer)
      //       if (stage_authorizer.length > 0) {
      //         const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
      //         await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId);

      //         for (let index = 0; index < stage_authorizer.length; index++) {
      //           const element = stage_authorizer[index];
      //           const msgData = {
      //             "from_id": userId,
      //             "to_id": element.authorizer_id,
      //             "subject": "Request for Document Approval ",
      //             "message": "Request for Document Approval in " + document_type,
      //             "sender_type": "User",
      //             "message_type": "Approval",
      //             "document_type": "Approval",
      //             "document_ids": document_ids
      //           }
      //           await Message.insert(msgData);
      //         }
      //       }
      //     }
      //   }

      //    //await PurchaseOrder.updateParentStatus(id, 'Pending', userId);

      // }

      // const changeLog = getChangeLog(oldParent, newParent);
      // console.log(JSON.stringify(changeLog, null, 2));
      const logData = {
        parent_id: id,
        action: "Update",
        // description: "Purchase order No : " + data.order_no + " updated  with " + data.items?.length + " item(s) previously " + oldItems?.length + ".",
        // description : JSON.stringify(changeLog, null, 2),
        description: `Purchase order No: ${data.order_no} updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      await PurchaseOrderLog.create(logData, req);

      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Order updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;


      await PurchaseOrder.delete(id, req);
      await PurchaseOrderItems.delete(id, req);
      const result = await PurchaseOrder.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Order deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const oldItems = await PurchaseOrderItems.getById(id, req);
      console.log(oldItems);
      const oldParent = await PurchaseOrder.getById(oldItems.order_id, req);

      //oldParent.items = oldItems;
      //await PurchaseEnquiry.delete(id);
      await PurchaseOrderItems.delete(id, req);
      const logData = {
        parent_id: oldItems.order_id,
        action: "Delete",
        description: "Purchase order No : " + oldParent.order_no + " delete the item " + id + ".",
        // description : JSON.stringify(changeLog, null, 2),
        created_by: userId
      };
      await PurchaseOrderLog.create(logData, req);
      res.status(200).json({ status: 'success', message: 'Purchase order items deleted successfully' });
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
        tax_group_list
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseOrder = await PurchaseOrder.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: purchaseOrder });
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
      const parent_id = orderIds[0];
      const parentData = await PurchaseOrder.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("purchase_order", parent_id, req);
        parentData.freight_charges = freight_charges;
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      const advPayment = await PurchaseAdvancepayItems.getByOrderIds(orderIds, req);
      console.log("advPayment:", advPayment)
      parentData.advance_payment = advPayment;
      const down_payment = advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);

      parentData.down_payment = down_payment;
      const items = await PurchaseOrderItems.getBySelectedId(orderIds, req);

      if (items) {
        for (let index = 0; index < items.length; index++) {
          const element = items[index];

          // FIX: Guard against missing item_group_id or unmatched accounting entry
          if (!element.item_group_id) {
            console.warn(`Item at index ${index} (item_id: ${element.item_id}, name: ${element.item_name}) has no item_group_id — skipping inventory account lookup.`);
            element.inventory_account_id = null;
            element.accounts = [];
          } else {
            const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4, req);
            console.log("itemgroupAccount:", itemgroupAccount);

            if (!itemgroupAccount) {
              console.warn(`No ItemGroupsAccounting entry found for item_group_id: ${element.item_group_id} (item: ${element.item_name}) — inventory_account_id set to null.`);
              element.inventory_account_id = null;
              element.accounts = [];
            } else {
              element.inventory_account_id = itemgroupAccount.ca_account_id;
              console.log("element.inventory_account_id:", element.inventory_account_id);
              const accounts = await ChartAccount.getById(element.inventory_account_id, req);
              element.accounts = accounts || [];
            }
          }

          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center = cost_center;
          element.cost_center_name = cost_center?.name || '';

          const batchserialno_setup = {};
          batchserialno_setup.unique_id = element.id;
          batchserialno_setup.doc_no = "PD " + parentData.receipt_no;
          batchserialno_setup.item_no = element.item_no;
          batchserialno_setup.item_name = element.item_name;
          batchserialno_setup.unit_price = element.unit_price;
          batchserialno_setup.warehouse_code = element?.warehouse?.warehouse_code;
          batchserialno_setup.warehouse_name = element?.warehouse?.warehouse_name;
          batchserialno_setup.total_needed = element.remaining_qty;
          batchserialno_setup.total_created = '';
          batchserialno_setup.remaining_created = element.remaining_qty;
          batchserialno_setup.createdBatches = [];

          if (element.manage_itemby_id == 2) {
            element.serialno_setup = batchserialno_setup;
          } else if (element.manage_itemby_id == 3) {
            element.batches_setup = batchserialno_setup;
          }
        }

        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase order items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getBySelectedId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const orderIds = req.body;
//       console.log(orderIds);
//       const parent_id = orderIds[0];
//       const parentData = await PurchaseOrder.getById(parent_id, req);
//       if (parentData) {
//         const freight_charges = await FreightCharges.getFreightCharges("purchase_order", parent_id, req);
//         parentData.freight_charges = freight_charges;
//         const bp_project = await BpProject.getById(parentData.bp_project_id, req);
//         parentData.bp_project = bp_project;
//       }
//       const advPayment = await PurchaseAdvancepayItems.getByOrderIds(orderIds, req);
//       console.log("advPayment:", advPayment)
//       parentData.advance_payment = advPayment;
//       const down_payment = advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);

//       parentData.down_payment = down_payment;
//       const items = await PurchaseOrderItems.getBySelectedId(orderIds, req);

//       if (items) {
//         for (let index = 0; index < items.length; index++) {
//           const element = items[index];
//           const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4, req);
//           console.log("itemgroupAccount:", itemgroupAccount)
//           element.inventory_account_id = itemgroupAccount.ca_account_id;
//           console.log(" element.inventory_account_id:", element.inventory_account_id);
//           const accounts = await ChartAccount.getById(element.inventory_account_id, req);
//           element.accounts = accounts || [];

//           const cost_center = await CostCenter.getById(element.cost_center_id, req);
//           element.cost_center = cost_center;
//           element.cost_center_name = cost_center?.name || '';
//           const batchserialno_setup = {};
//           batchserialno_setup.unique_id = element.id;
//           batchserialno_setup.doc_no = "PD " + parentData.receipt_no;
//           batchserialno_setup.item_no = element.item_no;
//           batchserialno_setup.item_name = element.item_name;
//           batchserialno_setup.unit_price = element.unit_price;
//           batchserialno_setup.warehouse_code = element?.warehouse?.warehouse_code;
//           batchserialno_setup.warehouse_name = element?.warehouse?.warehouse_name;
//           batchserialno_setup.total_needed = element.remaining_qty;
//           batchserialno_setup.total_created = '';
//           batchserialno_setup.remaining_created = element.remaining_qty;
//           batchserialno_setup.createdBatches = []

//           if (element.manage_itemby_id == 2) {

//             element.serialno_setup = batchserialno_setup;
//           }
//           else if (element.manage_itemby_id == 3) {
//             element.batches_setup = batchserialno_setup;
//           }
//         }

//         res.status(200).json({ status: 'success', data: items, parentData: parentData });
//       } else {
//         res.status(404).json({ status: 'error', message: 'Purchase order items not found' });
//       }
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


// const generateOrder = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//         const quotationIds = req.body;

//         let location_id = quotationIds.location_id;
//         let status = 'Open';
//         let order_date= new Date();
//         let addonemonth = addOneMonthToDate(order_date);
//         const valid_until = formatDate(addonemonth);

//         let approved_quote_order;
//         let approved_quote_items = quotationIds.items.filter(item=>item.approved_quote == true);
//         // let uniqueApprovedQuotationIds = [
//         //   ...new Set(
//         //     quotationIds.items
//         //       .filter(item => item.approved_quote)
//         //       .map(item => item.quotation_id)
//         //   )
//         // ];

//         // console.log(uniqueApprovedQuotationIds);


//         // Reduce the data into an object keyed by vendor_id
//         // const groupedByVendor = approved_quote_items.reduce((acc, item) => {
//         //   if (!acc[item.vendor_id]) {
//         //       acc[item.vendor_id] = [];
//         //   }
//         //   acc[item.vendor_id].push(item);
//         //   return acc;
//         // }, {});

//         const groupedByVendor = await Promise.all(Object.values(approved_quote_items.reduce(async (acc, item) => {
//           const { vendor_id, name, quotation_id, base_type, base_line_id } = item;
//         //  let purchaseQuote = await PurchaseQuotation.getById(quotation_id);

//           // let payment_term_id = purchaseQuote.payment_term_id;
//           // let bp_project_id = purchaseQuote.bp_project_id;
//           // let sales_emp_id = purchaseQuote.sales_emp_id;
//           // let contact_person_id = purchaseQuote.contact_person_id;
//           // let owner_id = purchaseQuote.owner_id;

//           if (!acc[vendor_id]) {
//             //  acc[vendor_id] = { vendor_id,name, location_id, status, contact_person_id, order_date, valid_until, quotation_id,payment_term_id, bp_project_id, owner_id,  items: [] };
//            acc[vendor_id] = { vendor_id,name, location_id, status,  items: [] };
//           }
//          // let purchaseQuoteItems = PurchaseQuotationItems.getById(base_line_id);
//           //console.log("purchaseQuoteItems:",purchaseQuoteItems);
//           acc[vendor_id].items.push({
//               base_type,
//               base_line_id, // Assuming item_id is the same as id here
//               base_id:quotation_id
//           });

//           return acc;
//       }, Promise.resolve({}))));
//          console.log('groupedByVendor:',groupedByVendor);

//         // for (let index = 0; index < approved_quote_items.length; index++) {
//         //   const element = approved_quote_items[index];
//         //   approved_quote_order.location_id= data.location_id;
//         //   approved_quote_order.vendor_id = data.vendor_id;
//         //   approved_quote_order.order_no = data.order_no;
//         //   approved_quote_order.status = data.status;
//         //   approved_quote_order.order_date = data.order_date;
//         //   approved_quote_order.valid_until = data.valid_until;
//         //   approved_quote_order.name = data.name;
//         //   approved_quote_order.contact_person_id = data.contact_person_id;
//         //   approved_quote_order.payment_term_id = data.payment_term_id;
//         //   approved_quote_order.bp_project_id = data.bp_project_id;
//         //   approved_quote_order.sales_emp_id = data.sales_emp_id;
//         //   approved_quote_order.owner_id = data.owner_id;
//         //   approved_quote_order.sub_total = data.sub_total;
//         //   approved_quote_order.discount_percent = data.discount_percent;
//         //   approved_quote_order.discount = data.discount;
//         //   approved_quote_order.tax = data.tax;
//         //   approved_quote_order.round_off = data.round_off;
//         //   approved_quote_order.total = data.total;
//         //   approved_quote_order.remarks =  data.remarks;
//         //   approved_quote_order.created_by = data.created_by;

//         //   orderItems.id = data.id;
//         //   orderItems.order_id = order_id;
//         //   orderItems.item_id = data.item_id;
//         //   orderItems.item_no = data.item_no;
//         //   orderItems.quantity = data.quantity || null;
//         //   orderItems.unit_price = data.unit_price || null;
//         //   orderItems.cog_distr_rule = data.cog_distr_rule;
//         //   orderItems.discount = data.discount || null;
//         //   orderItems.distr_rule = data.distr_rule;
//         //   orderItems.tax_code = data.tax_code;
//         //   orderItems.tax_rate = data.tax_rate;
//         //   orderItems.tax_amount = data.tax_amount;
//         //   orderItems.total = data.total || null;
//         //   orderItems.uom_code = data.uom_code.toString();
//         //   orderItems.cost_center_id = data.cost_center_id;
//         //   orderItems.remarks = data.remarks;
//         //   orderItems.quotation_id = data.quotation_id;
//         //   orderItems.remaining_qty = data.quantity;
//         //   orderItems.base_type = data.base_type;
//         //   orderItems.base_id = data.base_id;
//         //   orderItems.base_line_id = data.base_line_id;
//         //   orderItems.created_by = userId;
//         //   orderItems.updated_by = userId;


//         // }


//       //  const id = await PurchaseOrder.generateOrder(quotationIds);
//       //  const result2 = await PurchaseOrderItems.insertMultiple(id, data.items, userId);
//       res.status(200).json({ status: 'success', data: groupedByVendor });
//         // if (items) {
//         // res.status(200).json({ status: 'success', data: items });
//         // } else {
//         // res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
//         // }
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const generateOrder = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      let userId = req.user.id;
      const quotationIds = req.body;
      let location_id = quotationIds.location_id;
      let comparequote_id = quotationIds.id;
      let enquiry_id = quotationIds.enquiry_id;
      let branch_id = quotationIds.branch_id;
      let posting_date = new Date();
      let status = 'Open';
      let order_date = new Date();
      let addonemonth = addOneMonthToDate(order_date);
      const valid_until = formatDate(addonemonth);

      let approved_quote_items = quotationIds.items.filter(item => item.approved_quote == true);

      // Initialize accumulator object
      let groupedByVendor = {};

      // Process each item asynchronously
      await Promise.all(approved_quote_items.map(async (item) => {
        const { vendor_id, name, quotation_id, base_type, base_line_id, id } = item;

        try {
          // Retrieve purchase quote details
          let purchaseQuote = await PurchaseQuotation.getById(quotation_id, req);
          if (!purchaseQuote) throw new Error(`Purchase quote not found for quotation_id ${quotation_id}`);

          // Retrieve purchase quote items
          let purchaseQuoteItems = await PurchaseQuotationItems.getById(base_line_id, req);
          if (!purchaseQuoteItems) throw new Error(`Purchase quote item not found for base_line_id ${base_line_id}`);
          purchaseQuoteItems.base_type = base_type;
          purchaseQuoteItems.base_id = quotation_id;
          purchaseQuoteItems.base_line_id = base_line_id;
          purchaseQuoteItems.id = '';
          purchaseQuoteItems.comparequote_id = id;
          // Initialize vendor entry if not exists
          if (!groupedByVendor[vendor_id]) {
            groupedByVendor[vendor_id] = {
              vendor_id,
              name,
              location_id,
              branch_id,
              status,
              contact_person_id: purchaseQuote.contact_person_id,
              order_date,
              valid_until,
              quotation_id,
              posting_date,
              payment_term_id: purchaseQuote.payment_term_id,
              bp_project_id: purchaseQuote.bp_project_id,
              owner_id: purchaseQuote.owner_id,
              sales_emp_id: purchaseQuote.sales_emp_id,
              items: [],
              sub_total: 0,
              tax: 0,
              total: 0
            };
          }

          // Push item details to vendor's items array
          groupedByVendor[vendor_id].items.push(purchaseQuoteItems);
          // Calculate sub_total, tax, total
          groupedByVendor[vendor_id].sub_total += purchaseQuoteItems.total || 0;
          groupedByVendor[vendor_id].tax += purchaseQuoteItems.tax_amount || 0;
          groupedByVendor[vendor_id].total = groupedByVendor[vendor_id].sub_total + groupedByVendor[vendor_id].tax;

        } catch (error) {
          console.error(`Error processing item: ${error.message}`);
        }
      }));

      //console.log('groupedByVendor:', groupedByVendor);
      const groupedByVendorArray = Object.values(groupedByVendor);

      for (let index = 0; index < groupedByVendorArray.length; index++) {
        const element = groupedByVendorArray[index];
        //console.log("element:", element);
        // Get the next order number
        //let nextItem = 1;
        // const pOrder = await PurchaseOrder.getLastItem(req);
        // if (pOrder) {
        //   nextItem = pOrder.order_no + 1;
        // }
        const nextItem = await DocumentNumbering.getByDocIdType(46, null, req);
        if (nextItem) {
          element.order_no = nextItem;
        }

        // Set additional fields
        // element.order_no = nextItem;
        element.created_by = userId; // Assuming userId is defined earlier in your code

        // Create the purchase order
        const orderId = await PurchaseOrder.create(element, req);
        //console.log("Created Purchase Order with ID:", orderId);

        // Insert multiple items into the purchase order
        const result2 = await PurchaseOrderItems.insertMultiple(orderId, element.items, userId, req);
        //console.log("Inserted items into Purchase Order:", result2);
        let comparequote_items = element.items.map(item => item.comparequote_id);
        //console.log(comparequote_items);
        await PurchaseComparequoteItems.updateOrderId(orderId, comparequote_items, userId, req);

        await PurchaseComparequote.updateParentStatus(comparequote_id, "Closed", userId, req);

        // await PurchaseEnquiryItems.updateStatus(enquiry_id, "Closed", userId);
        await PurchaseEnquiry.updateParentStatus(enquiry_id, "Closed", userId, req);
      }
      const result = await PurchaseComparequoteItems.getByInvoiceId(comparequote_id, req);

      res.status(200).json({ status: 'success', message: 'Purchase order generated successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const generateOrderByCompareQuote = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      let userId = req.user.id;
      const quotationIds = req.body;

      let location_id = quotationIds.location_id;
      let comparequote_id = quotationIds.id;
      let enquiry_id = quotationIds.enquiry_id;
      let branch_id = quotationIds.branch_id;
      let posting_date = new Date();
      let status = 'Open';
      let order_date = new Date();
      let addonemonth = addOneMonthToDate(order_date);
      const valid_until = formatDate(addonemonth);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      const allQuotationItems = quotationIds.enquiryQuotation.flatMap(quotation =>
        quotation.items.map(item => ({
          ...item,                  // Spread all existing item properties
          vendor_id: quotation.vendor_id,  // Add supplier_id from parent quotation
          quotation_id: quotation.id,        // Add quotation_id from parent quotation
        }))
      );
      console.log("allQuotationItems:", allQuotationItems);

      let approved_quote_items = allQuotationItems?.filter(item => item.is_approved === true);
      console.log("approved_quote_items:", approved_quote_items);

      // Initialize accumulator object
      let groupedByVendor = {};

      // Process each item asynchronously
      await Promise.all(approved_quote_items.map(async (item) => {
        const { vendor_id, name, quotation_id, base_type, base_line_id, id, compare_id } = item;

        try {
          // Retrieve purchase quote details
          let purchaseQuote = await PurchaseQuotation.getById(quotation_id, req);
          if (!purchaseQuote) throw new Error(`Purchase quote not found for quotation_id ${quotation_id}`);

          // Retrieve purchase quote items
          let purchaseQuoteItems = await PurchaseQuotationItems.getById(base_line_id, req);
          if (!purchaseQuoteItems) throw new Error(`Purchase quote item not found for base_line_id ${base_line_id}`);
          purchaseQuoteItems.base_type = 'quotation';
          purchaseQuoteItems.base_id = quotation_id;
          purchaseQuoteItems.base_line_id = id;
          purchaseQuoteItems.id = '';
          purchaseQuoteItems.comparequote_id = comparequote_id;
          purchaseQuoteItems.compare_id = compare_id;
          // Initialize vendor entry if not exists
          if (!groupedByVendor[vendor_id]) {
            groupedByVendor[vendor_id] = {
              vendor_id,
              name: purchaseQuote.name,
              location_id,
              branch_id,
              status,
              contact_person_id: purchaseQuote.contact_person_id,
              order_date,
              valid_until,
              quotation_id,
              posting_date,
              payment_term_id: purchaseQuote.payment_term_id,
              due_date: purchaseQuote.due_date,
              comments: purchaseQuote.comments,
              bp_project_id: purchaseQuote.bp_project_id,
              owner_id: purchaseQuote.owner_id,
              sales_emp_id: purchaseQuote.sales_emp_id,
              currency_type: purchaseQuote.currency_type,
              currency_id: purchaseQuote.currency_id,
              exchange_rate: purchaseQuote.exchange_rate,
              purchase_type: purchaseQuote.purchase_type,
              mrs_no: purchaseQuote.mrs_no,
              mrs_date: purchaseQuote.mrs_date,
              narration: purchaseQuote.narration,
              items: [],
              sub_total: 0,
              // discount_percent  : purchaseQuote.discount_percent,
              // discount  : purchaseQuote.discount,
              // round_off  : purchaseQuote.round_off,
              // remarks  : purchaseQuote.remarks,
              gross_amount: 0,
              // freight_tax_amount  : 0,
              delivery_date: purchaseQuote.delivery_date,
              tax: 0,
              // freight  : 0,
              total: purchaseQuote.total
            };
          }

          // Push item details to vendor's items array
          groupedByVendor[vendor_id].items.push(purchaseQuoteItems);
          // Calculate sub_total, tax, total
          groupedByVendor[vendor_id].sub_total += purchaseQuoteItems.total || 0;
          groupedByVendor[vendor_id].gross_amount += purchaseQuoteItems.total || 0;
          groupedByVendor[vendor_id].tax += purchaseQuoteItems.tax_amount || 0;
          groupedByVendor[vendor_id].total = groupedByVendor[vendor_id].sub_total + groupedByVendor[vendor_id].tax;

        } catch (error) {
          console.error(`Error processing item: ${error.message}`);
        }
      }));

      //console.log('groupedByVendor:', groupedByVendor);
      const groupedByVendorArray = Object.values(groupedByVendor);
      // console.log("groupedByVendorArray:", groupedByVendorArray);

      for (let index = 0; index < groupedByVendorArray.length; index++) {
        const element = groupedByVendorArray[index];
        //console.log("element:", element);
        // Get the next order number
        // let nextItem = 1;
        // const pOrder = await PurchaseOrder.getLastItem(req);
        // if (pOrder) {
        //   nextItem = pOrder.order_no + 1;
        // }
        const nextItem = await DocumentNumbering.getByDocIdType(46, null, req);

        // Set additional fields
        element.order_no = nextItem || 1;
        element.created_by = userId; // Assuming userId is defined earlier in your code

        // Create the purchase order
        const orderId = await PurchaseOrder.create(element, req, transaction);
        //console.log("Created Purchase Order with ID:", orderId);

        // Insert multiple items into the purchase order
        const result2 = await PurchaseOrderItems.insertMultiple(orderId, element.items, userId, req, transaction);
        //console.log("Inserted items into Purchase Order:", result2);
        let comparequote_items = element.items.map(item => item.compare_id);
        console.log("comparequote_items:", comparequote_items);
        await PurchaseComparequotationItems.updateOrderId(orderId, comparequote_items, userId, req, transaction);

        await PurchaseComparequote.updateParentStatus(comparequote_id, "Closed", userId, req, transaction);

        // await PurchaseEnquiryItems.updateStatus(enquiry_id, "Closed", userId);
        await PurchaseEnquiry.updateParentStatus(enquiry_id, "Closed", userId, req, transaction);


        const menu_id = await MenuSettings.getIdByName(document_type, req);
        const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
        if (approvalDetails) {
          const approvalData = {}
          approvalData.document_type = document_type;
          approvalData.document_id = orderId;
          approvalData.template_id = approvalDetails.template_id;
          //approvalData.stage_id = approvalDetails.stage_id;
          approvalData.authorizer_id = approvalDetails.authorizer_ids;
          const authorizer_ids = approvalDetails.authorizer_ids.split(",");

          const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
          //console.log("stage_data:", stage_data);
          approvalData.stage_id = stage_data[0].stage_id;
          const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
          console.log("approvalInbox:", approvalInbox);
          if (approvalInbox) {
            const document_ids = approvalInbox.id.toString();
            if (stage_data) {
              await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
              console.log("ApprovalInboxStage:", ApprovalInboxStage);
              const fisrt_stage = stage_data[0];
              const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
              console.log("stage_authorizer:", stage_authorizer)
              if (stage_authorizer.length > 0) {
                const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
                await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);
                let message = "Request for Document Approval in " + document_type;
                //console.log("data.budget_deviation_flg:", data.budget_deviation_flg);
                // if (data.budget_deviation_flg) {
                //   message = "Request for Document Approval in " + document_type + " (Budget Deviation)";
                // }

                for (let index = 0; index < stage_authorizer.length; index++) {
                  const element = stage_authorizer[index];
                  const msgData = {
                    "from_id": userId,
                    "to_id": element.authorizer_id,
                    "subject": message,
                    "message": message,
                    "sender_type": "User",
                    "message_type": "Approval",
                    "document_type": "Approval",
                    "document_ids": document_ids
                  }
                  console.log("msgData:", msgData)
                  await Message.insert(msgData, req, transaction);
                }
              }
            }
          }

          await PurchaseOrder.updateParentStatus(orderId, 'Pending', userId, req, transaction);

        }
        if (orderId) {
          await DocumentNumbering.updateNextNo(46, null, req, transaction);
        }
      }

      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');

      const result = await PurchaseComparequotationItems.getByInvoiceId(comparequote_id, req);



      res.status(200).json({ status: 'success', message: 'Purchase order generated successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// Function to add one month to a date
function addOneMonthToDate(date) {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + 1);
  return newDate;
}

// Function to format a date as 'YYYY-MM-DD'
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-based, so we add 1
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseOrder.getAllSearch(dataFilter, req);
   for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        
        const company = await CompanyDetails.getById(element.branch_id, req); 
        console.log("company", company)
        element.company_name = company?.company_name || '';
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
      const purchaseOrder = await PurchaseOrder.getSearchDocumentNo(document_no, req);
      if (purchaseOrder) {
        const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
        purchaseOrder.buyer = buyer;
        const owner = await Employee.getById(purchaseOrder.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
        purchaseOrder.owner = owner;
        purchaseOrder.vendor = vendor;
        purchaseOrder.bp_project = bp_project;
        purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
        const items = await PurchaseOrderItems.getByOrderId(purchaseOrder.id, req);
        purchaseOrder.items = items;
        const attachments_list = await Files.getByParentId('purchase_order', purchaseOrder.id, req);
        purchaseOrder.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_order", purchaseOrder.id, req);
        purchaseOrder.freight_charges = freight_charges;

        // const company_details = await CompanyDetails.getById(1, req);
        // purchaseOrder.company = company_details

        const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        purchaseOrder.company = company_details;

        const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

        purchaseOrder.approvedBy = inboxAuthorizer;

        const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
        purchaseOrder.authorizer = Authorizer;

        purchaseOrder.currency = await Currency.getById(purchaseOrder.currency_id, req);
      }

      res.status(200).json({ status: 'success', data: purchaseOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}
const getChangeLog = (originalData, updatedData) => {
  const changeLog = {};

  // Iterate over each field in the updatedData
  for (const key in updatedData) {
    if (Object.prototype.hasOwnProperty.call(updatedData, key)) {
      // Compare values between originalData and updatedData
      const originalValue = originalData[key] || null; // Default old value to null if undefined
      const updatedValue = updatedData[key];

      if (originalValue !== updatedValue) {
        changeLog[key] = {
          old: originalValue,  // Log the original value
          new: updatedValue    // Log the updated value
        };
      }
    }
  }

  return changeLog;
};

const getLogByParentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseOrderLog = await PurchaseOrderLog.getLogByParentId(id, req);

      res.status(200).json({ status: 'success', data: purchaseOrderLog });
    });
  }
  catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseOrder.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Order cancelled successfully', data: result });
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
      await PurchaseOrder.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Order closed successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseOrder.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getCostcenterValueByProject = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { project_id, cost_center_id } = req.body;
      const project = await BpProject.getById(project_id, req);
      const cost_center = await CostCenter.getById(cost_center_id, req);
      const salesOrder = await PurchaseOrder.getCostcenterValueByProject(project_id, cost_center_id, req);
      res.status(200).json({ status: 'success', data: salesOrder, project: project, cost_center: cost_center });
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

  const data = await PurchaseOrder.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  // console.log("data:", data);
  return data;
}

const getHistory = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const history = await PurchaseOrder.getHistory(id, req);
      res.status(200).json({ status: 'success', data: history });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAdvancePayment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      // const salesDeliveryItems = await PurchaseOrderItems.(id, req);
      // console.log("salesDeliveryItems:", salesDeliveryItems)
      // const salesOrderId = [...new Set(
      //   salesDeliveryItems
      //     .filter(item => item.base_type === 'Orders')
      //     .map(item => item.base_id)
      // )];
      console.log("salesOrderId:", id)

      const advPayment = await PurchaseAdvancepayItems.getByOrderIds([id], req);
      console.log("advPayment:", advPayment)

      // const result = await getAllSearchDetails(req);

      res.status(200).json({ status: 'success', message: 'Purchase Order advace successfully', data: advPayment });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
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
  generateOrder,
  search,
  searchDocumentNo,
  getLogByParentId,
  cancelEntry, closeEntry,
  getFirstLastNextPrevDocumentNo,
  getCostcenterValueByProject,
  generateOrderByCompareQuote,
  getAdvancePayment,
  getHistory,
  getLogByParentId
};
