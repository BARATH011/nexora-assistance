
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
const JobTransmittal = require('../models/JobTransmittal');
const JobCostingIndirect = require('../models/JobCostingIndirect');


const JobTransmittalItems = require('../models/JobTransmittalItems');


const JobCosting = require('../models/JobCosting');
const JobCostingDirect = require('../models/JobCostingDirect');

require('dotenv').config();

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB');
};


async function generatePDF(htmlContent, headerImage, footerImage) {
 const browser = await puppeteer.launch({
     executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', // Your Chrome path
     headless: true
   });
  const page = await browser.newPage();
  await page.setRequestInterception(true);

  const html = `<!DOCTYPE html>
    <html>
      <head>
        <style>
         @page {
      size: A4;
       
      margin-bottom:30mm;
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
    waitUntil: 'networkidle0',
  });

  // Generate PDF with proper page breaks
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '45mm',
      right: '10mm',
      bottom: '30mm',
      left: '10mm',
    },
    displayHeaderFooter: true,
    headerTemplate: `<div style="text-align: center;  margin:0 auto;">
           <img src="data:image/png;base64,${headerImage}" style="margin-top:-10px;width: 90%; height: 150px;" />
        </div>`,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
          <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
        </div>`,

  });

  await browser.close();
  return pdfBuffer;
}



async function generateJobCastingPDF(req, res) {
  const document_id = req.body.document_id;
const jobCostingRecord = await JobCosting.getById(document_id, req);
  console.log("✅ jobCostingRecord:", jobCostingRecord);

try {
   if (!jobCostingRecord) {
      return res.status(404).json({ error: 'Job costing record not found' });
    }




      const jobtrans = await JobTransmittal.getById(jobCostingRecord.jts_id, req);
      jobCostingRecord.jts_no = jobtrans?.jts_no;

      //  console.log("✅ jts_no:", jobCostingRecord.jts_no);



      const customer = await BusinessPartner.getById(jobCostingRecord.customer_id, req);
      jobCostingRecord.customer_code = customer?.code;
      jobCostingRecord.customer_name = customer?.name;
      const bp_project = await BpProject.getById(jobCostingRecord.project_id, req);

      jobCostingRecord.project = bp_project;
      jobCostingRecord.project_name = bp_project?.name;
      jobCostingRecord.project_code = bp_project?.code;

      const proposalBy = await Employee.getById(jobCostingRecord.proposal_by, req);

      jobCostingRecord.proposalBy = proposalBy;
      jobCostingRecord.proposalby_name = proposalBy?.name;
      const project_manager = await Employee.getById(jobCostingRecord.project_manager_id, req);
      jobCostingRecord.project_manager = project_manager;
      jobCostingRecord.project_manager_name = project_manager?.name;
      // jobCostingRecord.job_details = await JobCostingItems.getByParentId(jobCostingRecord.id);
      //const direct_cost = await JobCostingDirect.getByJobCostingId(jobCostingRecord.id, req);
      // for (let index = 0; index < direct_cost.length; index++) {
      //     const element = direct_cost[index];
      //     const costcenter = await CostCenter.getById(element.costcenter_id);
      //     element.costcenter = costcenter;
      // }  
     const direct_cost = await JobCostingDirect.getByJobCostingId(jobCostingRecord.id, req);
 
      jobCostingRecord.direct_cost = direct_cost
      jobCostingRecord.indirect_cost = await JobCostingIndirect.getByJobCostingId(jobCostingRecord.id, req);


      const preparedBy = await Employee.getById(jobCostingRecord.prepared_by, req);
      jobCostingRecord.preparedBy = preparedBy;


      const approvedBy = await Employee.getById(jobCostingRecord.approved_by, req);
      jobCostingRecord.approvedBy = approvedBy;
      const branch_details = await Branch.getById(jobCostingRecord.branch_id, req);
      jobCostingRecord.branch_name = branch_details.branch_name;

      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
            //jobCostingRecord.branch = branch_details;

      jobCostingRecord.company = company_details;
       
//       console.log("🏢 branch_details:", branch_details);
// console.log(`📞 branch_name: ${branch_details?.branch_name || ''}`);

    const items = await JobCostingDirect.getByJobCostingId(document_id, req);
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
     
    }
    jobCostingRecord.items = items;

       const items1 = await JobCostingIndirect.getByJobCostingId(document_id, req);
    for (let index = 0; index < items.length; index++) {
      const element1 = items[index];
     
    }
    jobCostingRecord.items1 = items1;


  const reportData = jobCostingRecord;

  if (reportData.location_id) {
    const location = await Location.getById(reportData.location_id, req);
    reportData.location = location;
  }


  if (jobCostingRecord.preparedBy && !isNaN(jobCostingRecord.preparedBy)) {
  const preparedBy = await Employee.getById(Number(jobCostingRecord.preparedBy), req);
  jobCostingRecord.preparedBy = preparedBy;
}

  if (jobCostingRecord.approvedBy && !isNaN(jobCostingRecord.approvedBy)) {
  const approvedBy = await Employee.getById(Number(jobCostingRecord.approvedBy), req);
  jobCostingRecord.approvedBy = approvedBy;
}


  const company = jobCostingRecord?.company;
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

   // Direct Cost
  const totalQty = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0);
  }, 0);
    const UnitRate = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.unit_price) || 0);
  }, 0);
    const TotalCost = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.total_cost) || 0);
  }, 0);
   const Rev_amount = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.revised_total_cost) || 0);
  }, 0);

  // InDirect Cost
  const totalQty1 = reportData.items1.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0);
  }, 0);
      const UnitRate1 = reportData.items1.reduce((sum, item) => {
    return sum + (parseFloat(item.unit_price) || 0);
  }, 0);
    const TotalCost1 = reportData.items1.reduce((sum, item) => {
    return sum + (parseFloat(item.total_cost) || 0);
  }, 0);
   const Rev_amount1 = reportData.items1.reduce((sum, item) => {
    return sum + (parseFloat(item.revised_total_cost) || 0);
  }, 0);



  try {
      if (headerImageUrl) headerImage = fs.readFileSync(headerImageUrl, 'base64');
      if (footerImageUrl) footerImage = fs.readFileSync(footerImageUrl, 'base64');
    } catch (imageError) {
      console.error('Error loading images:', imageError);
    }


console.log("➡️ headerImageUrl:", headerImageUrl);
console.log("➡️ footerImageUrl:", footerImageUrl);
 
console.log("➡️ items:", jobCostingRecord.items);
console.log("➡️ indirect items:", jobCostingRecord.items1);

 const htmlContent = `
      <!-- Document Title -->
      <div style="text-align:center; font-size: 17px; margin-top: 15px;">
        <b>JOB COSTING REPORT</b>
      </div>
      
      <!-- Document Info Table -->
      <table class="table" style="margin-top: 20px;">
        <tr>
          <td style="vertical-align:top; padding:0px;">
            <table class="table inner-table" style="width: 100%;">
              <tr>
                <td style="width: 15%;">JTS No</td>
                <td style="width: 25%;">: <b>${jobCostingRecord.jts_no || ''}</b></td>
                <td style="width: 15%;">No</td>
                <td style="width: 25%;">: <b>${jobCostingRecord.jobcost_no}</b></td>
              </tr>
              <tr>
                <td>JTS Date</td>
                <td>: <b>${formatDate(jobCostingRecord.jts_date) || ''}</b></td>
                <td>Document Date</td>
                <td>: <b>${formatDate(jobCostingRecord.document_date)}</b></td>
              </tr>
              <tr>
                <td>Customer Code</td>
                <td>: ${jobCostingRecord.customer_code || ''}</td>
                <td>Contract.Ref No</td>
                <td>: ${jobCostingRecord.contract_refno || ''}</td>
              </tr>
              <tr>
                <td>Customer Name</td>
                <td>: ${jobCostingRecord.customer_name || ''}</td>
                <td>Project Manager</td>
                <td>: ${jobCostingRecord.project_manager_name || ''}</td>
              </tr>
              <tr>
                <td>Project Code</td>
                <td>: ${jobCostingRecord.project_code || ''}</td>
                <td>Project Name</td>
                <td>: ${jobCostingRecord.project_name || ''}</td>
              </tr>
              <tr>
                <td>Proposal By</td>
                <td>: ${jobCostingRecord.proposalby_name || ''}</td>
                <td>Comments</td>
                <td>: ${jobCostingRecord.task || ''}</td>
              </tr>
              <tr>
                <td>Contract.Value</td>
                <td>: ${jobCostingRecord.contract_value || ''}</td>
                <td>Branch</td>
                <td>: ${jobCostingRecord.branch_name || ''}</td>
              </tr>
              <tr>
                <td>Duration</td>
                <td>: ${jobCostingRecord.duration || ''}</td>
                <td>Revision</td>
                <td>: ${jobCostingRecord.location?.name || ''}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
      
      <!-- Direct Cost Section -->
      <h2 style="margin-top: 25px;"><b>Direct Cost</b></h2>
      <table class="table table-outer-border">
        <thead>
          <tr>
            <th style="width:5%">Sl. No</th>
            <th style="width:15%">Cost Code</th>
            <th style="width:25%">Cost Name</th>
            <th style="width:8%">Unit</th>
            <th style="width:8%">Quantity</th>
            <th style="width:12%">Unit Rate</th>
            <th style="width:12%">Total Cost</th>
            <th style="width:15%">Prev. Revised</th>
          </tr>
        </thead>
       <tbody>
  ${jobCostingRecord.items.map((item, i, arr) => {
    const isLastRow = i === arr.length - 1;
    const borderBottom = isLastRow ? "1px solid black" : "1px solid transparent";

    return `
      <tr>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${i + 1}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${item.costcenter_code || ''}</td>
        <td style="text-align: left; vertical-align: middle; border-bottom: ${borderBottom};">${item.costcenter_name || ''}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${item.unit || ''}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.unit_price ? parseFloat(item.unit_price).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.total_cost ? parseFloat(item.total_cost).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.revised_total_cost ? parseFloat(item.revised_total_cost).toFixed(3) : '0.000'}
        </td>
      </tr>
    `;
  }).join('')}
</tbody>

        <tfoot>
          <tr style="background-color:rgb(182, 182, 182);">
            <td colspan="4" class="text-right" style="border-top:1px solid #000; font-weight:bold;">Total:</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${totalQty.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${UnitRate.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${TotalCost.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${Rev_amount.toFixed(3)}</td>
          </tr>
        </tfoot>
      </table>
      
      
      
      <!-- Indirect Cost Section -->
      <h2 style="margin-top: 25px;"><b>Indirect Cost</b></h2>
      <table class="table table-outer-border">
         <thead>
          <tr>
            <th style="width:5%">Sl. No</th>
            <th style="width:15%">Cost Code</th>
            <th style="width:25%">Cost Name</th>
            <th style="width:8%">Unit</th>
            <th style="width:8%">Quantity</th>
            <th style="width:12%">Unit Rate</th>
            <th style="width:12%">Total Cost</th>
            <th style="width:15%">Prev. Revised</th>
          </tr>
        </thead>
        <tbody>
  ${jobCostingRecord.items1.map((item, i, arr) => {
    const isLastRow = i === arr.length - 1;
    const borderBottom = isLastRow ? "1px solid black" : "1px solid transparent";

    return `
      <tr>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${i + 1}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${item.costcenter_code || ''}</td>
        <td style="text-align: left; vertical-align: middle; border-bottom: ${borderBottom};">${item.costcenter_name || ''}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">${item.unit || ''}</td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.unit_price ? parseFloat(item.unit_price).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.total_cost ? parseFloat(item.total_cost).toFixed(3) : '0.000'}
        </td>
        <td style="text-align: center; vertical-align: middle; border-bottom: ${borderBottom};">
          ${item.revised_total_cost ? parseFloat(item.revised_total_cost).toFixed(3) : '0.000'}
        </td>
      </tr>
    `;
  }).join('')}
</tbody>

        <tfoot>
          <tr style="background-color:rgb(182, 182, 182);">
            <td colspan="4" class="text-right" style="border-top:1px solid #000; font-weight:bold;">Total:</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${totalQty1.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${UnitRate1.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${TotalCost1.toFixed(3)}</td>
            <td class="text-right" style="border-top:1px solid #000; font-weight:bold;">${Rev_amount1.toFixed(3)}</td>
          </tr>
        </tfoot>
      </table>
      
      <!-- Summary Section -->
      <table class="table" style="margin-top: 30px;">
        <tr>
          <td style="vertical-align:top; padding:0px;">
            <table class="table inner-table" style="width: 100%;">
              <tr>
                <td style="width:15%;">Total InDirect</td>
                <td style="width:25%;">: <b>${jobCostingRecord.total_indirect_cost.toFixed(3) || ''}</b></td>
                <td style="width:15%;">Total Direct</td>
                <td style="width:25%;">: <b>${jobCostingRecord.total_direct_cost.toFixed(3)}</b></td>
              </tr>
              <tr>
                <td>Total Cost</td>
                <td>: <b>${jobCostingRecord.total_cost.toFixed(3) || ''}</b></td>
                <td>Approval Status</td>
                <td>: <b>${jobCostingRecord.approved_status}</b></td>
              </tr>
              <tr>
                <td>Prepared By</td>
                <td>: ${jobCostingRecord.preparedBy?.name || '[prepared By]'}</td>
                <td>Approved By</td>
                <td>: ${jobCostingRecord.approvedBy?.name || '[approvedBy By]'}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;

    // ================ GENERATE PDF ================
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    // Send PDF response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=job_costing_${jobCostingRecord.jobcost_no}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); return;


      

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ 
      error: 'Failed to generate PDF',
      details: error.message 
    });
  }
}



async function generateJobTransmittalPDF(req, res) {

try {
    const document_id = req.body.document_id;


    const shift = await JobTransmittal.getById(document_id, req);
    if (!shift) {
      return res.status(404).json({ status: 'error', message: 'JobTransmittal not found' });
    }

    shift.sales_order_revision_id = shift.sales_order_revision_id ? shift.sales_order_revision_id.split(",") : [];
    const sales_order_revision = await SalesOrder.getByIdRevisionIds(shift.sales_order_id, shift.sales_order_revision_id, req);
    shift.sales_order_revision = sales_order_revision || [];
    
    const customer = await BusinessPartner.getById(shift.client_id, req);
    if (customer) {
      const contactPersons = await BPContactPerson.getByBpId(shift.client_id, req);
      if (contactPersons) {
        customer.contactPersons = contactPersons;
      }
      shift.client_name = customer.name;
    }
    
    const bp_project = await BpProject.getById(shift.job_id, req);
    if (bp_project) {
      shift.job = bp_project;
      shift.job_name = bp_project?.name;
      shift.job_code = bp_project?.code;
    }
    
    const main_contractor = await BusinessPartner.getById(shift.main_contractor_id, req);
    if (main_contractor) {
      const main_contactPersons = await BPContactPerson.getByBpId(shift.main_contractor_id, req);
      if (main_contactPersons) {
        main_contractor.contactPersons = main_contactPersons;
      }
    }
    shift.main_contractor = main_contractor || {};
    shift.main_contractor_name = main_contractor?.name || '';
    
    const consultant = await Employee.getById(shift.consultant_id, req);
    if (consultant) {
      shift.consultant = consultant;
    }
    
    const estimatedBy = await Employee.getById(shift.estimated_by, req);
    shift.estimatedBy = estimatedBy;
    
    const project_manager = await Employee.getById(shift.project_manager_id, req);
    shift.project_manager = project_manager;
    
    const planned_engineer = await Employee.getById(shift.planned_engineer_id, req);
    shift.planned_engineer = planned_engineer;
    
    shift.job_details = await JobTransmittalItems.getByParentId(shift.id, shift.revision_id, req);
    
    const preparedBy = await Employee.getById(shift.prepared_by, req);
    shift.preparedBy = preparedBy;
    
    const notedBy = await Employee.getById(shift.noted_by, req);
    shift.notedBy = notedBy;
    
    const approvedBy = await Employee.getById(shift.approved_by, req);
    shift.approvedBy = approvedBy;
    
    const sales_order = await SalesOrder.getById(shift.sales_order_id, req);
    shift.sales_order = sales_order;
    
    const branch = await Branch.getById(shift.branch_id, req);
    shift.branch = branch;

    // Get company details for header/footer
    const branch_details = await Branch.getById(shift.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    shift.company = company_details;

    const reportData = shift;

console.log("⏺️ Fetching JobTransmittalItems with jts_id:", shift.id, "revision_id:", shift.revision_id, "DB:", req.headers['x-database']);


        const items = await JobTransmittalItems.getByParentId(shift.id, shift.revision_id, req);
   const rowHeight = 25; // in px, or whatever you're using
const itemsWithStyle = items.map((item, index) => {
  const isLastDataRow = index === items.length - 1;
  //const borderBottomStyle = isLastDataRow ? 'border-bottom: none;' : 'border-bottom: 1px solid #000;';
  return {
    ...item,
    rowIndex: index + 1,
    //borderBottomStyle,
  };
});

shift.items = itemsWithStyle;


    // Get header and footer images
    const company = reportData?.company;
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';




  try {
      if (headerImageUrl) headerImage = fs.readFileSync(headerImageUrl, 'base64');
      if (footerImageUrl) footerImage = fs.readFileSync(footerImageUrl, 'base64');
    } catch (imageError) {
      console.error('Error loading images:', imageError);
    }


console.log("➡️ headerImageUrl:", headerImageUrl);
console.log("➡️ footerImageUrl:", footerImageUrl);
 


 const htmlContent = `
      <!-- Document Title -->
      <div style="text-align:center; font-size: 17px; margin-top: 15px;">
        <b>JOB TRANSMITTAL</b>
      </div>
      
      <!-- Document Info Table -->
      <table class="table" style="margin-top: 20px;">
        <tr>
          <td style="vertical-align:top; padding:0px;">
            <table class="table inner-table" style="width: 100%;">
             <tr>
                          <td class="label">Location</td>
                          <td>: ${reportData.location || ''}</td>
                          <td class="label">Consultant</td>
                          <td>: ${reportData.consultant?.name || 'Sunil Pillai'}</td>
                      </tr>
                      <tr>
                          <td class="label">Project Code</td>
                          <td>: ${reportData.job_code || 'PKJ00001'}</td>
                          <td class="label">Contact Person</td>
                          <td>: ${reportData.consultant?.contactPersons?.[0]?.name || ''}</td>
                      </tr>
                      <tr>
                          <td class="label">Project Name</td>
                          <td>: ${reportData.job_name || 'Project1'}</td>
                          <td class="label">Enquiry No</td>
                          <td>: ${reportData.enquiry_no || ''}</td>
                      </tr>
                      <tr>
                          <td class="label">Customer Name</td>
                          <td>: ${reportData.client_name || 'DUMMY'}</td>
                          <td class="label">Estimate No</td>
                          <td>: ${reportData.estimate_no || '12'}</td>
                      </tr>
                      <tr>
                          <td class="label">Department</td>
                          <td>: ${reportData.department || ''}</td>
                          <td class="label">Estimate Value</td>
                          <td>: ${reportData.estimate_value || '10'}</td>
                      </tr>
                      <tr>
                          <td class="label">Main Contractor</td>
                          <td>: ${reportData.main_contractor_name || 'DUMMY'}</td>
                          <td class="label">Estimated By</td>
                          <td>: ${reportData.estimatedBy?.name || 'Salium Aly'}</td>
                      </tr>
                      <tr>
                          <td class="label">Contact Person</td>
                          <td>: ${reportData.main_contractor?.contactPersons?.[0]?.name || ''}</td>
                          <td class="label">Payment Terms</td>
                          <td>: ${reportData.payment_terms || ''}</td>
                      </tr>
                      <tr>
                          <td class="label">No</td>
                          <td>: ${reportData.no || ''}</td>
                          <td class="label">Contract Value in OMR</td>
                          <td>: ${reportData.contract_value || ''}</td>
                      </tr>
                      <tr>
                          <td class="label">Document Date</td>
                          <td>: ${formatDate(reportData.document_date || 'Jul 9, 2025')}</td>
                          <td class="label">Contract Status</td>
                          <td>: ${reportData.contract_status || ''}</td>
                      </tr>
                      <tr>
                          <td class="label">Project Manager</td>
                          <td>: ${reportData.project_manager?.name || 'Bala Bala'}</td>
                          <td class="label">Start Date</td>
                          <td>: ${formatDate(reportData.start_date || 'Jun 30, 2025')}</td>
                      </tr>
                      <tr>
                          <td class="label">Other Dept. Involved</td>
                          <td>: ${reportData.other_dept_involved || 'no'}</td>
                          <td class="label">End Date</td>
                          <td>: ${formatDate(reportData.end_date || 'Aug 20, 2025')}</td>
                      </tr>
                      <tr>
                          <td class="label">Sales Order Ref</td>
                          <td>: ${reportData.sales_order_ref || ''}</td>
                          <td class="label">Contract Duration</td>
                          <td>: ${reportData.contract_duration || ''}</td>
                      </tr>
                      <tr>
                          <td class="label"></td>
                          <td></td>
                          <td class="label">To Be Finalized By</td>
                          <td>: ${reportData.to_be_finalized_by || ''}</td>
                      </tr>
                      <tr>
                          <td class="label"></td>
                          <td></td>
                          <td class="label">Planned Engineer</td>
                          <td>: ${reportData.planned_engineer?.name || ''}</td>
                      </tr>
                      <tr>
                          <td class="label"></td>
                          <td></td>
                          <td class="label">Branch</td>
                          <td>: ${reportData.branch?.name || ''}</td>
                      </tr>
                      <tr>
                          <td class="label"></td>
                          <td></td>
                          <td class="label">Revision</td>
                          <td>: ${reportData.revision || ''}</td>
                      </tr>
      </table>
      
      <!-- Details of Jobs & Sub-jobs -->
      <h2 style="margin-top: 25px;"><b>Details of Jobs & Sub-jobs</b></h2>
      <table class="table table-outer-border">
       <colgroup>
                <col style="width: 5%">
                <col style="width: 15%">
                <col style="width: 25%">
                <col style="width: 8%">
                <col style="width: 8%">
                <col style="width: 12%">
                <col style="width: 12%">
                <col style="width: 15%">
              </colgroup>

        <thead>
          <tr>
                                 <th>#</th>
                              <th>Division Code</th>
                              <th>Division Name</th>
                              <th>Department</th>
                              <th>Contract Value</th>
                              <th>Estimate Value</th>
                              <th>Remarks</th>
                              <th>Prev. Revised Amount</th>
          </tr>
        </thead>
        <tbody>
          ${shift.items.map((item, i) => `
            <tr>
              <td class="text-center">${i + 1}</td>
              <td class="text-center">${item.division_code || ''}</td>
              <td class="text-left">${item.division_name || ''}</td>
              <td class="text-center">${item.department || ''}</td>
              <td class="text-center">${item.contract_value ? parseFloat(item.contract_value).toFixed(3) : '0.000'}</td>
              <td class="text-center">${item.estimate_value ? parseFloat(item.estimate_value).toFixed(3) : '0.000'}</td>
              <td class="text-center">${item.remarks || ''}</td>
              <td class="text-center">${item.prev_revised_amount ? parseFloat(item.prev_revised_amount).toFixed(3) : '0.000'}</td>
            </tr>
          `).join('')}
        </tbody>
       
      </table>
      
      
      
      
      <!-- Summary Section -->
      <table class="table" style="margin-top: 30px;">
        <tr>
          <td style="vertical-align:top; padding:0px;">
            <table class="table inner-table" style="width: 100%;">
              <tr>
                <td style="width:15%;">Prepared By</td>
                <td style="width:25%;">: <b>${reportData.preparedBy?.name || '&nbsp;'}</b></td>
                <td style="width:15%;">Noted By</td>
                <td style="width:25%;">: <b>${reportData.notedBy?.name || '&nbsp;'}</b></td>
              </tr>
              <tr>
                <td>TApproved By</td>
                <td>: <b>${reportData.approvedBy?.name || '&nbsp;'}</b></td>
               
              </tr>
             
            </table>
          </td>
        </tr>
      </table>
    `;

    // ================ GENERATE PDF ================
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    // Send PDF response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=job_trasnmittal_${shift.job_code}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); return;


      

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ 
      error: 'Failed to generate PDF',
      details: error.message 
    });
  }
}




//generateJobTransmittalPDF
module.exports = {
  generateJobCastingPDF,
  generateJobTransmittalPDF
};
