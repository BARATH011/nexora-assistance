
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
//const WorkQuotationItems = require('../models/WorkQuotationItems');
const WorkOrder = require('../models/WorkOrder');

const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
//const WorkQuotation = require('../models/WorkQuotation');
//const WorkComparequoteItems = require('../models/WorkComparequoteItems');
//const WorkComparequote = require('../models/WorkComparequote');
const WareHouse = require('../models/WareHouse');
const FreightCharges = require('../models/FreightCharges');
const CompanyDetails = require('../models/CompanyDetails');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const WorkOrderItem = require('../models/WorkOrderItem');
const WorkOrderRouting = require('../models/WorkOrderRouting');
const WorkOrderSaleorder = require('../models/WorkOrderSaleorder');
const SalesOrderItems = require('../models/SalesOrderItems');
//const WorkOrderLog = require('../models/WorkOrderLog');

const document_type = "Work Orders";
const create = async (req, res) => {
  const pool = await getConnection(req);
  const transaction = new sql.Transaction(pool);

  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;

      await transaction.begin(); // Begin transaction
      const request = new sql.Request(transaction); // Use transaction request

      console.log("data:", data);

      const id = await WorkOrder.create(data, req, request); // pass request object
      if (id) {
        await WorkOrderItem.insertOrUpdateMultiple(id, data.items, userId, req, request);
        await WorkOrderRouting.insertOrUpdateMultiple(id, data.routings, userId, req, request);
        await WorkOrderSaleorder.insertOrUpdateMultiple(id, data.order_details, userId, req, request);
        await SalesOrderItems.updateSOWORemaining(data.order_details, userId, req, request);
      }

      // You can continue passing the `request` to other helper functions that modify DB

      await transaction.commit(); // Commit transaction

      // const result1 = await WorkOrder.getAll(req); // get outside transaction
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Work Order created successfully', data: result1 });
    });
  } catch (error) {
    await transaction.rollback(); // Rollback on any failure
    console.error("Transaction error:", error);
    res.status(500).json({ status: 'error', message: "Transaction failed", details: error.message });
  }
};


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesEnquiries = await WorkOrder.getAll(req);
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
      const workOrder = await WorkOrder.getById(id, req);
      const item_details = await Items.getById(workOrder.item_id, req);
      workOrder.item_no = item_details.item_no;
      workOrder.item_description = item_details.name;
      workOrder.uom_group = item_details.uom_group_id;
      workOrder.items = await WorkOrderItem.getByWoId(workOrder.id, req);
      workOrder.routings = await WorkOrderRouting.getByWoId(workOrder.id, req);
      workOrder.order_details = await WorkOrderSaleorder.getByWoId(workOrder.id, req);
      const prepared_by = await Employee.getById(workOrder.prepared_by, req);

      workOrder.preparedBy = prepared_by;
      //   const owner = await Employee.getById(workOrder.owner_id);
      //   const vendor = await BusinessPartner.getById(workOrder.vendor_id);
      //   const contactPersons = await BPContactPerson.getByBpId(workOrder.vendor_id);
      //   vendor.contactPersons = contactPersons;
      //   const bp_project = await BpProject.getById(workOrder.bp_project_id);
      //   workOrder.owner = owner;
      //   workOrder.vendor = vendor;
      //   workOrder.bp_project = bp_project;
      //   workOrder.payment_terms = await PaymentTerm.getById(workOrder.payment_term_id);
      //   const items = await WorkOrderItems.getByOrderId(id);
      //   workOrder.items = items;
      const attachments_list = await Files.getByParentId('work_order', id, req);
      workOrder.attachments_list = attachments_list;
      //   const freight_charges = await FreightCharges.getFreightCharges("purchase_order", id);
      //   workOrder.freight_charges = freight_charges;

      //   const company_details = await CompanyDetails.getById(1);
      //   workOrder.company = company_details
      if (workOrder) {
        res.status(200).json({ status: 'success', data: workOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Work Order not found' });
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
      const workOrder = await WorkOrder.getLastItem(req);
      //   let nextItem = 1;
      //   if (workOrder) {
      //     nextItem = workOrder.wo_no + 1;
      //   }


      res.status(200).json({ status: 'success', data: workOrder });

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
      data.updated_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const oldParent = await WorkOrder.getById(id, req);
      //   const oldItems = await WorkOrderItems.getByOrderId(id);
      //   oldParent.items = oldItems;
      //   const newParent = data;
      //  // delete newParent.items;

      const result = await WorkOrder.update(id, data, req);
      if (id) {

        const result2 = await WorkOrderItem.insertOrUpdateMultiple(id, data.items, userId, req);
        const result3 = await WorkOrderRouting.insertOrUpdateMultiple(id, data.routings, userId, req);
        const result4 = await WorkOrderSaleorder.insertOrUpdateMultiple(id, data.order_details, userId, req);
        const result5 = await SalesOrderItems.updateSOWORemaining(data.order_details, userId, req)
      }
      //   const result2 = await WorkOrderItems.insertMultiple(id, data.items, userId)
      //   const result3 = await WorkQuotationItems.updateStatus(data.items, userId);
      //   if (data.freight_charges) {
      //     await FreightCharges.insertOrUpdateMultiple("purchase_order", id, data.freight_charges, userId);
      //   }
      //   const menu_id = await MenuSettings.getIdByName(document_type)
      //   const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id);
      //   if (approvalDetails.template_id != null) {
      //     const approvalData = {}
      //     approvalData.document_type = document_type;
      //     approvalData.document_id = id;
      //     approvalData.template_id = approvalDetails.template_id;
      //     approvalData.stage_id = approvalDetails.stage_id;
      //     approvalData.authorizer_id = approvalDetails.authorizer_ids;

      //     await ApprovalInbox.insertOrUpdate(approvalData, userId);
      //    // await WorkOrder.updateParentStatus(id, 'Pending', userId);
      //   }

      //  // const changeLog = getChangeLog(oldParent, newParent);
      //  // console.log(JSON.stringify(changeLog, null, 2));
      //   const logData = {
      //     parent_id : id,
      //       action : "Update",
      //       description : "Work order No : "+data.order_no+ " updated  with "+data.items?.length+" item(s) previously "+oldItems?.length+".",
      //     // description : JSON.stringify(changeLog, null, 2),
      //       created_by : userId
      //   };
      //   await WorkOrderLog.create(logData);
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Work Order updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;


      await WorkOrder.delete(id, req);
      // await WorkOrderItems.delete(id);
      const result = await WorkOrder.getAll(req);
      res.status(200).json({ status: 'success', message: 'Work Order deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const deleteItem = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             let userId = req.user.id;
//             const oldItems = await WorkOrderItems.getById(id, req);
//             console.log(oldItems);
//             const oldParent = await WorkOrder.getById(oldItems.order_id, req);

//             //oldParent.items = oldItems;
//             //await WorkEnquiry.delete(id);
//             //await WorkOrderItems.delete(id);
//             const logData = {
//                 parent_id: oldItems.order_id,
//                 action: "Delete",
//                 description: "Work order No : " + oldParent.order_no + " delete the item " + id + ".",
//                 // description : JSON.stringify(changeLog, null, 2),
//                 created_by: userId
//             };
//             await WorkOrderLog.create(logData, req);
//             res.status(200).json({ status: 'success', message: 'Work order items deleted successfully' });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };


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
      const workOrder = await WorkOrder.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: workOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getBySelectedId = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const orderIds = req.body;
//             console.log(orderIds);

//             const items = await WorkOrderItems.getBySelectedId(orderIds, req);
//             items.forEach(element => {
//                 const batchserialno_setup = {};
//                 batchserialno_setup.unique_id = element.id;
//                 batchserialno_setup.doc_no = "PD " + element.receipt_id;
//                 batchserialno_setup.item_no = element.item_no;
//                 batchserialno_setup.item_name = element.item_name;
//                 batchserialno_setup.unit_price = element.unit_price;
//                 batchserialno_setup.warehouse_code = element?.warehouse?.warehouse_code;
//                 batchserialno_setup.warehouse_name = element?.warehouse?.warehouse_name;
//                 batchserialno_setup.total_needed = element.remaining_qty;
//                 batchserialno_setup.total_created = '';
//                 batchserialno_setup.remaining_created = element.remaining_qty;
//                 batchserialno_setup.createdBatches = []

//                 if (element.manage_itemby_id == 2) {

//                     element.serialno_setup = batchserialno_setup;
//                 }
//                 else if (element.manage_itemby_id == 3) {
//                     element.batches_setup = batchserialno_setup;
//                 }
//             });



//             if (items) {
//                 res.status(200).json({ status: 'success', data: items });
//             } else {
//                 res.status(404).json({ status: 'error', message: 'Work quotation items not found' });
//             }
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };



// const generateOrder = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             let userId = req.user.id;
//             const quotationIds = req.body;
//             let location_id = quotationIds.location_id;
//             let comparequote_id = quotationIds.id;
//             let status = 'Open';
//             let order_date = new Date();
//             let addonemonth = addOneMonthToDate(order_date);
//             const valid_until = formatDate(addonemonth);

//             let approved_quote_items = quotationIds.items.filter(item => item.approved_quote == true);

//             // Initialize accumulator object
//             let groupedByVendor = {};

//             // Process each item asynchronously
//             await Promise.all(approved_quote_items.map(async (item) => {
//                 const { vendor_id, name, quotation_id, base_type, base_line_id, id } = item;

//                 try {
//                     // Retrieve purchase quote details
//                     let purchaseQuote = await WorkQuotation.getById(quotation_id, req);
//                     if (!purchaseQuote) throw new Error(`Work quote not found for quotation_id ${quotation_id}`);

//                     // Retrieve purchase quote items
//                     let purchaseQuoteItems = await WorkQuotationItems.getById(base_line_id, req);
//                     if (!purchaseQuoteItems) throw new Error(`Work quote item not found for base_line_id ${base_line_id}`);
//                     purchaseQuoteItems.base_type = base_type;
//                     purchaseQuoteItems.base_id = quotation_id;
//                     purchaseQuoteItems.base_line_id = base_line_id;
//                     purchaseQuoteItems.id = '';
//                     purchaseQuoteItems.comparequote_id = id;
//                     // Initialize vendor entry if not exists
//                     if (!groupedByVendor[vendor_id]) {
//                         groupedByVendor[vendor_id] = {
//                             vendor_id,
//                             name,
//                             location_id,
//                             status,
//                             contact_person_id: purchaseQuote.contact_person_id,
//                             order_date,
//                             valid_until,
//                             quotation_id,
//                             payment_term_id: purchaseQuote.payment_term_id,
//                             bp_project_id: purchaseQuote.bp_project_id,
//                             owner_id: purchaseQuote.owner_id,
//                             sales_emp_id: purchaseQuote.sales_emp_id,
//                             items: [],
//                             sub_total: 0,
//                             tax: 0,
//                             total: 0
//                         };
//                     }

//                     // Push item details to vendor's items array
//                     groupedByVendor[vendor_id].items.push(purchaseQuoteItems);
//                     // Calculate sub_total, tax, total
//                     groupedByVendor[vendor_id].sub_total += purchaseQuoteItems.total || 0;
//                     groupedByVendor[vendor_id].tax += purchaseQuoteItems.tax_amount || 0;
//                     groupedByVendor[vendor_id].total = groupedByVendor[vendor_id].sub_total + groupedByVendor[vendor_id].tax;

//                 } catch (error) {
//                     console.error(`Error processing item: ${error.message}`);
//                 }
//             }));

//             //console.log('groupedByVendor:', groupedByVendor);
//             const groupedByVendorArray = Object.values(groupedByVendor);

//             for (let index = 0; index < groupedByVendorArray.length; index++) {
//                 const element = groupedByVendorArray[index];
//                 //console.log("element:", element);
//                 // Get the next order number
//                 let nextItem = 1;
//                 const pOrder = await WorkOrder.getLastItem(req);
//                 if (pOrder) {
//                     nextItem = pOrder.order_no + 1;
//                 }

//                 // Set additional fields
//                 element.order_no = nextItem;
//                 element.created_by = userId; // Assuming userId is defined earlier in your code

//                 // Create the purchase order
//                 const orderId = await WorkOrder.create(element, req);
//                 //console.log("Created Work Order with ID:", orderId);

//                 // Insert multiple items into the purchase order
//                 const result2 = await WorkOrderItems.insertMultiple(orderId, element.items, userId, req);
//                 //console.log("Inserted items into Work Order:", result2);
//                 let comparequote_items = element.items.map(item => item.comparequote_id);
//                 //console.log(comparequote_items);
//                 await WorkComparequoteItems.updateOrderId(orderId, comparequote_items, userId, req);
//             }
//             const result = await WorkComparequoteItems.getByInvoiceId(comparequote_id, req);

//             res.status(200).json({ status: 'success', message: 'Work order generated successfully', data: result });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };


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
      const data = await WorkOrder.getAllSearch(dataFilter, req);
      // for (let index = 0; index < data.records.length; index++) {
      //   const element = data.records[index];
      //   const item_details = await Items.getById(element.item_id, req);
      //   element.item_description = item_details.name;
      // }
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
      const workOrder = await WorkOrder.getSearchDocumentNo(document_no, req);
      if (workOrder) {
        // const owner = await Employee.getById(workOrder.owner_id);
        // const vendor = await BusinessPartner.getById(workOrder.vendor_id);
        // const contactPersons = await BPContactPerson.getByBpId(workOrder.vendor_id);
        // vendor.contactPersons = contactPersons;
        // const bp_project = await BpProject.getById(workOrder.bp_project_id);
        // workOrder.owner = owner;
        // workOrder.vendor = vendor;
        // workOrder.bp_project = bp_project;
        // workOrder.payment_terms = await PaymentTerm.getById(workOrder.payment_term_id);
        // const items = await WorkOrderItems.getByOrderId(workOrder.id);
        // workOrder.items = items;
        // const attachments_list = await Files.getByParentId('purchase_order', workOrder.id);
        // workOrder.attachments_list = attachments_list;
        // const freight_charges = await FreightCharges.getFreightCharges("purchase_order", workOrder.id);
        // workOrder.freight_charges = freight_charges;

        // const company_details = await CompanyDetails.getById(1);
        // workOrder.company = company_details
      }

      res.status(200).json({ status: 'success', data: workOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}
const getChangeLog = (originalData, updatedData) => {
  const changeLog = {};

  for (let key in updatedData) {
    if (Object.prototype.hasOwnProperty.call(updatedData, key)) {
      if (updatedData[key] !== originalData[key]) {
        changeLog[key] = {
          old: originalData[key] ?? null, // Use null if undefined
          new: updatedData[key]
        };
      }
    }
  }

  return changeLog;
};


// Get all  
const findAll = async (req, res) => {
  try {
    const woItem = await WorkOrderItem.getAll(req);
    woItem.forEach(element => {
      const base_qty = element.base_qty;
      const remaining_base_qty = element.remaining_base_qty;
      if (remaining_base_qty == 0) {
        element.base_qty = remaining_base_qty;
      }
      else if (remaining_base_qty == null) {
        element.base_qty = base_qty;
      }


    });
    console.log("woItem:", woItem)
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const findItems = async (req, res) => {
  try {
    const data = req.body;
    const woItem = await WorkOrderItem.findItems(data, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

//getItemDetails


const getItemDetails = async (req, res) => {
  try {
    const data = req.body;


    const { wo_id } = req.body;


    const woItem = await WorkOrderItem.getItemDetails(wo_id, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getLogByParentId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const workOrderLog = await WorkOrderLog.getLogByParentId(id);

//       res.status(200).json({ status: 'success', data: workOrderLog });
//     });
//   }
//   catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// }

const getByOperationId = async (req, res) => {
  try {
    const { id } = req.params;
    const woItem = await WorkOrder.getByOperationId(id, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
//getByWoReleased
const getByWoReleased = async (req, res) => {
  try {
    // const { id } = req.params;
    const { id, opp_id } = req.params;

    const woItem = await WorkOrder.getByWoReleased(id, opp_id, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByworkorder_item = async (req, res) => {
  try {
    // const { id } = req.params;
    const { id, opp_id } = req.params;

    const woItem = await WorkOrder.getByworkorder_item(id, opp_id, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
// workorder.controller.js

const getWorkOrderWithDetailsAndRoutings = async (req, res) => {
  try {
    const { id, opp_id } = req.body;

    // 1️⃣ Fetch main work order items
    const getAllWO_routings = await WorkOrder.getByworkorder_item(id, opp_id, req);

    const modalItems = [];
    const modalBomDetails = [];

    // 2️⃣ Loop through work orders to fetch BOM items & routing details
for (const element of getAllWO_routings) {
  const bom_items = await WorkOrder.getwork_orderitems_basedsubcontract(element.WorkOrderID, opp_id, req);
  //console.log('BOM for WorkOrderID', element.WorkOrderID, bom_items);
//  modalBomDetails.push(...bom_items);
  element.bom_details = bom_items;


  const items = await WorkOrder.getwork_orderroutings_basedsubcontract(element.WorkOrderID, opp_id, req);
  //console.log('items for WorkOrderID', element.WorkOrderID, items);
 // modalItems.push(...routing_details);
 element.items = items;
}


//     console.log('modalItems:', modalItems);
// console.log('modalBomDetails:', modalBomDetails);

    // 3️⃣ Send single response
    res.status(200).json({ status: 'success',data: {work_orders: getAllWO_routings }
    });

  } catch (error) {
    console.error('Error fetching selected work order details:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// const getWorkOrderWithDetailsAndRoutingss = async (req, res) => {
//   try {
//     const { wo_ids, opp_id } = req.body; // expects { wo_ids: [1,2,3], opp_id }

//     if (!Array.isArray(wo_ids) || wo_ids.length === 0) {
//       return res.status(400).json({ status: 'error', message: 'No work orders selected' });
//     }

//     const modalItems = [];
//     const modalBomDetails = [];
//     const woDetails = []; // optional: return summary info for selected work orders

//     for (let i = 0; i < wo_ids.length; i++) {
//       const wo_id = wo_ids[i];

//       // 1️⃣ Fetch basic WO info (optional, for displaying in modal)
//       const woInfo = await WorkOrder.getBywork_orderdetails_basedItemID(wo_id, opp_id, req);
//       woDetails.push(...woInfo);

//       // 2️⃣ Fetch items → modal.model.items
//       const items = await WorkOrder.getwork_orderitems_basedsubcontract(wo_id, opp_id, req);
//       modalItems.push(...items);

//       // 3️⃣ Fetch routing/BOM → modal.model.bom_details
//       const routings = await WorkOrder.getwork_orderroutings_basedsubcontract(wo_id, opp_id, req);
//       modalBomDetails.push(...routings);
//     }

//     // 4️⃣ Return single response for modal
//     res.status(200).json({
//       status: 'success',
//       data: {
//         work_orders: woDetails,      // optional: summary info of selected WOs
//         model: {
//           items: modalItems,         // for modal.model.items
//           bom_details: modalBomDetails // for modal.model.bom_details
//         }
//       }
//     });

//   } catch (error) {
//     console.error('Error fetching selected work order details:', error);
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };



//getByWorkorderId_new

const getByWorkorderId_new = async (req, res) => {
  try {
    const { wo_id, opp_id } = req.params;

    const woItem = await WorkOrderItem.getByWorkorderId_new(wo_id, opp_id, req);
    const woRouting = await WorkOrderRouting.getByWorkorderId_new(wo_id, opp_id, req);

    res.status(200).json({
      status: 'success',
      data: {
        items: woItem,
        routings: woRouting
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByWorkorderId = async (req, res) => {
  try {
    const { id } = req.params;

    const woItem = await WorkOrderItem.getByWorkorderId(id, req);
    const woRouting = await WorkOrderRouting.getByWorkorderId(id, req);

    res.status(200).json({
      status: 'success',
      data: {
        items: woItem,
        routings: woRouting
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getByWorkOrderIndentDetails = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const items = req.body;

      const woNoSet = new Set();
      const operIdSet = new Set();
      const itemIdSet = new Set(); // ✅ New set

      items.forEach(i => {
        if (i.WORNo) woNoSet.add(i.WORNo);
        if (i.OperID) operIdSet.add(i.OperID);
        if (i.item_id) itemIdSet.add(i.item_id); // ✅ Extract item ID
      });

      const woNoList = Array.from(woNoSet).join(',');
      const operIdList = Array.from(operIdSet).join(',');
      const itemIdList = Array.from(itemIdSet).join(','); // ✅

      console.log("Final woNoList:", woNoList);       // ✅
      console.log("Final operIdList:", operIdList);   // ✅
      console.log("Final itemIdList:", itemIdList);   // ✅

      const pool = await getConnection(req);
      const request = pool.request();



      request.input('wo_noList', sql.NVarChar(sql.MAX), woNoList);
      request.input('operIdList', sql.NVarChar(sql.MAX), operIdList);
      request.input('itemIdList', sql.NVarChar(sql.MAX), itemIdList); // ✅

      const result = await request.execute('GetBOMDetailsByWOAndOperIdList');

      res.status(200).json({
        status: 'success',
        data: result.recordset
      });
    });
  } catch (error) {
    console.error('Error in getByWorkOrderIndentDetails:', error);
    res.status(500).json({ status: 'error', message: 'Server error', details: error.message });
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

  const data = await WorkOrder.getAllSearch(dataFilter, req);


  return data;
}
module.exports = {
  create,
  getDropdownData,
  //getBySelectedId,
  getByCustomerId,
  getAll,
  getById,
  update,
  deleteP,
  //deleteItem,
  getNextItem,
  //generateOrder,
  search,
  searchDocumentNo,
  findAll,
  findItems,
  getByOperationId,
  getByWorkorderId,
  getItemDetails,
  getByWoReleased,
  getByworkorder_item,
  getByWorkOrderIndentDetails,
  // getBywork_orderdetails_basedItemID,
  // getwork_orderroutings_basedsubcontract,
  getWorkOrderWithDetailsAndRoutings,
  getByWorkorderId_new
  // getLogByParentId,
};
