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
const BpProject = require("../models/BpProject");
const BPContactPerson = require("../models/BPContactPerson");

const PurchaseOrderItems = require("../models/PurchaseOrderItems");
const PurchaseComparequoteItems = require("../models/PurchaseComparequoteItems");
const PurchaseComparequote = require("../models/PurchaseComparequote");
const CostCenter = require("../models/CostCenter");
const UomGroup = require("../models/UomGroup");
const Items = require("../models/Items");
const TaxGroups = require("../models/TaxGroups");
const Files = require("../models/Files");
const Location = require("../models/Location");
const PurchaseEnquiry = require("../models/PurchaseEnquiry");
const UsersBranch = require("../models/UsersBranch");
const PurchaseComparequotationItems = require("../models/PurchaseComparequotationItems");
const PurchaseEnquiryItems = require("../models/PurchaseEnquiryItems");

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

      const id = await PurchaseComparequote.create(data, req, transaction);
      if (id) {
        const allQuotationItems = data.enquiryQuotation.flatMap((quotation) =>
          quotation.items.map((item) => ({
            ...item, // Spread all existing item properties
            vendor_id: quotation.vendor_id, // Add supplier_id from parent quotation
            quotation_id: quotation.id, // Add quotation_id from parent quotation
            is_approved: item.is_approved,
            is_compare : quotation.is_compare
          }))
        );

        //const result2 = await PurchaseComparequoteItems.insertMultiple(id, data.items, userId, req);
        const result2 = await PurchaseComparequotationItems.insertMultiple(
          id,
          allQuotationItems,
          userId,
          req,
          transaction
        );
        // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log("Transaction committed successfully.");
      const result1 = await getAllSearchDetails(req);
      res
        .status(201)
        .json({
          status: "success",
          message: "Purchase Compare quote created successfully",
          data: result1,
        });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log("Transaction rolled back due to error.");
    }
    return res.status(401).json({ status: "error", message: "Unauthorized" });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseComparequote = await PurchaseComparequote.getAll(req);
      for (let index = 0; index < purchaseComparequote.length; index++) {
        const element = purchaseComparequote[index];
        const preferedBy = await Employee.getById(element.prefered_by, req);
        element.preferedBy = preferedBy;
      }
      res.status(200).json({ status: "success", data: purchaseComparequote });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseComparequote = await PurchaseComparequote.getById(id, req);
      if (purchaseComparequote) {
        const preferedBy = await Employee.getById(
          purchaseComparequote.prefered_by,
          req
        );
        purchaseComparequote.preferedBy = preferedBy;
        const enquiry = await PurchaseEnquiry.getById(
          purchaseComparequote.enquiry_id,
          req
        );
        purchaseComparequote.enquiry = enquiry;
        //const contactPersons = await BPContactPerson.getByBpId(purchaseComparequote.vendor_id);
        //vendor.contactPersons = contactPersons;
        const requestedBy = await Employee.getById(
          purchaseComparequote.requested_by,
          req
        );
        purchaseComparequote.requestedBy = requestedBy;

        // const items = await PurchaseComparequoteItems.getByInvoiceId(id, req);
        // for (let index = 0; index < items.length; index++) {
        //   const element = items[index];
        //   const items1 = await Items.getById(element.item_id, req);
        //   element.items = items1;
        // }
        // purchaseComparequote.items = items;
        const purchaseQuotation1 =
          await PurchaseComparequotationItems.getByInvoiceId(id, req);

        purchaseComparequote.enquiryQuotation = purchaseQuotation1;

        const enquiryItems = await PurchaseEnquiryItems.getByEnquiryId(
          purchaseComparequote.enquiry_id,
          req
        );
        purchaseComparequote.items = enquiryItems;
        const attachments_list = await Files.getByParentId(
          "purchase_comparequote",
          id,
          req
        );
        purchaseComparequote.attachments_list = attachments_list;

        res.status(200).json({ status: "success", data: purchaseComparequote });
      } else {
        res
          .status(404)
          .json({
            status: "error",
            message: "Purchase Compare quote not found",
          });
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
      const purchaseComparequote = await PurchaseComparequote.getLastItem(req);
      let nextItem = 1;
      if (purchaseComparequote) {
        nextItem = purchaseComparequote.comparequote_no + 1;
      }

      res.status(200).json({ status: "success", data: nextItem });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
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

      const result = await PurchaseComparequote.update(
        id,
        data,
        req,
        transaction
      );
      if (id) {
        const allQuotationItems = data.enquiryQuotation.flatMap((quotation) =>
          quotation.items.map((item) => ({
            //...item,                  // Spread all existing item properties
            vendor_id: quotation.vendor_id, // Add supplier_id from parent quotation
            quotation_id: item.quotation_id, // Add quotation_id from parent quotation
            item_id: item.item_id,
            base_type: "quotation",
            base_id: item.quotation_id,
            base_line_id: item.base_line_id,
            is_approved: item.is_approved,
            compare_id: item.compare_id,
             is_compare : quotation.is_compare
          }))
        );
        console.table(allQuotationItems);
        //const result2 = await PurchaseComparequoteItems.insertMultiple(id, data.items, userId, req);
        const result2 = await PurchaseComparequotationItems.insertMultiple(
          id,
          allQuotationItems,
          userId,
          req,
          transaction
        );
        // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log("Transaction committed successfully.");
      const result1 = await getAllSearchDetails(req);
      res
        .status(201)
        .json({
          status: "success",
          message: "Purchase Compare quote updated successfully",
          data: result1,
        });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log("Transaction rolled back due to error.");
    }
    res.status(500).json({ status: "error", message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseComparequote.delete(id, req);
      const result = await getAllSearchDetails(req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Purchase Compare quote deleted successfully",
          data: result,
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
      const location_list = await Location.getAllgetAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown("Input Tax", req);
      var data = {
        location_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        tax_group_list,
      };
      res.status(200).json({ status: "success", data: data });
    });
  } catch (error) {
    //res.status(500).json({ error: error.message });
    return res
      .status(401)
      .json({ status: "error", message: "Unauthorized", error: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseComparequote.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const preferedBy = await Employee.getById(element.prefered_by, req);
        element.preferedBy = preferedBy;
        const enquiry = await PurchaseEnquiry.getById(element.enquiry_id, req);
        element.enquiry_no = enquiry?.enquiry_no || "";

        const company = await UsersBranch.getByBranchId(element.branch_id, req);
        element.company_name = company?.company_name || "";
      }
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
      const purchaseComparequote =
        await PurchaseComparequote.getSearchDocumentNo(document_no, req);
      if (purchaseComparequote) {
        const preferedBy = await Employee.getById(
          purchaseComparequote.prefered_by,
          req
        );
        purchaseComparequote.preferedBy = preferedBy;
        const enquiry = await PurchaseEnquiry.getById(
          purchaseComparequote.enquiry_id,
          req
        );
        purchaseComparequote.enquiry = enquiry;
        //const contactPersons = await BPContactPerson.getByBpId(purchaseComparequote.vendor_id);
        //vendor.contactPersons = contactPersons;
        const requestedBy = await Employee.getById(
          purchaseComparequote.requested_by,
          req
        );
        purchaseComparequote.requestedBy = requestedBy;

        // const items = await PurchaseComparequoteItems.getByInvoiceId(purchaseComparequote.id, req);
        // for (let index = 0; index < items.length; index++) {
        //   const element = items[index];
        //   const items1 = await Items.getById(element.item_id, req);
        //   element.items = items1;
        // }
        // purchaseComparequote.items = items;

        const purchaseQuotation1 =
          await PurchaseComparequotationItems.getByInvoiceId(
            purchaseComparequote.id,
            req
          );

        purchaseComparequote.enquiryQuotation = purchaseQuotation1;

        const enquiryItems = await PurchaseEnquiryItems.getByEnquiryId(
          purchaseComparequote.enquiry_id,
          req
        );
        purchaseComparequote.items = enquiryItems;

        const attachments_list = await Files.getByParentId(
          "purchase_comparequote",
          purchaseComparequote.id,
          req
        );
        purchaseComparequote.attachments_list = attachments_list;
      }

      res.status(200).json({ status: "success", data: purchaseComparequote });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder =
        await PurchaseComparequote.getFirstLastNextPrevDocumentNo(
          document_id,
          req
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
      await PurchaseComparequote.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Purchase Compare Quotation cancelled successfully",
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
      await PurchaseComparequote.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res
        .status(200)
        .json({
          status: "success",
          message: "Purchase Compare Quotation closed successfully",
          data: result,
        });
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getAllSearchDetails = async (req, res) => {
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

  const data = await PurchaseComparequote.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const preferedBy = await Employee.getById(element.prefered_by, req);
    element.preferedBy = preferedBy;
    const enquiry = await PurchaseEnquiry.getById(element.enquiry_id, req);
    element.enquiry_no = enquiry?.enquiry_no || "";

    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || "";
  }
  console.log("data:", data);
  return data;
};

module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteP,
  getNextItem,
  search,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry,
};
