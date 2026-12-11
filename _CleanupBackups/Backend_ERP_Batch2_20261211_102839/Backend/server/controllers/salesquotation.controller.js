const SalesQuotation = require('../models/SalesQuotation');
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
const SalesQuotationItems = require('../models/SalesQuotationItems');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const SalesEnquiryItems = require('../models/SalesEnquiryItems');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const CompanyDetails = require('../models/CompanyDetails');
const FreightCharges = require('../models/FreightCharges');
const ApprovalInbox = require('../models/ApprovalInbox');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const Message = require('../models/Message');
const DocumentNumbering = require('../models/DocumentNumbering');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const SalesEnquiry = require('../models/SalesEnquiry');
const RevisionLog = require('../models/RevisionLog');
const Branch = require('../models/Branch');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');

const salesQuotationAuditConfig = {
  parentFields: [
    { field: 'quotation_no', label: 'Quotation No' },
    { field: 'status', label: 'Status' },
    { field: 'quotation_date', label: 'Quotation Date' },
    { field: 'valid_until', label: 'Valid Until' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'sales_type', label: 'Sales Type' },
    { field: 'project_name', label: 'Project Name' },
    { field: 'lead_time', label: 'Lead Time' },
    { field: 'enquiry_id', label: 'Enquiry' },
    { field: 'enquiry_no', label: 'Enquiry No' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' },
    { field: 'terms_conditions', label: 'Terms & Conditions' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'special_discount_percent', label: 'Special Discount %', numeric: true },
    { field: 'special_discount', label: 'Special Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'tele_caller_name', label: 'Tele Caller' },
    { field: 'referred_by', label: 'Referred By' },
    { field: 'referral_contact', label: 'Referral Contact' },
    { field: 'branch_showroom_id', label: 'Branch Showroom' },
    { field: 'convert_currency_id', label: 'Convert Currency' },
    { field: 'convert_currency_rate', label: 'Convert Currency Rate', numeric: true }
  ],
  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'mrp_unit_price', label: 'MRP Unit Price', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'sold_price', label: 'Sold Price', numeric: true },
    { field: 'approval_price', label: 'Approval Price', numeric: true },
    { field: 'dealer_price', label: 'Dealer Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'technical_specification', label: 'Technical Specification' },
    { field: 'standard_price', label: 'Standard Price', numeric: true },
    { field: 'profit_percent', label: 'Profit %', numeric: true },
    { field: 'revision_rate', label: 'Revision Rate', numeric: true },
    { field: 'cog_distr_rule', label: 'COG Distribution Rule' },
    { field: 'distr_rule', label: 'Distribution Rule' }
  ]
};


const document_type = "Sales Quotation";
const { checkRestrictedWarehouse, checkAllowedWarehouse } = require('../utils/warehouseRestriction');

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);
      const whError = (await checkRestrictedWarehouse(userId, data.items, [], req)) || (await checkAllowedWarehouse(userId, data.items, [], req));
      if (whError) return res.status(400).json({ status: 'error', message: whError });
      // ── PREVENT DUPLICATE QUOTATION AGAINST THE SAME ENQUIRY ──
      const enquiryIds = [
        ...new Set(
          (data.items || [])
            .map(item => item.enquiry_id)
            .filter(eid => eid !== null && eid !== undefined && eid !== '')
        )
      ];

      for (const enquiryId of enquiryIds) {
        const existing = await SalesQuotationItems.getExistingQuotationByEnquiryId(enquiryId, req);
        if (existing) {
          return res.status(200).json({
            status: 'error',
            message: `There is already an existing quotation against this enquiry with quotation No: ${existing.quotation_no}`
          });
        }
      }
      // ────────────────────────────────────────────────────────
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(36, null, req);
      if (nextItem) {
        data.quotation_no = nextItem;
      }
      const id = await SalesQuotation.create(data, req, transaction);
      const result2 = await SalesQuotationItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await SalesEnquiryItems.updateStatus(data.items, userId, req, transaction);
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_quotation", id, data.freight_charges, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('sales_quotation', id, attachmentIds, req, transaction);
      }
      await RevisionLog.create({
        record_id: id,
        revision_no: 1,
        table_name: 'sales_quotation',
        previous_data: null,
        new_data: data,
        operation: 'INSERT',
        changed_by: userId
      }, req, transaction);
      let isDealer = false;
      if (data.customer_id) {
        const cust = await BusinessPartner.getById(data.customer_id, req);
        if (cust) {
          const candidates = [cust.level2_group_name, cust.level1_group_name, cust.group_name].filter(Boolean);
          isDealer = candidates.some(name => name.toString().trim().toLowerCase().includes('dealer'));
        }
      }
      let hasBelowListPriceItem = false;
      for (const it of (data.items || [])) {
        if (!it.item_id || it.is_deleted) continue;
        const soldPrice = parseFloat(it.sold_price) || 0;
        const listPrice = isDealer ? (parseFloat(it.dealer_price) || 0) : (parseFloat(it.selling_price) || 0);
        if (listPrice > 0 && soldPrice < listPrice) {
          hasBelowListPriceItem = true;
          break;
        }
      }
      if (hasBelowListPriceItem || data.approval_flg === 1) {
        data.approval_flg = 1;
      } else {
        data.approval_flg = 0;
      }

      if (data.approval_flg === 1) {
        const menu_id = await MenuSettings.getIdByName(document_type, req);
        const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
        if (!approvalDetails) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: 'This quotation requires approval (a line price is below the selling/dealer price), but no active approval template is configured for you on Sales Quotation. Please contact your administrator.'
          });
        }

        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        //approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);
        if (!stage_data || stage_data.length === 0) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: 'This quotation requires approval, but the matched approval template has no stages configured. Please contact your administrator.'
          });
        }
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
          const fisrt_stage = stage_data[0];
          const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
          console.log("stage_authorizer:", stage_authorizer)
          if (!stage_authorizer || stage_authorizer.length === 0) {
            await transaction.rollback();
            return res.status(400).json({
              status: 'error',
              message: 'This quotation requires approval, but no authorizer is configured for the first approval stage. Please contact your administrator.'
            });
          }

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

        await SalesQuotation.updateParentStatus(id, 'Pending', userId, req, transaction);
      }
      if (id) {
        //await DocumentNumbering.updateNextNo(36, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(36, null, req, transaction);
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Quotation created successfully', data: result1 });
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
      const salesEnquiries = await SalesQuotation.getAll(req);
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
      const salesQuotation = await SalesQuotation.getById(id, req);
      if (salesQuotation) {
        const latestApproval = await ApprovalInbox.getLatestByDocument(document_type, id, req);
        salesQuotation.approval_status = (latestApproval && latestApproval.status !== 'Cancelled') ? latestApproval.status : null;

        const allAuthorizers = await ApprovalInboxAuthorizer.getAuthorizerDetails(document_type, salesQuotation.id, req);
        let currentAuthorizers = allAuthorizers || [];
        if (latestApproval && latestApproval.id) {
          const latestGroup = (allAuthorizers || []).filter(item => item.parent_id === latestApproval.id);
          if (latestGroup.length > 0) {
            currentAuthorizers = latestGroup;
          }
        }

        let authorizersWithComments = currentAuthorizers.filter(
          item => item.comments && String(item.comments).trim() !== ''
        );
        if (authorizersWithComments.length === 0 && allAuthorizers && allAuthorizers.length > 0) {
          authorizersWithComments = allAuthorizers.filter(
            item => item.comments && String(item.comments).trim() !== ''
          );
        }

        if (authorizersWithComments.length > 0) {
          const comments = authorizersWithComments.length === 1
            ? authorizersWithComments[0].comments
            : authorizersWithComments.map(item => `${item.authorizer_name ? item.authorizer_name + ': ' : ''}${item.comments}`).join('\n');
          salesQuotation.approval_comments = comments;
          salesQuotation.comments = comments;
        } else {
          salesQuotation.approval_comments = '';
          salesQuotation.comments = '';
        }
        const buyer = await Employee.getById(salesQuotation.sales_emp_id, req);
        salesQuotation.buyer = buyer;
        const owner = await Employee.getById(salesQuotation.owner_id, req);
        const customer = await BusinessPartner.getById(salesQuotation.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesQuotation.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesQuotation.bp_project_id, req);
        salesQuotation.owner = owner || { last_name: '', first_name: '' };
        salesQuotation.customer = customer;
        salesQuotation.bp_project = bp_project;
        const items = await SalesQuotationItems.getByQuotationId(id, req);
        salesQuotation.items = items;
        const attachments_list = await Files.getByParentId('sales_quotation', id, req);
        salesQuotation.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_quotation", id, req);
        salesQuotation.freight_charges = freight_charges;
        const company_details = await CompanyDetails.getById(1, req);
        salesQuotation.company = company_details

        const revisionData = await RevisionLog.getByRecord(id, 'sales_quotation', req);
        salesQuotation.revision_id = (revisionData && revisionData.length > 0) ? revisionData[0].revision_no : (salesQuotation.revision_id || 1);
        res.status(200).json({ status: 'success', data: salesQuotation });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Quotation not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesQuotation = await SalesQuotation.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesQuotation });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const quotationIds = req.body;
      console.log(quotationIds);
      // const salesQuotation = await SalesQuotation.getRemarksById(quotationIds);
      const parent_id = quotationIds[0];
      const parentData = await SalesQuotation.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("sales_quotation", parent_id, req);
        parentData.freight_charges = freight_charges;
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      const items = await SalesQuotationItems.getBySelectedId(quotationIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales quotation items not found' });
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
      const salesQuotation = await SalesQuotation.getLastItem(req);
      let nextItem = 1;
      if (salesQuotation) {
        nextItem = salesQuotation.quotation_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       const result = await SalesQuotation.update(id, data, req, transaction);
//       const result2 = await SalesQuotationItems.insertMultiple(id, data.items, userId, req, transaction);
//       //const result3 = await SalesEnquiryItems.updateStatus(data.items, userId, req, transaction);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_quotation", id, data.freight_charges, userId, req, transaction);
//       }

//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales Quotation updated successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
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
      const whOldItems = await SalesQuotationItems.getByQuotationId(id, req);
      const whError = (await checkRestrictedWarehouse(userId, data.items, whOldItems, req)) || (await checkAllowedWarehouse(userId, data.items, whOldItems, req));
      if (whError) return res.status(400).json({ status: 'error', message: whError });

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const oldParent = await SalesQuotation.getById(id, req);
      const oldItems = await SalesQuotationItems.getByQuotationId(id, req);
      oldParent.items = oldItems;

      const activeItems = (data.items || []).filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );

      const changes = await compareDocumentChanges(
        oldParent,
        oldItems,
        data,
        activeItems,
        {
          ...salesQuotationAuditConfig,
          deletedItemIds: data.items_to_delete || []
        }
      );

      console.log('Sales Quotation Changes:', changes);

      const hasChanges = (changes && changes.length > 0) ||
        data.revision_flg == 1 ||
        (data.items_to_delete && data.items_to_delete.length > 0);

      let next_revision_no = parseInt(data.revision_id) || parseInt(oldParent?.revision_id) || 1;
      if (hasChanges) {
        const lastItem = await RevisionLog.getNextRevisionId(id, 'sales_quotation', req);
        const last_revision_no = parseInt(lastItem?.revision_no) || 0;
        const current_rev = parseInt(oldParent?.revision_id) || 0;
        const base_revision_no = Math.max(last_revision_no, current_rev);
        next_revision_no = base_revision_no > 0 ? (base_revision_no + 1) : 1;

        data.revision_id = next_revision_no;
        data.revision_flg = 1;
        if (Array.isArray(data.items)) {
          data.items.forEach(item => {
            item.revision_id = next_revision_no;
          });
        }
        activeItems.forEach(item => {
          item.revision_id = next_revision_no;
        });
      }

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales quotation items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesQuotationItems.delete(itemId, req, transaction);
        }
      }

      // Check server-side whether approval is required based on item prices and customer debtor group
      let isDealer = false;
      if (data.customer_id) {
        const cust = await BusinessPartner.getById(data.customer_id, req);
        if (cust) {
          const candidates = [cust.level2_group_name, cust.level1_group_name, cust.group_name].filter(Boolean);
          isDealer = candidates.some(name => name.toString().trim().toLowerCase().includes('dealer'));
        }
      }

      let hasBelowListPriceItem = false;
      for (const it of activeItems) {
        const soldPrice = parseFloat(it.sold_price) || 0;
        const listPrice = isDealer ? (parseFloat(it.dealer_price) || 0) : (parseFloat(it.selling_price) || 0);
        if (listPrice > 0 && soldPrice < listPrice) {
          hasBelowListPriceItem = true;
          break;
        }
      }

      if (hasBelowListPriceItem || data.approval_flg === 1) {
        console.log('approval incoming')
        data.approval_flg = 1;
        data.status = 'Pending';
      } else {
        console.log('No approval incoming')
        data.approval_flg = 0;
        data.status = 'Open';
      }

      const result = await SalesQuotation.update(id, data, req, transaction);
      const result2 = await SalesQuotationItems.insertMultiple(id, activeItems, userId, req, transaction);

      if (data.approval_flg === 1) {
        // Cancel prior pending or rejected approvals before initiating fresh approval
        await ApprovalInbox.cancelPendingOrRejectedByDocument(document_type, id, userId, req, transaction);

        const menu_id = await MenuSettings.getIdByName(document_type, req);
        const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
        if (!approvalDetails) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: 'This quotation requires approval (a line price is below the selling/dealer price), but no active approval template is configured for you on Sales Quotation. Please contact your administrator.'
          });
        }

        const approvalData = {};
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        if (!stage_data || stage_data.length === 0) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: 'This quotation requires approval, but the matched approval template has no stages configured. Please contact your administrator.'
          });
        }
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);
          const fisrt_stage = stage_data[0];
          const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
          if (!stage_authorizer || stage_authorizer.length === 0) {
            await transaction.rollback();
            return res.status(400).json({
              status: 'error',
              message: 'This quotation requires approval, but no authorizer is configured for the first approval stage. Please contact your administrator.'
            });
          }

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
            };
            await Message.insert(msgData, req, transaction);
          }
        }

        await SalesQuotation.updateParentStatus(id, 'Pending', userId, req, transaction);
      } else {
        // Prices are higher than/equal to selling/dealer price - no approval required anymore!
        // Reset status to 'Open' and cancel previous pending or rejected approvals for this quotation
        await SalesQuotation.updateParentStatus(id, 'Open', userId, req, transaction);
        await ApprovalInbox.cancelPendingOrRejectedByDocument(document_type, id, userId, req, transaction);
      }

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_quotation", id, data.freight_charges, userId, req, transaction);
      }

      if (hasChanges) {
        await RevisionLog.create({
          record_id: data.id || id,
          revision_no: next_revision_no,
          table_name: 'sales_quotation',
          previous_data: oldParent,
          new_data: data,
          operation: 'UPDATE',
          changed_by: userId
        }, req, transaction);
      }

      // const logData = {
      //   parent_id: id,
      //   action: "Update",
      //   description: `Sales Quotation updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
      //   created_by: userId
      // };
      // await SalesQuotationLog.create(logData, req); 
      // await transaction.rollback();

      if (changes.length > 0) {
        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);
        request.input("document_type", sql.NVarChar(100), document_type);
        request.input("document_no", sql.NVarChar(100), oldParent.quotation_no);
        request.input("updated_date", sql.Date, updatedAt);
        request.input("updated_time", sql.Time, updatedAt);
        request.input("updated_by", sql.NVarChar(150), updatedByUser?.name || ""); request.input("user_id", sql.Int, userId);
        request.input("change_message", sql.NVarChar(sql.MAX), changes.join("; "));
        await request.query(`
            INSERT INTO document_edit_log
            (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
            VALUES
            (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
        `);
      }
      await transaction.commit();
      console.log('Sales Quotation transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Quotation updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Quotation transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesQuotation.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Quotation deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      var data = {

        sales_emp_list: sales_emp_list,
        payment_terms_list: payment_terms_list,
        cost_center_list: cost_center_list,
        uom_group_list: uom_group_list,
        item_list: item_list,
        tax_group_list: tax_group_list,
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
      const data = await SalesQuotation.getAllSearch(dataFilter, req);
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
      const salesQuotation = await SalesQuotation.getSearchDocumentNo(document_no, req);
      if (salesQuotation) {
        const buyer = await Employee.getById(salesQuotation.sales_emp_id, req);
        salesQuotation.buyer = buyer;
        const owner = await Employee.getById(salesQuotation.owner_id, req);
        const customer = await BusinessPartner.getById(salesQuotation.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesQuotation.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesQuotation.bp_project_id, req);
        salesQuotation.owner = owner;
        salesQuotation.customer = customer;
        salesQuotation.bp_project = bp_project;
        const items = await SalesQuotationItems.getByQuotationId(salesQuotation.id, req);
        salesQuotation.items = items;
        const attachments_list = await Files.getByParentId('sales_quotation', salesQuotation.id, req);
        salesQuotation.attachments_list = attachments_list;

        const freight_charges = await FreightCharges.getFreightCharges("sales_quotation", salesQuotation.id, req);
        salesQuotation.freight_charges = freight_charges;

        const company_details = await CompanyDetails.getById(1, req);
        salesQuotation.company = company_details
      }

      res.status(200).json({ status: 'success', data: salesQuotation });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesQuotation.getFirstLastNextPrevDocumentNo(document_id, req);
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
      await SalesQuotation.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'sales Quotation cancelled successfully', data: result });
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
      await SalesQuotation.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'sales Quotation closed successfully', data: result });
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

  const data = await SalesQuotation.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
}


const getSalesQuotationRevisionId = async (req, res) => {
  try {
    const { document_id, revision_no } = req.body;
    // const shift = await JobCosting.getJobcostingRevisionId(document_id, revision_no, req);
    const job_costing = await RevisionLog.getByRecordRevisionId(document_id, revision_no, 'sales_quotation', req);
    const shift = JSON.parse(job_costing?.new_data || '{}');
    //console.log("shift:",job_costing)
    if (shift) {


      const branch_details = await Branch.getById(shift.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      shift.company = company_details;

      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'SalesQuotation not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getRevisionByDocumentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_id = req.body.document_id;
      // const shift = await SalesOrderItems.getRevisionByDocumentId(document_id, req);
      const shift = await RevisionLog.getByRecord(document_id, 'sales_quotation', req);
      if (shift) {
        for (let index = 0; index < shift.length; index++) {
          const element = shift[index];
          const changed_by = await User.getById(element.changed_by, req);
          element.changedby_name = changed_by?.name;
        }

      }

      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getRevisionData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id, revision_id } = req.body;
      console.log("document_id:", document_id)
      console.log("revision_id:", revision_id)
      //const salesOrder = await SalesOrder.getById(document_id, req);
      const salesOrder = await RevisionLog.getByRecordRevisionId(document_id, revision_id, 'sales_quotation', req);
      const shift = JSON.parse(salesOrder?.new_data || '{}');
      if (shift) {
        const branch_details = await Branch.getById(shift.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        shift.company = company_details;

        // The revision snapshot's status/approval_status are frozen at the moment the
        // revision was saved (e.g. 'Pending'). Overlay the document's current live status
        // so an approval actioned afterwards (Pending -> Open) shows correctly here too.
        const liveQuotation = await SalesQuotation.getById(document_id, req);
        if (liveQuotation) {
          shift.status = liveQuotation.status;
        }
        const latestApproval = await ApprovalInbox.getLatestByDocument(document_type, document_id, req);
        shift.approval_status = (latestApproval && latestApproval.status !== 'Cancelled') ? latestApproval.status : null;

        const allAuthorizers = await ApprovalInboxAuthorizer.getAuthorizerDetails(document_type, document_id, req);
        let currentAuthorizers = allAuthorizers || [];
        if (latestApproval && latestApproval.id) {
          const latestGroup = (allAuthorizers || []).filter(item => item.parent_id === latestApproval.id);
          if (latestGroup.length > 0) {
            currentAuthorizers = latestGroup;
          }
        }

        let authorizersWithComments = currentAuthorizers.filter(
          item => item.comments && String(item.comments).trim() !== ''
        );
        if (authorizersWithComments.length === 0 && allAuthorizers && allAuthorizers.length > 0) {
          authorizersWithComments = allAuthorizers.filter(
            item => item.comments && String(item.comments).trim() !== ''
          );
        }

        if (authorizersWithComments.length > 0) {
          const comments = authorizersWithComments.length === 1
            ? authorizersWithComments[0].comments
            : authorizersWithComments.map(item => `${item.authorizer_name ? item.authorizer_name + ': ' : ''}${item.comments}`).join('\n');
          shift.approval_comments = comments;
          shift.comments = comments;
        } else {
          shift.approval_comments = '';
          shift.comments = '';
        }

        res.status(200).json({ status: 'success', data: shift });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales orders not found' });
      }

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getSalesQuotationByClientIdRevisionId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const client_id = req.body.client_id;
      const project_id = req.body.project_id;
      const sales_quotation_id = req.body.sales_quotation_id;
      const sales_quotation_revision_id = req.body.sales_quotation_revision_id;
      const shift = await SalesQuotation.getSalesQuotationByClientIdRevisionId(client_id, project_id, sales_quotation_id, sales_quotation_revision_id, req);


      res.status(200).json({ status: 'success', data: shift });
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
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry,
  getSalesQuotationRevisionId,
  getRevisionByDocumentId,
  getRevisionData,
  getSalesQuotationByClientIdRevisionId,
};
