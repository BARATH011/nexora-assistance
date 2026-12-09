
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
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseInvoiceItems = require('../models/PurchaseInvoiceItems');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const ChartAccount = require('../models/ChartAccount');
const PeriodIndicator = require('../models/PeriodIndicator');
const Country = require('../models/Country');
const puppeteer = require('puppeteer');
const fs = require('fs');
const { format } = require("date-fns");
const pdf = require('html-pdf');
const path = require('path');
const Currency = require('../models/Currency');
const Settings = require('../models/Settings');
const Department = require('../models/Department');
const DocumentCategory = require('../models/DocumentCategory');
const MenuSettings = require('../models/MenuSettings');
const ItemGroups = require('../models/ItemGroups');
const User = require('../models/User');
const MachineCategory = require('../models/MachineCategory');
const EmployeeType = require('../models/EmployeeType');
const HolidayItem = require('../models/HolidayItem');
const PayrollSetup = require('../models/PayrollSetup');
const VehicleCategory = require('../models/VehicleCategory');
const Types = require('../models/Types');
const Divisions = require('../models/Divisions');
const PayPeriod = require('../models/PayPeriod');
const Bank = require('../models/Bank');
const UsersBranch = require('../models/UsersBranch');
const Certificate = require('../models/certificate');
const CompanyDetails = require('../models/CompanyDetails');
const Branch = require('../models/Branch');
const { createCanvas } = require('canvas');
const PurchaseOrder = require('../models/PurchaseOrder');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const FreightCharges = require('../models/FreightCharges');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const PurchaseReturn = require('../models/PurchaseReturn');
const PurchaseReturnItems = require('../models/PurchaseReturnItems');
const SalesInvoice = require('../models/SalesInvoice');
const SalesInvoiceItems = require('../models/SalesInvoiceItems');
const SalesOrder = require('../models/SalesOrder');
const SalesOrderItems = require('../models/SalesOrderItems');
const SalesDelivery = require('../models/SalesDelivery');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const PurchaseIndent = require('../models/PurchaseIndent');
const PurchaseIndentItems = require('../models/PurchaseIndentItems');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const PurchaseComparequote = require('../models/PurchaseComparequote');
const PurchaseComparequotationItems = require('../models/PurchaseComparequotationItems');
const archiver = require('archiver');
require('dotenv').config();


async function generatePurchaseOrderPDF(req, res) {
  const document_id = req.body.document_id;
  let indent_no = [];
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseOrder.getById(document_id, req);
  //console.log("✅ purchaseOrder:", purchaseOrder);

  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    // console.log("👤 Buyer:", buyer);
    purchaseOrder.buyer = buyer;

    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    console.log("👤 Owner:", owner);
    const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);
    console.log("🏢 Vendor:", vendor);


    const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
    console.log("📇 Contact Persons:", contactPersons);
    vendor.contactPersons = contactPersons;
    // console.log(`📞 Mobile: ${vendor.contactPersons?.[0]?.mobile || ''}`);
    // console.log(`👤 Name: ${vendor.contactPersons?.[0]?.name || ''}`);
    // console.log(`📧 Email: ${vendor.contactPersons?.[0]?.email || ''}`);



    const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.vendor_id, 'billing_address', req);
    let billing_address = '';
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
    purchaseOrder.owner = owner;
    purchaseOrder.vendor = vendor;
    purchaseOrder.bp_project = bp_project;
    purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
    const items = await PurchaseOrderItems.getByOrderId(document_id, req);
    indent_no = await PurchaseIndent.getIndentNo(items, req);



    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const tax = await TaxGroups.getById(element.tax_code, req);
      element.tax_name = tax?.name;
      const cost_center = await CostCenter.getById(element.cost_center_id, req);
      element.cost_center_name = cost_center?.name;
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.name;
      const accounts = await ChartAccount.getById(element.inventory_account_id, req);
      element.accounts = accounts || [];

    }
    purchaseOrder.items = items;
    const attachments_list = await Files.getByParentId('purchase_order', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("purchase_order", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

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
  const reportData = purchaseOrder;
  const items = purchaseOrder?.items; // A
  const company = purchaseOrder?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  //console.log("reportData:",reportData);return;
  try {

    // Generate HTML content
    // let htmlContent = generateHTML(reportData, indent_no);
    const PAGE_HEIGHT_MM = 297;
const HEADER_HEIGHT_MM = 30;    // Increased header space
const ROW_HEIGHT_MM = 7;        // Taller rows
const FOOTER_HEIGHT_MM = 85;    // Increased footer space from 70 to 85
const TOP_MARGIN_MM = 8;        // Margin top
const BOTTOM_MARGIN_MM = 8;     // Margin bottom
const ROW_SPACING_MM = 1;       // Spacing between rows

const ITEMS_PER_SINGLE_PAGE_WITH_FOOTER = 19;  // Max for single page with footer (adjusts height)
const ITEMS_PER_SPECIAL_FIRST_PAGE = 20;       // First page for 20-25 items (no height adjustment)
const ITEMS_PER_FIRST_PAGE_MULTI = 25;         // First page when 26+ items
const ITEMS_PER_MIDDLE_PAGE = 25;              // Middle pages
const ITEMS_PER_LAST_PAGE = 18;             
  // Calculate totals
  const totals = reportData.items.reduce((acc, item) => {
    acc.quantity += item.quantity || 0;
    acc.taxableValue += item.total || 0;
    acc.taxAmount += item.tax_amount || 0;
    acc.discount += item.footer_discount || 0;
    acc.totalAmount += (item.total || 0) + (item.tax_amount || 0);
    return acc;
  }, { quantity: 0, taxableValue: 0, taxAmount: 0, discount: 0, totalAmount: 0 });

  const avgTax = reportData.items.length > 0 ?
    (totals.taxAmount / totals.taxableValue * 100).toFixed(1) : 0;

  // Helper functions
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  };

  const formatNumber = (num) => {
    return num ? parseFloat(num).toFixed(3) : '0.000';
  };

  const getFilePath = (filename) => {
    let fileImage = filename ? fs.readFileSync(filename, 'base64') : '';
    return fileImage;
  };

//   // ================= SIMPLE PAGINATION =================

// const LIMITS = {
//   FIRST: 18,
//   MIDDLE: 18,
//   LAST: 15
// };

// let pages = [];
// let remainingItems = [...reportData.items];
// let pageNum = 1;

// while (remainingItems.length > 0) {
//   let itemsPerPage;
  
//   // Decide how many items fit based on page type
//   if (pageNum === 1) {
//     // If it's the first AND last page, use a smaller limit to fit header+footer
//     itemsPerPage = (remainingItems.length <= LIMITS.FIRST) ? LIMITS.FIRST : LIMITS.FIRST;
//   } else {
//     itemsPerPage = LIMITS.MIDDLE;
//   }

//   const pageItems = remainingItems.splice(0, itemsPerPage);
//   const isLastPage = remainingItems.length === 0;

//   pages.push({
//     pageNumber: pageNum,
//     items: pageItems,
//     isFirstPage: pageNum === 1,
//     isLastPage: isLastPage,
//     showFooter: isLastPage
//   });

//   pageNum++;
// }

// ================= DYNAMIC PAGINATION =================
// ================= DYNAMIC PAGINATION =================
let pages = [];
let remainingItems = [...reportData.items];
let pageNum = 1;

// Determine pagination strategy based on total items
const totalItems = remainingItems.length;

if (totalItems <= ITEMS_PER_SINGLE_PAGE_WITH_FOOTER) {
  // Case 1: 0-19 items - Single page with footer (height adjusts)
  pages.push({
    pageNumber: 1,
    items: remainingItems,
    isFirstPage: true,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: true, // Flag to adjust row height
    itemCount: totalItems
  });
} else if (totalItems === 20) {
  // Case 2: Exactly 20 items - Special case
  // Page 1: 19 items with height adjustment, Page 2: 1 item with footer
  const firstPageItems = remainingItems.slice(0, 19);  // Take 19 items
  const secondPageItems = remainingItems.slice(19);    // Take remaining 1 item
  
  // Page 1: 19 items with height adjustment, no footer
  pages.push({
    pageNumber: 1,
    items: firstPageItems,
    isFirstPage: true,
    isLastPage: false,
    showFooter: false,
    needsHeightAdjustment: true,
    itemCount: 19
  });
  
  // Page 2: 1 item with footer
  pages.push({
    pageNumber: 2,
    items: secondPageItems,
    isFirstPage: false,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: false
  });
} else if (totalItems >= 21 && totalItems <= 25) {
  // Case 3: 21-25 items - Modified condition
  // For 21 items: Page 1 with 20 items, Page 2 with 1 item
  // For 22 items: Page 1 with 21 items, Page 2 with 1 item
  // For 23 items: Page 1 with 22 items, Page 2 with 1 item
  // For 24 items: Page 1 with 23 items, Page 2 with 1 item
  // For 25 items: Page 1 with 24 items, Page 2 with 1 item
  
  // Always put only 1 item on the second page
  const firstPageItems = remainingItems.slice(0, totalItems - 1);  // All except last item
  const secondPageItems = remainingItems.slice(totalItems - 1);    // Only last item
  
  // Page 1: (totalItems-1) items, no footer, no height adjustment
  pages.push({
    pageNumber: 1,
    items: firstPageItems,
    isFirstPage: true,
    isLastPage: false,
    showFooter: false,
    needsHeightAdjustment: false
  });
  
  // Page 2: only 1 item with footer
  pages.push({
    pageNumber: 2,
    items: secondPageItems,
    isFirstPage: false,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: false
  });
} else {
  // Case 4: 26+ items - Normal multi-page logic
  while (remainingItems.length > 0) {
    let itemsPerPage;
    let showFooter = false;
    
    if (pageNum === 1) {
      // First page: take 25 items
      itemsPerPage = Math.min(remainingItems.length, ITEMS_PER_FIRST_PAGE_MULTI);
    } else {
      // Check if remaining items can fit on last page with footer
      if (remainingItems.length <= ITEMS_PER_LAST_PAGE) {
        itemsPerPage = ITEMS_PER_LAST_PAGE;
        showFooter = true;
      } else {
        itemsPerPage = Math.min(remainingItems.length, ITEMS_PER_MIDDLE_PAGE);
      }
    }
    
    // Don't take more items than available
    itemsPerPage = Math.min(itemsPerPage, remainingItems.length);
    
    const pageItems = remainingItems.splice(0, itemsPerPage);
    const isLastPage = remainingItems.length === 0;
    
    pages.push({
      pageNumber: pageNum,
      items: pageItems,
      isFirstPage: pageNum === 1,
      isLastPage: isLastPage,
      showFooter: showFooter || isLastPage,
      needsHeightAdjustment: false
    });

    pageNum++;
  }
}

const generatePurchaseTitle = () => {
  return `
    <div style="
      width: 100%;
      text-align: center;
      font-size: 16px;
      font-weight: bold;
      border: none;
      padding: 1px 0;

    ">
      PURCHASE ORDER
    </div>
  `;
};

  // ================= HEADER TEMPLATE =================
 const generateHeader = () => {
  const reportDetails = `
  <tr>
    <td class="rd" width="24%" style="border-bottom:1px solid black;">PO No <span style="float:right">:</span></td>
    <td class="rd" width="25%" style="border-bottom:1px solid black;"><b>${reportData.order_no || ''}</b></td>
    <td class="rd" width="25%" style="border-bottom:1px solid black;">PO Date <span style="float:right">:</span></td>
    <td class="rd" width="26%" style="border-bottom:1px solid black;"><b>${formatDate(reportData.order_date)}</b></td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Other Reference <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;"><b>${reportData.other_reference || ''}</b></td>
    <td class="rd" style="border-bottom:1px solid black;">MAZAIAN VATIN <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;"><b>${reportData.company?.vat_no || ''}</b></td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Supplier's Ref <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.vendor_ref_no || ''}</td>
    <td class="rd" style="border-bottom:1px solid black;">Payment Terms <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.payment_terms?.name || ''}</td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Delivery Location <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.destination || ''}</td>
    <td class="rd" style="border-bottom:1px solid black;">PO Validity <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${formatDate(reportData.valid_until) || ''}</td>
  </tr>
`;

  return `
    <!-- TITLE -->
   

    <!-- SUPPLIER + ORDER DETAILS -->
    <tr>
      <td colspan="5" style="vertical-align:top;padding:8px 0px 0px 8px;" width="40%">
        <b><u>Supplier Details</u></b>
        <p><b>Supplier Code: ${reportData.vendor?.code || ''}</b><br>
        <p><b>${reportData.vendor?.name || ''}</b><br>
          ${reportData.vendor?.billing_address || ''}
        </p>
        <p>
          <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}&nbsp;&nbsp;
          <b>CRNO:</b> ${reportData.vendor?.cr_no || ''}<br>
          <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}&nbsp;&nbsp;
          <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
          Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}
        </p>
      </td>
      <td colspan="7" style="vertical-align:top;padding:3px;" width="60%">
        <table class="report-details-table" style="width:100%; border-collapse:collapse;">
          ${reportDetails}
        </table>
      </td>
    </tr>
    
    <tr>
      <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 4px;">
        Project Code/Name &nbsp; : &nbsp;  ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}
      </td>
    </tr>

    <!-- ITEM COLUMN HEADERS - FIXED with proper th tags -->
    <tr>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Sl.<br>No</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Item Code</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Description</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">UOM</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Qty</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Rate<br>(${reportData.currency?.code || ''})</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Dis<br>count</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Gross<br>Amount</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">VAT<br>%</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">VAT<br>Amount</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Total<br>Amount</th>
    </tr>
  `;
};

  // ================= ITEMS TABLE =================
const generateItemsTable = (pageItems, pageInfo) => {
  let itemCounterStart = 1;
  for (let i = 0; i < pageInfo.pageNumber - 1; i++) {
    itemCounterStart += pages[i].items.length;
  }

  // SIMPLE: For 19 items, use more padding to make rows taller
  const cellPadding = (pageInfo.needsHeightAdjustment && pageInfo.itemCount === 19) 
    ? '8px 2px'  // Increased padding for 19 items (was 1px 1px)
    : '4px 2px'; // Normal padding

  const itemsHTML = pageItems.map((item, index) => {
    const itemNumber = itemCounterStart + index;
    const isLastRow = index === pageItems.length - 1;
    const showBottomBorder = isLastRow && !pageInfo.showFooter;

    return `
      <tr>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${itemNumber}</td>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.item_no || ''}</td>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.item_name || ''}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.uom_name || ''}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.quantity)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.unit_price)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.footer_discount)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.total)}</td>
        <td style="text-align:center; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.tax_rate || '0'}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.tax_amount)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">
          ${formatNumber((item.total || 0) + (item.tax_amount || 0))}
        </td>
      </tr>
    `;
  }).join('');

  // Add empty rows for last page if needed
  let emptyRows = '';
  if (pageInfo.showFooter && pageInfo.pageNumber === pages.length) {
    const emptyRowsCount = ITEMS_PER_LAST_PAGE - pageItems.length;
    for (let i = 0; i < emptyRowsCount; i++) {
      emptyRows += `
        <tr>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:center; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
        </tr>
      `;
    }
  }

  return itemsHTML + emptyRows;
};


  // ================= TOTAL ROW =================
const generateTotalRow = () => {
  return `
    <tr class="total-row" style="height: auto;">
      <td colspan="3" class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align:right; padding: 2px 2px; vertical-align: middle;">Total</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; padding: 2px 2px; vertical-align: middle;"></td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.quantity)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; padding: 2px 2px; vertical-align: middle;"></td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.discount)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.taxableValue)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: center; padding: 2px 2px; vertical-align: middle;">${avgTax}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.taxAmount)}</td>
      <td class="text-right" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.totalAmount)}</td>
    </tr>
  `;
};

  // ================= COMPLETE FOOTER =================
const generateCompleteFooter = () => {
    return `
     
      <div style="margin-bottom: 20px;"> 
        <table class="table inner-table" cellspacing="5px" cellpadding="5px" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td width="64%" colspan="6" class="text-left" style="padding: 2px; vertical-align: top;">
              <u>Remarks</u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px;">
                Delivery of all supplier goods will be subjected to quality and quantity acceptance within two days of delivery.
              </div>
              <div>
                Accepted: <br>&nbsp;&nbsp;${reportData.vendor?.name || ''} 
              </div>
            </td>
            <td width="36%" colspan="5" class="text-right" style="padding: 0px">
              <table class="table inner-table" style="border-collapse: collapse; height: 100%; width: 100%;">
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Total Amount:</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.sub_total)}</td>
                </tr>
                <tr> 
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%):</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.discount)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Gross Amount:</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.gross_amount)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">VAT (${avgTax}%)</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.tax)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="font-weight: bold; background-color: #f2f2f2; border-collapse: collapse; border-bottom: 0px solid #000; border-right: 1px solid #000;">Net Amount ${reportData.currency?.code || ''}:</td>
                  <td class="text-right" style="font-weight: bold; background-color: #f2f2f2; border-collapse: collapse; border-bottom: 0px solid #000; text-align: right;">${formatNumber(reportData.total)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
          <td colspan="11" class="text-right" style="text-align: right; font-size: 10px; padding: 2px;">
  Total Purchase Amount in OMR ${reportData.currency?.code || ''} ${formatNumber(totals.totalAmount)} @ OMR ${formatNumber(reportData.exchange_rate)}/${reportData.currency?.code} = OMR ${formatNumber(totals.totalAmount * reportData.exchange_rate)}
</td>
          </tr>
          <tr>
            <td colspan="11" class="text-left" style="font-size: 10px; padding: 2px;">
  Amount in words: ${convertNumberToWords(totals.totalAmount)} ( OMR ${(totals.totalAmount * reportData.exchange_rate).toFixed(3)})
</td>
          </tr>
          <!-- SCOPE OF WORK SECTION -->
          <tr>
            <td colspan="11" class="text-left" style="padding: 2px;">
              <u>Scope of Works</u>
              <div style="width: 95%; font-size: 10px; word-break: break-word;">
                ${reportData.terms_condition || ''}
              </div>
            </td>
          </tr>
           <tr>
              <td colspan="11" style="border-bottom: 1px solid black;">
                <table class="table inner-table" width="100%" style="border-collapse: collapse;">
                  <tr>
                    <td colspan="2" style="text-align:center">
                      <div class="prepared">
                        <p><b>Prepared By</b></p>
                        ${reportData.buyer?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.buyer.signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.buyer?.name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="verified">
                        <p><b>Verified By</b></p>
                        ${reportData.authorizer?.[0]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[0].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[0]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="approved">
                        <p><b>Approved By</b></p>
                        ${reportData.authorizer?.[1]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[1].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[1]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="authorized">
                        <p><b>Authorized By</b></p>
                        ${reportData.authorizer?.[2]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[2].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[2]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
        </table>
      </div> <!-- Closing div for margin -->
    `;
  };

  // ================= GENERATE PAGE =================
const generatePage = (pageInfo) => {
  const headerHTML = generateHeader();
  const itemsTableHTML = generateItemsTable(pageInfo.items, pageInfo);
  const totalRowHTML = pageInfo.showFooter ? generateTotalRow() : '';
  
  const headerImage = reportData.company?.logo 
    ? `<img src="data:image/png;base64,${getFilePath(reportData.company.logo)}" style="max-height: 100%; max-width: 100%;">` 
    : '';

  if (pageInfo.showFooter) {
    return `
    <div class="page last-page" data-item-count="${pageInfo.items.length}">
      <div class="header-section">
        <div class="header-image-container">
          ${headerImage}
        </div>
        ${generatePurchaseTitle()}
      </div>
      
      <div class="table-expand-container">
        <table class="table table-outer-border items-table"
               cellspacing="0"
               cellpadding="5"
               style="width: 100%; height: 100%; border-collapse: collapse; border: 1px solid black;">
               <thead style="padding:3px">
                ${headerHTML}
               </thead>
          <tbody>
            ${itemsTableHTML}
            ${totalRowHTML}
          </tbody>
        </table>
      </div>
      
      <div class="footer-bottom">
        ${generateCompleteFooter()}
      </div>
    </div>
    `;
  } else {
    return `
    <div class="page">
      <div class="header-image-container">
        ${headerImage}
      </div>
      ${generatePurchaseTitle()}
      <table class="table table-outer-border items-table"
             cellspacing="0"
             cellpadding="5"
             style="width: 100%; border-collapse: collapse; border: 1px solid black;">
             <thead style="padding:3px">
              ${headerHTML}
             </thead>
        <tbody>
          ${itemsTableHTML}
          ${totalRowHTML}
        </tbody>
      </table>
    </div>
    `;
  }
};

  // ================= GENERATE ALL PAGES =================
  const pagesHTML = pages.map(page => generatePage(page)).join('');

  // ================= CSS =================
// Update CSS to push footer to bottom and expand table
const mainCSS = `
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, sans-serif;
      font-size: 10px;
    }

    table {
      page-break-inside: auto !important;
    }

    tr {
      page-break-inside: avoid !important;
      page-break-after: auto !important;
    }
    
    .table-outer-border {
      border: 1px solid black !important;
    }
    
    .items-table {
      border: 1px solid black !important;
    }
    
    .items-table tbody td {
      border-top: none !important;
      border-bottom: none !important;
      border-left: 1px solid black !important;
      border-right: 1px solid black !important;
    }

    .items-table thead th {
      border: 1px solid black !important;
    }

    .items-table .total-row td {
      border-top: 1px solid black !important;
      border-left: 1px solid black !important;
      border-right: 1px solid black !important;
      border-bottom: 1px solid black !important;
    }

    .items-table .report-details-table,
    .items-table .report-details-table tr,
    .items-table .report-details-table td,
     {
      border: none !important;
    }

    .items-table td .report-details-table td {
      border-left: none !important;
      border-right: none !important;
      padding: 1px 3px;
    }

    @page {
      size: A4;
      margin: 0;
    }

    body {
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
    }
    
    .header-image-container {
      height: 80px; 
      width: 100%;
      text-align: center;
    }
    
    /* Regular page */
    .page {
      width: 210mm;
      min-height: 297mm;
      padding: 10mm;
      box-sizing: border-box;
      page-break-after: always !important;
    }
    
    /* Last page with footer */
    .last-page {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 297mm;
    }
    
    .last-page .header-section {
      flex-shrink: 0;
    }
    
    /* Table container that expands to fill space */
    .table-expand-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0; /* Important for Firefox */
    }
    
    .table-expand-container table {
      flex: 1;
      height: 100%;
    }
    
    /* Footer pushed to bottom */
    .footer-bottom {
      flex-shrink: 0;
      margin-top: auto;
    }
    
    /* Make table rows distribute height evenly on last page */
    .last-page .table-expand-container table tbody {
      height: 100%;
    }
    
    .last-page .table-expand-container table tbody tr:not(.total-row) {
      height: calc(100% / var(--row-count, 20));
    }
    
    .last-page .table-expand-container table tbody tr td {
      vertical-align: middle;
    }
    
    /* Adjust row heights for different item counts */
    .last-page[data-item-count="19"] .table-expand-container table tbody tr:not(.total-row) {
      height: 4.5%; /* 100% / 22 (19 items + 2 header rows + 1 total row) */
    }
    
    .last-page[data-item-count="18"] .table-expand-container table tbody tr:not(.total-row) {
      height: 4.76%; /* 100% / 21 */
    }
    
    .last-page[data-item-count="17"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5%; /* 100% / 20 */
    }
    
    .last-page[data-item-count="16"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5.26%; /* 100% / 19 */
    }
    
    .last-page[data-item-count="15"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5.55%; /* 100% / 18 */
    }
    
 
    
    .total-row {
      height: 5px !important;
    }
    
    tr {
      page-break-inside: avoid !important;
    }
  </style>
`;


  // ================= FINAL HTML =================
  let htmlContent =  `
    <!DOCTYPE html>
    <html>
      <head>
        ${mainCSS}
      </head>
      <body>
        ${pagesHTML}
      </body>
    </html>
  `;
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    // Send PDF as response (Express.js example)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'download; filename=sales_invoice.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); return

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}

const getFilePath = (filename) => {
  const fileUrl = process.env.fileUrl;
  return fileUrl + filename;
};


function convertNumberToWords(amount) {
  const th = ['', 'Thousand', 'Million', 'Billion'];
  const dg = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const tn = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tw = ['Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  let [intPart, decimalPart] = amount.toString().split('.');

  function toWords(n) {
    n = n.toString();
    if (n.length > 9) return 'Overflow';
    let nStr = ('000000000' + n).substr(-9).match(/^(\d{3})(\d{3})(\d{3})$/);
    if (!nStr) return 'Invalid number';
    let str = '';
    for (let i = 0; i < 3; i++) {
      let num = parseInt(nStr[i + 1]);
      if (num) {
        let hundreds = Math.floor(num / 100);
        let tensUnits = num % 100;
        if (hundreds) str += dg[hundreds] + ' Hundred ';
        if (tensUnits) {
          if (tensUnits < 10) str += dg[tensUnits] + ' ';
          else if (tensUnits < 20) str += tn[tensUnits - 10] + ' ';
          else str += tw[Math.floor(tensUnits / 10) - 2] + (tensUnits % 10 ? '-' + dg[tensUnits % 10] : '') + ' ';
        }
        str += th[2 - i] + ' ';
      }
    }
    return str.trim();
  }

  const words = toWords(intPart);
  const fils = decimalPart ? parseInt(decimalPart.padEnd(3, '0')) : 0;
  const filsWords = fils ? ` and ${toWords(fils)} Fils` : '';

  return `${words}${filsWords} Only`;
}
const generateHTML = (reportData, indent_nos, reportType = 'purchase_order') => {
const PAGE_HEIGHT_MM = 297;
const HEADER_HEIGHT_MM = 30;    // Increased header space
const ROW_HEIGHT_MM = 7;        // Taller rows
const FOOTER_HEIGHT_MM = 85;    // Increased footer space from 70 to 85
const TOP_MARGIN_MM = 8;        // Margin top
const BOTTOM_MARGIN_MM = 8;     // Margin bottom
const ROW_SPACING_MM = 1;       // Spacing between rows

const ITEMS_PER_SINGLE_PAGE_WITH_FOOTER = 19;  // Max for single page with footer (adjusts height)
const ITEMS_PER_SPECIAL_FIRST_PAGE = 20;       // First page for 20-25 items (no height adjustment)
const ITEMS_PER_FIRST_PAGE_MULTI = 25;         // First page when 26+ items
const ITEMS_PER_MIDDLE_PAGE = 25;              // Middle pages
const ITEMS_PER_LAST_PAGE = 18;             
  // Calculate totals
  const totals = reportData.items.reduce((acc, item) => {
    acc.quantity += item.quantity || 0;
    acc.taxableValue += item.total || 0;
    acc.taxAmount += item.tax_amount || 0;
    acc.discount += item.footer_discount || 0;
    acc.totalAmount += (item.total || 0) + (item.tax_amount || 0);
    return acc;
  }, { quantity: 0, taxableValue: 0, taxAmount: 0, discount: 0, totalAmount: 0 });

  const avgTax = reportData.items.length > 0 ?
    (totals.taxAmount / totals.taxableValue * 100).toFixed(1) : 0;

  // Helper functions
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  };

  const formatNumber = (num) => {
    return num ? parseFloat(num).toFixed(3) : '0.000';
  };

  const getFilePath = (filename) => {
    let fileImage = filename ? fs.readFileSync(filename, 'base64') : '';
    return fileImage;
  };

//   // ================= SIMPLE PAGINATION =================

// const LIMITS = {
//   FIRST: 18,
//   MIDDLE: 18,
//   LAST: 15
// };

// let pages = [];
// let remainingItems = [...reportData.items];
// let pageNum = 1;

// while (remainingItems.length > 0) {
//   let itemsPerPage;
  
//   // Decide how many items fit based on page type
//   if (pageNum === 1) {
//     // If it's the first AND last page, use a smaller limit to fit header+footer
//     itemsPerPage = (remainingItems.length <= LIMITS.FIRST) ? LIMITS.FIRST : LIMITS.FIRST;
//   } else {
//     itemsPerPage = LIMITS.MIDDLE;
//   }

//   const pageItems = remainingItems.splice(0, itemsPerPage);
//   const isLastPage = remainingItems.length === 0;

//   pages.push({
//     pageNumber: pageNum,
//     items: pageItems,
//     isFirstPage: pageNum === 1,
//     isLastPage: isLastPage,
//     showFooter: isLastPage
//   });

//   pageNum++;
// }

// ================= DYNAMIC PAGINATION =================
// ================= DYNAMIC PAGINATION =================
let pages = [];
let remainingItems = [...reportData.items];
let pageNum = 1;

// Determine pagination strategy based on total items
const totalItems = remainingItems.length;

if (totalItems <= ITEMS_PER_SINGLE_PAGE_WITH_FOOTER) {
  // Case 1: 0-19 items - Single page with footer (height adjusts)
  pages.push({
    pageNumber: 1,
    items: remainingItems,
    isFirstPage: true,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: true, // Flag to adjust row height
    itemCount: totalItems
  });
} else if (totalItems === 20) {
  // Case 2: Exactly 20 items - Special case
  // Page 1: 19 items with height adjustment, Page 2: 1 item with footer
  const firstPageItems = remainingItems.slice(0, 19);  // Take 19 items
  const secondPageItems = remainingItems.slice(19);    // Take remaining 1 item
  
  // Page 1: 19 items with height adjustment, no footer
  pages.push({
    pageNumber: 1,
    items: firstPageItems,
    isFirstPage: true,
    isLastPage: false,
    showFooter: false,
    needsHeightAdjustment: true,
    itemCount: 19
  });
  
  // Page 2: 1 item with footer
  pages.push({
    pageNumber: 2,
    items: secondPageItems,
    isFirstPage: false,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: false
  });
} else if (totalItems >= 21 && totalItems <= 25) {
  // Case 3: 21-25 items - Modified condition
  // For 21 items: Page 1 with 20 items, Page 2 with 1 item
  // For 22 items: Page 1 with 21 items, Page 2 with 1 item
  // For 23 items: Page 1 with 22 items, Page 2 with 1 item
  // For 24 items: Page 1 with 23 items, Page 2 with 1 item
  // For 25 items: Page 1 with 24 items, Page 2 with 1 item
  
  // Always put only 1 item on the second page
  const firstPageItems = remainingItems.slice(0, totalItems - 1);  // All except last item
  const secondPageItems = remainingItems.slice(totalItems - 1);    // Only last item
  
  // Page 1: (totalItems-1) items, no footer, no height adjustment
  pages.push({
    pageNumber: 1,
    items: firstPageItems,
    isFirstPage: true,
    isLastPage: false,
    showFooter: false,
    needsHeightAdjustment: false
  });
  
  // Page 2: only 1 item with footer
  pages.push({
    pageNumber: 2,
    items: secondPageItems,
    isFirstPage: false,
    isLastPage: true,
    showFooter: true,
    needsHeightAdjustment: false
  });
} else {
  // Case 4: 26+ items - Normal multi-page logic
  while (remainingItems.length > 0) {
    let itemsPerPage;
    let showFooter = false;
    
    if (pageNum === 1) {
      // First page: take 25 items
      itemsPerPage = Math.min(remainingItems.length, ITEMS_PER_FIRST_PAGE_MULTI);
    } else {
      // Check if remaining items can fit on last page with footer
      if (remainingItems.length <= ITEMS_PER_LAST_PAGE) {
        itemsPerPage = ITEMS_PER_LAST_PAGE;
        showFooter = true;
      } else {
        itemsPerPage = Math.min(remainingItems.length, ITEMS_PER_MIDDLE_PAGE);
      }
    }
    
    // Don't take more items than available
    itemsPerPage = Math.min(itemsPerPage, remainingItems.length);
    
    const pageItems = remainingItems.splice(0, itemsPerPage);
    const isLastPage = remainingItems.length === 0;
    
    pages.push({
      pageNumber: pageNum,
      items: pageItems,
      isFirstPage: pageNum === 1,
      isLastPage: isLastPage,
      showFooter: showFooter || isLastPage,
      needsHeightAdjustment: false
    });

    pageNum++;
  }
}

const generatePurchaseTitle = () => {
  return `
    <div style="
      width: 100%;
      text-align: center;
      font-size: 16px;
      font-weight: bold;
      border: none;
      padding: 1px 0;

    ">
      PURCHASE ORDER
    </div>
  `;
};

  // ================= HEADER TEMPLATE =================
 const generateHeader = () => {
  const reportDetails = `
  <tr>
    <td class="rd" width="24%" style="border-bottom:1px solid black;">PO No <span style="float:right">:</span></td>
    <td class="rd" width="25%" style="border-bottom:1px solid black;"><b>${reportData.order_no || ''}</b></td>
    <td class="rd" width="25%" style="border-bottom:1px solid black;">PO Date <span style="float:right">:</span></td>
    <td class="rd" width="26%" style="border-bottom:1px solid black;"><b>${formatDate(reportData.order_date)}</b></td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Other Reference <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;"><b>${reportData.other_reference || ''}</b></td>
    <td class="rd" style="border-bottom:1px solid black;">MAZAIAN VATIN <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;"><b>${reportData.company?.vat_no || ''}</b></td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Supplier's Ref <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.vendor_ref_no || ''}</td>
    <td class="rd" style="border-bottom:1px solid black;">Payment Terms <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.payment_terms?.name || ''}</td>
  </tr>

  <tr>
    <td class="rd" style="border-bottom:1px solid black;">Delivery Location <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${reportData.destination || ''}</td>
    <td class="rd" style="border-bottom:1px solid black;">PO Validity <span style="float:right">:</span></td>
    <td class="rd" style="border-bottom:1px solid black;">${formatDate(reportData.valid_until) || ''}</td>
  </tr>
`;

  return `
    <!-- TITLE -->
   

    <!-- SUPPLIER + ORDER DETAILS -->
    <tr>
      <td colspan="5" style="vertical-align:top;padding:8px 0px 0px 8px;" width="40%">
        <b><u>Supplier Details</u></b>
        <p><b>Supplier Code: ${reportData.vendor?.code || ''}</b><br>
        <p><b>${reportData.vendor?.name || ''}</b><br>
          ${reportData.vendor?.billing_address || ''}
        </p>
        <p>
          <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}&nbsp;&nbsp;
          <b>CRNO:</b> ${reportData.vendor?.cr_no || ''}<br>
          <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}&nbsp;&nbsp;
          <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
          Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}
        </p>
      </td>
      <td colspan="7" style="vertical-align:top;padding:3px;" width="60%">
        <table class="report-details-table" style="width:100%; border-collapse:collapse;">
          ${reportDetails}
        </table>
      </td>
    </tr>
    
    <tr>
      <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 4px;">
        Project Code/Name &nbsp; : &nbsp;  ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}
      </td>
    </tr>

    <!-- ITEM COLUMN HEADERS - FIXED with proper th tags -->
    <tr>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Sl.<br>No</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Item Code</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Description</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">UOM</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Qty</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Rate<br>(${reportData.currency?.code || ''})</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Dis<br>count</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Gross<br>Amount</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">VAT<br>%</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">VAT<br>Amount</th>
      <th style="text-align:center; border: 1px solid black; padding: 4px 2px;">Total<br>Amount</th>
    </tr>
  `;
};

  // ================= ITEMS TABLE =================
const generateItemsTable = (pageItems, pageInfo) => {
  let itemCounterStart = 1;
  for (let i = 0; i < pageInfo.pageNumber - 1; i++) {
    itemCounterStart += pages[i].items.length;
  }

  // SIMPLE: For 19 items, use more padding to make rows taller
  const cellPadding = (pageInfo.needsHeightAdjustment && pageInfo.itemCount === 19) 
    ? '8px 2px'  // Increased padding for 19 items (was 1px 1px)
    : '4px 2px'; // Normal padding

  const itemsHTML = pageItems.map((item, index) => {
    const itemNumber = itemCounterStart + index;
    const isLastRow = index === pageItems.length - 1;
    const showBottomBorder = isLastRow && !pageInfo.showFooter;

    return `
      <tr>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${itemNumber}</td>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.item_no || ''}</td>
        <td style="border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.item_name || ''}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.uom_name || ''}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.quantity)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.unit_price)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.footer_discount)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.total)}</td>
        <td style="text-align:center; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${item.tax_rate || '0'}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">${formatNumber(item.tax_amount)}</td>
        <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; ${showBottomBorder ? 'border-bottom: 1px solid black;' : ''} padding: ${cellPadding}; vertical-align: middle;">
          ${formatNumber((item.total || 0) + (item.tax_amount || 0))}
        </td>
      </tr>
    `;
  }).join('');

  // Add empty rows for last page if needed
  let emptyRows = '';
  if (pageInfo.showFooter && pageInfo.pageNumber === pages.length) {
    const emptyRowsCount = ITEMS_PER_LAST_PAGE - pageItems.length;
    for (let i = 0; i < emptyRowsCount; i++) {
      emptyRows += `
        <tr>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:center; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
          <td style="text-align:right; border-left: 1px solid black; border-right: 1px solid black; padding: ${cellPadding}; vertical-align: middle;">&nbsp;</td>
        </tr>
      `;
    }
  }

  return itemsHTML + emptyRows;
};


  // ================= TOTAL ROW =================
const generateTotalRow = () => {
  return `
    <tr class="total-row" style="height: auto;">
      <td colspan="3" class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align:right; padding: 2px 2px; vertical-align: middle;">Total</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; padding: 2px 2px; vertical-align: middle;"></td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.quantity)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; padding: 2px 2px; vertical-align: middle;"></td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.discount)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.taxableValue)}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: center; padding: 2px 2px; vertical-align: middle;">${avgTax}</td>
      <td class="text-center" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.taxAmount)}</td>
      <td class="text-right" style="border-top: 1px solid black; border-left: 1px solid black; border-right: 1px solid black; border-bottom: 1px solid black; text-align: right; padding: 2px 2px; vertical-align: middle;">${formatNumber(totals.totalAmount)}</td>
    </tr>
  `;
};

  // ================= COMPLETE FOOTER =================
const generateCompleteFooter = () => {
    return `
     
      <div style="margin-bottom: 20px;"> 
        <table class="table inner-table" cellspacing="5px" cellpadding="5px" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td width="64%" colspan="6" class="text-left" style="padding: 2px; vertical-align: top;">
              <u>Remarks</u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px;">
                Delivery of all supplier goods will be subjected to quality and quantity acceptance within two days of delivery.
              </div>
              <div>
                Accepted: <br>&nbsp;&nbsp;${reportData.vendor?.name || ''} 
              </div>
            </td>
            <td width="36%" colspan="5" class="text-right" style="padding: 0px">
              <table class="table inner-table" style="border-collapse: collapse; height: 100%; width: 100%;">
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Total Amount:</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.sub_total)}</td>
                </tr>
                <tr> 
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%):</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.discount)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">Gross Amount:</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.gross_amount)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; border-right: 1px solid #000;">VAT (${avgTax}%)</td>
                  <td class="text-right" style="border-collapse: collapse; border-bottom: 1px solid #000; text-align: right;">${formatNumber(reportData.tax)}</td>
                </tr>
                <tr>
                  <td colspan="3" class="text-right" style="font-weight: bold; background-color: #f2f2f2; border-collapse: collapse; border-bottom: 0px solid #000; border-right: 1px solid #000;">Net Amount ${reportData.currency?.code || ''}:</td>
                  <td class="text-right" style="font-weight: bold; background-color: #f2f2f2; border-collapse: collapse; border-bottom: 0px solid #000; text-align: right;">${formatNumber(reportData.total)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
          <td colspan="11" class="text-right" style="text-align: right; font-size: 10px; padding: 2px;">
  Total Purchase Amount in OMR ${reportData.currency?.code || ''} ${formatNumber(totals.totalAmount)} @ OMR ${formatNumber(reportData.exchange_rate)}/${reportData.currency?.code} = OMR ${formatNumber(totals.totalAmount * reportData.exchange_rate)}
</td>
          </tr>
          <tr>
            <td colspan="11" class="text-left" style="font-size: 10px; padding: 2px;">
  Amount in words: ${convertNumberToWords(totals.totalAmount)} ( OMR ${(totals.totalAmount * reportData.exchange_rate).toFixed(3)})
</td>
          </tr>
          <!-- SCOPE OF WORK SECTION -->
          <tr>
            <td colspan="11" class="text-left" style="padding: 2px;">
              <u>Scope of Works</u>
              <div style="width: 95%; font-size: 10px; word-break: break-word;">
                ${reportData.terms_condition || ''}
              </div>
            </td>
          </tr>
           <tr>
              <td colspan="11" style="border-bottom: 1px solid black;">
                <table class="table inner-table" width="100%" style="border-collapse: collapse;">
                  <tr>
                    <td colspan="2" style="text-align:center">
                      <div class="prepared">
                        <p><b>Prepared By</b></p>
                        ${reportData.buyer?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.buyer.signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.buyer?.name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="verified">
                        <p><b>Verified By</b></p>
                        ${reportData.authorizer?.[0]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[0].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[0]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="approved">
                        <p><b>Approved By</b></p>
                        ${reportData.authorizer?.[1]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[1].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[1]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                    <td colspan="2" style="text-align:center">
                      <div class="authorized">
                        <p><b>Authorized By</b></p>
                        ${reportData.authorizer?.[2]?.signature ? `
                          <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[2].signature)}" width="100px" alt="User Sign"></div>
                        ` : '<div><br><br></div>'}
                        <p>${reportData.authorizer?.[2]?.authorizer_name || ''}</p>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
        </table>
      </div> <!-- Closing div for margin -->
    `;
  };

  // ================= GENERATE PAGE =================
const generatePage = (pageInfo) => {
  const headerHTML = generateHeader();
  const itemsTableHTML = generateItemsTable(pageInfo.items, pageInfo);
  const totalRowHTML = pageInfo.showFooter ? generateTotalRow() : '';
  
  const headerImage = reportData.company?.logo 
    ? `<img src="data:image/png;base64,${getFilePath(reportData.company.logo)}" style="max-height: 100%; max-width: 100%;">` 
    : '';

  if (pageInfo.showFooter) {
    return `
    <div class="page last-page" data-item-count="${pageInfo.items.length}">
      <div class="header-section">
        <div class="header-image-container">
          ${headerImage}
        </div>
        ${generatePurchaseTitle()}
      </div>
      
      <div class="table-expand-container">
        <table class="table table-outer-border items-table"
               cellspacing="0"
               cellpadding="5"
               style="width: 100%; height: 100%; border-collapse: collapse; border: 1px solid black;">
               <thead style="padding:3px">
                ${headerHTML}
               </thead>
          <tbody>
            ${itemsTableHTML}
            ${totalRowHTML}
          </tbody>
        </table>
      </div>
      
      <div class="footer-bottom">
        ${generateCompleteFooter()}
      </div>
    </div>
    `;
  } else {
    return `
    <div class="page">
      <div class="header-image-container">
        ${headerImage}
      </div>
      ${generatePurchaseTitle()}
      <table class="table table-outer-border items-table"
             cellspacing="0"
             cellpadding="5"
             style="width: 100%; border-collapse: collapse; border: 1px solid black;">
             <thead style="padding:3px">
              ${headerHTML}
             </thead>
        <tbody>
          ${itemsTableHTML}
          ${totalRowHTML}
        </tbody>
      </table>
    </div>
    `;
  }
};

  // ================= GENERATE ALL PAGES =================
  const pagesHTML = pages.map(page => generatePage(page)).join('');

  // ================= CSS =================
// Update CSS to push footer to bottom and expand table
const mainCSS = `
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, sans-serif;
      font-size: 10px;
    }

    table {
      page-break-inside: auto !important;
    }

    tr {
      page-break-inside: avoid !important;
      page-break-after: auto !important;
    }
    
    .table-outer-border {
      border: 1px solid black !important;
    }
    
    .items-table {
      border: 1px solid black !important;
    }
    
    .items-table tbody td {
      border-top: none !important;
      border-bottom: none !important;
      border-left: 1px solid black !important;
      border-right: 1px solid black !important;
    }

    .items-table thead th {
      border: 1px solid black !important;
    }

    .items-table .total-row td {
      border-top: 1px solid black !important;
      border-left: 1px solid black !important;
      border-right: 1px solid black !important;
      border-bottom: 1px solid black !important;
    }

    .items-table .report-details-table,
    .items-table .report-details-table tr,
    .items-table .report-details-table td,
     {
      border: none !important;
    }

    .items-table td .report-details-table td {
      border-left: none !important;
      border-right: none !important;
      padding: 1px 3px;
    }

    @page {
      size: A4;
      margin: 0;
    }

    body {
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
    }
    
    .header-image-container {
      height: 80px; 
      width: 100%;
      text-align: center;
    }
    
    /* Regular page */
    .page {
      width: 210mm;
      min-height: 297mm;
      padding: 10mm;
      box-sizing: border-box;
      page-break-after: always !important;
    }
    
    /* Last page with footer */
    .last-page {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 297mm;
    }
    
    .last-page .header-section {
      flex-shrink: 0;
    }
    
    /* Table container that expands to fill space */
    .table-expand-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0; /* Important for Firefox */
    }
    
    .table-expand-container table {
      flex: 1;
      height: 100%;
    }
    
    /* Footer pushed to bottom */
    .footer-bottom {
      flex-shrink: 0;
      margin-top: auto;
    }
    
    /* Make table rows distribute height evenly on last page */
    .last-page .table-expand-container table tbody {
      height: 100%;
    }
    
    .last-page .table-expand-container table tbody tr:not(.total-row) {
      height: calc(100% / var(--row-count, 20));
    }
    
    .last-page .table-expand-container table tbody tr td {
      vertical-align: middle;
    }
    
    /* Adjust row heights for different item counts */
    .last-page[data-item-count="19"] .table-expand-container table tbody tr:not(.total-row) {
      height: 4.5%; /* 100% / 22 (19 items + 2 header rows + 1 total row) */
    }
    
    .last-page[data-item-count="18"] .table-expand-container table tbody tr:not(.total-row) {
      height: 4.76%; /* 100% / 21 */
    }
    
    .last-page[data-item-count="17"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5%; /* 100% / 20 */
    }
    
    .last-page[data-item-count="16"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5.26%; /* 100% / 19 */
    }
    
    .last-page[data-item-count="15"] .table-expand-container table tbody tr:not(.total-row) {
      height: 5.55%; /* 100% / 18 */
    }
    
 
    
    .total-row {
      height: 5px !important;
    }
    
    tr {
      page-break-inside: avoid !important;
    }
  </style>
`;


  // ================= FINAL HTML =================
  return `
    <!DOCTYPE html>
    <html>
      <head>
        ${mainCSS}
      </head>
      <body>
        ${pagesHTML}
      </body>
    </html>
  `;
};
// const generateHTML = (reportData, indent_nos, reportType = 'purchase_order') => {
//   // Constants for page layout
//   const PAGE_HEIGHT_MM = 297; // A4 height in mm (portrait)
//   const HEADER_HEIGHT_MM = 25;
//   const FOOTER_HEIGHT_MM = 20;
//   const ROW_HEIGHT_MM = 5;

//   // Calculate items per page for different sections
//   const FIRST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - HEADER_HEIGHT_MM - FOOTER_HEIGHT_MM;
//   const MIDDLE_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - FOOTER_HEIGHT_MM;
//   const LAST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - FOOTER_HEIGHT_MM;

//   const FIRST_PAGE_ITEMS = Math.floor((FIRST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
//   const MIDDLE_PAGE_ITEMS = Math.floor((MIDDLE_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
//   const LAST_PAGE_ITEMS = Math.floor((LAST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);

//   // Calculate totals once
//   const calculateTotals = (items) => {
//     return items.reduce((acc, item) => {
//       acc.quantity += item.quantity || 0;
//       acc.taxableValue += item.total || 0;
//       acc.taxAmount += item.tax_amount || 0;
//       acc.discount += item.footer_discount || 0;
//       acc.totalAmount += (item.total || 0) + (item.tax_amount || 0);
//       return acc;
//     }, {
//       quantity: 0,
//       taxableValue: 0,
//       taxAmount: 0,
//       discount: 0,
//       totalAmount: 0
//     });
//   };

//   const totals = calculateTotals(reportData.items);
//   const avgTax = reportData.items.length > 0 ?
//     (totals.taxAmount / totals.taxableValue * 100).toFixed(1) : 0;

//   // Calculate total pages needed
//   const calculateTotalPages = (itemCount) => {
//     if (itemCount <= FIRST_PAGE_ITEMS) return 1;
//     return Math.ceil((itemCount - FIRST_PAGE_ITEMS) / MIDDLE_PAGE_ITEMS) + 1;
//   };

//   const TOTAL_PAGES = calculateTotalPages(reportData.items.length);

//   // Helper functions
//   const formatDate = (dateString) => {
//     if (!dateString) return '';
//     const date = new Date(dateString);
//     return date.toLocaleDateString('en-GB');
//   };

//   const formatNumber = (num) => {
//     return num ? parseFloat(num).toFixed(3) : '0.000';
//   };


//   const getFilePath = (filename) => {
//     let fileImage = filename ? fs.readFileSync(filename, 'base64') : '';
//     return fileImage;
//     // const fileUrl = process.env.fileUrl;
//     // return fileUrl + filename;
//   };

//   // Generate empty rows
//   const generateEmptyRows = (count, hasBorder = false) => {
//     return Array(count).fill().map(() => `
//       <tr>
//         <td colspan="11" style="border-bottom: ${hasBorder ? '1px solid black' : 'none'}">&nbsp;</td>
//       </tr>
//     `).join('');
//   };


// const itemsPerPage = 15; 

// // Calculate how many empty rows we need on the last page
// const totalItems = reportData.items.length;
// const itemsOnLastPage = totalItems % itemsPerPage;
// const emptyRowsNeeded = itemsOnLastPage > 0 ? itemsPerPage - itemsOnLastPage : 0;

// // First calculate the total quantity
// const totalQty = reportData.items.reduce((sum, item) => {
//   return sum + (parseFloat(item.quantity) || 0);
// }, 0);

// let itemRows = '';
// let currentPage = 1;
// let currentPageItems = 0;
// let itemCounter = 1;



// // Generate items HTML WITHOUT page totals (only final total at the end)
// // const itemsHTML = reportData.items.map((item, index) => {
// //   const isLastItem = index === reportData.items.length - 1;

// //   const quantity = parseFloat(item.quantity) || 0;
// //   const grosstotal = parseFloat(item.total) || 0;
// //   const footerDiscount = parseFloat(item.footer_discount) || 0;
// //   const total = (parseFloat(item.total) || 0) + (parseFloat(item.tax_amount) || 0);

// //   // If this is the last item, we need to add empty rows
// //   if (isLastItem) {
// //     const emptyRowsForLastPage = Array.from({ length: emptyRowsNeeded }, () => `
// //       <tr>
// //         <td>&nbsp;</td>
// //         <td>&nbsp;</td>
// //         <td>&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: center;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //         <td style="text-align: right;">&nbsp;</td>
// //       </tr>
// //     `).join('');
    

// //     return `
// //       <tr class="${isPageEndRow ? 'page-end-row' : ''}">
// //         <td>${itemCounter++}</td>
// //         <td>${item.item_no || ''}</td>
// //         <td>${item.item_name || ''}</td>
// //         <td style="text-align: right;">${item.uom_name || ''}</td>
// //         <td style="text-align: right;">${formatNumber(item.quantity)}</td>
// //         <td style="text-align: right;">${formatNumber(item.unit_price)}</td>
// //         <td style="text-align: right;">${formatNumber(item.footer_discount)}</td>
// //         <td style="text-align: right;">${formatNumber(item.total)}</td>
// //         <td style="text-align: center;">${item.tax_rate || '0'}</td>
// //         <td style="text-align: right;">${formatNumber(item.tax_amount)}</td>
// //         <td style="text-align: right;">${formatNumber((item.total || 0) + (item.tax_amount || 0))}</td>
// //       </tr>
// //       ${emptyRowsForLastPage}
// //     `;
// //   }


// //   return `
// //     <tr>
// //       <td>${itemCounter++}</td>
// //       <td>${item.item_no || ''}</td>
// //       <td>${item.item_name || ''}</td>
// //       <td style="text-align: right;">${item.uom_name || ''}</td>
// //       <td style="text-align: right;">${formatNumber(item.quantity)}</td>
// //       <td style="text-align: right;">${formatNumber(item.unit_price)}</td>
// //       <td style="text-align: right;">${formatNumber(item.footer_discount)}</td>
// //       <td style="text-align: right;">${formatNumber(item.total)}</td>
// //       <td style="text-align: center;">${item.tax_rate || '0'}</td>
// //       <td style="text-align: right;">${formatNumber(item.tax_amount)}</td>
// //       <td style="text-align: right;">${formatNumber((item.total || 0) + (item.tax_amount || 0))}</td>
// //     </tr>
// //   `;
// // }).join('');


// const itemsHTML = reportData.items.map((item, index) => {
//   const isLastItem = index === reportData.items.length - 1;
//   const isPageEndRow = (index + 1) % itemsPerPage === 0;

//   if (isLastItem) {
//     const emptyRowsForLastPage = Array.from({ length: emptyRowsNeeded }, () => `
//       <tr>
//         <td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>
//         <td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>
//         <td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>
//         <td>&nbsp;</td><td>&nbsp;</td>
//       </tr>
//     `).join('');

//     return `
//       <tr class="${isPageEndRow ? 'page-end-row' : ''}">
//         <td>${itemCounter++}</td>
//         <td>${item.item_no || ''}</td>
//         <td>${item.item_name || ''}</td>
//         <td style="text-align:right;">${item.uom_name || ''}</td>
//         <td style="text-align:right;">${formatNumber(item.quantity)}</td>
//         <td style="text-align:right;">${formatNumber(item.unit_price)}</td>
//         <td style="text-align:right;">${formatNumber(item.footer_discount)}</td>
//         <td style="text-align:right;">${formatNumber(item.total)}</td>
//         <td style="text-align:center;">${item.tax_rate || '0'}</td>
//         <td style="text-align:right;">${formatNumber(item.tax_amount)}</td>
//         <td style="text-align:right;">
//           ${formatNumber((item.total || 0) + (item.tax_amount || 0))}
//         </td>
//       </tr>
//       ${emptyRowsForLastPage}
//     `;
//   }

//   return `
//     <tr class="${isPageEndRow ? 'page-end-row' : ''}">
//       <td>${itemCounter++}</td>
//       <td>${item.item_no || ''}</td>
//       <td>${item.item_name || ''}</td>
//       <td style="text-align:right;">${item.uom_name || ''}</td>
//       <td style="text-align:right;">${formatNumber(item.quantity)}</td>
//       <td style="text-align:right;">${formatNumber(item.unit_price)}</td>
//       <td style="text-align:right;">${formatNumber(item.footer_discount)}</td>
//       <td style="text-align:right;">${formatNumber(item.total)}</td>
//       <td style="text-align:center;">${item.tax_rate || '0'}</td>
//       <td style="text-align:right;">${formatNumber(item.tax_amount)}</td>
//       <td style="text-align:right;">
//         ${formatNumber((item.total || 0) + (item.tax_amount || 0))}
//       </td>
//     </tr>
//   `;
// }).join('');



// const finalTotalRow = `
// <tr class="total-row">
//  <td colspan="3" class="text-center" style="border-top: 1px solid black;text-align:right;">Total</td>
//         <td class="text-center" style="border-top: 1px solid black;"></td>
//         <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.quantity)}</td>
//         <td class="text-center" style="border-top: 1px solid black;"></td>
//         <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.discount)}</td>
//         <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxableValue)}</td>
//         <td class="text-center" style="border-top: 1px solid black; text-align: center;">${avgTax}</td>
//         <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxAmount)}</td>
//         <td class="text-right" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.totalAmount)}</td>
// </tr>
// `;


//   // Generate footer HTML
//   const footerHTML = `
//      <tfoot>
      
         
      
//         <tr>
//           <td colspan="11" style="text-align: right;border-bottom:1px solid transparent;line-height:0px;padding:0; ">&nbsp;</td>
          
//         </tr>
                
            
//       </tfoot>
//       </table>
//       <table class="table inner-table" cellspacing="5px" cellpadding="5px" style="margin-top:-2px;  border-collapse: collapse; ">
     
//       <tr>
//         <td width="64%" colspan="6" class="text-left" style="padding: 2px;vertical-align:top;">
//           <u>Remarks</u>
//           <div style="width: 95%; font-size: 11px; word-break: break-word;padding:5px;">
//             Delivery of all supplier goods will be subjected to quality and quantity acceptance within two days of delivery.
           
//           </div>
//           <div>
//             Accepted: <br>&nbsp;&nbsp;${reportData.vendor?.name || ''} 
//            </div>
//         </td>
//         <td width="36%" colspan="5" class="text-right" style="padding:0px">
//           <table  class="table inner-table" style="border-collapse: collapse;  height:100%;">
//             <tr>
//               <td colspan="3" class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;border-right:1px solid #000;" >Total Amount:</td>
//               <td class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;text-align: right;">${formatNumber(reportData.sub_total)}</td>
//             </tr>
//             <tr> 
//               <td colspan="3" class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;border-right:1px solid #000;" >Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%):</td>
//               <td class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;text-align: right;">${formatNumber(reportData.discount)}</td>
//             </tr>
//             <tr>
//               <td colspan="3" class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;border-right:1px solid #000;" >Gross Amount:</td>
//               <td class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000;text-align: right;">${formatNumber(reportData.gross_amount)}</td>
//             </tr>
//             <tr>
//               <td colspan="3" class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000; border-right:1px solid #000;" >VAT (${avgTax}%)</td>
//               <td class="text-right" style="border-collapse: collapse;border-bottom:1px solid #000; text-align: right;">${formatNumber(reportData.tax)}</td>
//             </tr>
//             <tr>
//               <td colspan="3" class="text-right" style="font-weight:bold;background-color: #f2f2f2;border-collapse: collapse;border-bottom:0px solid #000; border-right:1px solid #000; " >Net Amount ${reportData.currency?.code || ''}:</td>
//               <td class="text-right" style="font-weight:bold;background-color: #f2f2f2;border-collapse: collapse; border-bottom:0px solid #000; text-align: right;">${formatNumber(reportData.total)}</td>
//             </tr>
//           </table>
//         </td>
//       </tr>
//        <tr>
//         <td colspan="11" class="text-right" style="text-align:right;font-size: 10px; padding: 2px;">
//          Total Purchase Amount in OMR  ${reportData.currency?.code || ''} ${(totals.totalAmount)} @ OMR ${reportData.exchange_rate}/${reportData.currency?.code} = OMR ${totals.totalAmount * reportData.exchange_rate}
//         </td>
//       </tr>
//        <tr>
//         <td colspan="11" class="text-left" style="font-size: 10px; padding: 2px;">
//           Amount in words: ${convertNumberToWords(totals.totalAmount)} ( OMR ${totals.totalAmount * reportData.exchange_rate})
//         </td>
//       </tr>
       
//       </table>
     
//         <div colspan="11" class="text-left" style="padding: 2px;">
//           <u>Scope of Works</u>
//           <div style="width: 95%; font-size: 10px; word-break: break-word;">
//             ${reportData.terms_condition || ''}
//           </div>
//         </div>
        
       
//       <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="100%">
//       <tbody>
//       <tr>
      
//       <tr>
//         <td colspan="11" style="border-bottom: 1px solid black;">
//           <table class="table inner-table" width="100%">
//             <tr>
//               <td colspan="2"  style="text-align:center">
//                 <div class="prepared">
//                   <p><b>Prepared By</b></p>
//                   ${reportData.buyer?.signature ? `
//                     <div><img src="data:image/png;base64,${getFilePath(reportData.buyer.signature)}" width="100px" alt="User Sign"></div>
//                   ` : '<div><br><br></div>'}
//                   <p>${reportData.buyer?.name || ''}</p>
//                 </div>
//               </td>
//               <td colspan="2"  style="text-align:center">
//                 <div class="verified">
//                   <p><b>Verified By</b></p>
//                   ${reportData.authorizer?.[0]?.signature ? `
//                     <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[0].signature)}" width="100px" alt="User Sign"></div>
//                   ` : '<div><br><br></div>'}
//                   <p>${reportData.authorizer?.[0]?.authorizer_name || ''}</p>
//                 </div>
//               </td>
//               <td colspan="2"  style="text-align:center">
//                 <div class="approved">
//                   <p><b>Approved By</b></p>
//                   ${reportData.authorizer?.[1]?.signature ? `
//                     <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[1].signature)}" width="100px" alt="User Sign"></div>
//                   ` : '<div><br><br></div>'}
//                   <p>${reportData.authorizer?.[1]?.authorizer_name || ''}</p>
//                 </div>
//               </td>
//               <td colspan="2" style="text-align:center">
//                 <div class="authorized">
//                   <p><b>Authorized By</b></p>
//                   ${reportData.authorizer?.[2]?.signature ? `
//                     <div><img src="data:image/png;base64,${getFilePath(reportData.authorizer[2].signature)}" width="100px" alt="User Sign"></div>
//                   ` : '<div><br><br></div>'}
//                   <p>${reportData.authorizer?.[2]?.authorizer_name || ''}</p>
//                 </div>
//               </td>
//             </tr>
//             </tbody>
//           </table>
//         </td>
//       </tr>
//     </tfoot>
//   `;

//   // Generate report details
//  // Generate report details (NO BORDERS)
// const reportDetails = `
//   <tr>
//     <td class="rd" width="24%">PO No <span style="float:right">:</span></td>
//     <td class="rd" width="25%"><b>${reportData.order_no || ''}</b></td>
//     <td class="rd" width="25%">PO Date <span style="float:right">:</span></td>
//     <td class="rd" width="26%"><b>${formatDate(reportData.order_date)}</b></td>
//   </tr>

//   <tr>
//     <td class="rd">Other Reference <span style="float:right">:</span></td>
//     <td class="rd"><b>${reportData.other_reference || ''}</b></td>
//     <td class="rd">MAZAIAN VATIN <span style="float:right">:</span></td>
//     <td class="rd"><b>${reportData.company?.vat_no || ''}</b></td>
//   </tr>

//   <tr>
//     <td class="rd">Supplier's Ref <span style="float:right">:</span></td>
//     <td class="rd">${reportData.vendor_ref_no || ''}</td>
//     <td class="rd">Payment Terms <span style="float:right">:</span></td>
//     <td class="rd">${reportData.payment_terms?.name || ''}</td>
//   </tr>

//   <tr>
//     <td class="rd">Delivery Location <span style="float:right">:</span></td>
//     <td class="rd">${reportData.destination || ''}</td>
//     <td class="rd">PO Validity <span style="float:right">:</span></td>
//     <td class="rd">${formatDate(reportData.valid_until) || ''}</td>
//   </tr>
// `;


//   // Generate terms and conditions (same as your original)

//   const termsAndConditionsHTML = `
  
//  <div class="terms-container" style="font-weight:normal;">
 
//   <h6 style="text-align: center;">General Purchase Order Terms and Conditions</h6>
 
     
     
     
//      <div class="definition">
//          <p>In the terms and conditions below, Middle East Technical Services LLC shall 
//          be referred to as "METCO", 
//          the company supplying goods and/or services under this purchase order 
//          (the "Purchase Order") shall be referred to as the "Seller" 
//          and the goods and/or services described in and provided pursuant to this purchase order 
//          are referred to as "Goods" or "Services" as the case may be.</p>
//      </div>
     
//      <div class="clause">
//          <h6>1. Acknowledgement and Acceptance</h6>
//          <p>Acceptance of this purchase order by seller constitutes acceptance of all the terms and conditions stated herein. To the extent that any project description documents, attached hereto, if any ("Project Description"), Quotation, Order acceptance, confirmation, invoice or other documents of seller contains conflicting, differing, or additional terms from the terms and condition herein, the terms and conditions herein will control and all such conflicting, differing or additional terms are rejected by METCO, are considered a material alteration hereof, and shall have no effect unless expressly agreed to in writing by METCO. Seller's signed acknowledgement of the purchase order, or Sellers of payment for goods or Performance of Services, or Provisional of any rental services or acceptance of payment of goods or services shall conclusively affirm Seller's agreement to these terms and conditions. If this purchase order is not signed and returned to METCO, either by email or Fax, METCO, at its option, may cancel this Purchase Order at any time.</p>
//      </div>
     
//      <div class="clause">
//          <h6>2. Damage During Delivery</h6>
//          <p>Delivery of Goods under this Purchase Order shall be by METCO stores at Barka or other destination as specified by METCO and the risk of loss or damage shall remain with Seller until actual delivery to METCO. Seller shall be responsible for damage sustained during delivery. Any resulting claims against carriers shall be the responsibility of seller. Replacement of any damaged goods shall be the sole responsibility of seller.</p>
//      </div>
     
//      <div class="clause">
//          <h6>3. Packaging</h6>
//          <p>All packages, cases, crates, etc., are to be marked with seller's name and the applicable METCO purchase order number. A packing list must accompany each shipment of goods. METCO shall not be responsible or liable for any packaging charges, unless otherwise agreed to herein by METCO.</p>
//      </div>
     
//      <div class="clause">
//          <h6>4. Delivery</h6>
//          <p>The Delivery and performance requirements, manner of delivery and specified dates of this purchase order shall be strictly adhered to and shall not be modified without the prior written acceptance of METCO. Time is of the essence. In the event of failure to deliver or perform by the dates specified in this purchase order, METCO reserves the right to cancel such purchase order in total or any unexecuted part of such purchase order. Goods not shipped in time to meet delivery requirements and dates under a purchase order, at METCO's option, shall be delivered at the fastest means available, at the sole expense of seller. Wherever demanded, the supplier shall provide the production and supply schedule and progress reports at the specified intervals. The Delivery terms mentioned in this order is as per INCOTERMS 2010 or latest revision thereof.</p>
//      </div>
     
    
     
//      <div class="clause">
//          <h6>5. Hire of Plant & Equipment</h6>
//          <p>Hire of plant / or equipment is limited to the period mentioned in this purchase order. Any extension of hire shall be made only based on written order from METCO, without which no claims shall be entertained for the period exceeding the original hiring period. Adequate and proper maintenance and valid insurance for manpower/equipment shall by the hirer at their cost and efforts. Any maintenance and repair services for hired plant / equipment, if required during period of hire shall be done by seller at seller's cost and in time to prevent downtime without affecting the project works. No charges will be paid during Hire of plant / or equipment breakdown or idling time unless approved by METCO in writing.</p>
//      </div>
     
//      <div class="clause">
//          <h6>6. Delay in Supply</h6>
//          <p>In the event of failure by seller to deliver any goods or perform any services contained in this purchase order, other than as a result of acts of God, force majeure, civil commotions, fire, war, perils of the sea, or METCO's written request, METCO shall have the rights to cancel all or any remaining part of this purchase order, without payment of compensation, and obtain delivery or performance from other sources. Any or All increased costs and expenses thereby incurred by METCO in obtaining such delivery or performance shall be setoff against any moneys due or to become due to seller or shall be recoverable as damages hereunder. Penalty shall be applicable for this order towards delay in delivery of materials/services at the rate of half percent per week or thereof delays occurred, subject to a maximum of ten percent of the total order value. Accordingly, the penalty shall be adjusted in the amounts due to the seller.</p>
//      </div>
     
//      <div class="clause">
//          <h6>7. Changes</h6>
//          <p>Except as otherwise provided herein, this purchase order may not be amended, modified, supplemented, cancelled or discharged, except in writing signed METCO and seller. Except as modified herein, any modification of any project description shall be at seller's sole cost and expense, unless seller notifies METCO of such modification and METCO approves such modification in writing.</p>
//      </div>
     
//      <div class="clause">
//          <h6>8. Indemnity</h6>
//          <p>Sellers shall protect, indemnify and hold harmless METCO, its successors, assigns, affiliates, employees, agents, customers, and users of its products and services (collectively, the "Affiliates"), of and from any claim, loss, damage ( whether of personal injury, property damage, or direct or consequential damage or economic loss), deficiency, action, demand, judgement, cost or expense ( including, without limitation, reasonable attorney's fee) arising out of or resulting from the Goods sold or Services rendered hereunder, or from any act or omission of seller, its agent, employees or subcontractors, or which otherwise arises as a result of.</p>
         
//          <div class="sub-clause">
//              <p>(i) Seller's performance of its obligations hereunder.</p>
//              <p>(ii) Any violation or infringement by goods or Services provided hereunder of any patent, copyright, trademark, and trade secret, or any other contractual right, proprietary right or intellectual property right, of any third party (collectively, any "Claims").</p>
//          </div>
         
//          <p>If any Claim should be asserted or action commenced against METCO for which METCO is entitled to indemnification hereunder, Seller (a) Shall, upon METCO's demand, promptly undertake the METCO's sole discretion, may elect to defend any claim on its own behalf. In either case, Seller will, upon demand, pay all reasonable attorney's fees and others cost or expenses incurred by METCO in connection with such defense, any judgement or award resulting from any such claim or action and any settlement paid by METCO with seller's consent, which shall not be withheld unreasonably. This indemnification shall survive delivery of the Goods to or performance of the services for METCO, as the case may be, and any subsequent sale or other transfer of the goods or services to a third party. METCO's remedies hereunder are cumulative and in addition to those provided by law or any other contract.</p>
//      </div>
     
   
     
//      <div class="clause">
//          <h6>9. Quality Requirements for Goods</h6>
//          <p>Seller shall provide and maintain an inspection system, including tests and test reports, acceptable to METCO in its reasonable discretion covering the inspection of Goods provided under this purchase order, and seller shall tender to METCO for acceptance only such goods that have been inspected in accordance with such inspection system and that been determined by seller to conform to the Purchase order requirements. However, all goods provided under this purchase order are subject to final inspection and acceptance within a reasonable time after actual delivery and METCO shall have the right to reject any defective or non-conforming Goods despite of any prior inspection by seller. Payment for any goods shall not be deemed an acceptance thereof.</p>
//      </div>
      
//      <div class="clause">
//          <h6>10. Quality Requirements for Services</h6>
//          <p>Seller shall provide and maintain a system of inspection and oversight acceptable to METCO in its reasonable discretion to ensure all Services provided under this Purchase order will be diligently performed in accordance with the Project Description, if applicable, and the applicable industry practices and standards of diligence, care and skill currently recognized in seller's industry. The adequacy of the performance of the services provided under this purchase order are subject to final inspection within a reasonable time after actual performance and METCO shall have the right to terminate any purchase order that fails to meet the oversight requirements and minimum quality standards provided in this paragraph 10.</p>
         
//          <div class="sub-clause">
//              <p>(i) Seller shall provide for the material inspection test certificates or/and Factory test certificates or/and Third-party certificates or/and Mill test Certificates as required or/and as applicable mentioning the relevant standard codes involved for materials and testing and the compliance to the relevant standards. The certificate should consist of the material traceability, sampling method also.</p>
            
//              <p>(ii) METCO shall have a right to inspect the inventories of the materials/services at various stage if production and witness tests directly or through anybody appointed by METCO. If required, the seller should submit a quality assurance plan.</p>
//          </div>
//      </div>
     
//      <div class="clause">
//          <h6>11. Return of Defective Goods</h6>
//          <p>All Good supplied under this purchase order that do not meet with the approval of METCO, that are shipped contrary to Purchase order instructions, or that are in excess of the quality or quantities ordered under this purchase order, will be returned to seller or held pending a mutual agreement between METCO and seller regarding their disposition, subject to seller's risk of loss and sole expense.</p>
//      </div>
     
//      <div class="clause">
//          <h6>12. Acknowledgement of Receipt of Goods</h6>
//          <p>Copy of delivery notes duly signed by our representative giving designation and project name shall be taken at the time of delivery of materials without fails. Purchase order copy must accompany seller delivery notes. Acknowledgement for the receipt of materials will be given by METCO's storekeeper / personal while receiving the goods. However, this does not absolve the supplier from their responsibilities in making food of any defects / shortages at supplier's risk and cost, which were found so during internal qc inspection procedure in quality and quantity of materials supplied.</p>
//      </div>
     
//      <div class="clause">
//          <h6>13. Invoice for Goods and Services</h6>
//          <p>Unless otherwise indicated in this purchase order, METCO shall render payment as per the mentioned from the date of delivery and acceptance of goods or provision of services, or from the date of a conforming invoice, whichever is later. All invoices for payment shall include the purchase order number and summary of total purchase order value, total value of goods provided, or services performed to date of invoice, total value of invoicing to date and value of the current invoice. Invoices for payment not including such information may be returned to seller without payment.</p>
//      </div>
     
    
     
//      <div class="clause">
//          <h6>14. Compliance with Laws</h6>
//          <p>Seller agrees to comply the laws, rules, and regulations, including and any amendments thereto existing from time to time in suitmate of Oman. Seller shall, in accordance with paragraph 8, indemnify and hold METCO harmless against any liability arising out of or resulting from seller's failure to so comply. Upon request, seller shall supply METCO with copies of compliance reports and any other information necessary to demonstrate compliance with this paragraph 14.</p>
//      </div>
     
//      <div class="clause">
//          <h6>15. Warranty</h6>
//          <p>Seller warrants it is a merchant as defined in the uniform commercial code. Seller warrants that all goods delivered hereunder, if any, will:</p>
//          <div class="sub-clause">
//              <p>(i) be merchantable</p>
//              <p>(ii) be free from defects of design, material, or workmanship</p>
//              <p>(iii) conform strictly to the specifications, descriptions, drawings, or sample specified or furnished to METCO</p>
//              <p>(iv) be free from security interests, liens, or encumbrances</p>
//              <p>(v) be fit and safe for their intended purpose</p>
//              <p>(vi) be safe and appropriate for the purpose for which such goods or services are normally used</p>
//          </div>
//          <p>Seller warrants that all services rendered hereunder, if any, will be performed in a professional and workmanlike manner in accordance with the applicable professional industry standards of diligence, care and skills currently recognized in seller's industry. The warranties contained herein shall begin at the time of performance, receipt at the time of performance, receipt at the delivery location or installation, if applicable, whichever is later, unless a later time is specified in the manufacturer policy stated in the project description. Such warranties shall survive for greater of (a) one year (b) the standard warranty term provided by seller to its customer, or (c) as provided under applicable law. Notwithstanding anything to the contrary contained herein, the foregoing shall not limit any additional warranty or warranty period otherwise agreed to by the parties in writing. The warranties contained herein shall survive any inspection, delivery, performance, acceptance, or payment by METCO of the goods or services. METCO may, at its option return for credit or require prompt replacement or correction of any of the goods or services which do not conform to the foregoing warranties at seller's expenses. In the event that seller fails to make such replacement or correction, METCO shall have the right to obtain such replacement or correction from other sources. Any and all increased costs and expenses thereby incurred by METCO in obtaining replacement or correction shall be set off against any moneys due or become due to seller or shall be recoverable as damaged hereunder. Corrected or replaced goods or services shall be subject to the terms and conditions of this purchase order in the same manner and to the same extent as goods or services originally delivered hereunder. If part of the goods to be delivered or Services to be performed hereunder defective or nonconforming. METCO may cancel any unshipped portion of the goods or cancel any unperformed services, as the case may be, covered by the Purchase order. The rights of METCO provided in this Paragraph 15 shall be in addition to any other rights provided by law, this purchase order, or any other contract.</p>
//      </div>
       
//      <div class="clause">
//          <h6>16. Test, Guarantee Certificate, Manual</h6>
//          <p>The seller shall submit all test, calibration, warranty and guarantee certificates, installation and maintenance manuals and all other documents as applicable for the products and services while delivering the materials or handling over the works at our stores / site or while certification of invoices for services. Submission of such documents is an integral part of supply or performance of services without which the payment will be held till compliance to the submission of such documents.</p>
//      </div>
     
//      <div class="clause">
//          <h6>17. Assignment</h6>
//          <p>Seller shall not delegate any duties, nor assign any rights or claims under this purchase order or for the breech hereof, without the prior written consent of METCO. Any such attempted delegation or assignment shall be void. Any change of control of seller shall be deemed an assignment hereunder.</p>
//      </div>
     
    
     
//      <div class="clause">
//          <h6>18. Termination</h6>
//          <p>This purchase order, or portion hereof, may be terminated by METCO at any time with or without cause. As used hereof, the term "cause" shall include, but not be limited to (a) a breech by seller of any of the terms hereof, including any warranty made in connection with the purchase ordered hereunder or (b) any allegation that any of the goods or services furnished hereunder infringes any patent, trademark, copyright, or other proprietary right of any third party, or violates any statute, ordinance or administrative order, rules or regulations.</p>
//      </div>
     
//      <div class="clause">
//          <h6>19. Taxes</h6>
//          <p>Seller is responsible for payment to the proper taxing authority of all sales, use and similar taxes, if any. The seller shall mention the portion of taxes separately in the invoice.</p>
//      </div>
       
//      <div class="clause">
//          <h6>20. Confidentiality</h6>
//          <p>Seller will neither use any confidential information (as defined below) for any purpose other than in performing its duties hereunder nor disclose the existence of this purchase order or any information contained herein without the express written the consent of METCO. "Confidential Information" includes, but not limited to, all designs, articles, and other proprietary information developed by METCO, supplied to METCO, or made accordingly to METCO's direction.</p>
//      </div>
     
//      <div class="clause">
//          <h6>21. Limitation of Liability</h6>
//          <p>To the extent permitted by law, in no event will METCO (including any subsidiaries of METCO or other related entities) be liable for any lost revenues, lost profits, incidental, indirect, consequential, special, or punitive damages relating to this purchase order.</p>
//      </div>
     
//      <div class="clause">
//          <h6>22. Insurance</h6>
//          <p>Seller shall maintain in effect, at its expense, insurance of such types and in such amounts as is commercially reasonable in connection with the conduct of its business, including, without limitation, Insurance coverage for its liability and indemnity obligations hereunder.</p>
//      </div>
     
//      <div class="clause">
//          <h6>23. Independent Status</h6>
//          <p>Seller acknowledges that is an independent business acting as in independent contractor. Though Seller may perform services, no agent, representative or employee of seller shall be or be considered an agent or employee of METCO.</p>
//      </div>
     
//      <div class="clause">
//          <h6>24. Bankruptcy</h6>
//          <p>In the event of any proceedings, voluntary or involuntary, in bankruptcy by or against seller, the inability of seller to meet its dept as they become due, or in the event of the appointment, with or without seller's consent, of an assignee for the benefit of creditor or of a receiver, then METCO shall be entitled, as its sole option, to cancel any unfilled part of this purchase order without any liability whatsoever.</p>
//      </div>
     
   
     
//      <div class="clause">
//          <h6>25. Nonwaiver</h6>
//          <p>METCO's failure to enforce any provisions of this purchase order or rights hereunder shall not operate as a waiver of such provisions or rights and the same shall remain in full force and effects for the duration of this purchase order.</p>
//      </div>
     
//      <div class="clause">
//          <h6>26. Setoff and Counterclaims</h6>
//          <p>All claims for moneys due to become due from METCO shall be subject to deduction by METCO for any setoff or counterclaims arising out of this or any other of METCO's purchase from seller.</p>
//      </div>
     
//      <div class="clause">
//          <h6>27. Severability</h6>
//          <p>If any provision of this purchase order shall under any circumstance be deemed invalid or inoperative, this purchase order shall be construed with the invalid or inoperative provision deleted, and the rights and obligations of the parties shall be construed and enforced accordingly.</p>
//      </div>
     
//      <div class="clause">
//          <h6>28. Governing law</h6>
//          <p>This purchase order and the acceptance of it shall be a contract made in sultanate of Oman and governed by the law thereof, without giving effect to conflicts of law principles, and the United Nations convention on contracts for the international sale of goods shall not apply to such contract.</p>
//      </div>
     
//      <div class="clause">
//          <h6>29. Cancellation Clause for Purchase Order</h6>
//          <ol>
//              <li>Cancellation for Convenience: The Buyer reserves the right to cancel this Purchase Order at any time, without cause, by providing written notice to the Supplier. Upon such cancellation, the Supplier shall cease all work related to this Purchase Order and shall deliver any goods or services completed prior to the cancellation date.</li>
//              <li>Failure to Meet Delivery Schedule: The Purchase Order may be canceled if the Supplier fails to meet the agreed delivery schedule or does not deliver goods or services by the specified deadlines, unless the delay is caused by circumstances beyond the Supplier's control, which must be communicated in writing to the Buyer.</li>
//              <li>Non-Compliance with Quality Standards: If the Supplier fails to meet the agreed-upon quality standards or specifications for the goods/services provided, the Buyer reserves the right to cancel the Purchase Order immediately. Any goods that do not meet the required standards must be replaced at no additional cost.</li>
//              <li>Financial Instability: In the event of the Supplier's insolvency, bankruptcy, or other financial issues that affect their ability to fulfill the terms of this Purchase Order, the Buyer may cancel the order without penalty.</li>
//              <li>Failure to Provide Documentation: The Buyer may cancel this Purchase Order if the Supplier fails to provide necessary documentation (e.g., certificates of compliance, licenses, or regulatory approvals) as required by law or the Purchase Order itself.</li>
//              <li>Breach of Terms and Conditions: Any breach of the terms and conditions of this Purchase Order by the Supplier, including but not limited to misrepresentation, non-performance, or violation of applicable laws, will provide grounds for immediate cancellation.</li>
//              <li>Force Majeure Events: If an event of force majeure (such as natural disasters, war, or other unforeseeable events) prevents the Supplier from fulfilling the Purchase Order, the Buyer may cancel the order without penalty after assessing the situation.</li>
//              <li>Change in Business Needs: The Buyer may cancel the Purchase Order at any time due to changes in its internal business needs, budget, or priorities. In such cases, the Supplier will be compensated for any work already performed or goods delivered up to the cancellation date.</li>
//              <li>Supplier's Failure to Maintain Insurance: If the Supplier fails to maintain the necessary insurance coverages as outlined in the Purchase Order, the Buyer reserves the right to cancel the order immediately, without incurring any further liability.</li>
//              <li>Non-Delivery or Incomplete Delivery: If the Supplier does not deliver all or part of the ordered goods or services, the Buyer may cancel the Purchase Order. The Buyer will not be liable for any costs associated with the undelivered portion of the order.</li>
//              <li>Cancellation of Main Contract with Client: In the event that the Buyer's main contract with its client is canceled or the work is halted due to any unforeseen circumstances or inconvenience, the Buyer reserves the right to cancel this Purchase Order, in whole or in part, without penalty. Any costs incurred up to the date of cancellation will be evaluated for reimbursement to the Supplier.</li>
//          </ol>
//      </div>
     
     
//  </div>
// `;

//   // Main CSS
//   const mainCSS = `
     
//   `;

//   // Generate the full HTML document
//   return `
//     <!DOCTYPE html>
//     <html>
//       <head>
//        <style>
//    .items-table tbody td {
//     border-top: none !important;
//     border-bottom: none !important;
//     border-left: 1px solid #000 !important;
//     border-right: 1px solid #000 !important;
//   }

//   /* Header → full border */
//   .items-table thead th {
//     border: 1px solid #000 !important;
//   }

//   /* Total row → top border + verticals */
//   .items-table tfoot td,
//   .items-table .total-row td {
//     border-top: 1px solid #000 !important;
//     border-left: 1px solid #000 !important;
//     border-right: 1px solid #000 !important;
//     border-bottom: none !important;
//   }


// /* Remove ALL borders from report details area */
// .items-table .report-details-table,
// .items-table .report-details-table tr,
// .items-table .report-details-table td,
// .items-table td .rd {
//   border: none !important;
// }

// /* Prevent inherited vertical grid lines */
// .items-table td .report-details-table td {
//   border-left: none !important;
//   border-right: none !important;
// }
// .page-end-border td {
//   border-left: 1px solid #000;
//   border-right: 1px solid #000;
//   border-bottom: 1px solid #000;
//   padding: 0;
//   height: 1px;
// }
// .items-table tbody tr.page-end-row td {
//   border-bottom: 1px solid #000 !important;
// }

// </style>

//       </head>
  
// <body>
//   <div class="tables-container">
//     <div class="table-section">

//       <table class="table table-outer-border items-table"
//              cellspacing="5px"
//              cellpadding="5px"
//              style="width:100%; border-collapse:collapse;">

//         <!-- ================= HEADER (REPEATS) ================= -->
//         <thead>

//           <!-- TITLE -->
//           <tr>
//             <div style="text-align:center; font-size: 17px;"><b>PURCHASE ORDER</b></div>
//           </tr>

//           <!-- SUPPLIER + ORDER DETAILS -->
//            <tr>
//                   <td colspan="5" style="vertical-align:top;padding:8px 0px 0px 8px;" width="40%">
//                     <b><u>Supplier Details</u></b>
//                     <p><b>Supplier Code: ${reportData.vendor?.code || ''}</b><br>
//                     <p><b>${reportData.vendor?.name || ''}</b><br>
//                       ${reportData.vendor?.billing_address || ''}
//                     </p>
//                     <p>
//                       <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}&nbsp;&nbsp;
//                       <b>CRNO:</b> ${reportData.vendor?.cr_no || ''}<br>
//                       <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}&nbsp;&nbsp;
//                       <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
//                       Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}
//                     </p>
//                   </td>
//   <td colspan="7"
//     style="vertical-align:top;padding:0;"
//     width="60%">
//   <table class="report-details-table"
//          style="width:100%; border-collapse:collapse;">
//     ${reportDetails}
//   </table>
// </td>


//                 </tr>
//                 <tr>
//                   <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
//                       Project Code/Name &nbsp; : &nbsp;  ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}
//                   </td>
//                 </tr>
//           <!-- ITEM COLUMN HEADERS -->
//           <tr>
//             <th style="text-align:center;">Sl.<br>No</th>
//             <th style="text-align:center;">Item Code</th>
//             <th style="text-align:center;">Description</th>
//             <th style="text-align:center;">UOM</th>
//             <th style="text-align:center;">Qty</th>
//             <th style="text-align:center;">Rate<br>(${reportData.currency?.code || ''})</th>
//             <th style="text-align:center;">Dis<br>count</th>
//             <th style="text-align:center;">Gross<br>Amount</th>
//             <th style="text-align:center;">VAT<br>%</th>
//             <th style="text-align:center;">VAT<br>Amount</th>
//             <th style="text-align:center;">Total<br>Amount</th>
//           </tr>

//         </thead>

//         <!-- ================= BODY ================= -->
//         <tbody>
//           ${itemsHTML}
//           ${finalTotalRow}
//         </tbody>

//         <!-- ================= FOOTER (BOTTOM OF PAGE) ================= -->
//         <tfoot>
//           ${footerHTML}
//         </tfoot>

//       </table>

//     </div>
//   </div>
// </body>

//     </html>
//   `;
// };

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};



async function generatePurchaseEnquiryPDF(req, res) {

  const document_id = req.body.document_id;
  const purchaseEnquiry = await PurchaseEnquiry.getById(document_id, req);

  if (purchaseEnquiry) {
    const buyer = await Employee.getById(purchaseEnquiry.sales_emp_id, req);
    purchaseEnquiry.buyer = buyer;
    const owner = await Employee.getById(purchaseEnquiry.owner_id, req);
    purchaseEnquiry.owner = owner;
    const bp_project = await BpProject.getById(purchaseEnquiry.bp_project_id, req);
    purchaseEnquiry.bp_project = bp_project;

    const items = await PurchaseEnquiryItems.getByParentId(document_id, req);
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const itemDetails = await Items.getById(element.item_id, req);
      element.item_name = itemDetails?.name;
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
    }
    purchaseEnquiry.items = items;

    const branch_details = await Branch.getById(purchaseEnquiry.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseEnquiry.company = company_details;
  }

  const reportData = purchaseEnquiry;

  if (reportData.location_id) {
    const location = await Location.getById(reportData.location_id, req);
    reportData.location = location;
  }

  if (reportData.prefered_by) {
    const prefered_by = await User.getById(reportData.prefered_by, req);
    const prefered_by_fullname = await Employee.getById(prefered_by.emp_id, req)
    reportData.prefered_by = {
      name: `${prefered_by_fullname.first_name} ${prefered_by_fullname.last_name}`
    };
  }

  const company = purchaseEnquiry?.company;
  const headerImageUrl =  company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;
  console.log("headerImageUrl:", headerImageUrl);

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  try {

    const totalQty = reportData.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    // Generate all rows without height calculations
    const itemsHTML = reportData.items.map((item, index) => {
      const isLastItem = index === reportData.items.length - 1;
      const borderStyle = isLastItem ? "1px solid black" : "1px solid transparent";

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${index + 1}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_no || ''}</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
          </td>
           <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">
              ${''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">
              ${''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">
              ${''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">
              ${''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">
              ${''}
            </td>
          </tr>
      `;
    }).join('');

    let footerHTML = `
      <tr>
                  <td colspan="4" style="text-align: right;border-top:1px solid black; ">Total:</td>
                  <td style="text-align: right;border-top:1px solid black;">${totalQty.toFixed(3)}</td>
                  <td colspan="3" style="border-top:1px solid black;"></td>
                </tr>
              <tfoot>
                <tr>
                  <td colspan="11" style="text-align: right;border-bottom:1px solid transparent;line-height:0px;padding:0; ">&nbsp;</td>
                  
                </tr>
                
              </tfoot>
             </table>
              <table class="table inner-table" style="width: 100%;  margin-top:-2px; border-collapse: collapse;border: 0px solid rgb(255, 255, 255);">
  
 <tr>
<td width="64%" colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
  <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;border: 0px solid rgb(255, 255, 255);">
    <tr>
      <td style=" padding: 4px; height: 50%; vertical-align: top;">
        <div><span style="font-weight: bold;">Comments:</span> ${reportData.narration || ''}</div>
      </td>
    </tr>
    <tr>
      <td style="padding: 4px; display: flex; vertical-align: top;">
        <div><span style="font-weight: bold;">Delivery Terms:</span> ${reportData.delivery_period || ''}</div>
      </td>
    </tr>
     <tr>
      <td style="padding: 4px;display: flex;  vertical-align: top;">
        <div><span style="font-weight: bold;">Payment Terms:</span> ${reportData.payment_terms || ''}</div>
      </td>
    </tr>
  </table>
</td>
  <td  width="36%"  colspan="4" class="text-left" style="border-top: 1px solid black !important; padding: 4px 0;">
    <div style="display: flex; flex-direction: column;  ">
      <div style="display: flex; border-bottom: 1px solid rgb(1, 1, 1); padding: 4px;">
        <div style="flex: 1;"><b>Total Amount:</b></div>
        <div style="text-align: right;">${''}</div>
      </div>
      <div style="display: flex; border-bottom: 1px solid rgb(0, 0, 0); padding: 4px;">
        <div style="flex: 1;"><b>Discount:</b></div>
        <div style="text-align: right;">${''}</div>
      </div>
      <div style="display: flex; border-bottom: 1px solid rgb(0, 0, 0); padding: 4px;">
        <div style="flex: 1;"><b>Gross Amount:</b></div>
        <div style="text-align: right;">${''}</div>
      </div>
      <div style="display: flex; border-bottom: 1px solid rgb(0, 0, 0); padding: 4px;">
        <div style="flex: 1;"><b>VAT:</b></div>
        <div style="text-align: right;">${''}</div>
      </div>
      <div style="display: flex; padding: 4px;">
        <div style="flex: 1;"><b>NET Amount:</b></div> 
        <div style="text-align: right;">${''}</div>
      </div>
    </div>
  </td>
</tr>
  
    
        `;


    const sectionsHTML = `
        <div class="tables-container">
          <div class="table-section">
            <div style="text-align:center; font-size: 17px;margin-bottom:10px"><b>PURCHASE ENQUIRY</b></div>
           
               
                    <table class="table table-outer-border" cellspacing="5px" cellpadding="5px"  style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="width: 25%; border: none;">Enquiry No</td>
                        <td style="width: 25%; border: none;">: <b>${reportData.enquiry_no || ''}</b></td>
                        <td style="width: 25%; border: none;">Enquiry Date</td>
                        <td style="width: 25%; border: none;">: <b>${formatDate(reportData.enquiry_date)}</b></td>
                      </tr>
                      <tr>
                        <td style="border: none;">MRS Ref</td>
                        <td style="border: none;">: <b>${reportData.mrs_no || ''}</b></td>
                        <td style="border: none;">MRS Date</td>
                        <td style="border: none;">: <b>${formatDate(reportData.mrs_date)}</b></td>
                      </tr>
                     
                      <tr>
                        <td style="border: none;">Delivery Location</td>
                        <td style="border: none;">: ${reportData.location?.name || reportData.destination || ''}</td>
                        <td style="border: none;">Project Location</td>
                        <td style="border: none;">: ${reportData.location?.name || ''}</td>
                      </tr>

                      <tr>
        <td style="border: none;">Project Code/Name</td>
        <td style="border: none;" colspan="3">: ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}</td>
      </tr>
                    </table>
                  
                 <table class="table table-outer-border" cellspacing="0" cellpadding="5"
              style=" margin-top:-1px; border-collapse: collapse; width: 100%; table-layout: fixed;">
              <colgroup>
                <col style="width: 5%">    <!-- Sl.No -->
                <col style="width: 12%">   <!-- Item Code -->
                <col style="width: 25%">   <!-- Description -->
                <col style="width: 6%">    <!-- UOM -->
                <col style="width: 6%">    <!-- Qty -->
                <col style="width: 8%">    <!-- Rate -->
                <col style="width: 8%">    <!-- Discount -->
                <col style="width: 10%">   <!-- Gross Amt -->
                <col style="width: 6%">    <!-- VAT % -->
                <col style="width: 10%">   <!-- VAT Amt -->
                <col style="width: 10%">   <!-- Total Amt -->
              </colgroup>
             <thead>
                <tr>
                  <th style="text-align:center;border:1px solid #000!important;">Sl. No</th>
                  <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
                  <th style="text-align:center;border:1px solid #000!important;">Description</th>
                  <th style="text-align:center;border:1px solid #000!important;">UOM</th>
                  <th style="text-align:center;border:1px solid #000!important;">Qty</th>
                  <th style="text-align:center;border:1px solid #000!important;">Unit Price</th>
                  <th style="text-align:center;border:1px solid #000!important;">Dis<br>count</th>
                  <th style="text-align:center;border:1px solid #000!important;">Gross Amt</th>
                  <th style="text-align:center;border:1px solid #000!important;">VAT %</th>
                  <th style="text-align:center;border:1px solid #000!important;">VAT Amt</th>
                  <th style="text-align:center;border:1px solid #000!important;">Total Amt</th>
                </tr>
                </thead>
                 <tbody>
                ${itemsHTML}
                
              </tbody>
              ${footerHTML}
            </table>
            <table class="table inner-table" style="width: 100%; margin-top:-1px; border-collapse: collapse;">
             <tr>
      <td colspan="7" class="text-left" style=" padding: 4px;">
        <div style="font-weight: bold;">Supplier Details:</div>
        <div style="min-height: 80px; border: none; padding: 4px; margin-top: 2px;">${''}</div>
      </td>
       <td colspan="4" style="padding: 10px 0; ">
              <div style="width: 100%; white-space: nowrap; text-align: center; margin-left:10px;">
                <!-- Prepared By -->
                <div style="display: inline-block; width: 49%; text-align: left;">
                  <div style="font-weight: bold;">Prepared By</div>
                  <div style="margin: 20px 0; ">${reportData.prefered_by?.name || ''}</div>
                </div>
              </div>
            </td>
    </tr>
     </table>
          </div>
          
        </div>
      `;


    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

    // Send PDF as response (Express.js example)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'download; filename=sales_invoice.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); return;

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}


async function generatePDF(htmlContent, headerImage, footerImage) {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', // Your Chrome path
    headless: true
  });

    //  const browser = await puppeteer.launch({
    //   headless: 'new', 
    //   args: ['--no-sandbox', '--disable-setuid-sandbox']
    // });
  const page = await browser.newPage();
  await page.setRequestInterception(true);

  const html = `<!DOCTYPE html>
    <html>
      <head>
        <style>
         @page {
      size: A4;
    
    }
       body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11px;
              margin: 0;
              padding: 0;
          }
          .content {
             
          }
          
          .header, .footer {
              width: 100%;
              text-align: center;
          }
          .header img, .footer img {
              width: 100%;
              height: auto;
          }
              .invoice-container {
  font-family: Arial, sans-serif, Helvetica, Calibri;
  font-size: 11px;
 
  margin: 0 auto;
  //border: 1px solid #000;
  
}

.header {
   text-align: center;
  margin-bottom: 5px;
  border: 1px solid red;
}
.header img {
  width: 100%;
  
}
.header-image{
  height:120px;
}
.text-left {
  text-align: left;
}

.text-right {
  text-align: right;
}

.text-center {
  text-align: center;
}

.company-info {
  width: 50%;
}

.doc-info {
  width: 50%;
  text-align: right;
}

.contact-info {
  border-bottom: 1px solid #000;
  padding-bottom: 10px;
  margin-bottom: 10px;
}
/* Base Table Styles */
/* Ensure table does not exceed the width */
table {
  width: 100%;
  border-collapse: collapse;
 
}

/* Set explicit column widths */




/* General .table Styles */
.table, .item-table {
  width: 100%;
  border-collapse: collapse;
  _margin-bottom: 10px;
}

.table .inner-table td, .table .inner-table th{
  border: none;
}

/* Borders and Cell Padding */
.table td, 
.table th, 
.item-table td, 
.item-table th {
  padding: 5px;
  text-align: left;
  border: 1px solid #000;
}

/* Specific Styles for .table */
.table th {
  background-color: #f2f2f2;
  border: 1px solid #000!important;
}

.table-bottom-highlight th,
.table-bottom-highlight td {
  border-bottom: 2px solid rgb(146, 200, 240);
}

/* Specific Styles for .item-table */
.item-table tbody td {
  border-left: 1px solid #000; /* Left border */
  border-right: 1px solid #000; /* Right border */
}

/* Ensure the last row has a bottom border */
.item-table tbody tr:last-child td {
  border-bottom: 1px solid #000;
}

/* Footer Styling */
.table tfoot td {
  font-weight: bold;
}
.table-outer-border {
  border: 1px solid #000;
}

table td p{
  padding:0px!important;
 margin:0px;
}

.footer-info {
  border-bottom: 1px solid #000;
  padding-bottom: 10px;
  margin-bottom: 10px;
}

.signature {
  display: flex;
  justify-content: space-between;
  margin-top: 20px;
}

.signature p {
  margin: 0;
}

.sign-area {
  width: 100%;
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
}
  .item-name {
 width:200px; 
 max-width:200px;
 white-space: pre-wrap;
 word-wrap:break-word;
} 
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    .table, .item-table {
      width: 100%;
      border-collapse: collapse;
    }
    .table td, .table th, .item-table td, .item-table th {
      padding: 4px;
      border: 1px solid #000;
    }
    .table th {
      background-color: #f2f2f2;
    }
    .table-outer-border {
      border: 1px solid #000;
    }
    .tables-container {
      width: 95%;
      margin: 0 auto;
      padding: 10px 0;
    }
      .page-break {
          page-break-before: always;
          padding:30px;
          
          border:0px solid red;
        }
    .terms-container {
        font-family: Helvetica, Calibri, Arial, sans-serif;
      font-size: 8px;
      line-height: 1.5;
      
    }
    .terms-container h5 {
      font-size: 11px;
      text-align: center;
      margin-bottom: 15px;
    }
    .terms-container h6 {
      font-size: 7.5px;
      margin: 12px 0 8px;
    }
    .terms-container p, .terms-container li {
      font-size: 8px;
      margin-bottom: 8px;
      text-align: justify;
    }
    .no-border {
            border: 1px solid red !important;
          }

       @media print {
              .page-break {
                page-break-after: always;
                break-after: page;
              }
              table { page-break-inside: auto }
              tr { page-break-inside: avoid }
              thead { display: table-header-group }
              tfoot { display: table-footer-group }
            }

             tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        
        
        thead {
          display: table-header-group;
        }
        
        tfoot {
          display: table-footer-group;
        }
        </style>
      </head>
      <body style='border:0px solid red;'>
        
        <!-- Main Content -->
        <div class="content">
          ${htmlContent}
        </div>

        
      </body>
    </html>
  `;
  // Set HTML content
  await page.setContent(html, {
    waitUntil: 'networkidle0',
  });
  await page.addStyleTag({
    content: `
    @media print {
      .page-break { page-break-after: always; }
      .page-break-total { border-top: 1px solid black !important; }
    }
  `
  });

  // Generate PDF with proper page breaks
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '30mm',
      right: '10mm',
      bottom: '20mm',
      left: '10mm',
    },
    displayHeaderFooter: true,
    headerTemplate: `<div style="text-align: center; margin:0 auto;">
           <img src="data:image/png;base64,${headerImage}" style="margin-top:-5px;width: 100%; height: 80px;" />
        </div>`,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;width:90%;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
          <img src="data:image/png;base64,${footerImage}" style="margin-bottom:-20px;width: 100%; height: auto;" />
        </div>`,

  });

  await browser.close();
  return pdfBuffer;
}



async function generatePOPdfFiles(req, res) {
  console.log('Received request body:', req.body);

  try {
    const   poIds  = req.body.ids;
    
    if (!poIds || !Array.isArray(poIds) || poIds.length === 0) {
      return res.status(400).json({ error: 'No purchase order IDs provided' });
    }

    // Create temp directory
    const tempDir = path.join(__dirname, 'temp_pdf_files');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const pdfFiles = [];
    const failedPOs = [];

    // Process each PO
    for (const poId of poIds) {
      try {
        const pdfBuffer = await generateSinglePurchaseOrderPDF(poId, req);
        const fileName = `purchase_order_${poId}.pdf`;
        const filePath = path.join(tempDir, fileName);
        
        fs.writeFileSync(filePath, pdfBuffer);
        pdfFiles.push({ path: filePath, name: fileName });
      } catch (error) {
        console.error(`Error generating PDF for PO ${poId}:`, error.message);
        failedPOs.push({ poId, error: error.message });
      }
    }

    if (pdfFiles.length === 0) {
      return res.status(500).json({ 
        error: 'Failed to generate any PDF files',
        failedPOs 
      });
    }

    // Create zip file
    const zipFileName = `purchase_orders_${Date.now()}.zip`;
    const zipFilePath = path.join(tempDir, zipFileName);
    
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFilePath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        console.log(`Zip file created (${archive.pointer()} total bytes)`);
        
        // Set proper headers
        res.set({
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${zipFileName}"`,
          'Content-Length': archive.pointer()
        });

        // Stream the file
        const readStream = fs.createReadStream(zipFilePath);
        readStream.pipe(res);
        
        readStream.on('end', () => {
          // Cleanup
          pdfFiles.forEach(file => fs.unlinkSync(file.path));
          fs.unlinkSync(zipFilePath);
          resolve();
        });
      });

      archive.on('error', (err) => reject(err));
      archive.pipe(output);
      
      // Add files to archive
      pdfFiles.forEach(file => {
        archive.file(file.path, { name: file.name });
      });

      archive.finalize();
    });

  } catch (error) {
    console.error('Error in generatePOPdfFiles:', error);
    res.status(500).json({ 
      error: 'Failed to generate PDF files',
      details: error.message 
    });
  }
}

// async function generatePDF1(htmlContent, headerImage, footerImage) {
//   let browser;
//   try {
//     browser = await puppeteer.launch({
//       headless: 'new',
//       args: ['--no-sandbox', '--disable-setuid-sandbox']
//     });

//     const page = await browser.newPage();
    
//     // Inject header/footer templates if images exist
//     if (headerImage || footerImage) {
//       await page.setContent(`
//         <style>
//             @page {
//       size: A4;
    
//     }
//        body {
//               font-family: Helvetica, Calibri, Arial, sans-serif;
//               font-size: 11px;
//               margin: 0;
//               padding: 0;
//           }
//           .content {
             
//           }
          
//           .header, .footer {
//               width: 100%;
//               text-align: center;
//           }
//           .header img, .footer img {
//               width: 100%;
//               height: auto;
//           }
//               .invoice-container {
//   font-family: Arial, sans-serif, Helvetica, Calibri;
//   font-size: 11px;
 
//   margin: 0 auto;
//   //border: 1px solid #000;
  
// }

// .header {
//    text-align: center;
//   margin-bottom: 5px;
//   border: 1px solid red;
// }
// .header img {
//   width: 100%;
  
// }
// .header-image{
//   height:120px;
// }
// .text-left {
//   text-align: left;
// }

// .text-right {
//   text-align: right;
// }

// .text-center {
//   text-align: center;
// }

// .company-info {
//   width: 50%;
// }

// .doc-info {
//   width: 50%;
//   text-align: right;
// }

// .contact-info {
//   border-bottom: 1px solid #000;
//   padding-bottom: 10px;
//   margin-bottom: 10px;
// }
// /* Base Table Styles */
// /* Ensure table does not exceed the width */
// table {
//   width: 100%;
//   border-collapse: collapse;
 
// }

// /* Set explicit column widths */




// /* General .table Styles */
// .table, .item-table {
//   width: 100%;
//   border-collapse: collapse;
//   _margin-bottom: 10px;
// }

// .table .inner-table td, .table .inner-table th{
//   border: none;
// }

// /* Borders and Cell Padding */
// .table td, 
// .table th, 
// .item-table td, 
// .item-table th {
//   padding: 5px;
//   text-align: left;
//   border: 1px solid #000;
// }

// /* Specific Styles for .table */
// .table th {
//   background-color: #f2f2f2;
//   border: 1px solid #000!important;
// }

// .table-bottom-highlight th,
// .table-bottom-highlight td {
//   border-bottom: 2px solid rgb(146, 200, 240);
// }

// /* Specific Styles for .item-table */
// .item-table tbody td {
//   border-left: 1px solid #000; /* Left border */
//   border-right: 1px solid #000; /* Right border */
// }

// /* Ensure the last row has a bottom border */
// .item-table tbody tr:last-child td {
//   border-bottom: 1px solid #000;
// }

// /* Footer Styling */
// .table tfoot td {
//   font-weight: bold;
// }
// .table-outer-border {
//   border: 1px solid #000;
// }

// table td p{
//   padding:0px!important;
//  margin:0px;
// }

// .footer-info {
//   border-bottom: 1px solid #000;
//   padding-bottom: 10px;
//   margin-bottom: 10px;
// }

// .signature {
//   display: flex;
//   justify-content: space-between;
//   margin-top: 20px;
// }

// .signature p {
//   margin: 0;
// }

// .sign-area {
//   width: 100%;
//   display: flex;
//   justify-content: space-between;
//   margin-top: 10px;
// }
//   .item-name {
//  width:200px; 
//  max-width:200px;
//  white-space: pre-wrap;
//  word-wrap:break-word;
// } 
//     .text-left { text-align: left; }
//     .text-right { text-align: right; }
//     .text-center { text-align: center; }
//     table {
//       width: 100%;
//       border-collapse: collapse;
//     }
//     .table, .item-table {
//       width: 100%;
//       border-collapse: collapse;
//     }
//     .table td, .table th, .item-table td, .item-table th {
//       padding: 4px;
//       border: 1px solid #000;
//     }
//     .table th {
//       background-color: #f2f2f2;
//     }
//     .table-outer-border {
//       border: 1px solid #000;
//     }
//     .tables-container {
//       width: 95%;
//       margin: 0 auto;
//       padding: 10px 0;
//     }
//       .page-break {
//           page-break-before: always;
//           padding:30px;
          
//           border:0px solid red;
//         }
//     .terms-container {
//       font-family: Helvetica, Calibri, Arial, sans-serif;
//       font-size: 9px;
//       line-height: 1.5;
//       padding: 15px;
//     }
//     .terms-container h5 {
//       font-size: 11px;
//       text-align: center;
//       margin-bottom: 15px;
//     }
//     .terms-container h6 {
//       font-size: 10px;
//       margin: 12px 0 8px;
//     }
//     .terms-container p, .terms-container li {
//       font-size: 8px;
//       margin-bottom: 8px;
//       text-align: justify;
//     }
//     .no-border {
//             border: 1px solid red !important;
//           }

//        @media print {
//               .page-break {
//                 page-break-after: always;
//                 break-after: page;
//               }
//               table { page-break-inside: auto }
//               tr { page-break-inside: avoid }
//               thead { display: table-header-group }
//               tfoot { display: table-footer-group }
//             }
//         </style>
//         ${htmlContent}
//       `, { waitUntil: 'networkidle0' });
//     } else {
//       await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
//     }
    
//     return await page.pdf({
//       format: 'A4',
//        margin: {
//       top: '42mm',
//       right: '10mm',
//       bottom: '20mm',
//       left: '10mm',
//     },
//       printBackground: true,
//       displayHeaderFooter: Boolean(headerImage || footerImage),
//       headerTemplate: headerImage ? `<img src="data:image/png;base64,${headerImage}" style="width:100%">` : '',
//       footerTemplate: footerImage ? `<img src="data:image/png;base64,${footerImage}" style="width:100%">` : '',
//       margin: { top: '100px', right: '50px', bottom: '100px', left: '50px' }
//     });
    
//   } finally {
//     if (browser) await browser.close();
//   }
// }

async function generateSinglePurchaseOrderPDF(poId, req) {
 
  
  let indent_no = [];
  const purchaseOrder = await PurchaseOrder.getById(poId, req);

  if (!purchaseOrder) {
    throw new Error(`Purchase order ${poId} not found`);
  }

  const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
  purchaseOrder.buyer = buyer;

  const owner = await Employee.getById(purchaseOrder.owner_id, req);
  const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);

  const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
  vendor.contactPersons = contactPersons;

  const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.vendor_id, 'billing_address', req);
  let billing_address = '';
  if (bill_addresses) {
    billing_address = bill_addresses[0]?.address;
  }
  vendor.billing_address = billing_address;
  
  const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
  purchaseOrder.owner = owner;
  purchaseOrder.vendor = vendor;
  purchaseOrder.bp_project = bp_project;
  purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
  
  const items = await PurchaseOrderItems.getByOrderId(poId, req);
  indent_no = await PurchaseIndent.getIndentNo(items, req);

  for (let index = 0; index < items.length; index++) {
    const element = items[index];
    const uom = await UomGroup.getById(element.uom_code, req);
    element.uom_name = uom?.name;
    const tax = await TaxGroups.getById(element.tax_code, req);
    element.tax_name = tax?.name;
    const cost_center = await CostCenter.getById(element.cost_center_id, req);
    element.cost_center_name = cost_center?.name;
    const warehouse = await WareHouse.getById(element.warehouse_id, req);
    element.warehouse_name = warehouse?.name;
    const accounts = await ChartAccount.getById(element.inventory_account_id, req);
    element.accounts = accounts || [];
  }
  
  purchaseOrder.items = items;
  const attachments_list = await Files.getByParentId('purchase_order', poId, req);
  purchaseOrder.attachments_list = attachments_list;
  const freight_charges = await FreightCharges.getFreightCharges("purchase_order", poId, req);
  purchaseOrder.freight_charges = freight_charges;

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

  const reportData = purchaseOrder;
  const company = purchaseOrder?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  // Generate HTML content
  let htmlContent = generateHTML(reportData, indent_no);
  const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

  return pdfBuffer;
}

module.exports = {

  generatePurchaseOrderPDF,
  generatePurchaseEnquiryPDF,
  generatePOPdfFiles
};
