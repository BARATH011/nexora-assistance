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
const PurchaseReceipt = require("../models/PurchaseReceipt");
const PurchaseOrderItems = require("../models/PurchaseOrderItems");
const PurchaseInvoiceItems = require("../models/PurchaseInvoiceItems");
const PurchaseInvoice = require("../models/PurchaseInvoice");
const CostCenter = require("../models/CostCenter");
const UomGroup = require("../models/UomGroup");
const Items = require("../models/Items");
const TaxGroups = require("../models/TaxGroups");
const Files = require("../models/Files");
const Location = require("../models/Location");
const Stocks = require("../models/Stocks");
const WareHouse = require("../models/WareHouse");
const ChartAccount = require("../models/ChartAccount");
const PeriodIndicator = require("../models/PeriodIndicator");
const Country = require("../models/Country");
const puppeteer = require("puppeteer");
const AdvPaymentItems = require('../models/AdvPaymentItems');
const AdvPayment = require('../models/AdvPayment');
// const puppeteer = require('puppeteer-core');

const fs = require("fs");
const { format } = require("date-fns");
const pdf = require("html-pdf");
const path = require("path");
const Currency = require("../models/Currency");
const Settings = require("../models/Settings");
const Department = require("../models/Department");
const DocumentCategory = require("../models/DocumentCategory");
const MenuSettings = require("../models/MenuSettings");
const ItemGroups = require("../models/ItemGroups");
const User = require("../models/User");
const MachineCategory = require("../models/MachineCategory");
const EmployeeType = require("../models/EmployeeType");
const HolidayItem = require("../models/HolidayItem");
const PayrollSetup = require("../models/PayrollSetup");
const VehicleCategory = require("../models/VehicleCategory");
const Types = require("../models/Types");
const Divisions = require("../models/Divisions");
const PayPeriod = require("../models/PayPeriod");
const Bank = require("../models/Bank");
const UsersBranch = require("../models/UsersBranch");
const Certificate = require("../models/certificate");
const CompanyDetails = require("../models/CompanyDetails");
const Branch = require("../models/Branch");
const { createCanvas } = require("canvas");
const PurchaseOrder = require("../models/PurchaseOrder");
const BusinesspartnerAddress = require("../models/BusinesspartnerAddress");
const FreightCharges = require("../models/FreightCharges");
const ApprovalInboxAuthorizer = require("../models/ApprovalInboxAuthorizer");

const SalesInvoice = require("../models/SalesInvoice");
const SalesInvoiceItems = require("../models/SalesInvoiceItems");

const SalesDelivery = require("../models/SalesDelivery");
const SalesDeliveryItems = require("../models/SalesDeliveryItems");

const SalesEnquiry = require("../models/SalesEnquiry");
const SalesEnquiryItems = require("../models/SalesEnquiryItems");
const SalesQuotation = require("../models/SalesQuotation");
const SalesQuotationItems = require("../models/SalesQuotationItems");
const SalesOrder = require("../models/SalesOrder");
const SalesOrderItems = require("../models/SalesOrderItems");
const SalesReturnRequest = require("../models/SalesReturnRequest");
const SalesReturnRequestItems = require("../models/SalesReturnRequestItems");
const SalesCredit = require("../models/SalesCredit");
const SalesCreditItems = require("../models/SalesCreditItems");
const os = require('os');
// Add this import at the top with your other imports
const Dataconfig = require("../Dataconfig"); 

 const { chromium } = require('playwright');
require("dotenv").config();

const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB");
};



async function generatePDFNew(htmlContent, headerImage, footerImage, res) {
  // Full HTML
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
               * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
            body {
                font-family: Helvetica, Calibri, Arial, sans-serif;
                font-size: 11.5px;
                margin: 0;
                padding: 0;
                
            }
                  
            .content {
                margin: 30px 30px 60px 30px;
                 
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
  
  .item-table th {
    padding: 5px;
    text-align: left;
    border: 1px solid #000;
  }
  .items-table tbody td{
    border:none;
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
  border:none;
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
   .page-break {
                page-break-after: always;
                break-after: page;
              }
              table { page-break-inside: auto; }
              tr { page-break-inside: avoid }
              thead { display: table-header-group }
              tfoot { display: table-footer-group }
        </style>
    </head>
    <body>
        
  
        <div class="content">
            ${htmlContent}
            
        </div>
  
       
    </body>
    </html>
    <img src="data:image/png;base64,${headerImage}" style="width: 100%;margin-top:20px; height: auto;display:none"  />
  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
  
    `;
  // PDF options with repeated headers and footers
  // const options = {
  //    format: 'A4',
  //   orientation: 'portrait',

  //   margin: {
  //     top: '10mm',    // Includes header + border.top
  //     bottom: '30mm', // Includes footer + border.bottom
  //     left: '30mm',
  //     right: '30mm',
  //   },
  //   header: {

  //     height: '30mm', // Ensures header height is respected
  //     contents: `<div style="text-align: center; font-size: 10px;">
  //       <img src="data:image/png;base64,${headerImage}" style="width: 100%; height: 120px;" />
  //   </div>`,
  //   },
  //   footer: {
  //     height: '40mm', // Height of the footer
  //     contents: `<div style="text-align: center; font-size: 10px;">

  //                 <div style="text-align: right;padding-right:15px;">Page {{page}} of {{pages}}</div>

  //               <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
  //              </div>`,
  //   },
  // };

  // pdf.create(html, options).toBuffer((err, buffer) => {
  //   if (err) {
  //     return res.status(500).send('Failed to generate PDF');
  //   }

  //   res.setHeader('Content-Type', 'application/pdf');
  //   res.setHeader('Content-Disposition', 'attachment; filename=purchase_order.pdf');
  //   res.setHeader('Content-Length', buffer.length);

  //   res.end(buffer);
  // });

  // FOR SERVER

  //  process.env.PLAYWRIGHT_BROWSERS_PATH = 'C:\\nexoraerp\\playwright-browsers';

  // const browser = await chromium.launch({
  //   headless: true,
    
  //   executablePath: 'C:\\nexoraerp\\playwright-browsers\\chromium-1208\\chrome-win64\\chrome.exe'
  // });
  // **********************************************************************
  let executablePath;

if (os.platform() === 'win32') {
    executablePath =
        'C:\\nexoraerp\\playwright-browsers\\chromium-1208\\chrome-win64\\chrome.exe';
} else if (os.platform() === 'darwin') {
    executablePath =
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
} else {
    executablePath =
        '/usr/bin/google-chrome';
}

const browser = await chromium.launch({
    headless: true,
    executablePath
});
    
  // **********************************************************************


  
  // const browser = await chromium.launch({ headless: true });



  // FOR LOCAL

  // browser = await puppeteer.launch({
  //     headless: 'new',
  //     args: ['--no-sandbox', '--disable-setuid-sandbox']
  //   });

  // **********************************************************************


  const page = await browser.newPage();

  await page.setContent(html);

  const headerImageBase64 = `data:image/png;base64,${headerImage}`;
  const footerImageBase64 = `data:image/png;base64,${footerImage}`;


  const pdf = await page.pdf({
    format: 'A4',
    displayHeaderFooter: false,

    headerTemplate: `
      <div style="width:100%; margin-top:-20px; text-align:center; font-size:10px;">
        <img src="${headerImageBase64}" style="width:100%;height:auto;" />
      </div>
    `,

    footerTemplate: `
      <div style="width:100%; margin-bottom:-20px;text-align:center; font-size:9px;">
      <div>
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
        <img src="${footerImageBase64}" style="width:100%;height:auto;;" />
        
      </div>
    `,
    margin: { top: '10mm', right: '1mm', bottom: '5mm', left: '1mm' },
    printBackground: true
  });

  await browser.close();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=purchase_order.pdf');
  res.setHeader('Content-Length', pdf.length);

  res.end(pdf);
}

async function generateSalesEnquiryPDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null; // <-- declare here so it's visible everywhere
  let branch_details = null; // <-- declare here so it's visible everywhere

  //
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const salesEnquiry = await SalesEnquiry.getById(document_id, req);
  if (salesEnquiry) {
    const buyer = await Employee.getById(salesEnquiry.sales_emp_id, req);
    salesEnquiry.buyer = buyer;
    const owner = await Employee.getById(salesEnquiry.owner_id, req);
    vendor = await BusinessPartner.getById(salesEnquiry.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(
      salesEnquiry.customer_id,
      req
    );
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(
      salesEnquiry.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(salesEnquiry.bp_project_id, req);
    salesEnquiry.owner = owner;
    salesEnquiry.vendor = vendor;
    salesEnquiry.bp_project = bp_project;
    salesEnquiry.payment_terms = await PaymentTerm.getById(
      salesEnquiry.payment_term_id,
      req
    );
    const items = await SalesEnquiryItems.getByEnquiryId(document_id, req);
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
      const accounts = await ChartAccount.getById(
        element.inventory_account_id,
        req
      );
      element.accounts = accounts || [];
    }
    salesEnquiry.items = items;
    const attachments_list = await Files.getByParentId(
      "sales_enquiry",
      document_id,
      req
    );
    salesEnquiry.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges(
      "sales_enquiry",
      document_id,
      req
    );
    salesEnquiry.freight_charges = freight_charges;

    branch_details = await Branch.getById(salesEnquiry.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(
        branch_details.company_id,
        req
      );
    }
    salesEnquiry.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", salesEnquiry.id, req);

    // salesEnquiry.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", salesEnquiry.id, req);
    // salesEnquiry.authorizer = Authorizer;

    salesEnquiry.currency = await Currency.getById(
      salesEnquiry.currency_id,
      req
    );
  }
  const reportData = salesEnquiry;
  const items = salesEnquiry?.items; // A
  const company = salesEnquiry?.company;
  const headerImageUrl = company?.pdf_header_file || "";
  const footerImageUrl = company?.pdf_footer_file || "";

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  //console.log("reportData:",reportData);return;
  try {
    const totalQty = salesEnquiry.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- SALES ENQUIRY PDF HTML - Structured like Job Transmittal -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SALES ENQUIRY</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Enquiry No</td>
          <td>: ${salesEnquiry.enquiry_no || ""}</td>
          <td class="label">Enquiry Date</td>
          <td>: ${formatDate(salesEnquiry.enquiry_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer</td>
          <td>: ${salesEnquiry.customer_id || ""}</td>
          <td class="label">Customer Name</td>
          <td>: ${salesEnquiry.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Contact Person</td>
          <td>: ${vendor.contactPersons?.[0]?.name || ""}</td>
          
          <td class="label">Customer Ref No</td>
          <td>: ${salesEnquiry.customer_ref_no || ""}</td>
        </tr>
        <tr>
          <td class="label">Type</td>
          <td>: ${salesEnquiry.sales_type || ""}</td>
          <td class="label">Project Name</td>
          <td>: ${salesEnquiry.project_name || ""}</td>
        </tr>
         <tr>
          <td class="label">Bid/Not Bid</td>
          <td>: ${salesEnquiry.is_bid || ""}</td>
          <td class="label">Payment Terms</td>
          <td>: ${salesEnquiry.payment_terms?.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Currency</td>
          <td>: ${salesEnquiry.currency?.name || ""}</td>
          <td class="label">Branch</td>
          <td>: ${branch_details?.branch_name || ""}</td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>

<!-- Sales Enquiry Items Table -->

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 6%">
    <col style="width: 6%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 6%">
    <col style="width: 10%">
    <col style="width: 10%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Tax Code</th>
      <th>Tax Rate</th>
      <th>Cost Center</th>
      <th>Warehouse</th>
      <th>Total Amt</th>
    </tr>
  </thead>
  <tbody>
    ${salesEnquiry.items
      .map((item, index) => {
        const isLastItem = index === salesEnquiry.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid black"
          : "1px solid transparent";

        return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          index + 1
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_no || ""
        }</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.uom_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"}
          </td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.unit_price ? parseFloat(item.unit_price).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${
          item.cost_center_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.warehouse_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.total ? parseFloat(item.total).toFixed(3) : "0.000"
        }</td>
        </tr>
      `;
      })
      .join("")}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align: right; border-top:1px solid black;">Total:</td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesEnquiry.items
          .reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0)
          .toFixed(3)}
      </td>
       <td colspan="5" style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesEnquiry.items
          .reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)
          .toFixed(3)}
      </td>
     
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${
              salesEnquiry.remarks || ""
            }</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Before Discount:</b></div><div style="text-align: right;">${
              salesEnquiry.sub_total
                ? parseFloat(salesEnquiry.sub_total).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Discount:</b></div><div style="text-align: right;">${
              salesEnquiry.discount
                ? parseFloat(salesEnquiry.discount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Gross Amount:</b></div><div style="text-align: right;">${
              salesEnquiry.gross_amount
                ? parseFloat(salesEnquiry.gross_amount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Freight:</b></div><div style="text-align: right;">${
              salesEnquiry.freight
                ? parseFloat(salesEnquiry.freight).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex;  border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Tax:</b></div><div style="text-align: right;">${
              salesEnquiry.tax
                ? parseFloat(salesEnquiry.tax).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black;  padding: 4px;">
            <div style="flex: 1;"><b>Round Off:</b></div><div style="text-align: right;">${
              salesEnquiry.round_off
                ? parseFloat(salesEnquiry.round_off).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total:</b></div><div style="text-align: right;">${
              salesEnquiry.total
                ? parseFloat(salesEnquiry.total).toFixed(3)
                : "0.000"
            }</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Footer Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width:15%;">Sales Employee</td>
          <td style="width:25%;">: <b>${salesEnquiry.buyer?.name || ""}</b></td>
          <td style="width:15%;">Owner</td>
          <td style="width:25%;">: <b>${salesEnquiry.owner?.name || ""}</b></td>
        </tr>
      
      </table>
    </td>
  </tr>
</table>

`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_enquiry.pdf"
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error("Error generating Sales Enquiry PDF:", error);
    res.status(500).json({ error: "Failed to generate Sales Enquiry PDF" });
  }
}

async function generatePDF(htmlContent, headerImage, footerImage, safeMode = false) {
  let browser;
  let page;

  if (safeMode) {
    // Same Playwright Chromium that already works for Sales Quotation
    browser = await chromium.launch({
      headless: true,
      executablePath: "C:\\nexoraerp\\playwright-browsers\\chromium-1208\\chrome-win64\\chrome.exe",
      args: ["--no-sandbox", "--disable-gpu"],
    });
    page = await browser.newPage();
  } else {
    // Original behaviour for every other PDF (unchanged)
    browser = await puppeteer.launch({
      executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
      dumpio: true,
    });
    page = await browser.newPage();
    await page.setRequestInterception(true);
  }

  const html = `<!DOCTYPE html>
    <html>
      <head>
        <style>
         @page {
      // size: A4 landscape;
       size: A4;
    }
       body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
             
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
 body {
      font-family: Helvetica, Calibri, Arial, sans-serif;
      font-size: 11px;
      margin: 0;
      padding: 0;
    }
    .header {
      text-align: center;
      margin-bottom: 5px;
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
      font-family: Arial, sans-serif;
      font-size: 9px;
      line-height: 1.5;
      padding: 15px;
    }
    .terms-container h5 {
      font-size: 11px;
      text-align: center;
      margin-bottom: 15px;
    }
    .terms-container h6 {
      font-size: 10px;
      margin: 12px 0 8px;
    }
    .terms-container p, .terms-container li {
      font-size: 9px;
      margin-bottom: 8px;
      text-align: justify;
    }
    .no-border {
            border: none !important;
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
    waitUntil: safeMode ? "networkidle" : "networkidle0",
  });


  const pdfBuffer = await page.pdf({
 format: "A4",
  // landscape: true, 
  printBackground: true,

  margin: {
    top: "10mm",
    right: "5mm",
    bottom: "33mm", 
    left: "5mm",
  },
    displayHeaderFooter: true,
    headerTemplate: ``,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
          <img src="data:image/png;base64,${footerImage}" style="margin-bottom:-20px;width: 100%; height: auto;" />
        </div>`,
  });

  await browser.close();
  return pdfBuffer;
}


const formatRemarks = (text) => {
  if (!text) return "";
  return String(text)
    .split(/\r\n|\r|\n/)     // split on any line-break style
    .filter(line => line.trim() !== "")
    .join("<br>");
};


async function generateSalesQuotationPDF(req, res) {
  const document_id = req.body.document_id;

  try {
    // 1) Load main record
    const salesQuotation = await SalesQuotation.getById(document_id, req);
    if (!salesQuotation)
      return res.status(404).json({ error: "Sales quotation not found" });

    // 2) Related data
    salesQuotation.buyer =
      (await Employee.getById(salesQuotation.sales_emp_id, req)) || {};
    salesQuotation.owner =
      (await Employee.getById(salesQuotation.owner_id, req)) || {};

    const vendor =
      (await BusinessPartner.getById(salesQuotation.customer_id, req)) || {};
    vendor.contactPersons =
      (await BPContactPerson.getByBpId(salesQuotation.customer_id, req)) || [];
console.log("Vendor ", vendor)
    const bill_addresses =
      (await BusinesspartnerAddress.getByBpId(
        salesQuotation.customer_id,
        "billing_address",
        req
      )) || [];
    console.log("bill_addresses", bill_addresses)
    // vendor.billing_address = bill_addresses.length
    //   ? bill_addresses[0].address
    //   : "";
    vendor.billing_address_obj = bill_addresses.length ? bill_addresses[0] : {};
vendor.billing_address = vendor.billing_address_obj.address || "";
console.log("billing_addresses", vendor.billing_address)
          const shipping_address =
      (await BusinesspartnerAddress.getByBpId(
        salesQuotation.customer_id,
        "shipping_address",
        req
      )) || [];
    vendor.shipping_address = shipping_address.length
      ? shipping_address[0].address
      : "";
console.log("shipping_addresses", shipping_address)
    salesQuotation.bp_project =
      (await BpProject.getById(salesQuotation.bp_project_id, req)) || {};
    salesQuotation.payment_terms =
      (await PaymentTerm.getById(salesQuotation.payment_term_id, req)) || {};

    const enable_product_image = await Settings.getValueByName('enable_product_image', req) || 0;

    const items = (await SalesQuotationItems.getByQuotationId(document_id, req)) || [];

    for (let it of items) {
      const uom = await UomGroup.getById(it.uom_code, req).catch(() => null);
      it.uom_name = uom?.name || "";

      const taxDetails = await TaxGroups.getById(it.tax_code, req).catch(() => null);
      it.tax_name = taxDetails?.name || "";
      it.tax_rate = taxDetails?.rate_percentage || 0;
      it.tax_category = taxDetails?.category || "";

      const itemDetails = await Items.getById(it.item_id, req).catch(() => null);
      it.hsn_code = itemDetails?.hsn_code || "";
      it.item_description = it.technical_specification || itemDetails?.name || it.item_name || "";
      it.product_image = itemDetails?.product_image || "";
      it.specification = itemDetails?.specification || "";

      // IMPORTANT: Explicitly set customer_price and quote_price from the database
      it.customer_price = Number(it.customer_price || it.quote_price || 0);
      it.quote_price = Number(it.quote_price || it.customer_price || 0);
      it.total_after_discount = Number(it.total_after_discount || 0);
      // If total_after_discount is stored correctly (sold_price × qty), use it directly
      // Otherwise compute: sold_price × quantity
      if (it.total_after_discount === 0 && it.customer_price > 0) {
        it.total_after_discount = it.customer_price * Number(it.quantity || 0);
      }
      it.discounted_price = it.customer_price; // For display
      it.mrp = Number(it.mrp || 0);
      it.unit_price = Number(it.unit_price || 0);

      if (itemDetails?.manufacturer_id) {
        const pool = await getConnection(req);
        const mfgResult = await pool.request()
          .input('manufacture_id', sql.Int, itemDetails.manufacturer_id)
          .query(`SELECT name FROM manufacturers WHERE id = @manufacture_id`);
        it.manufacturer_name = mfgResult.recordset[0]?.name || "";
      } else {
        it.manufacturer_name = "";
      }

      it.quantity = Number(it.quantity || 0);
      it.unit_price = Number(it.unit_price || 0);
      it.discount = Number(it.discount || 0);
      it.tax_amount = Number(it.tax_amount || 0);
      it.rate_after_discount = it.unit_price - (it.discount || 0);
      it.total = Number(it.total || it.quantity * it.unit_price || 0);
    }
    salesQuotation.items = items;

    const branch = await Branch.getById(salesQuotation.branch_id, req).catch(() => null);
    let company = {};
    if (branch && branch.company_id) {
      company = await CompanyDetails.getById(branch.company_id, req).catch(() => ({}));
    }
    salesQuotation.company = company;

    salesQuotation.currency = await Currency.getById(salesQuotation.currency_id, req).catch(() => ({}));

    let productNoImage = '';
    try {
      const noImagePath = path.join(__dirname, '../uploads/items/noimage.png');
      if (fs.existsSync(noImagePath)) {
        productNoImage = fs.readFileSync(noImagePath, 'base64');
      }
    } catch (e) {
      console.log('No image placeholder not found:', e.message);
    }
    let imageSrc = productNoImage ? `data:image/png;base64,${productNoImage}` : '';

    const formatCurrency = (n) => {
      if (n === null || n === undefined) return "0.00";
      return parseFloat(n).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    };

    const formatDate = (d) => {
      if (!d) return "";
      const dt = new Date(d);
      return dt.toLocaleDateString("en-GB");
    };

    const sub_total = salesQuotation.items.reduce(
      (sum, i) => sum + (i.unit_price * i.quantity || 0), 0
    );

    const totalAmount = salesQuotation.items.reduce(
      (sum, it) => sum + (Number(it.unit_price || 0) * Number(it.quantity || 0)), 
      0
    );

    const total_tax_amount = salesQuotation.items.reduce(
      (sum, i) => sum + (i.tax_amount || 0), 0
    );
    // Calculate total discounted amount (customer_price * quantity)
    const activeItems = salesQuotation.items.filter(it => it.is_deleted !== 1);

    const total_rate_after_discount = activeItems.reduce(
      (sum, it) => sum + (Number(it.total || 0)),
      0
    );

    // ADD these two new calculations after existing totals
    const total_mrp_amount = activeItems.reduce(
      (sum, it) => sum + (Number(it.mrp_unit_price || 0) * Number(it.quantity || 0)),
      0
    );

    const total_discount_amount = activeItems.reduce(
      (sum, it) => {
        const qty = Number(it.quantity || 0);
        const grandTotal = Number(it.total || 0);
        const discountedPerUnit = qty > 0 ? grandTotal / qty : 0;
        return sum + (discountedPerUnit * qty);
      },
    0
  );
    // Sum of per-unit discounted prices (grand_total ÷ qty for each item)
    const totalDiscountedPriceOnly = activeItems.reduce(
      (sum, it) => {
        const qty = Number(it.quantity || 0);
        const grandTotal = Number(it.total || 0);
        const perUnit = qty > 0 ? grandTotal / qty : 0;
        return sum + perUnit;
      },
      0
    );

    const grand_total = salesQuotation.total ||
      (total_rate_after_discount + total_tax_amount + (salesQuotation.round_off || 0));

    const totalQty = activeItems.reduce((sum, it) => sum + it.quantity, 0);

    // Total based on discounted price (customer_price)
    const totalDiscountedAmount = activeItems.reduce(
      (sum, it) => sum + ((Number(it.customer_price || it.quote_price || 0)) * Number(it.quantity || 0)), 
      0
    );

    // Total based on MRP/unit price
    const totalMRPAmount = activeItems.reduce(
      (sum, it) => sum + (Number(it.unit_price || 0)),
      0
    );

    // Total based on MRP/unit price
//     const totalMRPAmount = salesQuotation.items.reduce(
//   (sum, it) => sum + (Number(it.unit_price || 0)),
//   0
// );
    const totalTaxAmount = salesQuotation.items.reduce(
      (sum, it) => sum + (it.tax_amount || 0), 0
    );

    const taxCategory =
      salesQuotation.items.length > 0
        ? salesQuotation.items[0].tax_category || ""
        : "";

    const headerImageUrl = company?.pdf_header_file || "";
    const footerImageUrl = company?.pdf_footer_file || "";
    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, "base64") : "";
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, "base64") : "";

    let customerLogo = '';
    try {
      const logoPath = path.join(__dirname, '../uploads/items/cover3.jpg');
      if (fs.existsSync(logoPath)) {
        customerLogo = headerImage ? `data:image/jpeg;base64,${headerImage}` : '';
      }
    } catch (e) {
      console.log('Error loading customer logo:', e.message);
    }

    // ─── Company-specific config ───────────────────────────────────────────────
    const isTrinethran = company?.company_name === 'TRINETHRAN ENTERPRISES';
    const companyEmail   = isTrinethran ? 'info@infinityfit.in'   : 'info@energyfitness.in';
    const companyAccNo   = isTrinethran ? '904905010000013'        : '904905010000014';
    // ──────────────────────────────────────────────────────────────────────────

    const imageColspan   = 0;
    const headerColspan  = 9;
    const itemColspan_start = 2;
const leftColspan = Math.floor(headerColspan / 4);
const rightColspan = headerColspan - leftColspan;
    // ─── Shared item row builder ───────────────────────────────────────────────

    
    const buildItemsRows = (accentColor, borderColor = '#929191') =>
  salesQuotation.items
    .filter(it => it.is_deleted !== 1)
    .map((it, idx) => {
      const quantity = Number(it.quantity || 0);

      // Grand Total comes directly from DB `total` column — no calculation
      const grandTotal = Number(it.total || 0);

      const discountedPricePerUnit = quantity > 0 ? grandTotal / quantity : 0;

      const mrpDisplay = Number(it.mrp_unit_price || 0);

      let product_image = imageSrc;
      if (it.product_image) {
        try {
          const cleanPath = it.product_image.replace(/\\/g, '/');
          const relativePath = cleanPath.replace(/^uploads\//, '');
          const fileUrl = `${Dataconfig.fileUrl}uploads/${relativePath}`;
          product_image = fileUrl;
        } catch (e) {
          console.log('Error constructing image URL:', e.message);
        }
      }

      return `
      <tr>
        <td style="padding:6px 3px;text-align:center;border:1px solid ${borderColor};vertical-align:middle;">${idx + 1}</td>
        <td style="padding:6px 3px;border:1px solid ${borderColor};vertical-align:top;">
          <div style="display:flex;align-items:flex-start;gap:10px;">
            ${enable_product_image == 1 ? `
            <div style="flex-shrink:0;margin-right:5px">
              <img src="${product_image}" width="73px" height="65px" style="object-fit:cover;" />
            </div>` : ''}
            <div style="flex:1;min-width:0;word-wrap:break-word;word-break:break-word;overflow-wrap:break-word;">
              <strong>${it.item_no || ""} ${it.item_name || ""}</strong><br>
              ${it.manufacturer_name ? `<div style="font-size:8px;margin-top:2px;font-weight:bold;">Brand: ${it.manufacturer_name}</div>` : ""}
              ${it.specification ? `<div style="font-size:8px;margin-top:2px;margin-left:5px;font-weight:bold;word-wrap:break-word;word-break:break-word;overflow-wrap:break-word;white-space:normal;">Specification: ${it.specification}</div>` : ""}
            </div>
          </div>
        </td>
        <td style="padding:6px 3px;text-align:center;border:1px solid ${borderColor};vertical-align:middle;">${quantity.toFixed(2)} pcs</td>
        <td style="padding:6px 3px;text-align:right;border:1px solid ${borderColor};vertical-align:middle;">${formatCurrency(mrpDisplay)}</td>
        <td style="padding:6px 3px;text-align:right;border:1px solid ${borderColor};vertical-align:middle;">${formatCurrency(discountedPricePerUnit)}</td>
        <td style="padding:6px 3px;text-align:right;border:1px solid ${borderColor};vertical-align:middle;">${formatCurrency(grandTotal)}</td>
      </tr>`;
    })
    .join("");

    // ─── Shared terms block ────────────────────────────────────────────────────
    const customTermsHtml = salesQuotation.terms_conditions
      ? `<div style="margin-bottom:6px;">${salesQuotation.terms_conditions}</div>`
      : '';

    const termsHtml = `
      ${customTermsHtml}
      <span style="font-weight:bold;">Pricing:</span><br>
      1. GST: Included in the quoted value, any other extra taxes as per the local governmental policies will be extra as applicable<br>
      2. Pricing is valid for 30 days from the date of issue of the technical quote<br>
      <span style="font-weight:bold;">Other charges:</span><br>
      1. Transport charges: As per Actuals<br>
      2. Unloading to be arranged by the customer<br>
      3. Any local labor charges will be in Customer's scope.<br>
      <span style="font-weight:bold;">Installation:</span><br>
      1. As per Actuals<br>
      2. Lodging/Boarding of the technical team have to be borne by the client both at the time of installation and for breakdown calls<br>
      <span style="font-weight:bold;">Warranty And Services:</span><br>
      1 year comprehensive warranty.<br>
      During the warranty period, we will provide four (4) complimentary service visits.
      Any additional service requests beyond these four visits will be charged as per our standard service rates.<br>
      <span style="font-weight:bold;">Payment Terms:</span><br>
      100% advance along with confirmed purchase order.<br>
      <span style="font-weight:bold;">Purchase Order:</span><br>
      Kindly issue your Purchase Order to<br>
      ${company?.company_name || "ENERGY FITNESS AND SPORTS"},
      ${company?.street_pobox && company?.street_pobox !== 'null' ? company.street_pobox + ', ' : ''}
      ${company?.street_no   && company?.street_no   !== 'null' ? company.street_no   + ', ' : ''}
      ${company?.address     && company?.address     !== 'null' ? company.address     + ', ' : ''}
      ${company?.city        && company?.city        !== 'null' ? company.city        + ', ' : ''}
      ${company?.state_name  && company?.state_name  !== 'null' ? company.state_name  + ' - ' : ''}
      ${company?.zip_code    && company?.zip_code    !== 'null' ? company.zip_code          : ''}<br>
      <span style="font-weight:bold;">Delivery:</span><br>
      15 Days from the receipt of PO and Advance payment (if stock is available). 120 days if stock is not available.<br>
      Note: Delivery date may change due to unforeseen circumstances such as shipment delay, Customs delay, natural calamities and geopolitical conditions<br>
      <span style="font-weight:bold;">Cancellation &amp; Return Policy:</span><br>
      1. No cancellation of order or return of advance received will be done after the order is confirmed and process by the company<br>
      2. No sales return of equipment once delivered and installed unless until a major defect is identified by our technical team.<br>
      <span style="font-weight:bold;">Other Instructions:</span><br>
      1. For treadmill 5 KVA stabilizer / Servo Stablizer is recommended to avoid any issue in the machine due to voltage fluctuations. Any complaints raise on motor, display pcb or drive with out the usage of stabilizers during the warranty period will be addressed on confirmation a valid service quote<br>
      2. Kindly provide your GST certificate details along with your Purchase Order to avail GST benefits.<br>
      3. If you don't have a GST certificate you will be considered as an URD (Unregistered Dealer).<br>
      4. Once invoice is done and E way bill generated it can not be revoked or cancelled.
    `;

    // ─── Shared bank + footer block ────────────────────────────────────────────
    const bankAndFooterHtml = (accentColor) => `
    

   <td colspan="${headerColspan}" style="padding:8px 5px;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;width:100%;">
    <!-- LEFT: Bank Details -->
    <div style="flex:0 0 60%;padding-right:10px;font-size:9px;line-height:1.4;">
      <span style="font-weight:bold;">Bank Details:</span><br>
      Acc Name: ${company?.company_name || ""}<br>
      Acc No: ${companyAccNo}<br>
      IFSC: UBIN0590495<br>
      Bank: Union Bank of India<br>
      Branch: UMFB SITRA COIMBATORE
    </div>
    
    <!-- RIGHT: Authorized Signature -->
    <div style="flex:0 0 35%;text-align:right;align-self:flex-end;padding-left:10px;">
      <div style="font-size:10px;">For <strong>${company?.company_name || ""}</strong></div>
      <div style="font-size:10px;margin-top:60px;">Authorized Signature</div>
    </div>
  </div>
</td>
<!-- ── REMARKS ── -->
${salesQuotation.remarks ? `
<tr>
  <td colspan="${headerColspan}" style="padding:8px 5px;">
    <div style="font-size:9px;line-height:1.6;">
      <span style="font-weight:bold;">Remarks:</span><br>
      ${formatRemarks(salesQuotation.remarks)}
    </div>
  </td>
</tr>` : ''}

<!-- ── TERMS & CONDITIONS ── -->
<tr>
  <td colspan="${headerColspan}" style="padding:8px 5px;">
    <div style="font-size:9px;line-height:1.4;">
      <span style="font-weight:bold;">Terms &amp; Conditions</span><br>
      ${termsHtml}
    </div>
  </td>
</tr>

      <!-- Customer Signature -->
    
    `;

    // =========================================================================
    //  HTML LAYOUT — branch on isTrinethran
    // =========================================================================
    let html = '';

    if (isTrinethran) {
      // ═══════════════════════════════════════════════════════════════════════
      //  TRINETHRAN ENTERPRISES  — InfinityFit brand layout
      //  Accent: deep indigo  #f3f035  |  highlight band: #0a0a0a
      // ═══════════════════════════════════════════════════════════════════════
     const accent   = '#D0D0D0';  
const softBg   = '#F5F5F5'; 
      const itemRows = buildItemsRows(accent, '#000000');

 html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:Arial,Helvetica,'Segoe UI',Roboto,sans-serif; margin:5px; padding:0; font-size:10px; }
   .main-table { width:100%; border-collapse:collapse; border:1px solid #000000; }
.main-table td, .main-table th { border:1px solid #000000; padding:4px 5px; vertical-align:top; }
    .accent-header { background:${accent}; color:#000000; }
    .soft-bg { background-color:${softBg}; }
    .totals-row { font-weight:bold; background-color:${softBg}; }
    .label { font-weight:bold; white-space:nowrap; }
    hr { border:none; border-top:1px solid #000000; margin:2px 0; }
  </style>
</head>
<body>
  <table class="main-table" cellspacing="0" cellpadding="0">

    <!-- ── HEADER ── -->
    <tr>
      <td colspan="${headerColspan}" style="padding:0;border-bottom:2px solid #000000;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <!-- Company Details (LEFT) -->
            <td style="border:none;vertical-align:middle;width:35%;padding:8px 10px;">
              <div style="font-weight:bold;font-size:17px;color:#000000;margin-bottom:4px;">${company?.company_name || ""}</div>
              <div style="font-size:9px;color:#000;line-height:1.5;">
                ${company?.street_pobox && company?.street_pobox !== 'null' ? company.street_pobox + ', ' : ''}
                ${company?.street_no    && company?.street_no    !== 'null' ? company.street_no    + ', ' : ''}
                ${company?.address      && company?.address      !== 'null' ? company.address             : ''}
              </div>
              <div style="font-size:9px;color:#000;line-height:1.5;">
                ${company?.city         && company?.city         !== 'null' ? company.city         + ', ' : ''}
                ${company?.state_name   && company?.state_name   !== 'null' ? company.state_name   + ', ' : ''}
                ${company?.country_name && company?.country_name !== 'null' ? company.country_name + ' - ' : ''}
                ${company?.zip_code     && company?.zip_code     !== 'null' ? company.zip_code            : ''}
              </div>
              <div style="font-size:9px;color:#000;margin-top:2px;">
                GSTIN: ${company?.vat_no || ""} ${company?.vat_no ? ' | PAN: ' + company.vat_no.substring(2, 12) : ''}
              </div>
              <div style="font-size:9px;color:#000;">Email: ${companyEmail}</div>
            </td>

            <!-- Quotation badge (MIDDLE) -->
            <td style="border:none;vertical-align:middle;width:40%;padding:8px;text-align:center;">
              <div style="background:${accent};color:#000;font-size:15px;font-weight:bold;
                          letter-spacing:2px;padding:8px 16px;border-radius:4px;
                          border:1px solid #000000;display:inline-block;">
                QUOTATION
              </div>
            </td>

            <!-- Logo (RIGHT) -->
            <td style="border:none;vertical-align:middle;width:25%;padding:8px;text-align:right;">
              <img src="${customerLogo || ''}"
                   style="width:110px;height:auto;max-width:110px;object-fit:contain;
                          border:2px solid #000000;border-radius:4px;"
                   alt="Logo" />
            </td>
          </tr>
        </table>
      </td>
    </tr>

<tr style="background:${softBg};">
  <!-- LEFT COLUMN: BILL TO -->
 <td colspan="2" style="vertical-align:top;padding:4px 5px;">
    <table style="width:100%;border-collapse:collapse;">
      <!-- BILL TO HEADER -->
      <tr>
        <td colspan="2" style="border:none;padding:2px 0;font-weight:bold;letter-spacing:1px;color:#333;">To:</td>
      </tr>
      <!-- BILL TO VALUE -->
      <tr>
        <td colspan="2" style="border:none;padding:2px 0;font-size:11px;">
  <strong>${vendor?.name || ""}</strong>
<div style="font-size:9px;color:#333;margin-top:2px;line-height:1.6;">
    ${vendor?.billing_address_obj?.address ? `<span style="color:#000;font-weight:bold;">Address:</span> ${vendor.billing_address_obj.address || ''}<br>` : ''}

    ${(vendor?.billing_address_obj?.city_name || vendor?.billing_address_obj?.state_name) ? `
      ${vendor?.billing_address_obj?.city_name ? `<span style="color:#000;font-weight:bold;">City:</span> ${vendor.billing_address_obj.city_name || ''}` : ''}
      ${vendor?.billing_address_obj?.city_name && vendor?.billing_address_obj?.state_name ? `&nbsp;&nbsp;` : ''}
      ${vendor?.billing_address_obj?.state_name ? `<span style="color:#000;font-weight:bold;">State:</span> ${vendor.billing_address_obj.state_name || ''}` : ''}
      <br>` : ''}

    ${vendor?.billing_address_obj?.zip_code ? `<span style="color:#000;font-weight:bold;">Pin Code:</span> ${vendor.billing_address_obj.zip_code || ''}<br>` : ''}

    ${(vendor?.contactPersons?.[0]?.name || vendor?.contactPersons?.[0]?.mobile || vendor?.mobile) ? `
  <span style="color:#000;font-weight:bold;">Contact Person / Mobile:</span> 
  ${vendor?.contactPersons?.[0]?.name || ''}
  ${(vendor?.contactPersons?.[0]?.name && (vendor?.contactPersons?.[0]?.mobile || vendor?.mobile)) ? ` / ` : ''}
  ${vendor?.contactPersons?.[0]?.mobile || vendor?.mobile || ''}
` : ''}
</div>
</td>
      </tr>

    </table>
  </td>
  
  <!-- RIGHT COLUMN: QUOTATION DETAILS -->
  <td colspan="${8 + imageColspan}" style="vertical-align:top;padding:6px 8px;border:1px solid #000000;">
    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="border:none;padding:2px 0;width:130px;color:#333;">Quotation #</td>
        <td style="border:none;padding:2px 0;color:#333;">: <strong>${salesQuotation.quotation_no || ""}</strong></td>
      </tr>
  
      <tr>
        <td style="border:none;padding:2px 0;color:#333;">Quotation Date</td>
        <td style="border:none;padding:2px 0;color:#333;">: <strong>${formatDate(salesQuotation.quotation_date) || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;color:#333;">Sales Person</td>
        <td style="border:none;padding:2px 0;color:#333;">: <strong>${salesQuotation.buyer?.name || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;color:#333;">Sales Person Mobile :</td>
        <td style="border:none;padding:2px 0;color:#333;">: <strong>${salesQuotation.buyer?.mobile_no || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;color:#333;">Sales Person Email</td>
        <td style="border:none;padding:2px 0;color:#333;">: <strong>${salesQuotation.buyer?.email_id || ""}</strong></td>
      </tr>
    </table>
  </td>
</tr>
<!-- ── GST NO ── -->
<tr>
  <td colspan="${headerColspan}" style="padding:4px 5px;">
    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="border:none;padding:2px 0;width:120px;color:#666;">GST No</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${vendor?.vat_no || ""}</strong></td>
      </tr>
    </table>
  </td>
</tr>

    <!-- ── ITEMS TABLE HEADER ── -->
    <tr class="accent-header">
      <th style="width:3%;padding:6px 4px;border:1px solid #000000;">#</th>
      <th style="width:${enable_product_image == 1 ? '43%' : '41%'};padding:6px 4px;border:1px solid #000000;">Item &amp; Description / Brand</th>
      <th style="width:6%;padding:6px 4px;border:1px solid #000000;">Qty</th>
      <th style="width:10%;padding:6px 4px;border:1px solid #000000;">MRP</th>
      <th style="width:10%;padding:6px 4px;border:1px solid #000000;">Dis.Price</th>
      <th style="width:10%;padding:6px 4px;border:1px solid #000000;">Grand Total</th>
    </tr>

    <!-- ── ITEM ROWS ── -->
    ${itemRows}

    <!-- ── TOTALS ROW + SUMMARY (combined) ── -->
    <tr class="totals-row">
  <td colspan="${itemColspan_start}" style="text-align:right;padding:6px 4px;border:1px solid #000000;">Total</td>
  <td style="text-align:center;padding:6px 4px;border:1px solid #000000;">${totalQty.toFixed(2)}</td>
  <td style="text-align:right;padding:6px 4px;border:1px solid #000000;"></td>
  <td style="text-align:right;padding:6px 4px;border:1px solid #000000;"></td>
  <td style="text-align:right;padding:6px 4px;border:1px solid #000000;">${formatCurrency(total_rate_after_discount)}</td>
</tr>
   <tr>
    <td colspan="${leftColspan}" style="padding:8px 10px 15px 10px;border:none;border-right:1px solid #ddd;"></td>
    <td colspan="${rightColspan}" style="padding:8px 10px 15px 10px;border:none;">
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Total MRP</span>
        <span style="font-size:10px;">${formatCurrency(total_mrp_amount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Total Discount ( - )</span>
        <span style="font-size:10px;">${formatCurrency(total_mrp_amount - total_rate_after_discount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Price After Discount</span>
        <span style="font-size:10px;">${formatCurrency(total_rate_after_discount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Gst</span>
        <span style="font-size:10px;">${formatCurrency(parseFloat(salesQuotation.tax) || 0)}</span>
      </div>
     
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:10px;">
        <span style="font-size:10px;">Rounding</span>
        <span style="font-size:10px;">${formatCurrency(salesQuotation.round_off || 0)}</span>
      </div>
      <div style="border:1px solid #b16e6e;border-radius:3px;margin-top:6px;">
        <div style="display:flex;justify-content:space-between;padding:6px 10px;
                    font-weight:bold;border-bottom:1px solid #b16e6e;background-color:#fde8e8;">
          <span style="font-size:11px;">Nett Total</span>
          <span style="font-size:11px;">₹${formatCurrency( (parseFloat(total_rate_after_discount) || 0) + (parseFloat(salesQuotation.tax) || 0) + (parseFloat(salesQuotation.freight) || 0) )}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:6px 10px;">
          <span style="font-size:10px;">Total In Words</span>
          <span style="font-size:9px;font-weight:bold;text-align:right;max-width:65%;word-wrap:break-word;">Indian Rupees ${convertNumberToWordsIndian((parseFloat(total_rate_after_discount) || 0) + (parseFloat(salesQuotation.tax) || 0) + (parseFloat(salesQuotation.freight) || 0))}</span>
        </div>
      </div>
    </td>
  </tr>

    ${bankAndFooterHtml(accent)}

  </table>
</body>
</html>`;

    } else {
      // ═══════════════════════════════════════════════════════════════════════
      //  ENERGY FITNESS — original layout (unchanged)
      // ═══════════════════════════════════════════════════════════════════════
      const itemRows = buildItemsRows('#a06262');

      html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family:Arial,Helvetica,'Segoe UI',Roboto,sans-serif; margin:5px; padding:0; font-size:10px; }
          .main-table { width:100%; border-collapse:collapse; border:1px solid #b46262; }
          .main-table td, .main-table th { border:1px solid #b16e6e; padding:4px 5px; vertical-align:top; }
          .no-border { border:none !important; }
          .company-header { font-weight:bold; font-size:14px; margin-bottom:1px; line-height:1.2; }
          .company-address { font-size:9px; line-height:1.2; margin-bottom:1px; }
          .quotation-title { font-size:18px; font-weight:bold; letter-spacing:1px; }
          .label { font-weight:bold; white-space:nowrap; }
          .text-right { text-align:right; }
          .text-center { text-align:center; }
          .bg-gray { background-color:#fde8e8;}
          .totals-row { font-weight:bold; background-color:#fdf0f0; }
          hr { border:none; border-top:1px solid #000; margin:2px 0; }
          .signature-line { border-top:1px solid #000; width:180px; margin-left:auto; margin-top:25px; padding-top:4px; text-align:center; }
        </style>
      </head>
      <body>
        <table class="main-table" cellspacing="0" cellpadding="0">

          <!-- ── HEADER ── -->
          <tr>
            <td colspan="${headerColspan}">
              <table style="width:100%;border-collapse:collapse;height:100%;">
                <tr>
                  <td style="border:none;vertical-align:top;width:20%;text-align:center;">
                    <img src="${customerLogo || ''}"
                         style="width:120px;height:auto;max-width:120px;object-fit:contain;
                                box-shadow:0 0 0 1px #292828,0 0 0 4px #f0f0f0;border-radius:2px;"
                         alt="Customer Logo" />
                  </td>
                  <td style="border:none;vertical-align:middle;width:60%;text-align:center;">
                    <div style="text-align:center;line-height:1.6;">
                      <div class="company-header" style="font-size:16px;margin-bottom:6px;text-align:center">${company?.company_name || ""}</div>
                      <div class="company-address" style="font-size:10px;margin-bottom:4px;text-align:center;">
                        ${company?.street_pobox && company?.street_pobox !== 'null' ? company.street_pobox + ', ' : ''}
                        ${company?.street_no    && company?.street_no    !== 'null' ? company.street_no    + ', ' : ''}
                        ${company?.address      && company?.address      !== 'null' ? company.address             : ''}
                      </div>
                      <div class="company-address" style="font-size:10px;text-align:center;">
                        ${company?.city         && company?.city         !== 'null' ? company.city         + ', ' : ''}
                        ${company?.state_name   && company?.state_name   !== 'null' ? company.state_name   + ', ' : ''}
                        ${company?.country_name && company?.country_name !== 'null' ? company.country_name + ' - ' : ''}
                        ${company?.zip_code     && company?.zip_code     !== 'null' ? company.zip_code            : ''}
                      </div>
                      <div class="company-address" style="font-size:10px;text-align:center;">
                        GSTIN: ${company?.vat_no || ""}${company?.pan_no ? ' | PAN: ' + company.pan_no : ''}
                      </div>
                      <div class="company-address" style="font-size:10px;margin-top:4px;text-align:center;">
                        Email: ${companyEmail}
                      </div>
                    </div>
                  </td>
                  <td style="border:none;vertical-align:bottom;width:20%;text-align:right;">
                    <div class="quotation-title" style="font-size:18px;font-weight:bold;letter-spacing:2px;margin-bottom:5px;">
                      QUOTATION
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ── META INFO ── -->
       <tr>
  <!-- LEFT COLUMN: BILL TO + Quotation # and Place Of Supply -->
  <td colspan="2" style="vertical-align:top;padding:4px 5px;">
    <table style="width:100%;border-collapse:collapse;">
      <!-- BILL TO HEADER -->
      <tr>
        <td colspan="2" style="border:none;padding:2px 0;font-weight:bold;letter-spacing:1px;color:#333;">To:</td>
      </tr>
      <!-- BILL TO VALUE -->
      <tr>
        <td colspan="2" style="border:none;padding:2px 0;font-size:11px;">
  <strong>${vendor?.name || ""}</strong>
  <div style="font-size:9px;color:#333;margin-top:2px;line-height:1.6;">
    ${vendor?.billing_address_obj?.address ? `<span style="color:#000;font-weight:bold;">Address:</span> ${vendor.billing_address_obj.address || ''}<br>` : ''}

    ${(vendor?.billing_address_obj?.city_name || vendor?.billing_address_obj?.state_name) ? `
      ${vendor?.billing_address_obj?.city_name ? `<span style="color:#000;font-weight:bold;">City:</span> ${vendor.billing_address_obj.city_name || ''}` : ''}
      ${vendor?.billing_address_obj?.city_name && vendor?.billing_address_obj?.state_name ? `&nbsp;&nbsp;` : ''}
      ${vendor?.billing_address_obj?.state_name ? `<span style="color:#000;font-weight:bold;">State:</span> ${vendor.billing_address_obj.state_name || ''}` : ''}
      <br>` : ''}

    ${vendor?.billing_address_obj?.zip_code ? `<span style="color:#000;font-weight:bold;">Pin Code:</span> ${vendor.billing_address_obj.zip_code || ''}<br>` : ''}

    ${(vendor?.contactPersons?.[0]?.name || vendor?.contactPersons?.[0]?.mobile || vendor?.mobile) ? `
  <span style="color:#000;font-weight:bold;">Contact Person / Mobile:</span> 
  ${vendor?.contactPersons?.[0]?.name || ''}
  ${(vendor?.contactPersons?.[0]?.name && (vendor?.contactPersons?.[0]?.mobile || vendor?.mobile)) ? ` / ` : ''}
  ${vendor?.contactPersons?.[0]?.mobile || vendor?.mobile || ''}
` : ''}
</div>
</td>
      </tr>
    


    </table>
  </td>
  
  <!-- RIGHT COLUMN: Quotation Date, Sales Person details -->
  <td colspan="${8 + imageColspan}" style="vertical-align:top;padding:4px 5px;">
    <table style="width:100%;border-collapse:collapse;">
      <!-- Quotation # -->
      <tr>
        <td style="border:none;padding:2px 0;width:120px;color:#666;">Quotation #</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${salesQuotation.quotation_no || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;width:120px;color:#666;">Quotation Date</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${formatDate(salesQuotation.quotation_date) || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;color:#666;">Executive</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${salesQuotation.buyer?.name || ""}</strong></td>
      </tr>
      <tr>
        <td style="border:none;padding:2px 0;color:#666;">Executive Mobile:</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${salesQuotation.buyer?.mobile_no || ""}</strong></td>
      </tr>
<tr>
  <td style="border:none;padding:2px 0;color:#666;vertical-align:top;">Executive Email</td>
  <td style="border:none;padding:2px 0;color:#666;vertical-align:top;">: <strong>${salesQuotation.buyer?.email_id ? salesQuotation.buyer.email_id.replace('@', '@<wbr>') : ""}</strong></td>
</tr>
    </table>
  </td>
</tr>

<!-- ── GST NO ── -->
<tr>
  <td colspan="${headerColspan}" style="padding:4px 5px;">
    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="border:none;padding:2px 0;width:120px;color:#666;">GST No</td>
        <td style="border:none;padding:2px 0;color:#666;">: <strong>${vendor?.vat_no || ""}</strong></td>
      </tr>
    </table>
  </td>
</tr>

          <!-- ── ITEMS TABLE HEADER ── -->
          <tr class="bg-gray">
            <th style="width:3%;padding:6px 2px;">#</th>
            <th style="width:${enable_product_image == 1 ? '43%' : '41%'};padding:6px 2px;">Item &amp; Description / Brand</th>
            <th style="width:6%;padding:6px 2px;">Qty</th>
            <th style="width:10%;padding:6px 2px;">MRP</th>
            <th style="width:10%;padding:6px 2px;">Dis.Price</th>
            <th style="width:10%;padding:6px 2px;">Grand Total</th>
          </tr>

          <!-- ── ITEM ROWS ── -->
          ${itemRows}

         <!-- ── TOTALS ROW + SUMMARY () ── -->
          <tr class="totals-row">
  <td colspan="${itemColspan_start}" style="text-align:right;padding:6px 4px;">Total</td>
  <td style="text-align:center;padding:6px 4px;">${totalQty.toFixed(2)}</td>
  <td style="text-align:right;padding:6px 4px;"></td>
  <td style="text-align:right;padding:6px 4px;"></td>
  <td style="text-align:right;padding:6px 4px;">${formatCurrency(total_rate_after_discount)}</td>
</tr>
<tr>
    <td colspan="${leftColspan}" style="padding:8px 10px 15px 10px;border:none;border-right:1px solid #ddd;"></td>
    <td colspan="${rightColspan}" style="padding:8px 10px 15px 10px;border:none;">
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Total MRP</span>
        <span style="font-size:10px;">${formatCurrency(total_mrp_amount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Total Discount ( - )</span>
        <span style="font-size:10px;">${formatCurrency(total_mrp_amount - total_rate_after_discount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Price After Discount</span>
        <span style="font-size:10px;">${formatCurrency(total_rate_after_discount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;border-bottom:1px solid #ddd;padding-bottom:4px;">
        <span style="font-size:10px;">Gst</span>
        <span style="font-size:10px;">${formatCurrency(parseFloat(salesQuotation.tax) || 0)}</span>
      </div>
 
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:10px;">
        <span style="font-size:10px;">Rounding</span>
        <span style="font-size:10px;">${formatCurrency(salesQuotation.round_off || 0)}</span>
      </div>
      <div style="border:1px solid #b16e6e;border-radius:3px;margin-top:6px;">
        <div style="display:flex;justify-content:space-between;padding:6px 10px;
                    font-weight:bold;border-bottom:1px solid #b16e6e;background-color:#fde8e8;">
          <span style="font-size:11px;">Nett Total</span>
          <span style="font-size:11px;">₹${formatCurrency( (parseFloat(total_rate_after_discount) || 0) + (parseFloat(salesQuotation.tax) || 0) + (parseFloat(salesQuotation.freight) || 0) )}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:6px 10px;">
          <span style="font-size:10px;">Total In Words</span>
          <span style="font-size:9px;font-weight:bold;text-align:right;max-width:65%;word-wrap:break-word;">Indian Rupees ${convertNumberToWordsIndian((parseFloat(total_rate_after_discount) || 0) + (parseFloat(salesQuotation.tax) || 0) + (parseFloat(salesQuotation.freight) || 0))}</span>
        </div>
      </div>
    </td>
  </tr>
    

          ${bankAndFooterHtml('#929191')}

        </table>
      </body>
      </html>`;
    }

    const pdfBuffer = await generatePDFNew(html, headerImage, footerImage, res);

  } catch (err) {
    console.error("generateSalesQuotationPDF error:", err);
    return res.status(500).json({ error: "Failed to generate Sales Quotation PDF" });
  }
}

function convertNumberToWordsIndian(amount) {
  const num = parseFloat(amount || 0);
  if (num === 0) return "Zero Only";
  
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  
  function convertToWords(n) {
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + ones[n % 10] : "");
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 !== 0 ? " " + convertToWords(n % 100) : "");
    if (n < 100000) return convertToWords(Math.floor(n / 1000)) + " Thousand" + (n % 1000 !== 0 ? " " + convertToWords(n % 1000) : "");
    if (n < 10000000) return convertToWords(Math.floor(n / 100000)) + " Lakh" + (n % 100000 !== 0 ? " " + convertToWords(n % 100000) : "");
    return convertToWords(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 !== 0 ? " " + convertToWords(n % 10000000) : "");
  }
  
  const [rupees, paise] = num.toFixed(2).split(".");
  const rupeesInt = parseInt(rupees);
  const paiseInt = parseInt(paise);
  
  let words = convertToWords(rupeesInt) + " Rupees";
  
  if (paiseInt > 0) {
    words += " and " + convertToWords(paiseInt) + " Paise";
  }
  
  return words + " Only";
}



async function generateHTMLContent(
  salesQuotation,
  vendor,
  branch_details,
  enable_product_image,
  imageSrc,
  headerImage
) {
  // console.log("vendor", vendor);

  const formatCurrency = (amount) => {
    return amount ? parseFloat(amount).toFixed(3) : "0.000";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB");
  };

  // Format addresses properly with line breaks
  const formatAddress = (address) => {
    if (!address) return "";
    // Replace commas with line breaks for better formatting
    return address
      .split(",")
      .map((line) => line.trim())
      .filter((line) => line)
      .join("<br>");
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 0;
      padding: 20px;
      color: #333;
      font-size: 12px;
    }
    .header {
      text-align: center;
      margin-bottom: 20px;
      padding: 10px 0;
      width: 100%;
    }
    .header-image {
      text-align: center;
      margin-bottom: 10px;
      width: 100%;
    }
    .header-image img {
      width: 100%;
      max-width: 100%;
      height: auto;
    }
    .header-title {
      font-size: 20px;
      margin: 10px 0;
      color: #2c3e50;
      text-transform: uppercase;
      position: relative;
      display: inline-block;
      padding: 0 20px;
    }
    .header-title:before,
    .header-title:after {
      content: '';
      position: absolute;
      top: 50%;
      width: 200px;
      height: 1px;
      background-color: #a3a6a8ff;
    }
    .header-title:before {
      right: 100%;
      margin-right: 10px;
    }
    .header-title:after {
      left: 100%;
      margin-left: 10px;
    }
    .main-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 15px;
    }
    .left-column {
      width: 60%;
    }
    .right-column {
      width: 35%;
    }
    .address-row {
      margin-bottom: 10px;
      padding: 8px;
    }
    .address-title {
      font-weight: bold;
      margin-bottom: 5px;
      color: #2c3e50;
      font-size: 11px;
    }
    .address-content {
      font-size: 11px;
      line-height: 1.4;
    }
    .company-name {
      font-weight: bold;
      margin-bottom: 3px;
    }
    .contact-person {
      margin-bottom: 3px;
    }
    .address-lines {
      margin-bottom: 3px;
    }
    .customer-id {
      font-size: 10px;
      color: #666;
      margin-top: 5px;
    }
    .estimation-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 15px;
    }
    .estimation-table th {
      background-color: #d1d3d4;
      color: #2c3e50;
      padding: 8px 10px;
      text-align: left;
      font-size: 11px;
      border: 1px solid #b1b3b5;
      font-weight: bold;
      width: 35%;
      white-space: nowrap;
    }
    .estimation-table td {
      padding: 8px 10px;
      border: 1px solid #ddd;
      font-size: 11px;
      background-color: #f8f9fa;
      width: 65%;
    }
    .subject-row {
      margin: 10px 0;
      padding: 8px;
    }
    .subject-title {
      font-weight: bold;
      margin-bottom: 5px;
      color: #2c3e50;
      font-size: 11px;
    }
    .subject-content {
      font-size: 11px;
      line-height: 1.3;
    }
     .items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
    }
    .items-table th {
      background-color: #f8f9fa;
      color: #2c3e50;
      padding: 8px 6px;
      font-size: 10px;
      border: 1px solid #ddd;
      font-weight: bold;
      vertical-align: middle;
    }
    .items-table td {
      padding: 6px;
      border: 1px solid #ddd;
      font-size: 10px;
      vertical-align: top;
    }
    .items-table tr:nth-child(even) {
      background-color: #f8f9fa;
    }
    .two-column-layout {
      display: flex;
      margin-top: 20px;
      gap: 20px;
    }
    .left-message-column {
      flex: 1;
    }
    .right-summary-column {
      flex: 1;
    }
    .looking-forward {
      padding: 15px;
      height: fit-content;
    }
    .looking-forward p {
      margin: 0;
      font-style: italic;
      font-size: 11px;
    }
    .summary-section {
      padding: 15px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      border-bottom: 1px solid #eee;
    }
    .summary-row:last-child {
      border-bottom: none;
      font-weight: bold;
      font-size: 11px;
    }
    .total-in-words {
      margin-top: 10px;
      padding: 8px;
      background-color: #f8f9fa;
      font-size: 10px;
      font-style: italic;
    }
    .terms-conditions {
      margin-top: 20px;
      padding: 12px;
    }
    .terms-conditions h3 {
      margin: 0 0 8px 0;
      font-size: 11px;
      color: #2c3e50;
    }
    .terms-content {
      font-size: 10px;
      line-height: 1.4;
    }
    .custom-terms {
      font-size: 10px;
      line-height: 1.4;
    }
    .text-right {
      text-align: right;
    }
    .text-center {
      text-align: center;
    }
    .text-left {
      text-align: left;
    }
    .text-middle {
      text-align: center;
      vertical-align: middle;
    }
    .bolder {
      font-weight: bold;
    }
    .item-name {
      font-weight: bold;
      margin-bottom: 2px;
    }
    .technical-specification {
      font-size: 9px;
      color: #555;
      line-height: 1.3;
      margin-top: 2px;
    }
  </style>
</head>
<body>
  <div class="header">
   <!-- <div class="header-image">
      <img src="data:image/png;base64,${headerImage}" alt="Company Header" />
    </div>-->
    <div class="header-title">ESTIMATE</div>
  </div>

  <div class="main-section">
    <!-- Left Column - Bill To and Ship To -->
    <div class="left-column">
      <!-- Bill To Section -->
      <div class="address-row">
        <div class="address-title">Bill To</div>
        <div class="address-content">
          <div class="company-name">${vendor?.name}</div>
          <div class="contact-person">${vendor.contactPersons?.[0]?.name}</div>
          <div class="address-lines">${
            formatAddress(vendor.billing_address) || ""
          }</div>
          <div class="customer-id">Customer ID: ${
            salesQuotation.customer_id
          }</div>
        </div>
      </div>
      
      <!-- Ship To Section -->
      <div class="address-row">
        <div class="address-title">Ship To</div>
        <div class="address-content">
          <div class="company-name">${vendor?.name}</div>
          <div class="address-lines">${
            formatAddress(vendor.shipping_address) ||
            formatAddress(vendor.billing_address)
          }</div>
        </div>
      </div>
    </div>
    
    <!-- Right Column - Estimation Details Table -->
    <div class="right-column">
      <table class="estimation-table">
        <tr>
          <th>Estimation No</th>
          <td>${salesQuotation.quotation_no || ""}</td>
        </tr>
        <tr>
          <th>Estimation Date</th>
          <td>${formatDate(salesQuotation.quotation_date)}</td>
        </tr>
        <tr>
          <th>Expiry Date</th>
          <td>${
            formatDate(salesQuotation.valid_until) ||
            formatDate(salesQuotation.due_date) ||
            "N/A"
          }</td>
        </tr>
        <tr>
          <th>Sales Person</th>
          <td>${salesQuotation.buyer?.name || ""}</td>
        </tr>
      </table>
    </div>
  </div>

  <!-- Subject Section -->
  <div class="subject-row">
    <div class="subject-title">Subject</div>
    <div class="subject-content">Estimate For ${
      salesQuotation?.project_name || ""
    }</div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
       <th style="width: 5%;" class="text-middle">#</th>
         <th style="width: 15%;" class="text-left">Item Code</th>
        <th style="width: 55%;" class="text-left">Item & Description</th>
      
        <th style="width: 10%;" class="text-middle">Qty</th>
        <th style="width: 15%;" class="text-middle">Rate</th>
        <th style="width: 15%;" class="text-middle">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${salesQuotation.items
        .map(
          (item, index) => `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td class="text-left">${item.hsn_code || item.item_no || ""}</td>
          <td class="text-left">
            <div class="item-name">${item.item_name || ""}</div>
            ${
              item.technical_specification
                ? `
              <div class="technical-specification">${item.technical_specification}</div>
            `
                : ""
            }
          </td>
          
          <td class="text-right">${
            item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"
          } ${item.uom_name || ""}</td>
          <td class="text-right">${formatCurrency(item.unit_price)}</td>
          <td class="text-right">${formatCurrency(item.total)}</td>
        </tr>
      `
        )
        .join("")}
    </tbody>
  </table>

  <div class="two-column-layout">
    <!-- Left Column - Looking Forward Message -->
    <div class="left-message-column">
      <div class="looking-forward">
        <p>Looking forward to your business.</p>
      </div>
    </div>
    
    <!-- Right Column - Total Calculations -->
    <div class="right-summary-column">
      <div class="summary-section">
        <div class="summary-row">
          <span>Sub Total:</span>
          <span>${salesQuotation.currency?.symbol || ""} ${formatCurrency(
    salesQuotation.sub_total
  )}</span>
        </div>
        ${
          salesQuotation.discount
            ? `
        <div class="summary-row">
          <span>Discount:</span>
          <span>${salesQuotation.currency?.symbol || ""} ${formatCurrency(
                salesQuotation.discount
              )}</span>
        </div>
        `
            : ""
        }
        ${
          salesQuotation.tax
            ? `
        <div class="summary-row">
          <span>Tax:</span>
          <span>${salesQuotation.currency?.symbol || ""} ${formatCurrency(
                salesQuotation.tax
              )}</span>
        </div>
        `
            : ""
        }
        
        <div class="summary-row">
          <span>Adjustment:</span>
          <span>${salesQuotation.currency?.symbol || ""} ${formatCurrency(
    salesQuotation.round_off
  )}</span>
        </div>
      
        ${
          salesQuotation.freight
            ? `
        <div class="summary-row">
          <span>Freight Charges:</span>
          <span>${salesQuotation.currency?.symbol || ""} ${formatCurrency(
                salesQuotation.freight
              )}</span>
        </div>
        `
            : ""
        }
        <div class="summary-row">
          <span class="bolder">Total Amount:</span>
          <span class="bolder">${
            salesQuotation.currency?.symbol || ""
          } ${formatCurrency(salesQuotation.total)}</span>
        </div>
      </div>
      
      <!-- Total in Words -->
      <div class="total-in-words">
        <strong>Total in Words:</strong><br>
        ${numberToWords(parseFloat(salesQuotation.total || 0))}
      </div>
    </div>
  </div>

  <div class="terms-conditions">
    <h3>Terms & Conditions</h3>
    <div class="terms-content">
      ${
        salesQuotation.terms_conditions
          ? `
        <div class="custom-terms">
          ${salesQuotation.terms_conditions}
        </div>
      `
          : `
        <p>
          Estimated delivery: ${salesQuotation.delivery_days || "10-20"} days | 
          Payment terms: ${
            salesQuotation.payment_terms?.name || "100% advance with Order"
          } | 
          Shipping terms: ${salesQuotation.shipping_terms || "Via Aramex"} | 
          Currency: ${salesQuotation.currency?.name || "OMR"}
        </p>
        ${
          salesQuotation.remarks
            ? `<p><strong>Remarks:</strong> ${salesQuotation.remarks}</p>`
            : ""
        }
      `
      }
    </div>
  </div>

</body>
</html>`;
}


async function generateSalesOrderPDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null; // <-- declare here so it's visible everywhere
  let branch_details = null; // <-- declare here so it's visible everywhere

  //
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request

  console.log("document_id:", document_id); // <== Add this
  const salesOrder = await SalesOrder.getById(document_id, req);
  console.log("salesOrder:", JSON.stringify(salesOrder, null, 2));

  //const salesOrder = await SalesOrder.getById(document_id, req);
  console.log("salesOrder:", JSON.stringify(salesOrder, null, 2));

  if (salesOrder) {
    const buyer = await Employee.getById(salesOrder.sales_emp_id, req);
    salesOrder.buyer = buyer;
    const owner = await Employee.getById(salesOrder.owner_id, req);
    vendor = await BusinessPartner.getById(salesOrder.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(
      salesOrder.customer_id,
      req
    );
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(
      salesOrder.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(salesOrder.bp_project_id, req);
    salesOrder.owner = owner;
    salesOrder.vendor = vendor;
    salesOrder.bp_project = bp_project;
    salesOrder.payment_terms = await PaymentTerm.getById(
      salesOrder.payment_term_id,
      req
    );
    const items = await SalesOrderItems.getByOrderId(
      document_id,
      salesOrder.revision_id,
      req
    );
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
      const accounts = await ChartAccount.getById(
        element.inventory_account_id,
        req
      );
      element.accounts = accounts || [];
    }
    salesOrder.items = items;
    const attachments_list = await Files.getByParentId(
      "sales_order",
      document_id,
      req
    );
    salesOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges(
      "sales_order",
      document_id,
      req
    );
    salesOrder.freight_charges = freight_charges;

    branch_details = await Branch.getById(salesOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(
        branch_details.company_id,
        req
      );
    }
    salesOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", salesOrder.id, req);

    // salesOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", salesOrder.id, req);
    // salesOrder.authorizer = Authorizer;

    salesOrder.currency = await Currency.getById(salesOrder.currency_id, req);
  }
  const reportData = salesOrder;
  const items = salesOrder?.items; // A
  const company = salesOrder?.company;
  const headerImageUrl = company?.pdf_header_file || "";
  const footerImageUrl = company?.pdf_footer_file || "";

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  //console.log("reportData:",reportData);return;
  try {
    const totalQty = salesOrder.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- SALES ORDERS PDF HTML - Structured like Job Transmittal -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SALES ORDERS</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Order No</td>
          <td>: ${salesOrder.order_no || ""}</td>
          <td class="label">Order Date</td>
          <td>: ${formatDate(salesOrder.order_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer</td>
          <td>: ${salesOrder.customer_id || ""}</td>
          <td class="label">Customer Name</td>
          <td>: ${salesOrder.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Contact Person</td>
          <td>: ${vendor.contactPersons?.[0]?.name || ""}</td>
          
          <td class="label">Customer Ref No</td>
          <td>: ${salesOrder.customer_ref_no || ""}</td>
        </tr>
        <tr>
          <td class="label">Type</td>
          <td>: ${salesOrder.sales_type || ""}</td>
          <td class="label">Project Name</td>
          <td>: ${salesOrder.project_name || ""}</td>
        </tr>
         <tr>
          <td class="label">Bid/Not Bid</td>
          <td>: ${salesOrder.is_bid || ""}</td>
          <td class="label">Payment Terms</td>
          <td>: ${salesOrder.payment_terms?.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Currency</td>
          <td>: ${salesOrder.currency?.name || ""}</td>
          <td class="label">Branch</td>
          <td>: ${branch_details?.branch_name || ""}</td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>

<!-- Sales Order Items Table -->

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 6%">
    <col style="width: 6%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 6%">
    <col style="width: 10%">
    <col style="width: 10%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Tax Code</th>
      <th>Tax Rate</th>
      <th>Cost Center</th>
      <th>Warehouse</th>
      <th>Total Amt</th>
    </tr>
  </thead>
  <tbody>
    ${salesOrder.items
      .map((item, index) => {
        const isLastItem = index === salesOrder.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid black"
          : "1px solid transparent";

        return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          index + 1
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_no || ""
        }</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.uom_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"}
          </td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.unit_price ? parseFloat(item.unit_price).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${
          item.cost_center_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.warehouse_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.total ? parseFloat(item.total).toFixed(3) : "0.000"
        }</td>
        </tr>
      `;
      })
      .join("")}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align: right; border-top:1px solid black;">Total:</td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesOrder.items
          .reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0)
          .toFixed(3)}
      </td>
       <td colspan="5" style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesOrder.items
          .reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)
          .toFixed(3)}
      </td>
     
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${
              salesOrder.remarks || ""
            }</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Before Discount:</b></div><div style="text-align: right;">${
              salesOrder.sub_total
                ? parseFloat(salesOrder.sub_total).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Discount:</b></div><div style="text-align: right;">${
              salesOrder.discount
                ? parseFloat(salesOrder.discount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Gross Amount:</b></div><div style="text-align: right;">${
              salesOrder.gross_amount
                ? parseFloat(salesOrder.gross_amount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Freight:</b></div><div style="text-align: right;">${
              salesOrder.freight
                ? parseFloat(salesOrder.freight).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex;  border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Tax:</b></div><div style="text-align: right;">${
              salesOrder.tax ? parseFloat(salesOrder.tax).toFixed(3) : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black;  padding: 4px;">
            <div style="flex: 1;"><b>Round Off:</b></div><div style="text-align: right;">${
              salesOrder.round_off
                ? parseFloat(salesOrder.round_off).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total:</b></div><div style="text-align: right;">${
              salesOrder.total
                ? parseFloat(salesOrder.total).toFixed(3)
                : "0.000"
            }</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Footer Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width:15%;">Sales Employee</td>
          <td style="width:25%;">: <b>${salesOrder.buyer?.name || ""}</b></td>
          <td style="width:15%;">Owner</td>
          <td style="width:25%;">: <b>${salesOrder.owner?.name || ""}</b></td>
        </tr>
      
      </table>
    </td>
  </tr>
</table>

`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_quotation.pdf"
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error("Error generating Sales Quotation PDF:", error);
    res.status(500).json({ error: "Failed to generate Sales Quotation PDF" });
  }
}


async function generateSalesDeliveryPDF_new(req, res) {
  const document_id = req.body.document_id;

  const salesDelivery = await SalesDelivery.getById(document_id, req);

  if (salesDelivery) {
    // Fetch buyer and owner
    const buyer = await Employee.getById(salesDelivery.sales_emp_id, req);
    salesDelivery.buyer = buyer;

    const owner = await Employee.getById(salesDelivery.owner_id, req);
    salesDelivery.owner = owner;

    // Fetch customer details
    const customer = await BusinessPartner.getById(
      salesDelivery.customer_id,
      req
    );
    const billing = await BusinesspartnerAddress.getByBpId(
      salesDelivery.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (billing) {
      billing_address = billing[0]?.address;
    }
    customer.billing_address = billing_address;

    // Fetch contact persons for customer
    const contactPersons = await BPContactPerson.getByBpId(
      salesDelivery.customer_id,
      req
    );
    customer.contactPersons = contactPersons;

    // Fetch project
    const project = await BpProject.getById(salesDelivery.bp_project_id, req);

    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(
      salesDelivery.payment_term_id,
      req
    );

    salesDelivery.customer = customer;
    salesDelivery.project = project;
    salesDelivery.payment_terms = payment_terms;

    // Fetch items
    const items = await SalesDeliveryItems.getByDeliveryId(document_id, req);

    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const tax = await TaxGroups.getById(element.tax_code, req);
      element.tax_name = tax?.name;
      element.tax_rate = tax?.rate || 0;
      const cost_center = await CostCenter.getById(element.cost_center_id, req);
      element.cost_center_name = cost_center?.name;
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.name;
    }
    salesDelivery.items = items;

    // Calculate totals
    const totals = {
      quantity: items.reduce(
        (sum, item) => sum + (parseFloat(item.quantity) || 0),
        0
      ),
      unit_price: items.reduce(
        (sum, item) => sum + (parseFloat(item.unit_price) || 0),
        0
      ),
      taxableValue: items.reduce(
        (sum, item) => sum + (parseFloat(item.taxable_value) || 0),
        0
      ),
      taxAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.tax_amount) || 0),
        0
      ),
      discount: items.reduce(
        (sum, item) => sum + (parseFloat(item.discount) || 0),
        0
      ),
      total: items.reduce(
        (sum, item) => sum + (parseFloat(item.total) || 0),
        0
      ),
      totalAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.total_amount) || 0),
        0
      ),
    };

    // Fetch company details with header/footer images
    const branch = await Branch.getById(salesDelivery.branch_id, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    salesDelivery.company = company;

    // Fetch authorizer details (if needed)
    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Sales Delivery", salesDelivery.id, req);
    // salesDelivery.approvedBy = inboxAuthorizer;
    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Sales Delivery", salesDelivery.id, req);
    // salesDelivery.authorizer = Authorizer;

    // Fetch currency
    salesDelivery.currency = await Currency.getById(
      salesDelivery.currency_id,
      req
    );

    // Prepare report data
    const reportData = salesDelivery;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl
      ? fs.readFileSync(headerImageUrl, "base64")
      : "";
    let footerImage = footerImageUrl
      ? fs.readFileSync(footerImageUrl, "base64")
      : "";

    try {
      // Generate HTML content using the same structure as sales invoice
      let htmlContent = generateSalesDeliveryHTML(reportData, totals);

      // Use your existing generatePDF function
      const pdfBuffer = await generatePDF(
        htmlContent,
        headerImage,
        footerImage,
        true
      );

      // Send PDF as response
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        "download; filename=sales_delivery.pdf"
      );
      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
      return;
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  } else {
    return res.status(404).json({ message: "Sales Delivery not found" });
  }
}

const generateSalesDeliveryHTML = (reportData, totals) => {
  // Calculate average tax rate
  const avgTax =
    totals.taxableValue > 0
      ? ((totals.taxAmount / totals.taxableValue) * 100).toFixed(1)
      : 0;

  let itemCounter = 1;
  const itemsHTML = reportData.items
    .map((item) => {
      return `
    <tr>
      <td style="border-bottom: 1px solid transparent;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent;">${
        item.item_no || ""
      }</td>
      <td style="border-bottom: 1px solid transparent;">${
        item.item_name || ""
      }</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${formatNumber(
        item.quantity
      )}</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${
        item.uom_name || ""
      }</td>
    </tr>
  `;
    })
    .join("");

  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 20 - itemsCount);

  const emptyRowsHTML = Array.from(
    { length: emptyRowsNeeded },
    () => `
    <tr>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">&nbsp;</td>
    </tr>
  `
  ).join("");

  const deliveryDetails = `
    <tr>
      <td width="24%">Delivery Note No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.delivery_no || ""}</b></td>
      <td width="26%">Delivery Note Date <span style="float:right">:</span></td>
      <td width="25%"><b>${formatDate(reportData.delivery_date)}</b></td>
    </tr>
    <!--<tr>
      <td>Due Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.due_date)}</td>
      <td>MAZAIN VATIN <span style="float:right">:</span></td>
      <td></td>
    </tr>-->
    <tr>
      <td>Customer Ref <span style="float:right">:</span></td>
      <td>${reportData.reference_no || ""}</td>
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ""}</td>
    </tr>
    <tr>
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ""}</td>
      <td>Delivery Location <span style="float:right">:</span></td>
      <td>${reportData.delivery_location || ""}</td>
    </tr>
  `;

  // Main HTML - Keeping original structure but maximizing space
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px;"><b>DELIVERY ORDER</b></div>
        
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width:100%">
          <tbody>
            <tr>
              <td colspan="5" style="vertical-align:top;padding:8px 0px 0px 8px;" width="40%">
                <b><u>Customer Details</u></b>
                <p><b>${reportData.customer?.name || ""}</b><br>
                  ${reportData.customer?.billing_address || ""}
                </p>
             <p style="margin: 5px 0;">
  <b>VATIN:</b> ${reportData.customer?.vat_no || ""}<br>

  <b>Kind Attn:</b> ${reportData.customer?.contactPersons?.[0]?.name || ""}
  &nbsp;&nbsp;&nbsp;
  <b>Ph:</b> ${reportData.customer?.contactPersons?.[0]?.mobile || ""}<br>

  <b>Email:</b> ${reportData.customer?.contactPersons?.[0]?.email || ""}
</p>

              </td>
              <td colspan="7" style="vertical-align:top;padding:0px;" width="60%">
                <table class="table inner-table" style="height:100%">
                  ${deliveryDetails}
                </table>
              </td>
            </tr>
            <tr>
              <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                Project Code/Name &nbsp; : &nbsp; ${
                  reportData.project?.code || ""
                } / ${reportData.project?.name || ""}
              </td>
            </tr>
          </tbody>
        </table>
        
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;border-collapse: collapse;">
          <thead>
            <tr>
              <th style="text-align:center;">Sl.<br>No</th>
              <th style="text-align:center;">Item Code</th>
              <th style="text-align:center;">Description</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:center;">UOM</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <!-- Final empty row -->
            <tr>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
            </tr>
          </tbody>
        
            <tr>
              <td colspan="3" class="text-center" style="border-top: 1px solid black;text-align:right;">Total</td>
              <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(
                totals.quantity
              )}</td>
              <td class="text-center" style="border-top: 1px solid black;"></td>
            </tr>
         
            <tfoot>
            <tr>
            <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
              <u><b>Remarks</b></u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                ${
                  reportData.narration ||
                  "Goods delivered as per agreed terms and conditions."
                }
              </div>
            </td>
            <td colspan="2" style="padding: 8px; vertical-align: middle; text-align: right;">
              <strong>E & O.E</strong>
            </td>
          </tr>
           </tfoot>
        </table>
        
        
      

            <!-- Company Name and Signature Section -->
        <div style="width:100%; margin-top: 10px; font-family: Arial, Helvetica, sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
            <!-- Left side: Received in Good Condition -->
            <div style="text-align: left;">
              <strong>Received in Good Condition</strong><br><br>
            </div>

          </div>
        </div>

        <!-- Company Name and Signature Section -->
        <div style="width:100%; margin-top: 10px; font-family: Arial, Helvetica, sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
       
            <!-- Center: Received By -->
           <div style="text-align: left;">
  <strong>Received By</strong>

  <div style="margin: 6px 0;">
    <!--${
      reportData.owner?.signature
        ? `
      <img src="data:image/png;base64,${getFilePath(
        reportData.owner.signature
      )}"
           width="100px"
           alt="User Sign">
    `
        : ""
    }-->
  </div>
<br><br><br>
  <p style="margin: 4px 0 0 0;">
   <!-- ${reportData.owner?.name || ""}-->
  </p>
</div>

            <!-- Right side: Company Name and Signature -->
            <div style="text-align: right;">
              For <strong>${
                reportData.company?.company_name || "Company Name"
              }</strong><br><br>
              <div style="border-top: 0px solid black; width: 200px; margin-top: 20px; display: inline-block;">
                &nbsp;
              </div><br>
              <span style="display: inline-block; margin-top: 5px;">
                Authorized Signature
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
};

async function generateSalesReturnPDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null; // <-- declare here so it's visible everywhere
  let branch_details = null; // <-- declare here so it's visible everywhere

  //
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const salesReturn = await SalesReturnRequest.getById(document_id, req);
  if (salesReturn) {
    const buyer = await Employee.getById(salesReturn.sales_emp_id, req);
    salesReturn.buyer = buyer;
    const owner = await Employee.getById(salesReturn.owner_id, req);
    vendor = await BusinessPartner.getById(salesReturn.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(
      salesReturn.customer_id,
      req
    );
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(
      salesReturn.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(salesReturn.bp_project_id, req);
    salesReturn.owner = owner;
    salesReturn.vendor = vendor;
    salesReturn.bp_project = bp_project;
    salesReturn.payment_terms = await PaymentTerm.getById(
      salesReturn.payment_term_id,
      req
    );
    const items = await SalesReturnRequestItems.getByReturnRequestId(
      document_id,
      req
    );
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
      const accounts = await ChartAccount.getById(
        element.inventory_account_id,
        req
      );
      element.accounts = accounts || [];
    }
    salesReturn.items = items;
    const attachments_list = await Files.getByParentId(
      "sales_return",
      document_id,
      req
    );
    salesReturn.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges(
      "sales_return",
      document_id,
      req
    );
    salesReturn.freight_charges = freight_charges;

    branch_details = await Branch.getById(salesReturn.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(
        branch_details.company_id,
        req
      );
    }
    salesReturn.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", salesReturn.id, req);

    // salesReturn.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", salesReturn.id, req);
    // salesReturn.authorizer = Authorizer;

    salesReturn.currency = await Currency.getById(salesReturn.currency_id, req);
  }
  const reportData = salesReturn;
  const items = salesReturn?.items; // A
  const company = salesReturn?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  //console.log("reportData:",reportData);return;
  try {
    const totalQty = salesReturn.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- SALES RETURN PDF HTML - Structured like Job Transmittal -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SALES RETURN</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Return No</td>
          <td>: ${salesReturn.return_no || ""}</td>
          <td class="label">Return Date</td>
          <td>: ${formatDate(salesReturn.return_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer</td>
          <td>: ${salesReturn.customer_id || ""}</td>
          <td class="label">Customer Name</td>
          <td>: ${salesReturn.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Contact Person</td>
          <td>: ${vendor.contactPersons?.[0]?.name || ""}</td>
          
          <td class="label">Customer Ref No</td>
          <td>: ${salesReturn.customer_ref_no || ""}</td>
        </tr>
        <tr>
          <td class="label">Type</td>
          <td>: ${salesReturn.sales_type || ""}</td>
          <td class="label">Project Name</td>
          <td>: ${salesReturn.project_name || ""}</td>
        </tr>
         <tr>
          <td class="label">Bid/Not Bid</td>
          <td>: ${salesReturn.is_bid || ""}</td>
          <td class="label">Payment Terms</td>
          <td>: ${salesReturn.payment_terms?.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Currency</td>
          <td>: ${salesReturn.currency?.name || ""}</td>
          <td class="label">Branch</td>
          <td>: ${branch_details?.branch_name || ""}</td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>

<!-- Sales Enquiry Items Table -->

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 6%">
    <col style="width: 6%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 6%">
    <col style="width: 10%">
    <col style="width: 10%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Tax Code</th>
      <th>Tax Rate</th>
      <th>Cost Center</th>
      <th>Warehouse</th>
      <th>Total Amt</th>
    </tr>
  </thead>
  <tbody>
    ${salesReturn.items
      .map((item, index) => {
        const isLastItem = index === salesReturn.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid black"
          : "1px solid transparent";

        return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          index + 1
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_no || ""
        }</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.uom_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"}
          </td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.unit_price ? parseFloat(item.unit_price).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${
          item.cost_center_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.warehouse_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.total ? parseFloat(item.total).toFixed(3) : "0.000"
        }</td>
        </tr>
      `;
      })
      .join("")}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align: right; border-top:1px solid black;">Total:</td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesReturn.items
          .reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0)
          .toFixed(3)}
      </td>
       <td colspan="5" style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesReturn.items
          .reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)
          .toFixed(3)}
      </td>
     
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${
              salesReturn.remarks || ""
            }</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Before Discount:</b></div><div style="text-align: right;">${
              salesReturn.sub_total
                ? parseFloat(salesReturn.sub_total).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Discount:</b></div><div style="text-align: right;">${
              salesReturn.discount
                ? parseFloat(salesReturn.discount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Gross Amount:</b></div><div style="text-align: right;">${
              salesReturn.gross_amount
                ? parseFloat(salesReturn.gross_amount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Freight:</b></div><div style="text-align: right;">${
              salesReturn.freight
                ? parseFloat(salesReturn.freight).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex;  border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Tax:</b></div><div style="text-align: right;">${
              salesReturn.tax ? parseFloat(salesReturn.tax).toFixed(3) : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black;  padding: 4px;">
            <div style="flex: 1;"><b>Round Off:</b></div><div style="text-align: right;">${
              salesReturn.round_off
                ? parseFloat(salesReturn.round_off).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total:</b></div><div style="text-align: right;">${
              salesReturn.total
                ? parseFloat(salesReturn.total).toFixed(3)
                : "0.000"
            }</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Footer Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width:15%;">Sales Employee</td>
          <td style="width:25%;">: <b>${salesReturn.buyer?.name || ""}</b></td>
          <td style="width:15%;">Owner</td>
          <td style="width:25%;">: <b>${salesReturn.owner?.name || ""}</b></td>
        </tr>
      
      </table>
    </td>
  </tr>
</table>

`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_return.pdf"
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error("Error generating Sales Return PDF:", error);
    res.status(500).json({ error: "Failed to generate Sales Return PDF" });
  }
}

async function generateSalesInvoicePDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null; // <-- declare here so it's visible everywhere
  let branch_details = null; // <-- declare here so it's visible everywhere

  //
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const salesInvoice = await SalesInvoice.getById(document_id, req);
  if (salesInvoice) {
    const buyer = await Employee.getById(salesInvoice.sales_emp_id, req);
    salesInvoice.buyer = buyer;
    const owner = await Employee.getById(salesInvoice.owner_id, req);
    vendor = await BusinessPartner.getById(salesInvoice.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(
      salesInvoice.customer_id,
      req
    );
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(
      salesInvoice.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(salesInvoice.bp_project_id, req);
    salesInvoice.owner = owner;
    salesInvoice.vendor = vendor;
    salesInvoice.bp_project = bp_project;
    salesInvoice.payment_terms = await PaymentTerm.getById(
      salesInvoice.payment_term_id,
      req
    );
    const items = await SalesInvoiceItems.getByInvoiceId(document_id, req);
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
      const accounts = await ChartAccount.getById(
        element.inventory_account_id,
        req
      );
      element.accounts = accounts || [];
    }
    salesInvoice.items = items;
    const attachments_list = await Files.getByParentId(
      "sales_invoice",
      document_id,
      req
    );
    salesInvoice.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges(
      "sales_invoice",
      document_id,
      req
    );
    salesInvoice.freight_charges = freight_charges;

    branch_details = await Branch.getById(salesInvoice.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(
        branch_details.company_id,
        req
      );
    }
    salesInvoice.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", salesInvoice.id, req);

    // salesInvoice.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", salesInvoice.id, req);
    // salesInvoice.authorizer = Authorizer;

    salesInvoice.currency = await Currency.getById(
      salesInvoice.currency_id,
      req
    );
  }
  const reportData = salesInvoice;
  const items = salesInvoice?.items; // A
  const company = salesInvoice?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  //console.log("reportData:",reportData);return;
  try {
    const totalQty = salesInvoice.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- SALES INVOICE PDF HTML - Structured like Job Transmittal -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SALES INVOICE</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Invoice No</td>
          <td>: ${salesInvoice.invoice_no || ""}</td>
          <td class="label">Invoice Date</td>
          <td>: ${formatDate(salesInvoice.invoice_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer</td>
          <td>: ${salesInvoice.customer_id || ""}</td>
          <td class="label">Customer Name</td>
          <td>: ${salesInvoice.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Contact Person</td>
          <td>: ${vendor.contactPersons?.[0]?.name || ""}</td>
          
          <td class="label">Customer Ref No</td>
          <td>: ${salesInvoice.customer_ref_no || ""}</td>
        </tr>
        <tr>
          <td class="label">Type</td>
          <td>: ${salesInvoice.sales_type || ""}</td>
          <td class="label">Project Name</td>
          <td>: ${salesInvoice.project_name || ""}</td>
        </tr>
         <tr>
          <td class="label">Bid/Not Bid</td>
          <td>: ${salesInvoice.is_bid || ""}</td>
          <td class="label">Payment Terms</td>
          <td>: ${salesInvoice.payment_terms?.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Currency</td>
          <td>: ${salesInvoice.currency?.name || ""}</td>
          <td class="label">Branch</td>
          <td>: ${branch_details?.branch_name || ""}</td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>

<!-- Sales Enquiry Items Table -->

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 6%">
    <col style="width: 6%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 6%">
    <col style="width: 10%">
    <col style="width: 10%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Tax Code</th>
      <th>Tax Rate</th>
      <th>Cost Center</th>
      <th>Warehouse</th>
      <th>Total Amt</th>
    </tr>
  </thead>
  <tbody>
    ${salesInvoice.items
      .map((item, index) => {
        const isLastItem = index === salesInvoice.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid black"
          : "1px solid transparent";

        return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          index + 1
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_no || ""
        }</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.uom_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"}
          </td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.unit_price ? parseFloat(item.unit_price).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${
          item.cost_center_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.warehouse_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.total ? parseFloat(item.total).toFixed(3) : "0.000"
        }</td>
        </tr>
      `;
      })
      .join("")}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align: right; border-top:1px solid black;">Total:</td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesInvoice.items
          .reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0)
          .toFixed(3)}
      </td>
       <td colspan="5" style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesInvoice.items
          .reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)
          .toFixed(3)}
      </td>
     
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${
              salesInvoice.remarks || ""
            }</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Before Discount:</b></div><div style="text-align: right;">${
              salesInvoice.sub_total
                ? parseFloat(salesInvoice.sub_total).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Discount:</b></div><div style="text-align: right;">${
              salesInvoice.discount
                ? parseFloat(salesInvoice.discount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Gross Amount:</b></div><div style="text-align: right;">${
              salesInvoice.gross_amount
                ? parseFloat(salesInvoice.gross_amount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Freight:</b></div><div style="text-align: right;">${
              salesInvoice.freight
                ? parseFloat(salesInvoice.freight).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex;  border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Tax:</b></div><div style="text-align: right;">${
              salesInvoice.tax
                ? parseFloat(salesInvoice.tax).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black;  padding: 4px;">
            <div style="flex: 1;"><b>Round Off:</b></div><div style="text-align: right;">${
              salesInvoice.round_off
                ? parseFloat(salesInvoice.round_off).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total:</b></div><div style="text-align: right;">${
              salesInvoice.total
                ? parseFloat(salesInvoice.total).toFixed(3)
                : "0.000"
            }</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Footer Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width:15%;">Sales Employee</td>
          <td style="width:25%;">: <b>${salesInvoice.buyer?.name || ""}</b></td>
          <td style="width:15%;">Owner</td>
          <td style="width:25%;">: <b>${salesInvoice.owner?.name || ""}</b></td>
        </tr>
      
      </table>
    </td>
  </tr>
</table>

`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage, true);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_invoice.pdf"
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error("Error generating Sales Invoice PDF:", error);
    res.status(500).json({ error: "Failed to generate Sales Invoice PDF" });
  }
}

async function generateSalesCreditMemoPDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null; // <-- declare here so it's visible everywhere
  let branch_details = null; // <-- declare here so it's visible everywhere

  //
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const salesCreditMemo = await SalesCredit.getById(document_id, req);
  if (salesCreditMemo) {
    const buyer = await Employee.getById(salesCreditMemo.sales_emp_id, req);
    salesCreditMemo.buyer = buyer;
    const owner = await Employee.getById(salesCreditMemo.owner_id, req);
    vendor = await BusinessPartner.getById(salesCreditMemo.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(
      salesCreditMemo.customer_id,
      req
    );
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(
      salesCreditMemo.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (bill_addresses) {
      billing_address = bill_addresses[0]?.address;
    }
    vendor.billing_address = billing_address;
    const bp_project = await BpProject.getById(
      salesCreditMemo.bp_project_id,
      req
    );
    salesCreditMemo.owner = owner;
    salesCreditMemo.vendor = vendor;
    salesCreditMemo.bp_project = bp_project;
    salesCreditMemo.payment_terms = await PaymentTerm.getById(
      salesCreditMemo.payment_term_id,
      req
    );
    const items = await SalesCreditItems.getByInvoiceId(document_id, req);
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
      const accounts = await ChartAccount.getById(
        element.inventory_account_id,
        req
      );
      element.accounts = accounts || [];
    }
    salesCreditMemo.items = items;
    const attachments_list = await Files.getByParentId(
      "sales_credit",
      document_id,
      req
    );
    salesCreditMemo.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges(
      "sales_credit",
      document_id,
      req
    );
    salesCreditMemo.freight_charges = freight_charges;

    branch_details = await Branch.getById(salesCreditMemo.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(
        branch_details.company_id,
        req
      );
    }
    salesCreditMemo.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", salesCreditMemo.id, req);

    // salesCreditMemo.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", salesCreditMemo.id, req);
    // salesCreditMemo.authorizer = Authorizer;

    salesCreditMemo.currency = await Currency.getById(
      salesCreditMemo.currency_id,
      req
    );
  }
  const reportData = salesCreditMemo;
  const items = salesCreditMemo?.items; // A
  const company = salesCreditMemo?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  //console.log("reportData:",reportData);return;
  try {
    const totalQty = salesCreditMemo.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- SALES CREDIT MEMO PDF HTML - Structured like Job Transmittal -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SALES CREDIT MEMO</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Credit No</td>
          <td>: ${salesCreditMemo.credit_no || ""}</td>
          <td class="label">Credit Date</td>
          <td>: ${formatDate(salesCreditMemo.credit_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer</td>
          <td>: ${salesCreditMemo.customer_id || ""}</td>
          <td class="label">Customer Name</td>
          <td>: ${salesCreditMemo.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Contact Person</td>
          <td>: ${vendor.contactPersons?.[0]?.name || ""}</td>
          
          <td class="label">Customer Ref No</td>
          <td>: ${salesCreditMemo.customer_ref_no || ""}</td>
        </tr>
        <tr>
          <td class="label">Type</td>
          <td>: ${salesCreditMemo.sales_type || ""}</td>
          <td class="label">Project Name</td>
          <td>: ${salesCreditMemo.project_name || ""}</td>
        </tr>
         <tr>
          <td class="label">Bid/Not Bid</td>
          <td>: ${salesCreditMemo.is_bid || ""}</td>
          <td class="label">Payment Terms</td>
          <td>: ${salesCreditMemo.payment_terms?.name || ""}</td>
        </tr>
         <tr>
          <td class="label">Currency</td>
          <td>: ${salesCreditMemo.currency?.name || ""}</td>
          <td class="label">Branch</td>
          <td>: ${branch_details?.branch_name || ""}</td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>

<!-- Sales Enquiry Items Table -->

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 6%">
    <col style="width: 6%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 6%">
    <col style="width: 10%">
    <col style="width: 10%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Tax Code</th>
      <th>Tax Rate</th>
      <th>Cost Center</th>
      <th>Warehouse</th>
      <th>Total Amt</th>
    </tr>
  </thead>
  <tbody>
    ${salesCreditMemo.items
      .map((item, index) => {
        const isLastItem = index === salesCreditMemo.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid black"
          : "1px solid transparent";

        return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          index + 1
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_no || ""
        }</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.item_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${
          item.uom_name || ""
        }</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : "0.000"}
          </td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.unit_price ? parseFloat(item.unit_price).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : "0.000"
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${
          item.cost_center_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.warehouse_name || ""
        }</td>
          <td style="border-bottom: ${borderStyle}; text-align: right; padding-right: 8px; vertical-align: middle;">${
          item.total ? parseFloat(item.total).toFixed(3) : "0.000"
        }</td>
        </tr>
      `;
      })
      .join("")}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align: right; border-top:1px solid black;">Total:</td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesCreditMemo.items
          .reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0)
          .toFixed(3)}
      </td>
       <td colspan="5" style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black;">
        ${salesCreditMemo.items
          .reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)
          .toFixed(3)}
      </td>
     
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${
              salesCreditMemo.remarks || ""
            }</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Before Discount:</b></div><div style="text-align: right;">${
              salesCreditMemo.sub_total
                ? parseFloat(salesCreditMemo.sub_total).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Discount:</b></div><div style="text-align: right;">${
              salesCreditMemo.discount
                ? parseFloat(salesCreditMemo.discount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Gross Amount:</b></div><div style="text-align: right;">${
              salesCreditMemo.gross_amount
                ? parseFloat(salesCreditMemo.gross_amount).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Freight:</b></div><div style="text-align: right;">${
              salesCreditMemo.freight
                ? parseFloat(salesCreditMemo.freight).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex;  border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Tax:</b></div><div style="text-align: right;">${
              salesCreditMemo.tax
                ? parseFloat(salesCreditMemo.tax).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black;  padding: 4px;">
            <div style="flex: 1;"><b>Round Off:</b></div><div style="text-align: right;">${
              salesCreditMemo.round_off
                ? parseFloat(salesCreditMemo.round_off).toFixed(3)
                : "0.000"
            }</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total:</b></div><div style="text-align: right;">${
              salesCreditMemo.total
                ? parseFloat(salesCreditMemo.total).toFixed(3)
                : "0.000"
            }</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Footer Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width:15%;">Sales Employee</td>
          <td style="width:25%;">: <b>${
            salesCreditMemo.buyer?.name || ""
          }</b></td>
          <td style="width:15%;">Owner</td>
          <td style="width:25%;">: <b>${
            salesCreditMemo.owner?.name || ""
          }</b></td>
        </tr>
      
      </table>
    </td>
  </tr>
</table>

`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_credit_memo.pdf"
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error("Error generating Sales Credit Memo PDF:", error);
    res.status(500).json({ error: "Failed to generate Sales Credit Memo PDF" });
  }
}

async function generateSalesInvoicePDF_new(req, res) {
  const document_id = req.body.document_id;

  const salesInvoice = await SalesInvoice.getById(document_id, req);

  if (salesInvoice) {
    // Fetch buyer and owner
    const buyer = await Employee.getById(salesInvoice.sales_emp_id, req);
    salesInvoice.buyer = buyer;

    const owner = await Employee.getById(salesInvoice.owner_id, req);
    salesInvoice.owner = owner;

    // Fetch customer details
    const customer = await BusinessPartner.getById(
      salesInvoice.customer_id,
      req
    );
    const billing = await BusinesspartnerAddress.getByBpId(
      salesInvoice.customer_id,
      "billing_address",
      req
    );
    let billing_address = "";
    if (billing) {
      billing_address = billing[0]?.address;
    }
    customer.billing_address = billing_address;

    // Fetch contact persons for customer
    const contactPersons = await BPContactPerson.getByBpId(
      salesInvoice.customer_id,
      req
    );
    customer.contactPersons = contactPersons;

    // Fetch project
    const project = await BpProject.getById(salesInvoice.bp_project_id, req);

    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(
      salesInvoice.payment_term_id,
      req
    );

    salesInvoice.customer = customer;
    salesInvoice.project = project;
    salesInvoice.payment_terms = payment_terms;

    // Fetch items
    const items = await SalesInvoiceItems.getByInvoiceId(document_id, req);

    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const tax = await TaxGroups.getById(element.tax_code, req);
      element.tax_rate = tax?.rate_percentage || 0;
      const cost_center = await CostCenter.getById(element.cost_center_id, req);
      element.cost_center_name = cost_center?.name;
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.name;
    }
    salesInvoice.items = items;

    // Calculate totals
    const totals = {
      quantity: items.reduce(
        (sum, item) => sum + (parseFloat(item.quantity) || 0),
        0
      ),
      taxableValue: items.reduce(
        (sum, item) => sum + (parseFloat(item.taxable_value) || 0),
        0
      ),
      taxAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.tax_amount) || 0),
        0
      ),
      discount: items.reduce(
        (sum, item) => sum + (parseFloat(item.discount) || 0),
        0
      ),
      totalAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.total_amount) || 0),
        0
      ),
    };

    // salesInvoice.sub_total = items.reduce((sum, item) => sum + (parseFloat(item.price || 0) * parseFloat(item.quantity || 0)), 0);
    // salesInvoice.discount = totals.discount;
    // salesInvoice.gross_amount = totals.taxableValue;
    // salesInvoice.tax = totals.taxAmount;
    //  salesInvoice.total = totals.totalAmount;

    // if (salesInvoice.sub_total > 0) {
    //   salesInvoice.discount_percent = (salesInvoice.discount / salesInvoice.sub_total * 100).toFixed(1);
    // }

    // Fetch company details with header/footer images
    const branch = await Branch.getById(salesInvoice.branch_id, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    salesInvoice.company = company;

    // Fetch authorizer details
    const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails(
      "Sales Invoice",
      salesInvoice.id,
      req
    );
    salesInvoice.approvedBy = inboxAuthorizer;

    const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer(
      "Sales Invoice",
      salesInvoice.id,
      req
    );
    salesInvoice.authorizer = Authorizer;

    // Fetch currency
    salesInvoice.currency = await Currency.getById(
      salesInvoice.currency_id,
      req
    );

    // Prepare report data
    const reportData = salesInvoice;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl
      ? fs.readFileSync(headerImageUrl, "base64")
      : "";
    let footerImage = footerImageUrl
      ? fs.readFileSync(footerImageUrl, "base64")
      : "";

    try {
      // Generate HTML content
      let htmlContent = generateSalesInvoiceHTML(reportData);

      // Use your existing generatePDF function
      const pdfBuffer = await generatePDF(
        htmlContent,
        headerImage,
        footerImage,
        true
      );

      // Send PDF as response
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        "download; filename=sales_invoice.pdf"
      );
      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
      return;
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  } else {
    return res.status(404).json({ message: "Sales Invoice not found" });
  }
}

////// ADVACE PAYMENT //////////

async function generateSalesAdvancePaymentPDF(req, res) {
  try {
    const document_id = req.body.document_id;

    // 1️⃣ Fetch main record
    const salesAdvance = await AdvPayment.getById(document_id, req);

    if (!salesAdvance) {
      return res.status(404).json({ error: "Record not found" });
    }

    // 2️⃣ Related master data
    salesAdvance.sales_employee = await Employee.getById(salesAdvance.sales_emp_id, req);
    salesAdvance.owner = await Employee.getById(salesAdvance.owner_id, req);
    salesAdvance.bp_project = await BpProject.getById(salesAdvance.bp_project_id, req);
    salesAdvance.payment_terms = await PaymentTerm.getById(salesAdvance.payment_term_id, req);

    // 3️⃣ Customer
    const customer = await BusinessPartner.getById(salesAdvance.customer_id, req);
    salesAdvance.customer = customer;

    // 4️⃣ Items
    const items = await AdvPaymentItems.getByInvoiceId(document_id, req);

    for (const row of items) {
      row.uom = await UomGroup.getById(row.uom_code, req);
      row.tax = await TaxGroups.getById(row.tax_code, req);
      row.cost_center = await CostCenter.getById(row.cost_center_id, req);
      row.warehouse = await WareHouse.getById(row.warehouse_id, req);
      row.accounts = await ChartAccount.getById(row.revenue_account_id, req);
    }

    salesAdvance.items = items;

    // 5️⃣ Company / Branch
    const branch = await Branch.getById(salesAdvance.branch_id, req);
    const company = branch
      ? await CompanyDetails.getById(branch.company_id, req)
      : {};

    salesAdvance.company = company;

    // 6️⃣ Header / Footer images
    const headerImage = company?.pdf_header_file
      ? fs.readFileSync(company.pdf_header_file, "base64")
      : "";

    const footerImage = company?.pdf_footer_file
      ? fs.readFileSync(company.pdf_footer_file, "base64")
      : "";

    // 7️⃣ Total Quantity
    const totalQty = items.reduce(
      (sum, i) => sum + (parseFloat(i.quantity) || 0),
      0
    );

    // 8️⃣ Items HTML
    const itemsHTML = items.map((item, index) => `
      <tr>
        <td style="text-align:center">${index + 1}</td>
        <td style="text-align:center">${item.item_no || ""}</td>
        <td>${item.item_name || ""}</td>
        <td style="text-align:center">${item.uom?.name || ""}</td>
        <td style="text-align:center">${(+item.quantity).toFixed(3)}</td>
        <td style="text-align:center">${formatDate(item.required_date)}</td>
        <td style="text-align:center">${formatDate(item.commitment_date)}</td>
        <td>${item.remarks || ""}</td>
      </tr>
    `).join("");

    // 9️⃣ Main HTML
    const sectionsHTML = `
      <div>
        <div style="text-align:center;font-size:18px;">
          <b>SALES ADVANCE PAYMENT</b>
        </div>

        <table width="100%" class="table-outer-border">
          <tr>
            <td>Advance No</td>
            <td>: <b>${salesAdvance.invoice_no || ""}</b></td>
            <td>Advance Date</td>
            <td>: <b>${formatDate(salesAdvance.invoice_date)}</b></td>
          </tr>
          <tr>
            <td>Customer</td>
            <td colspan="3">: ${salesAdvance.customer?.name || ""}</td>
          </tr>
          <tr>
            <td>Project</td>
            <td colspan="3">
              : ${salesAdvance.bp_project?.code || ""} / ${salesAdvance.bp_project?.name || ""}
            </td>
          </tr>
        </table>

        <table class="table" width="100%">
          <thead>
            <tr>
              <th>Sl.No</th>
              <th>Item Code</th>
              <th>Description</th>
              <th>UOM</th>
              <th>Qty</th>
              <th>Req Date</th>
              <th>Commit Date</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>${itemsHTML}</tbody>
          <tfoot>
            <tr>
              <td colspan="4" style="text-align:right"><b>Total</b></td>
              <td style="text-align:center"><b>${totalQty.toFixed(3)}</b></td>
              <td colspan="3"></td>
            </tr>
          </tfoot>
        </table>

        <div><b>Comments:</b> ${salesAdvance.narration || ""}</div>
      </div>
    `;

    // 🔟 Generate PDF
    const pdfBuffer = await generatePDF(
      sectionsHTML,
      headerImage,
      footerImage
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=sales_advance_payment.pdf"
    );

    return res.end(pdfBuffer);

  } catch (error) {
    console.error("❌ Sales Advance PDF Error:", error);
    return res.status(500).json({ error: "PDF generation failed" });
  }
}



const formatNumber = (num) => {
  return num ? parseFloat(num).toFixed(3) : "0.000";
};

const getFilePath = (filename) => {
  let fileImage = filename ? fs.readFileSync(filename, "base64") : "";
  return fileImage;
};

// Original function (unchanged)
function convertNumberToWords(amount) {
  const th = ["", "Thousand", "Million", "Billion"];
  const dg = [
    "Zero",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const tn = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tw = [
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function threeDigitToWords(num) {
    let str = "";
    let hundreds = Math.floor(num / 100);
    let tensUnits = num % 100;

    if (hundreds > 0) str += dg[hundreds] + " Hundred ";
    if (tensUnits > 0) {
      if (tensUnits < 10) str += dg[tensUnits] + " ";
      else if (tensUnits < 20) str += tn[tensUnits - 10] + " ";
      else {
        str += tw[Math.floor(tensUnits / 10) - 2];
        if (tensUnits % 10) str += "-" + dg[tensUnits % 10];
        str += " ";
      }
    }
    return str;
  }

  function numberToWords(num) {
    if (num === 0) return "Zero";
    let str = "",
      i = 0;
    while (num > 0) {
      let chunk = num % 1000;
      if (chunk !== 0)
        str = `${threeDigitToWords(chunk).trim()} ${th[i]} ${str}`.trim();
      num = Math.floor(num / 1000);
      i++;
    }
    return str.trim();
  }

  let [intPart, decimalPart] = amount.toString().split(".");
  let dirhams = parseInt(intPart, 10);
  let fils = decimalPart ? parseInt(decimalPart.padEnd(3, "0"), 10) : 0;

  let dirhamWords = numberToWords(dirhams) + " ";
  let filsWords = fils > 0 ? ` and ${numberToWords(fils)} Baisa` : "";
  return `${dirhamWords}${filsWords} Only`;
}


function convertNumberToWordsSafe(num) {
  // Handle null, undefined, or non-number inputs
  if (num === null || num === undefined || isNaN(num))
    return "Zero  Only";

  // Convert to number safely and call original function
  return convertNumberToWords(Number(num));
}

const generateSalesInvoiceHTML = (reportData) => {
  // Calculate totals
   // Calculate totals once
  const calculateTotals = (items) => {
    return items.reduce((acc, item) => {
      acc.quantity += item.quantity || 0;
      acc.taxableValue += item.total || 0;
      acc.taxAmount += item.tax_amount || 0;
      acc.discount += item.footer_discount || 0;
      acc.totalAmount += (item.total || 0) + (item.tax_amount || 0);
      return acc;
    }, {
      quantity: 0,
      taxableValue: 0,
      taxAmount: 0,
      discount: 0,
      totalAmount: 0
    });
  };

  const totals = calculateTotals(reportData.items);
  const avgTax = reportData.items.length > 0 ?
    (totals.taxAmount / totals.taxableValue * 100).toFixed(1) : 0;

  // Calculate total pages needed
  const calculateTotalPages = (itemCount) => {
    if (itemCount <= FIRST_PAGE_ITEMS) return 1;
    return Math.ceil((itemCount - FIRST_PAGE_ITEMS) / MIDDLE_PAGE_ITEMS) + 1;
  };


  // Generate items HTML with transparent borders
  let itemCounter = 1;
  const itemsHTML = reportData.items
    .map((item, index) => {
      const isLastItem = index === reportData.items.length - 1;
        const borderStyle = isLastItem
          ? "1px solid transparent"
          : "1px solid transparent";

      return `
    <tr>
        <td style="border-bottom: ${borderStyle}">${itemCounter++}</td>
      <td style="border-bottom: ${borderStyle}">${item.item_no || ''}</td>
      <td style="border-bottom: ${borderStyle}">${item.item_name || ''}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.quantity)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.unit_price)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.footer_discount)}</td>
         <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.total)}</td>
         <td style="text-align: center; border-bottom: ${borderStyle}">${item.tax_rate || '0'}</td>
        <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.tax_amount)}</td>
         <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber((item.total || 0) + (item.tax_amount || 0))}</td>

    </tr>
  `;
    })
    .join("");

  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 13 - itemsCount);

  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from(
    { length: emptyRowsNeeded },
    () => `
    <tr>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
    </tr>
  `
  ).join("");

  // Generate invoice details (right side table)
  const invoiceDetails = `
     <tr>
      <td width="24%">Invoice No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.invoice_no || ""}</b></td>
      <td width="25%">Invoice Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.invoice_date)}</b></td>
    </tr>
    <tr>
      <td>Due Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.due_date)}</td>
      <td>MAZAIN VATIN <span style="float:right">:</span></td>
      <td></td>
    </tr>
    <tr>
     <td>Customer Ref <span style="float:right">:</span></td>
      <td>${reportData.reference_no || ""}</td>
     
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ""}</td>
    </tr>
    <tr>
      <td>Delivery Location <span style="float:right">:</span></td>
      <td>${reportData.delivery_location || ""}</td>
      <td></td>
      <td></td>
     
    </tr>
  `;

  // Generate footer HTML with summary table
  const footerHTML = `
    <tr>
       <td colspan="3" class="text-center" style="border-top: 1px solid black;text-align:right;">Total</td>
      <td class="text-center" style="border-top: 1px solid black;"></td>
      <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.quantity)}</td>
      <td class="text-center" style="border-top: 1px solid black;"></td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.discount)}</td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxableValue)}</td>
        <td class="text-center" style="border-top: 1px solid black; text-align: center;"> </td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxAmount)}</td>
        <td class="text-right" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.totalAmount)}</td>

    </tr>
    
    <!-- Summary Section -->
    <tr>
      <!-- Remarks Column with Bank Details (spans first 7 columns) -->
      <td colspan="7" rowspan="7" class="text-left" style="padding: 8px; vertical-align: top; border-top: 1px solid black; border-right: 1px solid black;">
        <u><b>Remarks</b></u>
        <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
          Goods/services supplied are subject to company's sales terms & conditions.
        </div>
        
        <!-- Bank Details inside Remarks -->
        <div style="margin-top: 15px; font-size: 11px;">
          <div style="font-weight:bold; margin-bottom:6px;">Bank Details :</div>
          <div style="line-height:1.5;">
            Account Name : MAZAIN SOHAR TRADING LLC<br>
            Account Number : 002020054506<br>
            Swift Code : BSHROMRU<br>
            Bank Name : SOHAR International<br>
            Branch : SOHAR<br>
            IBAN Account Number : OM350300000002020054506
          </div>
        </div>
      </td>
      
      <!-- Summary rows - aligned with last 4 columns -->
      <!-- Total Before Discount -->
      <td colspan="3" style="border-top: 1px solid black; border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Total Before Discount:
      </td>
      <td colspan="1" style="border-top: 1px solid black; border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${
          reportData.sub_total
            ? parseFloat(reportData.sub_total).toFixed(3)
            : "0.000"
        }
      </td>
    </tr>
    
    <!-- Discount -->
    <tr>
      <td colspan="3" style="border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Discount:
      </td>
      <td colspan="1" style="border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${
          reportData.discount
            ? parseFloat(reportData.discount).toFixed(3)
            : "0.000"
        }
      </td>
    </tr>
    
    <!-- Gross Amount -->
    <tr>
      <td colspan="3" style="border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Gross Amount:
      </td>
      <td colspan="1" style="border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${
          reportData.gross_amount
            ? parseFloat(reportData.gross_amount).toFixed(3)
            : "0.000"
        }
      </td>
    </tr>
    
    <!-- Freight -->
    <tr>
      <td colspan="3" style="border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Freight:
      </td>
      <td colspan="1" style="border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${
          reportData.freight
            ? parseFloat(reportData.freight).toFixed(3)
            : "0.000"
        }
      </td>
    </tr>
    
    <!-- Tax -->
    <tr>
      <td colspan="3" style="border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Tax:
      </td>
      <td colspan="1" style="border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${reportData.tax ? parseFloat(reportData.tax).toFixed(3) : "0.000"}
      </td>
    </tr>
    
    <!-- Round Off -->
    <tr>
      <td colspan="3" style="border-bottom: 1px solid black; text-align: left; padding:2px 4px;">
        Round Off:
      </td>
      <td colspan="1" style="border-bottom: 1px solid black; text-align: right; padding:2px 4px;">
        ${
          reportData.round_off
            ? parseFloat(reportData.round_off).toFixed(3)
            : "0.000"
        }
      </td>
    </tr>
    
    <!-- Total -->
    <tr>
      <td colspan="3" style="font-weight:bold;background-color: #f2f2f2; text-align: left; padding:2px 4px;">
        Total ${reportData.currency?.code || ''} :
      </td>
      <td colspan="1" style="font-weight:bold;background-color: #f2f2f2; text-align: right; padding:2px 4px;">
        ${reportData.total ? parseFloat(reportData.total).toFixed(3) : "0.000"}
      </td>
    </tr>
    
    <!-- Amount in words -->
    <tr>
      <td colspan="11" class="text-left" style="font-size: 10px; padding: 4px 8px; border-top: 1px solid black;">
        Amount in words: ${convertNumberToWords(reportData.total)}
      </td>
    </tr>
    
  <tr>
  <!-- Declaration (left side) -->
  <td colspan="6"
      style="padding: 16px 18px; vertical-align: top;
             border-top: 1px solid black; border-right: 1px solid black;">
    <div style="font-weight:bold; text-decoration:underline; margin-bottom:6px;">
      Declaration
    </div>
    <div style="line-height:1.5;">
      "This is a VAT-compliant Tax Invoice issued in accordance with the Oman Value Added Tax Law
      and its Executive Regulations. All details mentioned herein are true and correct to the best
      of our knowledge."
    </div>
  </td>

  <!-- For HSC and Signature (center aligned) -->
  <td colspan="5"
      style="padding: 16px 18px; vertical-align: middle;
             border-top: 1px solid black; text-align: center;">
    <div style="margin-bottom: 24px;">
      For <strong>${reportData.company?.company_name || "Company Name"}</strong>
    </div>

    <div style="text-decoration: underline;">
      Authorized Signature
    </div>
  </td>
</tr>

  `;

  // Main HTML - keep your existing structure
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px;"><b>TAX INVOICE</b></div>
        
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width:100%">
          <tbody>
            <tr>
              <td colspan="5" style="vertical-align:top;padding:8px 0px 0px 8px;" width="40%">
                <b><u>Customer Details</u></b>
                <p style="margin: 5px 0;"><b>${
                  reportData.customer?.name || ""
                }</b><br>
                  ${reportData.customer?.billing_address || ""}
                </p>
              <p style="margin: 5px 0;">
  <b>VATIN:</b> ${reportData.customer?.vat_no || ""}<br>
  <b>Kind Attn:</b> ${reportData.customer?.contactPersons?.[0]?.name || ""}
  &nbsp;&nbsp;&nbsp;
  <b>Ph:</b> ${reportData.customer?.contactPersons?.[0]?.mobile || ""}<br>
  <b>Email:</b> ${reportData.customer?.contactPersons?.[0]?.email || ""}
</p>
              </td>
              <td colspan="7" style="vertical-align:top;padding:0px;" width="60%">
                <table class="table inner-table" style="height:100%">
                  ${invoiceDetails}
                </table>
              </td>
            </tr>
            <tr>
              <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                Project Code/Name &nbsp; : &nbsp; ${
                  reportData.project?.code || ""
                } / ${reportData.project?.name || ""}
              </td>
            </tr>
          </tbody>
        </table>
        
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;border-collapse: collapse;">
          <thead>
            <tr>
               <tr>
              <th style="text-align:center;">Sl.<br>No</th>
              <th style="text-align:center;">Item Code</th>
              <th style="text-align:center;">Description</th>
              <th style="text-align:center;">UOM</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:center;">Rate<br> (${reportData.currency?.code || ''})</th>
                  <th style="text-align:center;">Dis<br>count</th>
                  <th style="text-align:center;">Gross<br>Amount</th>
                  <th style="text-align:center;">VAT<br>%</th>
                  <th style="text-align:center;">VAT<br>Amount</th>
                  <th style="text-align:center;">Total<br>Amount</th>
            </tr>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <!-- Final empty row -->
            <tr>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: center; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
            </tr>
          </tbody>
          ${footerHTML}
        </table>
      </div>
    </div>
  `;
};

async function generateSalesAdvancePDF(req, res) {
  const document_id = req.body.document_id;

  try {
    // Fetch advance payment document
    const advancePayment = await AdvPayment.getById(document_id, req);

    if (!advancePayment) {
      return res.status(404).json({ message: "Advance Payment not found" });
    }

    // Fetch buyer and owner
    const buyer = await Employee.getById(advancePayment.sales_emp_id, req);
    advancePayment.buyer = buyer;

    const owner = await Employee.getById(advancePayment.owner_id, req);
    advancePayment.owner = owner;

    // Fetch customer details
    const customer = await BusinessPartner.getById(
      advancePayment.customer_id,
      req
    );
    
    const billing = await BusinesspartnerAddress.getByBpId(
      advancePayment.customer_id,
      "billing_address",
      req
    );
    
    let billing_address = "";
    if (billing && billing.length > 0) {
      billing_address = billing[0]?.address || "";
    }
    customer.billing_address = billing_address;

    // Fetch contact persons for customer
    const contactPersons = await BPContactPerson.getByBpId(
      advancePayment.customer_id,
      req
    );
    customer.contactPersons = contactPersons;

    // Fetch project
    const project = await BpProject.getById(advancePayment.bp_project_id, req);

    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(
      advancePayment.payment_term_id,
      req
    );

    advancePayment.customer = customer;
    advancePayment.project = project;
    advancePayment.payment_terms = payment_terms;

    // Fetch items
    const items = await AdvPaymentItems.getByInvoiceId(document_id, req);

    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name || element.uom_code;
      
      const tax = await TaxGroups.getById(element.tax_code, req);
      element.tax_rate = tax?.rate_percentage || element.tax_rate || 0;
      
      const cost_center = await CostCenter.getById(element.cost_center_id, req);
      element.cost_center_name = cost_center?.name;
      
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.name;
    }
    
    advancePayment.items = items;

    // Calculate totals from items
    const totals = {
      quantity: items.reduce(
        (sum, item) => sum + (parseFloat(item.quantity) || 0),
        0
      ),
      taxableValue: items.reduce(
        (sum, item) => sum + (parseFloat(item.total_after_discount || item.total) || 0),
        0
      ),
      taxAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.tax_amount) || 0),
        0
      ),
      discount: items.reduce(
        (sum, item) => sum + (parseFloat(  item.discount) || 0),
        0
      ),
      totalAmount: items.reduce(
        (sum, item) => sum + (parseFloat(item.total) || 0) + (parseFloat(item.tax_amount) || 0),
        0
      ),
      subTotal: items.reduce(
        (sum, item) => sum + (parseFloat(item.sub_total) || 0),
        0
      )
    };

    // Fetch branch and company details
    const branch = await Branch.getById(advancePayment.branch_id, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    advancePayment.company = company;

    // Fetch authorizer details
    const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails(
      "Sales Advance Payment",
      advancePayment.id,
      req
    );
    advancePayment.approvedBy = inboxAuthorizer;

    const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer(
      "Sales Advance Payment",
      advancePayment.id,
      req
    );
    advancePayment.authorizer = Authorizer;

    // Fetch currency
    advancePayment.currency = await Currency.getById(
      advancePayment.currency_id,
      req
    );

    // Prepare report data
    const reportData = advancePayment;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl
      ? fs.readFileSync(headerImageUrl, "base64")
      : "";
    let footerImage = footerImageUrl
      ? fs.readFileSync(footerImageUrl, "base64")
      : "";

    // Generate HTML content
    let htmlContent = generateSalesAdvanceHTML(reportData, totals);

    // Use your existing generatePDF function
    const pdfBuffer = await generatePDF(
      htmlContent,
      headerImage,
      footerImage
    );

    // Send PDF as response
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=advance_payment_${advancePayment.invoice_no || document_id}.pdf`
    );
    res.setHeader("Content-Length", pdfBuffer.length);

    res.end(pdfBuffer);
    return;

  } catch (error) {
    console.error("Error generating Advance Payment PDF:", error);
    res.status(500).json({ 
      error: "Failed to generate Advance Payment PDF",
      details: error.message 
    });
  }
}


const generateSalesAdvanceHTML = (reportData, totals) => {
  const formatNumber = (num) => {
    return num ? parseFloat(num).toFixed(3) : "0.000";
  };

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString('en-GB');
  };

  let itemCounter = 1;
  const itemsHTML = reportData.items
    .map((item, index) => {
      const isLastItem = index === reportData.items.length - 1;
      const borderStyle = isLastItem
        ? "1px solid transparent"
        : "1px solid transparent";

      return `
    <tr>
      <td style="border-bottom: ${borderStyle}">${itemCounter++}</td>
      <td style="border-bottom: ${borderStyle}">${item.item_no || ''}</td>
      <td style="border-bottom: ${borderStyle}">${item.remarks || item.item_name || ''}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.quantity)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.unit_price)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.discount)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.sub_total)}</td>
      <td style="text-align: center; border-bottom: ${borderStyle}">${item.tax_rate || '0'}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber(item.tax_amount)}</td>
      <td style="text-align: right; border-bottom: ${borderStyle}">${formatNumber((item.total || 0) + (item.tax_amount || 0))}</td>
    </tr>
  `;
    })
    .join("");

  // Add empty rows if needed
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 15 - itemsCount);
  
  const emptyRowsHTML = Array.from(
    { length: emptyRowsNeeded },
    () => `
    <tr>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
    </tr>
  `
  ).join("");

  // Generate invoice details
  const invoiceDetails = `
  <tr>
    <td width="30%">Document No <span style="float:right">:</span></td>
    <td width="20%"><b>${reportData.invoice_no || ""}</b></td>
    <td width="30%">Document Date <span style="float:right">:</span></td>
    <td width="20%"><b>${formatDate(reportData.invoice_date)}</b></td>
  </tr>

  <tr>
   
    <td>Customer Ref <span style="float:right">:</span></td>
    <td colspan="3">${reportData.customer_ref_no || ""}</td>
   <!-- <td>Currency <span style="float:right">:</span></td>
    <td>${reportData.currency?.code || ""} (${reportData.exchange_rate || '1.000'})</td> -->
  </tr>
  <tr>
   
    <td>Payment Terms <span style="float:right">:</span></td>
    <td colspan="3" style="text-align: justify; white-space: normal; word-wrap: break-word;">${reportData.payment_terms?.name || ""}</td>
    
  </tr>

  <tr>
     <td>Delivery Location <span style="float:right">:</span></td>
    <td style="white-space: nowrap;">${reportData.delivery_location || ""}</td>
    
  </tr>

  
`;

  return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 10px;
        }
        .tables-container {
            width: 100%;
        }
        .table {
            width: 100%;
            border-collapse: collapse;
        }
        .table-outer-border {
            border: 1px solid #000;
        }
        .inner-table {
            border: none;
        }
        th, td {
            padding: 2px;
            border: 1px solid #ddd;
        }
        th {
            background-color: #f2f2f2;
            text-align: center;
        }
        .text-center {
            text-align: center;
        }
        .text-right {
            text-align: right;
        }
        .text-left {
            text-align: left;
        }
        .underline {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="tables-container">
        <div class="table-section">
            <div style="text-align:center; font-size: 16px; ">
                <b>${(reportData.print_type_name || 'Proforma invoice').toUpperCase()}</b>
            </div>
            
          
            
            <table class="table table-outer-border" cellspacing="0" cellpadding="4" style="border-collapse: collapse;">
                <thead>
                    <tr>
                        <td colspan="3" style="vertical-align:top;padding:8px 0px 0px 8px;" >
                            <b class="underline">Customer Details</b>
                            <p style="margin: 5px 0; line-height: 1.4;">
                                <b>${reportData.customer?.name || ""}</b><br>
                                ${reportData.customer?.billing_address || ""}
                            </p>
                            <p style="margin: 5px 0; line-height: 1.4;">
                                <b>VATIN:</b> ${reportData.customer?.vat_no || ""}<br>
                                <b>Kind Attn:</b> ${reportData.customer?.contactPersons?.[0]?.name || ""}
                                &nbsp;&nbsp;&nbsp;&nbsp;
                                <b>Phone:</b> ${reportData.customer?.contactPersons?.[0]?.mobile || ""}<br>
                                <b>Email:</b> ${reportData.customer?.contactPersons?.[0]?.email || ""}
                            </p>
                        </td>
                        <td colspan="8" style="vertical-align:top; padding:0px;" >
                            <table class="table inner-table" style="width:100%;">
                                ${invoiceDetails}
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                            Project: ${reportData.project?.code || ""} - ${reportData.project?.name || ""}
                        </td>
                    </tr>
                
                  <tr>
    <th style="text-align: center; width: 4%;">Sl No</th>
    <th style="text-align: center; width: 8%;">Item Code</th>
    <th style="text-align: center; width: 45%;">Description</th>
    <th style="text-align: center; width: 3%;">UOM</th>
    <th style="text-align: center; width: 6%;">Qty</th>
    <th style="text-align: center; width: 8%;">Rate (${reportData.currency?.code || ''})</th>
    <th style="text-align: center; width: 6%;">Dis<br>count</th>
    <th style="text-align: center; width: 9%;">Gross Amount</th>
    <th style="text-align: center; width: 3%;">VAT %</th>
    <th style="text-align: center; width: 6%;">VAT Amount</th>
    <th style="text-align: center; width: 11%;">Total Amount</th>
</tr>
                </thead>
                <tbody>
                    ${itemsHTML}
                    ${emptyRowsHTML}
                    
                    <tr>
                      <td style="border-bottom: none;">&nbsp;</td>
                      <td style="border-bottom: none;">&nbsp;</td>
                      <td style="border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: center; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                      <td style="text-align: right; border-bottom: none;">&nbsp;</td>
                    </tr>
                </tbody>
                <tfoot>
                    <!-- Item Totals Row -->
                    <tr>
                        <td colspan="4" style="text-align: right; border-top: 1px solid #000; font-weight: normal;">Totals:</td>
                        <td style="text-align: right; border-top: 1px solid #000; font-weight: normal;">${formatNumber(totals.quantity)}</td>
                        <td style="border-top: 1px solid #000; font-weight: normal;"></td>
                        <td style="text-align: right; border-top: 1px solid #000; font-weight: normal;">${formatNumber(totals.discount)}</td>
                        <td style="text-align: right; border-top: 1px solid #000; font-weight: normal;">${formatNumber(totals.subTotal)}</td>
                        <td style="border-top: 1px solid #000; font-weight: normal;"></td>
                        <td style="text-align: right; border-top: 1px solid #000; font-weight: normal;">${formatNumber(totals.taxAmount)}</td>
                        <td style="text-align: right; border-top: 1px solid #000; font-weight: normal;">${formatNumber(totals.totalAmount)}</td>
                    </tr>
                    
                    <!-- Summary Section -->
                    <tr>
                        <td colspan="6" rowspan="4" style="vertical-align: top; padding: 2px 4px; border-top: 1px solid #000; border-right: 1px solid #000;">
                            <div style="text-decoration:underline;">Remarks</div>
                            <div style="margin-top: 5px; font-size: 11px; min-height: 70px; font-weight: normal;">
                                ${reportData.remarks || reportData.narration || "No remarks provided."}
                            </div>
                        </td>
                        
                        <!-- Summary Calculations -->
                        <td colspan="3" style="text-align: left; padding: 1px 4px; font-weight: normal;">Gross Amount:</td>
                        <td colspan="2" style="text-align: right; padding: 1px 4px; font-weight: normal;">${formatNumber(reportData.sub_total || 0)}</td>
                    </tr>
                    <tr>
                        <td colspan="3" style="text-align: left; padding: 1px 4px; font-weight: normal;">Advance:</td>
                        <td colspan="2" style="text-align: right; padding: 1px 4px; font-weight: normal;">${formatNumber(reportData.dbm_amount)}</td>
                    </tr>
                    <tr>
                        <td colspan="3" style="text-align: left; padding: 1px 4px; font-weight: normal;">Tax (VAT):</td>
                        <td colspan="2" style="text-align: right; padding: 1px 4px; font-weight: normal;">${formatNumber(reportData.tax)}</td>
                    </tr>
                    <tr>
                        <td colspan="3" style="text-align: left; padding: 1px 4px; background-color: #f2f2f2; font-weight: normal;">Total:</td>
                        <td colspan="2" style="text-align: right; padding: 1px 4px; background-color: #f2f2f2; font-weight: normal;">${formatNumber(reportData.total)}</td>
                    </tr>
                    
                    <!-- Amount in Words -->
                    <tr>
                        <td colspan="11" style="padding: 4px 8px; border-top: 1px solid #000; font-size: 11px; font-weight: normal;">
                            Amount in words: Omani Rial ${convertNumberToWordsSafe(reportData.total || 0)}
                        </td>
                    </tr>
                    
                    <!-- Footer Signatures -->
                    <tr>
                        <td colspan="6" style="padding: 8px 6px; border-top: 1px solid #000; font-weight: normal;">
                            <div style="text-decoration: underline; font-weight: normal;">
                               <strong>Declaration</strong> 
                            </div>
                            <div style="font-size: 11px; line-height: 1.4; font-weight: normal;">
                                This is an advance payment receipt against future deliveries.
                                All terms and conditions as per the sales agreement apply.
                            </div>
                        </td>
                        <td colspan="5" style="padding: 10px 8px; text-align: center; border-top: 1px solid #000; font-weight: normal;">
                            <div style="margin-bottom: 20px; font-weight: normal;">
                                For <strong>${reportData.company?.company_name || "Company Name"}</strong> 
                            </div>
                            <div style="text-decoration: none; margin-bottom: 15px; font-weight: normal;">
                                Authorized Signature
                            </div>
                            <div style="font-size: 10px; font-weight: normal;">
                                ${reportData.authorizer?.name || reportData.approvedBy?.name || ""}
                            </div>
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    </div>
</body>
</html>
  `;
};

module.exports = {
  generateSalesEnquiryPDF,
  generateSalesQuotationPDF,
  generateSalesOrderPDF,
  //generateSalesDeliveryPDF,
  generateSalesReturnPDF,
  generateSalesInvoicePDF,
  generateSalesCreditMemoPDF,
  generateSalesInvoicePDF_new,
  generateSalesDeliveryPDF_new,
  generateSalesAdvancePaymentPDF,
  generateSalesAdvancePDF
};
