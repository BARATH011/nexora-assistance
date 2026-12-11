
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
const SalesOrderAttachments = require('../models/SalesOrderAttachments');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const SalesQuotation = require('../models/SalesQuotation');
const SalesQuotationItems = require('../models/SalesQuotationItems');
const SalesOrder = require('../models/SalesOrder');
const SalesOrderItems = require('../models/SalesOrderItems');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const CompanyDetails = require('../models/CompanyDetails');
const FreightCharges = require('../models/FreightCharges');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const MenuSettings = require('../models/MenuSettings');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const DocumentNumbering = require('../models/DocumentNumbering');
const ChartAccount = require('../models/ChartAccount');
const User = require('../models/User');
const RevisionLog = require('../models/RevisionLog');
const Branch = require('../models/Branch');
const AdvPaymentItems = require('../models/AdvPaymentItems');
const {compareDocumentChanges} = require('../utils/documentAudit');

const salesOrderAuditConfig = {
    parentFields: [
        { field: 'order_no', label: 'Order No' },
        { field: 'name', label: 'Customer Name' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'contact_person_id', label: 'Contact Person' },
        { field: 'customer_ref_no', label: 'Customer Ref No' },
        { field: 'order_date', label: 'Order Date' },
        { field: 'valid_until', label: 'Delivery Date' },
        { field: 'status', label: 'Status' },
        { field: 'branch_id', label: 'Branch' },
        { field: 'branch_showroom_id', label: 'Branch Showroom' },
        { field: 'currency_id', label: 'Currency' },
        { field: 'currency_type', label: 'Currency Type' },
        { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
        { field: 'sales_type', label: 'Sales Type' },
        { field: 'business_type', label: 'Business Type' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'project_name', label: 'Project Name' },
        { field: 'payment_term_id', label: 'Payment Terms' },
        { field: 'bp_project_id', label: 'Project' },
        { field: 'sales_emp_id', label: 'Sales Employee' },
        { field: 'owner_id', label: 'Owner' },
        { field: 'remarks', label: 'Remarks' },
        { field: 'narration', label: 'Narration' },
        { field: 'terms_conditions', label: 'Terms & Conditions' },
        { field: 'sub_total', label: 'Subtotal', numeric: true },
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'special_discount_percent', label: 'Special Discount %', numeric: true },
        { field: 'special_discount', label: 'Special Discount', numeric: true },
        { field: 'freight', label: 'Freight', numeric: true },
        { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
        { field: 'tax', label: 'Tax', numeric: true },
        { field: 'gross_amount', label: 'Gross Amount', numeric: true },
        { field: 'round_off', label: 'Round Off', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'tele_caller_name', label: 'Tele Caller' },
        { field: 'referred_by', label: 'Referred By' },
        { field: 'referral_contact', label: 'Referral Contact' },
        { field: 'future_gst_no', label: 'Future GST No' },
        { field: 'attach_document_type', label: 'Attach Document Type' }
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
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'tax_code', label: 'Tax Code' },
        { field: 'tax_rate', label: 'Tax Rate', numeric: true },
        { field: 'tax_amount', label: 'Tax Amount', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
        { field: 'uom_code', label: 'UOM' },
        { field: 'warehouse_id', label: 'Warehouse' },
        { field: 'bin_id', label: 'Bin' },
        { field: 'cost_center_id', label: 'Cost Center' },
        { field: 'remarks', label: 'Remarks' },
        { field: 'project_details', label: 'Project Details' },
        { field: 'mailestone', label: 'Milestone' },
        { field: 'motor_warranty', label: 'Motor Warranty', numeric: true },
        { field: 'other_parts_warranty', label: 'Other Parts Warranty', numeric: true },
        { field: 'revision_rate', label: 'Revision Rate', numeric: true },
        { field: 'selected_warehouse_name', label: 'Selected Warehouse' },
        { field: 'cog_distr_rule', label: 'COG Distribution Rule' },
        { field: 'distr_rule', label: 'Distribution Rule' }
    ]
};

const document_type = "Sales Orders";

const { getAllowedWarehouseIds, checkAllowedWarehouse } = require('../utils/warehouseRestriction');

// ---- NEW: warehouse restriction helper ----
const checkRestrictedWarehouse = async (userId, items, oldItems, req) => {
  const pool = await getConnection(req);
  const emp = await pool.request()
    .input('user_id', sql.Int, userId)
    .query(`SELECT TOP 1 e.id FROM employee e INNER JOIN users u ON u.emp_id = e.id WHERE u.id = @user_id AND ISNULL(e.restrict_warehouse,0) = 1`);
  if (emp.recordset.length === 0) return null;

  const wh = await pool.request().query(`SELECT id, warehouse_name FROM warehouses WHERE is_restricted = 1`);
  const restrictedMap = new Map(wh.recordset.map(w => [String(w.id), w.warehouse_name]));
  if (restrictedMap.size === 0) return null;

  const oldMap = new Map((oldItems || []).map(i => [String(i.id), String(i.warehouse_id ?? '')]));

  for (const item of items || []) {
    if (item.is_deleted) continue;
    const wid = String(item.warehouse_id ?? '');
    if (!restrictedMap.has(wid)) continue;
    if (item.id && oldMap.get(String(item.id)) === wid) continue;
    const itemNo = item.item_no || item.item_id || '';
    return `${itemNo ? `Item ${itemNo}: ` : ''}Warehouse '${restrictedMap.get(wid)}' is not allowed for your user Login.`;
  }
  return null;
};

// ---- NEW: tells the screen which warehouses the logged-in user may use ----
const getAllowedWarehouses = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const ids = await getAllowedWarehouseIds(req.user.id, req);
      res.status(200).json({ status: 'success', data: { allowed_warehouse_ids: ids } });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ---- NEW: tells the screen if the logged-in user is restricted ----
const getWarehouseRestriction = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const emp = await pool.request()
        .input('user_id', sql.Int, req.user.id)
        .query(`SELECT TOP 1 e.id FROM employee e INNER JOIN users u ON u.emp_id = e.id WHERE u.id = @user_id AND ISNULL(e.restrict_warehouse,0) = 1`);
      const restrict = emp.recordset.length > 0;
      let restricted_warehouse_ids = [];
      if (restrict) {
        const wh = await pool.request().query(`SELECT id FROM warehouses WHERE is_restricted = 1`);
        restricted_warehouse_ids = wh.recordset.map(w => w.id);
      }
      res.status(200).json({ status: 'success', data: { restrict_warehouse: restrict, restricted_warehouse_ids } });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      const whError = (await checkRestrictedWarehouse(userId, data.items, [], req)) || (await checkAllowedWarehouse(userId, data.items, [], req));
      if (whError) return res.status(200).json({ status: 'error', message: whError });
      console.log("data:", data);
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(37, null, req);
      if (nextItem) {
        data.order_no = nextItem;
      }
      const id = await SalesOrder.create(data, req, transaction);
      const result2 = await SalesOrderItems.insertMultiple(id, data.items, userId, req, transaction);
      const quotItem = data.items.some(item => item.base_type === 'Quotation');
      if (quotItem) {
        const quotationItems = data.items.filter(item => item.base_type === 'Quotation');
        const result3 = await SalesQuotationItems.updateStatus(quotationItems, userId, req, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_order", id, data.freight_charges, userId, req, transaction);
      }
        if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('sales_order', id, attachmentIds, req, transaction);
      }

      if (id && data.order_no) {
  await SalesOrderAttachments.updateDocumentId(data.order_no, id, req, transaction);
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

        await SalesOrder.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {

        await RevisionLog.create({
          record_id: id,
          revision_no: 1,
          table_name: 'sales_orders',
          previous_data: null,
          new_data: data,
          operation: 'INSERT',
          changed_by: userId
        }, req, transaction);
        //await DocumentNumbering.updateNextNo(37, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(37, null, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      //const result1 = await SalesOrder.getAll(req);
      res.status(201).json({ status: 'success', message: 'Sales Order created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    console.error('Sales Order create error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ status: 'error', message: error.message });
    }
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesEnquiries = await SalesOrder.getAll(req);
      res.status(200).json({ status: 'success', data: salesEnquiries });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getAll_Open = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesEnquiries = await SalesOrder.getAll_Open(req);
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
      const salesOrder = await SalesOrder.getById(id, req);
      if (salesOrder) {
        const buyer = await Employee.getById(salesOrder.sales_emp_id, req);
        salesOrder.buyer = buyer;
        const owner = await Employee.getById(salesOrder.owner_id, req);
        const customer = await BusinessPartner.getById(salesOrder.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesOrder.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesOrder.bp_project_id, req);
        salesOrder.owner = owner || { last_name: '', first_name: '' };
        salesOrder.customer = customer;
        salesOrder.bp_project = bp_project;
        const items = await SalesOrderItems.getByOrderId(id, salesOrder.revision_id, req);
        salesOrder.items = items;
        const quotItem = (items || []).find(item => item.quotation_no || item.quotation_id || (item.base_type === 'Quotation' && item.base_id));
        if (quotItem) {
          salesOrder.quotation_id = quotItem.quotation_id || (Array.isArray(quotItem.base_id) ? quotItem.base_id[0] : quotItem.base_id);
          salesOrder.quotation_no = quotItem.quotation_no;
          if (!salesOrder.quotation_no && salesOrder.quotation_id) {
            const quotation = await SalesQuotation.getById(salesOrder.quotation_id, req);
            if (quotation) {
              salesOrder.quotation_no = quotation.quotation_no;
            }
          }
        }
        const attachments_list = await Files.getByParentId('sales_order', id, req);
        salesOrder.attachments_list = attachments_list;
        const so_attachments = await SalesOrderAttachments.getByDocumentId(id, req);
salesOrder.so_attachments_list = so_attachments;
        const freight_charges = await FreightCharges.getFreightCharges("sales_order", id, req);
        salesOrder.freight_charges = freight_charges;
        const company_details = await CompanyDetails.getById(1, req);
        salesOrder.company = company_details

        const revisionData = await RevisionLog.getByRecord(id, 'sales_orders', req);
        salesOrder.revision_id = (revisionData && revisionData.length > 0) ? revisionData[0].revision_no : (salesOrder.revision_id || 1);


        res.status(200).json({ status: 'success', data: salesOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Order not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getByItemId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      const salesOrder = await SalesOrderItems.getByItemId(id, req);

      if (salesOrder) {
        res.status(200).json({ status: 'success', data: salesOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Order not found' });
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
      const salesOrder = await SalesOrder.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = salesOrder.order_no + 1;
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
      data.updated_by = userId;
      const whOldParent = await SalesOrder.getById(id, req);
      const whOldItems = whOldParent ? await SalesOrderItems.getByOrderId(id, whOldParent.revision_id, req) : [];
      const whError = (await checkRestrictedWarehouse(userId, data.items, whOldItems, req)) || (await checkAllowedWarehouse(userId, data.items, whOldItems, req));
      if (whError) return res.status(200).json({ status: 'error', message: whError });

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();
 const oldParent = await SalesOrder.getById(id, req);
      const oldItems = await SalesOrderItems.getByOrderId(id, oldParent.revision_id, req);
      oldParent.items = oldItems;

      const activeItems = (data.items || []).filter(item => 
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );

      // Compare old data with edited data
      const changes = await compareDocumentChanges(
          oldParent,
          oldItems,
          data,
          activeItems,
          {
              ...salesOrderAuditConfig,
              deletedItemIds: data.items_to_delete || []
          }
      );

      console.log("Sales Order Changes:", changes);

      const hasChanges = (changes && changes.length > 0) || 
                         data.revision_flg == 1 || 
                         (data.items_to_delete && data.items_to_delete.length > 0);

      let next_revision_no = parseInt(data.revision_id) || parseInt(oldParent?.revision_id) || 1;
      if (hasChanges) {
        const lastItem = await RevisionLog.getNextRevisionId(id, 'sales_orders', req);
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

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales order items:', data.items_to_delete);
        
        // Collect quotation IDs and item IDs to reopen
        const quotationItemsToReopen = [];
        
        for (const itemId of data.items_to_delete) {
          // Get the sales order item before deletion to find its quotation reference
          const salesOrderItem = await SalesOrderItems.getById(itemId, req);
          
          if (salesOrderItem && salesOrderItem.quotation_id && salesOrderItem.base_line_id) {
            quotationItemsToReopen.push({
              quotation_id: salesOrderItem.quotation_id,
              item_id: salesOrderItem.item_id,
              base_line_id: salesOrderItem.base_line_id,
              quantity: salesOrderItem.quantity
            });
          }
          
          // Soft delete the sales order item
          await SalesOrderItems.delete(itemId, req, transaction);
        }
        
        // Reopen quotation items if there are any to reopen
        if (quotationItemsToReopen.length > 0) {
          console.log('Reopening quotation items:', quotationItemsToReopen);
          
          // Get unique quotation IDs
          const quotationIds = [...new Set(quotationItemsToReopen.map(item => item.quotation_id))];
          
          // Reopen each quotation
          for (const quotationId of quotationIds) {
            // Get the quotation items that were deleted
            const deletedQuotationItems = quotationItemsToReopen.filter(
              item => item.quotation_id === quotationId
            );
            
            // Update the quotation status to 'Open' if it's currently 'Closed'
            const quotationResult = await pool.request()
              .input('quotation_id', sql.Int, quotationId)
              .query(`SELECT status FROM sales_quotation WHERE id = @quotation_id`);
            
            const quotation = quotationResult.recordset[0];
            
            if (quotation && quotation.status === 'Closed') {
              // Reopen the quotation
              await pool.request()
                .input('quotation_id', sql.Int, quotationId)
                .input('updated_by', sql.Int, userId)
                .query(`
                  UPDATE sales_quotation 
                  SET status = 'Open', 
                      updated_by = @updated_by, 
                      updated_at = GETDATE() 
                  WHERE id = @quotation_id
                `);
              
              console.log(`Reopened quotation with ID: ${quotationId}`);
            }
            
            // Reopen each deleted quotation item
            for (const deletedItem of deletedQuotationItems) {
              // Check if the quotation item exists and is soft-deleted or inactive
              const quotationItemResult = await pool.request()
                .input('quotation_id', sql.Int, deletedItem.quotation_id)
                .input('item_id', sql.Int, deletedItem.item_id)
                .query(`
                  SELECT id, is_deleted, status 
                  FROM sales_quotation_items 
                  WHERE quotation_id = @quotation_id AND item_id = @item_id
                `);
              
              const quotationItem = quotationItemResult.recordset[0];
              
              if (quotationItem) {
                // Reactivate the quotation item
                await pool.request()
                  .input('quotation_item_id', sql.Int, quotationItem.id)
                  .input('updated_by', sql.Int, userId)
                  .input('quantity', sql.Float, deletedItem.quantity)
                  .query(`
                    UPDATE sales_quotation_items 
                    SET is_deleted = 0,
                        status = 1,
                        quantity = quantity + @quantity,
                        updated_by = @updated_by, 
                        updated_at = GETDATE() 
                    WHERE id = @quotation_item_id
                  `);
                
                console.log(`Reopened quotation item with ID: ${quotationItem.id}`);
              } else {
                // If the quotation item doesn't exist, we might need to create it from the sales order item
                // This depends on your business logic
                console.log(`Quotation item not found for sales order item: ${deletedItem.base_line_id}`);
              }
            }
          }
        }
      }

      // Update parent record
      const result = await SalesOrder.update(id, data, req, transaction);
      
      // Insert/update items (filter out deleted items)
      const result2 = await SalesOrderItems.insertMultiple(id, activeItems, userId, req, transaction);

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_order", id, data.freight_charges, userId, req, transaction);
      }

      if (data.order_no) {
        await SalesOrderAttachments.updateDocumentId(data.order_no, parseInt(id), req, transaction);
      }

      // Create detailed edit log
      if (changes.length > 0) {
        const changeMessage = changes.join('; ');
        const changedByUser = await User.getById(userId, req);
        const { getISTDate } = require('../utils/documentAudit');
        const updatedAt = getISTDate();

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

        console.log("Sales Order edit log created:", changeMessage);
      }

      // Revision and approval logic
      if (hasChanges) {
        await RevisionLog.create({
          record_id: data.id || id,
          revision_no: next_revision_no,
          table_name: 'sales_orders',
          previous_data: oldParent,
          new_data: data,
          operation: 'UPDATE',
          changed_by: userId
        }, req, transaction);

        if (data.approval_flg === 1) {
          const menu_id = await MenuSettings.getIdByName(document_type, req);
          const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
          if (approvalDetails) {
            const approvalData = {}
            approvalData.document_type = document_type;
            approvalData.document_id = id;
            approvalData.template_id = approvalDetails.template_id;
            approvalData.authorizer_id = approvalDetails.authorizer_ids;
            const authorizer_ids = approvalDetails.authorizer_ids.split(",");

            const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
            console.log("stage_data:", stage_data);
            approvalData.stage_id = stage_data[0].stage_id;
            const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
            if (approvalInbox) {
              const document_ids = approvalInbox.id.toString();
              if (stage_data) {
                await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);
                const fisrt_stage = stage_data[0];
                const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
                console.log("stage_authorizer:", stage_authorizer);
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
                    };
                    await Message.insert(msgData, req, transaction);
                  }
                }
              }
            }

            await SalesOrder.updateParentStatus(id, 'Pending', userId, req, transaction);
          }
        }
      }

      await transaction.commit();
           
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Order updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Order transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesOrder.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Order deleted successfully' });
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

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesOrder.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getBySelectedId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//        const pageType = req.body.type || '';
//        let orderIds=[];
//      if(pageType == "invoice")
//      {
//       orderIds = req.body.orderId;
//      }
//      else {
//       orderIds = req.body;
//      }
       
      
     
//       console.log('orderIds:',orderIds);
//       const parent_id = orderIds[0];
//      console.log('parent_id:',parent_id);
//       const parentData = await SalesOrder.getById(parent_id, req);
//        console.log('parentData:',parentData);
//       //const parentData = await SalesOrder.getByIds(orderIds, req);
//       if (parentData) {
//         const freight_charges = await FreightCharges.getFreightCharges("sales_order", parent_id, req);
//         parentData.freight_charges = freight_charges;
//         const bp_project = await BpProject.getById(parentData.bp_project_id, req);
//         parentData.bp_project = bp_project;
//       }

//       const items = await SalesOrderItems.getBySelectedId(orderIds, req, pageType);

//       if (items) {
//         for (let index = 0; index < items.length; index++) {
//           const element = items[index];
//           element.accounts = await ChartAccount.getById(element.inventory_account_id, req);
//         }
//         console.log('parentData:',parentData);
//         //const orderNumbers = parentData.map((order) => order.order_no).join(',');
//         const orderNumbers = parentData.order_no;

//         const advPayment = await AdvPaymentItems.getByOrderIds(orderIds, req);
//         console.log("advPayment:", advPayment)
//         parentData.advance_payment = advPayment;
//         const down_payment = advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);

//         parentData.down_payment = down_payment;

//         res.status(200).json({ status: 'success', data: items, parentData: parentData, doc_no: orderNumbers });
//       } else {
//         res.status(200).json({ status: 'error', message: 'Sales orders items not found' });
//       }
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pageType = req.body.type || '';
      let orderIds = [];
      
      // Fix: Properly extract orderIds based on pageType
      if (pageType == "invoice") {
        // If req.body.orderId is an object with orderId array, extract it
        if (req.body.orderId && Array.isArray(req.body.orderId.orderId)) {
          orderIds = req.body.orderId.orderId;
        } else if (Array.isArray(req.body.orderId)) {
          orderIds = req.body.orderId;
        } else if (req.body.orderId) {
          // If it's a single ID, wrap it in array
          orderIds = [req.body.orderId];
        }
      } else {
        // For non-invoice types, check if we need to extract orderId from the object
        if (req.body.orderId && Array.isArray(req.body.orderId)) {
          orderIds = req.body.orderId;
        } else if (req.body.orderId) {
          // If it's a single ID
          orderIds = [req.body.orderId];
        } else if (req.body && req.body.orderId) {
          // If it's an object with orderId property
          orderIds = Array.isArray(req.body.orderId) ? req.body.orderId : [req.body.orderId];
        }
      }
      
      console.log('Extracted orderIds:', orderIds);
      
      if (!orderIds || orderIds.length === 0) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'No order IDs provided' 
        });
      }
      
      const parent_id = orderIds[0];
      console.log('parent_id:', parent_id);
      
      // Get parent data
      const parentData = await SalesOrder.getById(parent_id, req);
      console.log('parentData:', parentData);
        // Get customer with contact persons
      const customer = await BusinessPartner.getById(parentData.customer_id, req);
      if (customer) {
        const contactPersons = await BPContactPerson.getByBpId(parentData.customer_id, req);
        customer.contactPersons = contactPersons;
        parentData.customer = customer;
      }
      
      // Check if parentData exists before proceeding
      if (!parentData) {
        return res.status(404).json({ 
          status: 'error', 
          message: `Sales order with ID ${parent_id} not found` 
        });
      }
      
      // Add freight charges to parentData
      const freight_charges = await FreightCharges.getFreightCharges("sales_order", parent_id, req);
      parentData.freight_charges = freight_charges || [];
      
      // Add bp_project to parentData
      if (parentData.bp_project_id) {
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      
      // Get order items - make sure we pass the array of IDs
      const items = await SalesOrderItems.getBySelectedId(orderIds, req, pageType);
      
      if (items && items.length > 0) {
        // Process accounts for each item
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          if (element.inventory_account_id) {
            element.accounts = await ChartAccount.getById(element.inventory_account_id, req);
          }
        }
        
        const orderNumbers = parentData.order_no; // This should now work since parentData exists
        
        // Get advance payments
        const advPayment = await AdvPaymentItems.getByOrderIds(orderIds, req);
        console.log("advPayment:", advPayment);
        parentData.advance_payment = advPayment || [];
        
        // Calculate total down payment
        const down_payment = advPayment && advPayment.length > 0 
          ? advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0)
          : 0;
        
        parentData.down_payment = down_payment;
        
        res.status(200).json({ 
          status: 'success', 
          data: items, 
          parentData: parentData, 
          doc_no: orderNumbers 
        });
      } else {
        res.status(200).json({ 
          status: 'success', 
          message: 'No items found for the selected orders',
          data: [],
          parentData: parentData,
          doc_no: parentData.order_no
        });
      }
    });
  } catch (error) {
    console.error('Error in getBySelectedId:', error);
    res.status(500).json({ 
      status: 'error', 
      message: error.message || 'Internal server error' 
    });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesOrder.getAllSearch(dataFilter, req);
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
      const salesOrder = await SalesOrder.getSearchDocumentNo(document_no, req);
      if (salesOrder) {
        const owner = await Employee.getById(salesOrder.owner_id, req);
        const customer = await BusinessPartner.getById(salesOrder.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesOrder.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesOrder.bp_project_id, req);
        salesOrder.owner = owner;
        salesOrder.customer = customer;
        salesOrder.bp_project = bp_project;
        const items = await SalesOrderItems.getByOrderId(salesOrder.id, salesOrder.revision_id, req);
        salesOrder.items = items;
        const quotItem = (items || []).find(item => item.quotation_no || item.quotation_id || (item.base_type === 'Quotation' && item.base_id));
        if (quotItem) {
          salesOrder.quotation_id = quotItem.quotation_id || (Array.isArray(quotItem.base_id) ? quotItem.base_id[0] : quotItem.base_id);
          salesOrder.quotation_no = quotItem.quotation_no;
          if (!salesOrder.quotation_no && salesOrder.quotation_id) {
            const quotation = await SalesQuotation.getById(salesOrder.quotation_id, req);
            if (quotation) {
              salesOrder.quotation_no = quotation.quotation_no;
            }
          }
        }
        const attachments_list = await Files.getByParentId('sales_order', salesOrder.id, req);
        salesOrder.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_order", salesOrder.id, req);
        salesOrder.freight_charges = freight_charges;

        const company_details = await CompanyDetails.getById(1, req);
        salesOrder.company = company_details
      }

      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getBySalesTypeCustId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesOrder.getBySalesTypeCustId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesOrder.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getRevisionByDocumentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_id = req.body.document_id;
      // const shift = await SalesOrderItems.getRevisionByDocumentId(document_id, req);
      const shift = await RevisionLog.getByRecord(document_id, 'sales_orders', req);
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
      const salesOrder = await RevisionLog.getByRecordRevisionId(document_id, revision_id, 'sales_orders', req);
      const shift = JSON.parse(salesOrder?.new_data || '{}');
      if (shift) {
        const branch_details = await Branch.getById(shift.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        shift.company = company_details;
        const quotItem = (shift.items || []).find(item => item.quotation_no || item.quotation_id || (item.base_type === 'Quotation' && item.base_id));
        if (quotItem) {
          shift.quotation_id = quotItem.quotation_id || (Array.isArray(quotItem.base_id) ? quotItem.base_id[0] : quotItem.base_id);
          shift.quotation_no = quotItem.quotation_no;
          if (!shift.quotation_no && shift.quotation_id) {
            const quotation = await SalesQuotation.getById(shift.quotation_id, req);
            if (quotation) {
              shift.quotation_no = quotation.quotation_no;
            }
          }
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


const getSalesOrderByClientIdRevisionId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const client_id = req.body.client_id;
      const project_id = req.body.project_id;
      const sales_order_id = req.body.sales_order_id;
      const sales_order_revision_id = req.body.sales_order_revision_id;
      const shift = await SalesOrder.getSalesOrderByClientIdRevisionId(client_id, project_id, sales_order_id, sales_order_revision_id, req);


      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;

      const salesOrder = await SalesOrder.getById(id, req);
      if (!salesOrder) {
        return res.status(404).json({ status: 'error', message: 'Sales Order not found' });
      }

      const currentStatus = (salesOrder.status || '').toString().toLowerCase();
      if (currentStatus === 'cancelled' || currentStatus === 'canceled') {
        return res.status(400).json({ status: 'error', message: 'Sales Order is already cancelled' });
      }

      const salesOrderItems = await SalesOrderItems.getByOrderId(id, salesOrder.revision_id, req);

      // Block cancel if any line is partially or fully converted to Sales Delivery
      const deliveryStarted = (salesOrderItems || []).some(item => {
        if (!item || item.is_deleted === 1 || item.is_deleted === true) return false;
        const qty = parseFloat(item.quantity) || 0;
        const remaining = (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined && item.delivery_remaining_qty !== '')
          ? parseFloat(item.delivery_remaining_qty)
          : qty;
        return item.delivery_status == 2 || remaining < qty;
      });

      if (deliveryStarted) {
        return res.status(400).json({
          status: 'error',
          message: 'Cannot cancel: items of this Sales Order are already (partially) delivered.'
        });
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Re-open the parent quotation items
      const quotationItem = (salesOrderItems || []).filter(item => item.base_type === 'Quotation');
      if (quotationItem.length > 0) {
        await SalesQuotationItems.updateReopenStatus(quotationItem, userId, req, transaction);

        // Re-open the parent quotation HEADER (status Closed -> Open)
        const quotationIds = [...new Set(
          quotationItem
            .map(i => i.quotation_id || (Array.isArray(i.base_id) ? i.base_id[0] : i.base_id))
            .filter(qid => qid)
            .map(qid => parseInt(qid))
        )];

        for (const quotationId of quotationIds) {
          await new sql.Request(transaction)
            .input('quotation_id', sql.Int, quotationId)
            .input('updated_by', sql.Int, userId)
            .query(`
              UPDATE sales_quotation
              SET status = 'Open',
                  updated_by = @updated_by,
                  updated_at = GETDATE()
              WHERE id = @quotation_id
                AND status = 'Closed'
            `);
          console.log(`Reopened quotation header with ID: ${quotationId}`);
        }
      }

      await SalesOrder.cancelEntry(id, userId, req, transaction);

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Sales Order cancelled successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch (e) { /* already rolled back */ }
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// const cancelEntry = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       await SalesOrder.cancelEntry(id, userId, req);
//       const result1 = await getAllSearchDetails(req);
//       res.status(200).json({ status: 'success', message: 'sales Order cancelled successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesOrder.closeEntry(id, userId, req);

      const now = new Date();
      now.setMonth(now.getMonth() - 1);
      const startDate = now.toISOString().slice(0, 10);
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'sales Order closed successfully', data: result1 });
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

  const data = await SalesOrder.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
}

// async function compareSalesOrderChanges(oldParent, oldItems, newData, req) {
//     const changes = [];

//     // ---------------------------------------
//     // Helper functions
//     // ---------------------------------------

// const normalizeValue = (value) => {
//     if (value === null || value === undefined) {
//         return '';
//     }

//     if (value instanceof Date) {
//         return value.toISOString().split('T')[0];
//     }

//     return String(value).trim();
// };

//   const formatValue = (value) => {
//     if (value === null || value === undefined || value === '') {
//         return 'empty';
//     }

//     const stringValue = String(value).trim();

//     if (/^\d{4}-\d{2}-\d{2}$/.test(stringValue)) {
//         const [year, month, day] = stringValue.split('-');
//         return `${day}-${month}-${year}`;
//     }

//     return stringValue;
// };

// const compareField = (field, label) => {

//     let oldValue = normalizeValue(oldParent?.[field]);
//     let newValue = normalizeValue(newData?.[field]);

//     // Treat empty and 0 as the same for numeric amount fields
//     const numericFields = [
//         'round_off',
//         'freight',
//         'freight_tax_amount',
//         'tax',
//         'discount',
//         'discount_percent',
//         'special_discount',
//         'special_discount_percent',
//         'sub_total',
//         'gross_amount',
//         'total'
//     ];

//     if (numericFields.includes(field)) {

//         const oldNumeric =
//             oldValue === '' ? 0 : Number(oldValue);

//         const newNumeric =
//             newValue === '' ? 0 : Number(newValue);

//         if (oldNumeric !== newNumeric) {

//             changes.push(
//                 `${label} changed from ${formatValue(oldParent?.[field])} to ${formatValue(newData?.[field])}`
//             );
//         }

//         return;
//     }

//     if (oldValue !== newValue) {

//         changes.push(
//             `${label} changed from ${formatValue(oldParent?.[field])} to ${formatValue(newData?.[field])}`
//         );
//     }
// };

//     // ---------------------------------------
//     // Header fields
//     // ---------------------------------------

//     compareField('order_no', 'Order No');
//     // Customer
// const oldCustomer = oldParent?.customer_id
//     ? await BusinessPartner.getById(oldParent.customer_id, req)
//     : null;

// const newCustomer = newData?.customer_id
//     ? await BusinessPartner.getById(newData.customer_id, req)
//     : null;

// const oldCustomerName = oldCustomer?.name || '';
// const newCustomerName = newCustomer?.name || '';

// if (oldCustomerName !== newCustomerName) {
//     changes.push(
//         `Customer changed from ${oldCustomerName || 'empty'} to ${newCustomerName || 'empty'}`
//     );
// }


// // Payment Terms
// const oldPaymentTerm = oldParent?.payment_term_id
//     ? await PaymentTerm.getById(oldParent.payment_term_id, req)
//     : null;

// const newPaymentTerm = newData?.payment_term_id
//     ? await PaymentTerm.getById(newData.payment_term_id, req)
//     : null;

// const oldPaymentTermName = oldPaymentTerm?.name || '';
// const newPaymentTermName = newPaymentTerm?.name || '';

// if (oldPaymentTermName !== newPaymentTermName) {
//     changes.push(
//         `Payment Terms changed from ${oldPaymentTermName || 'empty'} to ${newPaymentTermName || 'empty'}`
//     );
// }
// // Sales Employee
// const oldSalesEmployee = oldParent?.sales_emp_id
//     ? await Employee.getById(oldParent.sales_emp_id, req)
//     : null;

// const newSalesEmployee = newData?.sales_emp_id
//     ? await Employee.getById(newData.sales_emp_id, req)
//     : null;

// const oldSalesEmployeeName =
//     oldSalesEmployee?.name ||
//     `${oldSalesEmployee?.first_name || ''} ${oldSalesEmployee?.last_name || ''}`.trim();

// const newSalesEmployeeName =
//     newSalesEmployee?.name ||
//     `${newSalesEmployee?.first_name || ''} ${newSalesEmployee?.last_name || ''}`.trim();

// if (oldSalesEmployeeName !== newSalesEmployeeName) {
//     changes.push(
//         `Sales Employee changed from ${oldSalesEmployeeName || 'empty'} to ${newSalesEmployeeName || 'empty'}`
//     );
// }


// // Owner
// const oldOwner = oldParent?.owner_id
//     ? await Employee.getById(oldParent.owner_id, req)
//     : null;

// const newOwner = newData?.owner_id
//     ? await Employee.getById(newData.owner_id, req)
//     : null;

// const oldOwnerName =
//     oldOwner?.name ||
//     `${oldOwner?.first_name || ''} ${oldOwner?.last_name || ''}`.trim();

// const newOwnerName =
//     newOwner?.name ||
//     `${newOwner?.first_name || ''} ${newOwner?.last_name || ''}`.trim();

// if (oldOwnerName !== newOwnerName) {
//     changes.push(
//         `Owner changed from ${oldOwnerName || 'empty'} to ${newOwnerName || 'empty'}`
//     );
// }


// // Project
// const oldProject = oldParent?.bp_project_id
//     ? await BpProject.getById(oldParent.bp_project_id, req)
//     : null;

// const newProject = newData?.bp_project_id
//     ? await BpProject.getById(newData.bp_project_id, req)
//     : null;

// const oldProjectName = oldProject?.name || oldProject?.code || '';
// const newProjectName = newProject?.name || newProject?.code || '';

// if (oldProjectName !== newProjectName) {
//     changes.push(
//         `Project changed from ${oldProjectName || 'empty'} to ${newProjectName || 'empty'}`
//     );
// }
//     compareField('name', 'Customer Name');
//     compareField('contact_person_id', 'Contact Person');
//     compareField('customer_ref_no', 'Customer Ref No');
//     compareField('order_date', 'Order Date');
//     compareField('valid_until', 'Delivery Date');
//     compareField('status', 'Status');
//     compareField('branch_id', 'Branch');
//     compareField('currency_id', 'Currency');
//     compareField('currency_type', 'Currency Type');
//     compareField('sales_type', 'Sales Type');
//     compareField('business_type', 'Business Type');
//     compareField('posting_date', 'Posting Date');
//     compareField('due_date', 'Due Date');

//     // ---------------------------------------
//     // Amount / footer fields
//     // ---------------------------------------

//     compareField('sub_total', 'Subtotal');
//     compareField('discount_percent', 'Discount %');
//     compareField('discount', 'Discount');
//     compareField('freight', 'Freight');
//     compareField('freight_tax_amount', 'Freight Tax');
//     compareField('tax', 'Tax');
//     compareField('gross_amount', 'Gross Amount');
//     compareField('round_off', 'Round Off');
//     compareField('total', 'Total');

//     // ---------------------------------------
//     // Other header fields
//     // ---------------------------------------

//     compareField('project_name', 'Project Name');
//     compareField('remarks', 'Remarks');

// // ---------------------------------------
// // Items comparison
// // ---------------------------------------

// const oldItemMap = new Map();

// (oldItems || []).forEach(item => {
//     if (item.id !== null && item.id !== undefined && item.id !== '') {
//         oldItemMap.set(String(item.id), item);
//     }
// });

// const newItems = newData?.items || [];
// const processedOldItems = new Set();


// // ---------------------------------------
// // Check added / modified items
// // ---------------------------------------

// newItems.forEach(newItem => {

//     // Skip items marked for deletion
//     if (newItem.is_deleted) {
//         return;
//     }
//         // Skip completely empty item rows
//     if (
//         !newItem.id &&
//         !newItem.item_id &&
//         !newItem.item_no
//     ) {
//         return;
//     }

//     const itemId =
//         newItem.id !== null &&
//         newItem.id !== undefined &&
//         newItem.id !== ''
//             ? String(newItem.id)
//             : null;


//     // ---------------------------------------
//     // NEW ITEM
//     // ---------------------------------------

//     if (!itemId || !oldItemMap.has(itemId)) {

//         const itemLabel =
//             newItem.item_no ||
//             newItem.item_id ||
//             'Unknown Item';

//         changes.push(
//             `Item ${itemLabel} added`
//         );

//         return;
//     }


//     // ---------------------------------------
//     // EXISTING ITEM
//     // ---------------------------------------

//     const oldItem = oldItemMap.get(itemId);

//     processedOldItems.add(itemId);

//     const itemLabel =
//         newItem.item_no ||
//         oldItem.item_no ||
//         newItem.item_id ||
//         oldItem.item_id ||
//         itemId;


//     // ---------------------------------------
//     // Item field comparison
//     // ---------------------------------------

//     const compareItemField = (field, label) => {

//         const oldValue = normalizeValue(oldItem?.[field]);
//         const newValue = normalizeValue(newItem?.[field]);

//         if (oldValue !== newValue) {

//             changes.push(
//                 `Item ${itemLabel} - ${label} changed from ${formatValue(oldItem?.[field])} to ${formatValue(newItem?.[field])}`
//             );
//         }
//     };


//     compareItemField('item_no', 'Item No');
//     compareItemField('quantity', 'Quantity');
//     compareItemField('unit_price', 'Unit Price');
//     compareItemField('discount_percent', 'Discount %');
//     compareItemField('discount', 'Discount');
//     compareItemField('tax_code', 'Tax Code');
//     compareItemField('tax_rate', 'Tax Rate');
//     compareItemField('tax_amount', 'Tax Amount');
//     compareItemField('total', 'Total');
//     compareItemField('uom_code', 'UOM');
//     compareItemField('warehouse_id', 'Warehouse');
//     // Warehouse

//     compareItemField('bin_id', 'Bin');
//     compareItemField('remarks', 'Remarks');
//     compareItemField('cog_distr_rule', 'COG Distribution Rule');
//     compareItemField('distr_rule', 'Distribution Rule');
// });


// // ---------------------------------------
// // Deleted items
// // ---------------------------------------

// const deletedItemIds = newData?.items_to_delete || [];

// deletedItemIds.forEach(itemId => {

//     const oldItem = oldItemMap.get(String(itemId));

//     if (oldItem) {

//         const itemLabel =
//             oldItem.item_no ||
//             oldItem.item_id ||
//             itemId;

//         changes.push(
//             `Item ${itemLabel} deleted`
//         );
//     }
// });

//     // ---------------------------------------
//     // Return result
//     // ---------------------------------------

//     return changes;
// }


const getForDelivery = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { orderId } = req.body;
      
      console.log('getForDelivery called with orderId:', orderId);
      
      if (!orderId) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Order ID is required' 
        });
      }
      
      // Get parent sales order data
      const parentData = await SalesOrder.getById(orderId, req);
      
      if (!parentData) {
        return res.status(404).json({ 
          status: 'error', 
          message: 'Sales Order not found' 
        });
      }
      
      // Get freight charges
      const freight_charges = await FreightCharges.getFreightCharges("sales_order", orderId, req);
      parentData.freight_charges = freight_charges || [];
      
      // Get BP project if exists
      if (parentData.bp_project_id) {
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      
      // Get customer with contact persons
      const customer = await BusinessPartner.getById(parentData.customer_id, req);
      if (customer) {
        const contactPersons = await BPContactPerson.getByBpId(parentData.customer_id, req);
        customer.contactPersons = contactPersons;
        parentData.customer = customer;
      }
      
      // Get order items with remaining quantity
      const orderItems = await SalesOrderItems.getByOrderId(orderId, parentData.revision_id, req);
      
      // Process items for delivery
      const processedItems = orderItems
        .filter(item => {
          if (item.is_deleted === 1 || item.is_deleted === true) return false;
          const deliveryRemainingQty = parseFloat(item.delivery_remaining_qty) || 0;
          return deliveryRemainingQty > 0;
        })
        .map(item => ({
          id: item.id,
          item_id: item.item_id,
          item_no: item.item_no,
          item_name: item.item_name,
          quantity: item.quantity,
          remaining_qty: item.delivery_remaining_qty,
          unit_price: item.unit_price,
          mrp_unit_price: item.mrp_unit_price,
          selling_price: item.selling_price,
          approval_price: item.approval_price,
          dealer_price: item.dealer_price,
          sold_price: item.sold_price || 0,
          total_after_discount: item.total_after_discount || 0,
          tax_code: item.tax_code,
          tax_rate: item.tax_rate,
          warehouse_id: item.warehouse_id,
          warehouse_name: item.warehouse_name,
          warehouse_stocks: item.warehouse_stocks || [],
          stock_available: item.stock_available || 0,
          manage_itemby_id: item.manage_itemby_id,
          remarks: item.remarks || '',
          cost_center_id: item.cost_center_id,
          uom_code: item.uom_code,
          order_id: parentData.id,
          order_no: parentData.order_no
        }));
      
      console.log(`Found ${processedItems.length} items for delivery`);
      
      res.status(200).json({ 
        status: 'success', 
        data: processedItems, 
        parentData: parentData, 
        doc_no: parentData.order_no 
      });
    });
  } catch (error) {
    console.error('Error in getForDelivery:', error);
    res.status(500).json({ 
      status: 'error', 
      message: error.message || 'Internal server error' 
    });
  }
};


module.exports = {
  create,
  getDropdownData,
  getBySelectedId,
  getByCustomerId,
  getAll,
  getAll_Open,
  getById,
  update,
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getByItemId,
  getBySalesTypeCustId,
  getFirstLastNextPrevDocumentNo,
  getRevisionByDocumentId,
  getRevisionData,
  getSalesOrderByClientIdRevisionId,
  cancelEntry,
  closeEntry,
  getForDelivery,
  getWarehouseRestriction,
  getAllowedWarehouses,
  // compareSalesOrderChanges
};
