const SalesEnquiry = require("../models/SalesEnquiry");
const { promisify } = require("util");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const getConnection = require("../server");
const { customAlphabet } = require("nanoid");
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require("../config");
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require("../middleware/authJwt");
const sql = require("mssql");
const PaymentTerm = require("../models/PaymentTerm");
const Employee = require("../models/Employee");
const BusinessPartner = require("../models/BusinessPartner");
const BusinesspartnerAddress = require("../models/BusinesspartnerAddress");
const BpProject = require("../models/BpProject");
const BPContactPerson = require("../models/BPContactPerson");
const SalesEnquiryItems = require("../models/SalesEnquiryItems");
const CostCenter = require("../models/CostCenter");
const UomGroup = require("../models/UomGroup");
const Items = require("../models/Items");
const TaxGroups = require("../models/TaxGroups");
const Files = require("../models/Files");
const FreightCharges = require("../models/FreightCharges");
const ApprovalInbox = require("../models/ApprovalInbox");
const ApprovalTemplate = require("../models/ApprovalTemplate");
const MenuSettings = require("../models/MenuSettings");
const Message = require("../models/Message");
const Notification = require("../models/Notification");
const DocumentNumbering = require("../models/DocumentNumbering");
const ApprovalTemplateStage = require("../models/ApprovalTemplateStage");
const ApprovalInboxStage = require("../models/ApprovalInboxStage");
const ApprovalInboxAuthorizer = require("../models/ApprovalInboxAuthorizer");
const ApprovalStageAuthorizer = require("../models/ApprovalStageAuthorizer");
const SalesDelivery = require("../models/SalesDelivery");
const User = require("../models/User")
const { getISTDate } = require('../utils/documentAudit');
const document_type = "Sales Enquiry";
const { checkRestrictedWarehouse, checkAllowedWarehouse } = require('../utils/warehouseRestriction');
const salesEnquiryAuditConfig = {
  parentFields: [
    { field: 'enquiry_no', label: 'Enquiry No' },
    { field: 'status', label: 'Status' },
    { field: 'enquiry_date', label: 'Enquiry Date' },
    { field: 'valid_until', label: 'Valid Until' },
    { field: 'name', label: 'Customer Name' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'sales_type', label: 'Sales Type' },
    { field: 'is_bid', label: 'Bid Status' },
    { field: 'notbid_reasons', label: 'Not Bid Reason' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'project_name', label: 'Project Name' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'type_of_call', label: 'Type Of Call' },
    { field: 'tele_caller_id', label: 'Tele Caller' },
    { field: 'tele_caller_status', label: 'Tele Caller Status' },
    { field: 'tele_caller_remarks', label: 'Tele Caller Remarks' },
    { field: 'executive_status', label: 'Executive Status' },
    { field: 'source', label: 'Source' },
    { field: 'enquiry_brand', label: 'Enquiry Brand' },
    { field: 'forward', label: 'Forward' },
    { field: 'enquiry_detail', label: 'Enquiry Detail' },
    { field: 'budget', label: 'Budget', numeric: true },
    { field: 'next_followup_date', label: 'Next Followup Date' },
    { field: 'response', label: 'Response' },
    { field: 'sales_exe_status', label: 'Sales Executive Status' },
    { field: 'sr_visit', label: 'SR Visit' },
    { field: 'value', label: 'Value', numeric: true },
    { field: 'quote_value', label: 'Quote Value', numeric: true },
    { field: 'order_lost_value', label: 'Order Lost Value', numeric: true },
    { field: 'order_no', label: 'Order No' },
    { field: 'model_no', label: 'Model No' },
    { field: 'reason_for_cancel', label: 'Reason For Cancel' },
    { field: 'cold_before_price', label: 'Cold Before Price' },
    { field: 'lost_compet_price', label: 'Lost Competitor Price' },
    { field: 'referred_by', label: 'Referred By' },
    { field: 'referral_contact', label: 'Referral Contact' }
  ],
  itemFields: [
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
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
    { field: 'remaining_qty', label: 'Remaining Quantity', numeric: true },
    { field: 'base_type', label: 'Base Type' },
    { field: 'base_id', label: 'Base ID' },
    { field: 'base_line_id', label: 'Base Line ID' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'technical_specification', label: 'Technical Specification' },
    { field: 'cost_head_1', label: 'Cost Head 1' },
    { field: 'cost_head_2', label: 'Cost Head 2' },
    { field: 'cost_head_3', label: 'Cost Head 3' },
    { field: 'cost_head_4', label: 'Cost Head 4' },
    { field: 'cost_head_5', label: 'Cost Head 5' },
    { field: 'cost_head_1_type', label: 'Cost Head 1 Type' },
    { field: 'cost_head_2_type', label: 'Cost Head 2 Type' },
    { field: 'cost_head_3_type', label: 'Cost Head 3 Type' },
    { field: 'cost_head_4_type', label: 'Cost Head 4 Type' },
    { field: 'cost_head_5_type', label: 'Cost Head 5 Type' },
    { field: 'mrp_unit_price', label: 'MRP Unit Price', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'approval_price', label: 'Approval Price', numeric: true },
    { field: 'dealer_price', label: 'Dealer Price', numeric: true },
    { field: 'sold_price', label: 'Sold Price', numeric: true }
  ]
};
const { compareDocumentChanges } = require("../utils/documentAudit");
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);

      const whError = (await checkRestrictedWarehouse(userId, data.items, [], req)) || (await checkAllowedWarehouse(userId, data.items, [], req));
      if (whError) return res.status(400).json({ status: 'error', message: whError });

      if (data.customer_id && data.executive_id) {
        const existingExecutive = await SalesEnquiry.getExecutiveByCustomer(
          data.customer_id,
          req
        );

        if (existingExecutive) {
          // If the current executive is different from the one already assigned
          if (existingExecutive.executive_id !== data.executive_id) {
            return res.status(201).json({
              status: "error",
              message: `Sales Executive ${existingExecutive.executive_name} is already handling this customer. Only ${existingExecutive.executive_name} can create enquiries for this customer.`
            });
          }
        }
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(35, null, req);
      if (nextItem) {
        data.enquiry_no = nextItem;
      }
      const id = await SalesEnquiry.create(data, req, transaction);
      const result2 = await SalesEnquiryItems.insertMultiple(
        id,
        data.items,
        userId,
        req,
        transaction,
      );

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple(
          "sales_enquiry",
          id,
          data.freight_charges,
          userId,
          req,
          transaction,
        );
      }

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map((attachment) => attachment.id);
        const result4 = await Files.updateParentId(
          "sales_enquiry",
          id,
          attachmentIds,
          req,
          transaction,
        );
      }

      if (data.executive_id && data.executive_id > 0) {
        await sendExecutiveNotification(
          data.executive_id,
          data.enquiry_no,
          id,
          req,
          transaction,
        );
        await SalesEnquiry.markExecutiveNotificationSent(id, req, transaction);
      }

      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(
        userId,
        menu_id,
        req,
      );
      if (approvalDetails) {
        const approvalData = {};
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        //approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(
          approvalDetails.template_id,
          req,
        );
        console.log("stage_data:", stage_data);
        if (!stage_data || stage_data.length === 0) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: 'This enquiry requires approval, but the matched approval template has no stages configured. Please contact your administrator.'
          });
        }
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(
          approvalData,
          userId,
          req,
          transaction,
        );
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(
              approvalInbox.id,
              stage_data,
              userId,
              req,
              transaction,
            );
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(
              fisrt_stage.stage_id,
              req,
            );
            console.log("stage_authorizer:", stage_authorizer);
            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(
                (item) => item.authorizer_id,
              );
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
                approvalInbox.id,
                fisrt_stage.stage_id,
                authorizerIds,
                userId,
                req,
                transaction,
              );

              for (let index = 0; index < stage_authorizer.length; index++) {
                const element = stage_authorizer[index];
                const msgData = {
                  from_id: userId,
                  to_id: element.authorizer_id,
                  subject: "Request for Document Approval ",
                  message: "Request for Document Approval in " + document_type,
                  sender_type: "User",
                  message_type: "Approval",
                  document_type: "Approval",
                  document_ids: document_ids,
                };
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await SalesEnquiry.updateParentStatus(
          id,
          "Pending",
          userId,
          req,
          transaction,
        );
      }
      if (id) {
        //await DocumentNumbering.updateNextNo(35, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(35, null, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log("Transaction committed successfully.");
      //const result1 = await SalesEnquiry.getAll(req);
      const result1 = await getAllSearchDetails(req);
      res
        .status(201)
        .json({
          status: "success",
          message: "Sales enquiry created successfully",
          data: result1,
        });
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch (rollbackError) { console.error('Rollback failed:', rollbackError); }
    }
    console.error('Error creating sales enquiry:', error);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

const getAllOpenEnquiry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesEnquiries = await SalesEnquiry.getAllOpenEnquiry(req);
      res.status(200).json({ status: "success", data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesEnquiries = await SalesEnquiry.getByCustomerId(id, req);
      res.status(200).json({ status: "success", data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getBidByCustId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesEnquiries = await SalesEnquiry.getBidByCustId(id, req);
      res.status(200).json({ status: "success", data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesEnquiries = await SalesEnquiry.getAll(req);
      res.status(200).json({ status: "success", data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesEnquiry = await SalesEnquiry.getById(id, req);
      if (salesEnquiry) {
        const buyer = await Employee.getById(salesEnquiry.sales_emp_id, req);
        salesEnquiry.buyer = buyer;
        const owner = await Employee.getById(salesEnquiry.owner_id, req);
        const customer = await BusinessPartner.getById(
          salesEnquiry.customer_id,
          req,
        );
        const contactPersons = await BPContactPerson.getByBpId(
          salesEnquiry.customer_id,
          req,
        );
        customer.contactPersons = contactPersons || [];
        const bp_project = await BpProject.getById(
          salesEnquiry.bp_project_id,
          req,
        );

        const addresses = await BusinesspartnerAddress.getByBpIdWithDetails(
          salesEnquiry.customer_id,
          req,
        );
        customer.addresses = addresses || [];
        salesEnquiry.owner = owner || { last_name: "", first_name: "" };
        salesEnquiry.customer = customer;
        salesEnquiry.bp_project = bp_project;
        const items = await SalesEnquiryItems.getByEnquiryId(id, req);
        // for (let i = 0; i < items.length; i++) {
        //   const element = items[i];
        //   console.log("taxcolde", element.tax_code);
        //   let total = element.total
        //   let rate_percentage = 0;
        //   if(element.tax_code != "")
        //   {
        //     let taxgroups = await TaxGroups.getById(element.tax_code);
        //     console.log('taxgroups:', taxgroups);
        //     element.taxgroups = taxgroups;
        //     rate_percentage = taxgroups.rate_percentage;
        //   }
        //   tax_amount = total * (rate_percentage / 100);
        //   element.tax_rate = rate_percentage;
        //   element.tax_amount = tax_amount;
        // }
        salesEnquiry.items = items || [];
        const attachments_list = await Files.getByParentId(
          "sales_enquiry",
          id,
          req,
        );
        salesEnquiry.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges(
          "sales_enquiry",
          id,
          req,
        );
        salesEnquiry.freight_charges = freight_charges;

        res.status(200).json({ status: "success", data: salesEnquiry });
      } else {
        res
          .status(404)
          .json({ status: "error", message: "Sales enquiry not found" });
      }
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const enquiryIds = req.body;
      console.log(enquiryIds);
      const parent_id = enquiryIds[0];
      const parentData = await SalesEnquiry.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges(
          "sales_enquiry",
          parent_id,
          req,
        );
        parentData.freight_charges = freight_charges;
      }
      const items = await SalesEnquiryItems.getBySelectedId(enquiryIds, req);
      // salesEnquiry.items = items;
      if (items) {
        res
          .status(200)
          .json({ status: "success", data: items, parentData: parentData });
      } else {
        res
          .status(404)
          .json({ status: "error", message: "Sales enquiry items not found" });
      }
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesEnquiry = await SalesEnquiry.getLastItem(req);
      let nextItem = 1;
      if (salesEnquiry) {
        nextItem = salesEnquiry.enquiry_no + 1;
      }

      res.status(200).json({ status: "success", data: nextItem });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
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
//       const result = await SalesEnquiry.update(id, data, req, transaction);
//       console.log(data.items);
//       const result2 = await SalesEnquiryItems.insertMultiple(id, data.items, userId, req, transaction)
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_enquiry", id, data.freight_charges, userId, req, transaction);
//       }

//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       // const result1 = await SalesEnquiry.getAll(req);
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales enquiry updated successfully', data: result1 });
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
      const whOldItems = await SalesEnquiryItems.getByEnquiryId(id, req);
      const whError = (await checkRestrictedWarehouse(userId, data.items, whOldItems, req)) || (await checkAllowedWarehouse(userId, data.items, whOldItems, req));
      if (whError) return res.status(400).json({ status: 'error', message: whError });

      const existingEnquiry = await SalesEnquiry.getById(id, req);
      const isCancelling =
        data.status === "Cancelled" && existingEnquiry.status !== "Cancelled";

      if (isCancelling) {
        if (existingEnquiry.status === "Closed") {
          return res.status(400).json({
            status: "error",
            message: "A closed enquiry cannot be cancelled.",
          });
        }
        if (await SalesEnquiry.hasActiveQuotation(id, req)) {
          return res.status(400).json({
            status: "error",
            message:
              "This enquiry already has a Sales Quotation. Cancel the quotation first.",
          });
        }
      }

      // If customer_id is being changed or executive_id is being changed
      const customerId = data.customer_id || existingEnquiry.customer_id;
      const executiveId = data.executive_id || existingEnquiry.executive_id;

      // Check if customer already has an assigned executive (excluding current enquiry)
      if (customerId && executiveId) {
        const existingExecutive = await SalesEnquiry.getExecutiveByCustomer(
          customerId,
          req
        );

        if (existingExecutive) {
          // If the current executive is different from the one already assigned
          // and the assigned executive is not the one from the current enquiry
          if (existingExecutive.executive_id !== executiveId) {
            return res.status(400).json({
              status: "error",
              message: `Sales Executive ${existingExecutive.executive_name} is already handling this customer. Only ${existingExecutive.executive_name} can create enquiries for this customer.`
            });
          }
        }
      }


      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const oldParent = await SalesEnquiry.getById(id, req);
      const oldItems = await SalesEnquiryItems.getByEnquiryId(id, req);
      oldParent.items = oldItems;

      // Reset tele-caller notification flag if next_followup_date has changed
      if (
        data.next_followup_date &&
        oldParent.next_followup_date &&
        new Date(data.next_followup_date).toISOString().slice(0, 10) !==
        new Date(oldParent.next_followup_date).toISOString().slice(0, 10)
      ) {
        data.tele_caller_notification_sent = 0;
      }

      const wasExecutiveNull =
        !oldParent.executive_id || oldParent.executive_id === null;
      const isExecutiveNowAssigned = data.executive_id && data.executive_id > 0;
      const notificationNotSent =
        oldParent.executive_notification_sent === 0 ||
        oldParent.executive_notification_sent === null;

      // Only send notification if:
      // 1. Executive was previously null/empty
      // 2. Executive is now assigned
      // 3. Notification hasn't been sent before
      const shouldSendNotification =
        wasExecutiveNull && isExecutiveNowAssigned && notificationNotSent;

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log("Soft deleting sales enquiry items:", data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesEnquiryItems.delete(itemId, req, transaction);
        }
      }

      const result = await SalesEnquiry.update(id, data, req, transaction);

      const activeItems = data.items.filter(
        (item) =>
          !item.is_deleted ||
          item.id === "" ||
          item.id === null ||
          item.id === undefined,
      );
      const result2 = await SalesEnquiryItems.insertMultiple(
        id,
        activeItems,
        userId,
        req,
        transaction,
      );

      if (isCancelling) {
        await SalesEnquiry.cancelItems(id, userId, req, transaction);
      }

      const changes = await compareDocumentChanges(
        oldParent,
        oldItems,
        data,
        data.items,
        {
          ...salesEnquiryAuditConfig,
          deletedItemIds: data.items_to_delete || []
        }
      );

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple(
          "sales_enquiry",
          id,
          data.freight_charges,
          userId,
          req,
          transaction,
        );
      }

      if (shouldSendNotification) {
        await sendExecutiveNotification(
          data.executive_id,
          oldParent.enquiry_no,
          id,
          req,
          transaction,
        );
        await SalesEnquiry.markExecutiveNotificationSent(id, req, transaction);
      }

      const logData = {
        parent_id: id,
        action: "Update",
        description: `Sales Enquiry updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ""}`,
        created_by: userId,
      };

      if (changes.length > 0) {
        const updatedAt = getISTDate();
        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);

        request.input("document_type", sql.NVarChar(100), document_type);
        request.input("document_no", sql.NVarChar(100), oldParent.enquiry_no);
        request.input("updated_date", sql.Date, updatedAt);
        request.input("updated_time", sql.Time, updatedAt);
        request.input("updated_by", sql.NVarChar(150), updatedByUser?.name || "");
        request.input("user_id", sql.Int, userId);
        request.input("change_message", sql.NVarChar(sql.MAX), changes.join("; "));

        await request.query(`
          INSERT INTO document_edit_log
          (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
          VALUES
          (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
        `);
      }
      // await SalesEnquiryLog.create(logData, req); // Uncomment if you have logging
      await transaction.commit();
      const result1 = await getAllSearchDetails(req);
      console.log("Filtered Enquiries Result:", result1);
      console.log("Sales Enquiry transaction committed successfully.");

      res
        .status(201)
        .json({
          status: "success",
          message: "Sales enquiry updated successfully",
          data: result1,
        });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log("Sales Enquiry transaction rolled back due to error.");
    }
    res.status(500).json({ status: "error", message: error.message });
  }
};

const sendExecutiveNotification = async (
  executiveId,
  enquiryNo,
  enquiryId,
  req,
  transaction,
) => {
  try {
    // Get executive details including user_id from employee table
    const pool = await getConnection(req);
    const request = transaction ? new sql.Request(transaction) : pool.request();

    const result = await request.input("emp_id", sql.Int, executiveId).query(`
        SELECT u.id as user_id, CONCAT(e.first_name, ' ', e.last_name) as executive_name
        FROM employee e
        INNER JOIN users u ON u.emp_id = e.id
        WHERE e.id = @emp_id AND u.is_active = 1
      `);

    if (result.recordset.length > 0) {
      const user = result.recordset[0];

      // Create notification message
      const msgData = {
        from_id: req.user?.id || 1, // System user or current user
        to_id: user.user_id,
        subject: "New Enquiry Assignment",
        message: `There is Enquiry that has been assigned to you with enquiry No: ${enquiryNo}`,
        sender_type: "User",
        message_type: "Assignment",
        document_type: "Sales Enquiry",
        document_ids: enquiryId,
      };

      // Insert into messages table
      await Message.insert(msgData, req, transaction);

      // Send push notification via Firebase
      const notificationTitle = "New Enquiry Assignment";
      const notificationBody = `Enquiry No: ${enquiryNo} has been assigned to you.`;

      await Notification.sendMultiNotification(
        [user.user_id],
        {
          title: notificationTitle,
          body: notificationBody,
        },
        req,
      );

      console.log(
        `Notification sent to executive ${executiveId} for enquiry ${enquiryNo}`,
      );
    }
  } catch (error) {
    console.error("Error sending executive notification:", error);
    // Don't throw error - notification failure shouldn't stop the transaction
  }
};

// Define date helper functions first (no need for async)
const getCurrentDate = () => {
  const currentDate = new Date();
  return currentDate.toISOString().split("T")[0]; // YYYY-MM-DD
};

const getPrevMonth = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().split("T")[0]; // YYYY-MM-DD
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesEnquiry.delete(id, req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Sales enquiry deleted successfully",
        });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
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
      const tax_group_list = await TaxGroups.getAllDropDown("Output Tax", req);
      var data = {
        sales_emp_list: sales_emp_list,
        payment_terms_list: payment_terms_list,
        cost_center_list: cost_center_list,
        uom_group_list: uom_group_list,
        item_list: item_list,
        tax_group_list: tax_group_list,
      };
      res.status(200).json({ status: "success", data: data });
    });
  } catch (error) {
    return res
      .status(500)
      .json({ status: "error", message: error.message });
  }
};
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesEnquiry.getAllSearch(dataFilter, req);
      res.status(200).json({ status: "success", data: data });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const salesEnquiry = await SalesEnquiry.getSearchDocumentNo(
        document_no,
        req,
      );
      if (salesEnquiry) {
        const buyer = await Employee.getById(salesEnquiry.sales_emp_id, req);
        salesEnquiry.buyer = buyer;
        const owner = await Employee.getById(salesEnquiry.owner_id, req);
        const customer = await BusinessPartner.getById(
          salesEnquiry.customer_id,
          req,
        );
        const contactPersons = await BPContactPerson.getByBpId(
          salesEnquiry.customer_id,
          req,
        );
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(
          salesEnquiry.bp_project_id,
          req,
        );
        salesEnquiry.owner = owner;
        salesEnquiry.customer = customer;
        salesEnquiry.bp_project = bp_project;
        const items = await SalesEnquiryItems.getByEnquiryId(
          salesEnquiry.id,
          req,
        );

        salesEnquiry.items = items;
        const attachments_list = await Files.getByParentId(
          "sales_enquiry",
          salesEnquiry.id,
          req,
        );
        salesEnquiry.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges(
          "sales_enquiry",
          salesEnquiry.id,
          req,
        );
        salesEnquiry.freight_charges = freight_charges;
      }

      res.status(200).json({ status: "success", data: salesEnquiry });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesEnquiry.getFirstLastNextPrevDocumentNo(
        document_id,
        req,
      );
      res.status(200).json({ status: "success", data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesEnquiry.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Sales Enquiry cancelled successfully",
          data: result,
        });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesEnquiry.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Sales Enquiry closed successfully",
          data: result,
        });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getEmployeeIdByUserId = async (userId, req) => {
  try {
    const pool = await getConnection(req);
    const request = pool.request();

    const query = `
      SELECT emp_id 
      FROM users 
      WHERE id = @userId
    `;

    request.input("userId", sql.Int, userId);
    const result = await request.query(query);

    if (result.recordset.length === 0) {
      throw new Error("User not found");
    }

    return result.recordset[0].emp_id;
  } catch (err) {
    console.error("Error getting employee ID:", err);
    throw new Error("Error retrieving employee information");
  }
};

const getAllSearchDetails = async (req) => {
  try {
    console.log("🚀 getAllSearchDetails function STARTED");

    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const startDate = now.toISOString().slice(0, 10);

    console.log("req.user.id", req.user.id);

    const employeeId = await getEmployeeIdByUserId(req.user.id, req);
    console.log("employeeId:", employeeId);

    let dataFilter = {
      search_based_on: "",
      search: "",
      startDate: startDate,
      endDate: new Date().toISOString().slice(0, 10),
      status: "All",
      currentPage: 1,
      totalPage: 1,
      employee_id: employeeId,
    };



    const data = await SalesEnquiry.getAllSearch(dataFilter, req);

    console.log("getAllSearch returned data");

    return data;
  } catch (error) {
    console.error("❌ ERROR in getAllSearchDetails:", error.message);
    console.error(error.stack);
    throw error; // Re-throw to see it in the update function
  }
};


const excelupload = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { data } = req.body;
      let userId = req.user.id;

      if (!data || !Array.isArray(data) || data.length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No data provided for upload",
        });
      }

      // Map Excel columns to database fields
      const normalizedData = data.map((row, index) => {
        const normalized = {};

        // Map each column correctly based on your Excel structure
        normalized.sno = row['S.NO'] || row['sno'];
        normalized.enquiry_date = row['DATE'] || row['date'];
        normalized.source = row['SOURCE'] || row['source'];
        normalized.tele_caller = row['TELE CALLER'] || row['tele_caller'];
        normalized.customer_name = row['CUSTOMER NAME'] || row['customer_name'];
        normalized.contact_no = row['CONTACT NO'] || row['contact_no'];
        normalized.area = row['AREA'] || row['area'];
        normalized.city = row['CITY'] || row['city'];
        normalized.state = row['STATE'] || row['state'];
        normalized.enquiry_status = row['STATUS'] || row['status'] || 'Warm';
        normalized.type_of_call = row['TYPE OF CALL'] || row['type_of_call'] || 'Commercial';
        normalized.product = row['PRODUCT'] || row['product'];
        normalized.forward = row['FORWARD'] || row['forward'] || 'Yes';
        normalized.branch = row['BRANCH'] || row['branch'];
        normalized.executive = row['EXECUTIVE'] || row['executive'];
        normalized.budget = row['Budget'] || row['budget'] || 0;
        normalized.next_followup_date = row['NEXT FOLLOWUP DATE'] || row['next_followup_date'];
        normalized.remarks = row['REMARKS'] || row['remarks'];
        normalized.response = row['RESPONSE'] || row['response'];
        normalized.sales_exe_status = row['Sales Exe Status'] || row['sales_exe_status'];
        normalized.sr_visit = row['SR VISIT'] || row['sr_visit'];
        normalized.value = row['VALUE'] || row['value'] || 0;
        normalized.order_no = row['ORDER NO'] || row['order_no'];
        normalized.model_no = row['MODEL'] || row['model_no'];
        normalized.reason_for_cancel = row['Reason For Cancel/After Price'] || row['reason_for_cancel'];
        normalized.cold_before_price = row['Cold Before price / After Price'] || row['cold_before_price'];
        normalized.lost_compet_price = row['Lost Compet / Online / Used Machine'] || row['lost_compet_price'];
        normalized.sales_type = row['SALES TYPE'] || row['sales_type'];
        normalized.currency_type = row['CURRENCY TYPE'] || row['currency_type'];

        // Clean up mobile number
        if (normalized.contact_no) {
          normalized.contact_no = String(normalized.contact_no).split('/')[0].trim();
        }

        // Set default status if missing
        if (!normalized.enquiry_status) {
          normalized.enquiry_status = 'Warm';
        }

        return normalized;
      }).filter(row => row.customer_name && row.customer_name.trim() !== ''); // Filter out rows without customer name

      if (normalizedData.length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No valid customer data found in Excel",
        });
      }

      const pool = await getConnection(req);
      const jsonData = JSON.stringify(normalizedData);

      console.log(`Uploading ${normalizedData.length} records...`);

      const result = await pool
        .request()
        .input("jsonData", sql.NVarChar(sql.MAX), jsonData)
        .input("userId", sql.Int, userId)
        .execute("sp_BulkUploadSalesEnquiry");

      const summary = result.recordset[0];

      let insertedRecords = [];
      if (result.recordsets.length > 1 && result.recordsets[1]) {
        const insertedRecordsJson = result.recordsets[1][0]?.InsertedRecords;
        if (insertedRecordsJson) {
          try {
            insertedRecords = JSON.parse(insertedRecordsJson);
          } catch (e) {
            console.error('Error parsing inserted records:', e);
          }
        }
      }

      if (summary.ErrorMessage) {
        return res.status(500).json({
          status: "error",
          message: summary.ErrorMessage,
          data: summary,
        });
      }

      // Fetch updated records
      const now = new Date();
      now.setMonth(now.getMonth() - 1);
      const startDate = now.toISOString().slice(0, 10);

      let dataFilter = {
        search_based_on: "",
        search: "",
        startDate: startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: "All",
        currentPage: 1,
        totalPage: 1,
      };

      const searchResults = await SalesEnquiry.getAllSearch(dataFilter, req);

      res.status(200).json({
        status: "success",
        message: `${summary.SuccessCount} records uploaded successfully, ${summary.ErrorCount} failed`,
        data: {
          summary: {
            successCount: summary.SuccessCount,
            errorCount: summary.ErrorCount,
            totalRows: summary.TotalRows,
          },
          insertedRecords: insertedRecords,
          records: searchResults,
        },
      });
    });
  } catch (error) {
    console.error("Excel upload error:", error);
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

function parseExcelDate(value) {
  if (!value) return null;

  // Already a valid ISO date string
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }

  // Excel serial number (e.g. 45678)
  if (typeof value === "number") {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 86400000);
    return date.toISOString().slice(0, 10);
  }

  if (typeof value === "string") {
    // DD.MM.YYYY  →  e.g. "6.1.2025" or "06.01.2025"
    const dotMatch = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (dotMatch) {
      const [, d, m, y] = dotMatch;
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }

    // DD/MM/YYYY  →  e.g. "6/1/2025"
    const slashMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slashMatch) {
      const [, d, m, y] = slashMatch;
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
  }

  // Fallback: let JS try to parse it
  const fallback = new Date(value);
  if (!isNaN(fallback)) return fallback.toISOString().slice(0, 10);

  return null; // Unparseable — return null so SP can handle gracefully
}
const getByEnquiryNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const enquiry_no = req.query.enquiry_no;
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('enquiry_no', sql.VarChar, enquiry_no)
        .query('SELECT id FROM sales_enquiry WHERE enquiry_no = @enquiry_no');

      const data = result.recordset[0] || null;
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
module.exports = {
  create,
  getDropdownData,
  getByCustomerId,
  getBySelectedId,
  getBidByCustId,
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
  getAllOpenEnquiry,
  excelupload,
  getByEnquiryNo,
};
