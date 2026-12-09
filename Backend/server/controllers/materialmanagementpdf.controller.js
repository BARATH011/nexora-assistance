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
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const ChartAccount = require('../models/ChartAccount');
const MaterialIssue = require('../models/MaterialIssue');
const MaterialIssueItems = require('../models/MaterialIssueItems');
const MaterialTransfer = require('../models/MaterialTransfer');
const MaterialTransferItems = require('../models/MaterialTransferItems');
const Branch = require('../models/Branch');
const CompanyDetails = require('../models/CompanyDetails');
const Currency = require('../models/Currency');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const FreightCharges = require('../models/FreightCharges');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const fs = require('fs');

const MaterialReceipt = require('../models/MaterialReceipt');
const MaterialReceiptItems = require('../models/MaterialReceiptItems');
const PriceList = require('../models/PriceList'); 
const Journal = require('../models/JournalEntry')
const puppeteer = require('puppeteer');

async function generateMaterialIssuePDF(req, res) {
  const document_id = req.body.document_id;
  
  try {
    const materialIssue = await MaterialIssue.getById(document_id, req);

    if (materialIssue) {
      // Fetch related data
      const requester = await Employee.getById(materialIssue.employee_id, req);
      materialIssue.requester = requester;
      
      const approver = await Employee.getById(materialIssue.approver_id, req);
      materialIssue.approver = approver;
      
      const project = await BpProject.getById(materialIssue.project_id, req);
      materialIssue.project = project;
      
      const costCenter = await CostCenter.getById(materialIssue.cost_center_id, req);
      materialIssue.costCenter = costCenter;
      
      const fromWarehouse = await WareHouse.getById(materialIssue.from_warehouse_id, req);
      materialIssue.fromWarehouse = fromWarehouse;
      
      const toWarehouse = await WareHouse.getById(materialIssue.to_warehouse_id, req);
      materialIssue.toWarehouse = toWarehouse;
      
      // Fetch items
      const items = await MaterialIssueItems.getByInvoiceId(document_id, req);
      
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        const uom = await UomGroup.getById(element.uom_code, req);
        element.uom_name = uom?.name;
        const itemDetails = await Items.getById(element.item_id, req);
        element.item_code = itemDetails?.item_no || '';
        element.item_name = itemDetails?.item_name || '';
        const fromWarehouseItem = await WareHouse.getById(element.from_warehouse_id, req);
        element.from_warehouse_name = fromWarehouseItem?.name || '';
        const toWarehouseItem = await WareHouse.getById(element.to_warehouse_id, req);
        element.to_warehouse_name = toWarehouseItem?.name || '';
      }

      materialIssue.items = items;
      
      // Fetch attachments
      const attachments_list = await Files.getByParentId('material_issue', document_id, req);
      materialIssue.attachments_list = attachments_list;
      
      // Fetch company details
      const branch_details = await Branch.getById(materialIssue.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      materialIssue.company = company_details;
      
      // Fetch approval details if needed
      // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Material Issue", materialIssue.id, req);
      // materialIssue.approvedBy = inboxAuthorizer;
      // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Material Issue", materialIssue.id, req);
      // materialIssue.authorizer = Authorizer;
    }

    const reportData = materialIssue;
    const company = materialIssue?.company;
    const items = materialIssue?.items || [];
    
    // Get header and footer images
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    // Calculate totals
    const totalQty = items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const htmlContent = `
<!-- MATERIAL ISSUE PDF HTML -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>MATERIAL ISSUE</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label" style="width: 20%;">Issue No</td>
          <td style="width: 30%;">: ${reportData.issue_no || ''}</td>
          <td class="label" style="width: 20%;">Issue Date</td>
          <td style="width: 30%;">: ${formatDate(reportData.issue_date)}</td>
        </tr>
        <tr>
          <td class="label">Project</td>
          <td>: ${reportData.project?.name || ''}</td>
          <td class="label">Cost Center</td>
          <td>: ${reportData.costCenter?.name || ''}</td>
        </tr>
        <tr>
          <td class="label">From Warehouse</td>
          <td>: ${reportData.fromWarehouse?.name || ''}</td>
          <td class="label">To Warehouse</td>
          <td>: ${reportData.toWarehouse?.name || ''}</td>
        </tr>
        <tr>
          <td class="label">Requester</td>
          <td>: ${reportData.requester?.name || ''}</td>
          <td class="label">Approver</td>
          <td>: ${reportData.approver?.name || ''}</td>
        </tr>
        <tr>
          <td class="label">Reference No</td>
          <td>: ${reportData.reference_no || ''}</td>
          <td class="label">Status</td>
          <td>: ${reportData.status || ''}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<!-- Material Issue Items Table -->
<table class="table table-outer-border" style="width: 100%; border-collapse: collapse; margin-top: 20px;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 25%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 10%">
    <col style="width: 10%">
    <col style="width: 10%">
    <col style="width: 12%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>Qty</th>
      <th>UOM</th>
      <th>From Warehouse</th>
      <th>To Warehouse</th>
      <th>Unit Cost</th>
      <th>Total Cost</th>
    </tr>
  </thead>
  <tbody>
    ${items.map((item, index) => {
      const isLastItem = index === items.length - 1;
      const borderStyle = isLastItem ? "1px solid black" : "1px solid transparent";
      const unitCost = parseFloat(item.unit_cost || 0);
      const quantity = parseFloat(item.quantity || 0);
      const totalCost = (unitCost * quantity).toFixed(3);

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${index + 1}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_code || ''}</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${quantity.toFixed(3)}
          </td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.from_warehouse_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.to_warehouse_name || ''}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">
            ${unitCost.toFixed(3)}
          </td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">
            ${totalCost}
          </td>
        </tr>
      `;
    }).join('')}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="3" style="text-align: right; border-top:1px solid black; font-weight: bold;">Total:</td>
      <td style="text-align: center; border-top:1px solid black; font-weight: bold;">
        ${totalQty.toFixed(3)}
      </td>
      <td style="border-top:1px solid black;"></td>
      <td style="border-top:1px solid black;"></td>
      <td style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black; font-weight: bold;">Total Cost:</td>
      <td style="text-align: right; border-top:1px solid black; font-weight: bold;">
        ${items.reduce((sum, item) => {
          const unitCost = parseFloat(item.unit_cost || 0);
          const quantity = parseFloat(item.quantity || 0);
          return sum + (unitCost * quantity);
        }, 0).toFixed(3)}
      </td>
    </tr>
    <tr>
      <td colspan="6" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Purpose / Remarks:</b> ${reportData.purpose || reportData.remarks || ''}</td>
          </tr>
          <tr>
            <td style="padding: 4px;"><b>Notes:</b> ${reportData.notes || ''}</td>
          </tr>
          <tr>
            <td style="padding: 4px;"></td>
          </tr>
        </table>
      </td>
      <td colspan="3" style="border-top: 1px solid black; padding: 4px 0; vertical-align: top;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total Items:</b></div>
            <div style="text-align: right;">${items.length}</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total Quantity:</b></div>
            <div style="text-align: right;">${totalQty.toFixed(3)}</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Total Value:</b></div>
            <div style="text-align: right;">
              ${items.reduce((sum, item) => {
                const unitCost = parseFloat(item.unit_cost || 0);
                const quantity = parseFloat(item.quantity || 0);
                return sum + (unitCost * quantity);
              }, 0).toFixed(3)}
            </div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Signatures Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width: 25%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>Prepared By</b><br>
            ${reportData.requester?.name || ''}
          </td>
          <td style="width: 25%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>Checked By</b><br>
            ${reportData.approver?.name || ''}
          </td>
          <td style="width: 25%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>From Warehouse Incharge</b><br>
            ${reportData.fromWarehouse?.incharge_name || ''}
          </td>
          <td style="width: 25%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>To Warehouse Incharge</b><br>
            ${reportData.toWarehouse?.incharge_name || ''}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=material_issue_${reportData.issue_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);

  } catch (error) {
    console.error('Error generating Material Issue PDF:', error);
    res.status(500).json({ error: 'Failed to generate Material Issue PDF' });
  }
}


async function generatePDF(htmlContent, headerImage, footerImage) {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', // Your Chrome path
    headless: true,
    dumpio: true,
  });

    //   const browser = await puppeteer.launch({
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
      top: '30mm',
      right: '10mm',
      bottom: '30mm',
      left: '10mm',
    },
    displayHeaderFooter: true,
    headerTemplate: `<div style="text-align: center;  margin:0 auto;">
            <img src="data:image/png;base64,${headerImage}" style="margin-top:-5px;width: 100%; height: 80px;" />
        </div>`,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
          <img src="data:image/png;base64,${footerImage}" style="margin-bottom:-20px;width: 100%; height: auto;" />
        </div>`,

  });

  await browser.close();
  return pdfBuffer;
}


function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}



async function generateMaterialReceiptPDF(req, res) {
  const document_id = req.body.document_id;
  
  try {
    const materialReceipt = await MaterialReceipt.getById(document_id, req);

    if (materialReceipt) {
      // Fetch related data
      const createdBy = await Employee.getById(materialReceipt.created_by, req);
      materialReceipt.createdBy = createdBy;
      
      const project = await BpProject.getById(materialReceipt.bp_project_id, req);
      materialReceipt.project = project;
      
      const priceList = await PriceList.getById(materialReceipt.price_list_id, req);
      materialReceipt.priceList = priceList;
      
      const journal = await Journal.getById(materialReceipt.journal_id, req);
      materialReceipt.journal = journal;
      
      // Fetch items
      const items = await MaterialReceiptItems.getByInvoiceId(document_id, req);
      
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        const uom = await UomGroup.getById(element.uom_code, req);
        element.uom_name = uom?.name;
        const itemDetails = await Items.getById(element.item_id, req);
        element.item_code = itemDetails?.item_no || '';
        element.item_name = itemDetails?.item_name || '';
        const warehouse = await WareHouse.getById(element.warehouse_id, req);
        element.warehouse_name = warehouse?.name || '';
        const costCenter = await CostCenter.getById(element.cost_center_id, req);
        element.cost_center_name = costCenter?.name || '';
        const account = await ChartAccount.getById(element.inventory_account_id, req);
        element.account_name = account?.name || '';
        const itemProject = await BpProject.getById(element.bp_project_id, req);
        element.project_name = itemProject?.name || '';
      }

      materialReceipt.items = items;
      
      // Fetch attachments
      const attachments_list = await Files.getByParentId('material_receipt', document_id, req);
      materialReceipt.attachments_list = attachments_list;
      
      // Fetch company details
      const branch_details = await Branch.getById(materialReceipt.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      materialReceipt.company = company_details;
      
      // Fetch approval details if needed
      // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Material Receipt", materialReceipt.id, req);
      // materialReceipt.approvedBy = inboxAuthorizer;
      // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Material Receipt", materialReceipt.id, req);
      // materialReceipt.authorizer = Authorizer;
    }

    const reportData = materialReceipt;
    const company = materialReceipt?.company;
    const items = materialReceipt?.items || [];
    
    // Get header and footer images
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    // Calculate totals
    const totalQty = items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    const totalAmount = items.reduce((sum, item) => {
      return sum + (parseFloat(item.total) || 0);
    }, 0);

    const htmlContent = `
<!-- MATERIAL RECEIPT PDF HTML -->
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>MATERIAL RECEIPT</b>
</div>

<!-- Document Info Table -->
<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label" style="width: 20%;">Receipt No</td>
          <td style="width: 30%;">: ${reportData.receipt_no || ''}</td>
          <td class="label" style="width: 20%;">Receipt Date</td>
          <td style="width: 30%;">: ${formatDate(reportData.receipt_date)}</td>
        </tr>
        <tr>
          <td class="label">Posting Date</td>
          <td>: ${formatDate(reportData.posting_date)}</td>
          <td class="label">Document Date</td>
          <td>: ${formatDate(reportData.document_date)}</td>
        </tr>
        <tr>
          <td class="label">Project</td>
          <td>: ${reportData.project?.name || ''}</td>
          <td class="label">Price List</td>
          <td>: ${reportData.priceList?.name || ''}</td>
        </tr>
        <tr>
          <td class="label">Status</td>
          <td>: ${reportData.status || ''}</td>
          <td class="label">Journal</td>
          <td>: ${reportData.journal?.journal_no || ''}</td>
        </tr>
        <tr>
          <td class="label">Reference 1</td>
          <td>: ${reportData.ref1 || ''}</td>
          <td class="label">Reference 2</td>
          <td>: ${reportData.ref2 || ''}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<!-- Material Receipt Items Table -->
<table class="table table-outer-border" style="width: 100%; border-collapse: collapse; margin-top: 20px;">
  <colgroup>
    <col style="width: 5%">
    <col style="width: 12%">
    <col style="width: 20%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 8%">
    <col style="width: 7%">
    <col style="width: 8%">
  </colgroup>
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>Qty</th>
      <th>UOM</th>
      <th>Unit Price</th>
      <th>Total</th>
      <th>Warehouse</th>
      <th>Cost Center</th>
      <th>Project</th>
      <th>Account</th>
    </tr>
  </thead>
  <tbody>
    ${items.map((item, index) => {
      const isLastItem = index === items.length - 1;
      const borderStyle = isLastItem ? "1px solid black" : "1px solid transparent";
      const quantity = parseFloat(item.quantity || 0);
      const unitPrice = parseFloat(item.unit_price || 0);
      const total = parseFloat(item.total || 0);

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${index + 1}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_code || ''}</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">
            ${quantity.toFixed(3)}
          </td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">
            ${unitPrice.toFixed(3)}
          </td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">
            ${total.toFixed(3)}
          </td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.warehouse_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.cost_center_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.project_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.account_name || ''}</td>
        </tr>
      `;
    }).join('')}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="3" style="text-align: right; border-top:1px solid black; font-weight: bold;">Total:</td>
      <td style="text-align: center; border-top:1px solid black; font-weight: bold;">
        ${totalQty.toFixed(3)}
      </td>
      <td style="border-top:1px solid black;"></td>
      <td style="text-align: right; border-top:1px solid black; font-weight: bold;">Total Amount:</td>
      <td style="text-align: right; border-top:1px solid black; font-weight: bold;">
        ${totalAmount.toFixed(3)}
      </td>
      <td colspan="4" style="border-top:1px solid black;"></td>
    </tr>
    <tr>
      <td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
        <table class="table inner-table" style="width: 100%; height: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px;"><b>Remarks:</b> ${reportData.remarks || ''}</td>
          </tr>
          <tr>
            <td style="padding: 4px;"><b>Journal Remarks:</b> ${reportData.journal_remark || ''}</td>
          </tr>
          <tr>
            <td style="padding: 4px;"><b>Document Name:</b> ${reportData.name || ''}</td>
          </tr>
        </table>
      </td>
      <td colspan="4" style="border-top: 1px solid black; padding: 4px 0; vertical-align: top;">
        <div style="display: flex; flex-direction: column;">
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Items:</b></div>
            <div style="text-align: right;">${items.length}</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Quantity:</b></div>
            <div style="text-align: right;">${totalQty.toFixed(3)}</div>
          </div>
          <div style="display: flex; border-bottom: 1px solid black; padding: 4px;">
            <div style="flex: 1;"><b>Total Amount:</b></div>
            <div style="text-align: right;">${totalAmount.toFixed(3)}</div>
          </div>
          <div style="display: flex; padding: 4px;">
            <div style="flex: 1;"><b>Document Total:</b></div>
            <div style="text-align: right; font-weight: bold;">${reportData.total ? parseFloat(reportData.total).toFixed(3) : '0.000'}</div>
          </div>
        </div>
      </td>
    </tr>
  </tfoot>
</table>

<!-- Signatures Section -->
<table class="table" style="margin-top: 30px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td style="width: 33%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>Prepared By</b><br>
            ${reportData.createdBy?.name || ''}
          </td>
          <td style="width: 33%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>Checked By</b><br>
            ${reportData.checked_by || ''}
          </td>
          <td style="width: 34%; text-align: center; border-bottom: 1px solid #000; padding-bottom: 30px;">
            <b>Approved By</b><br>
            ${reportData.approved_by || ''}
          </td>
        </tr>
       
      </table>
    </td>
  </tr>
</table>
`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=material_receipt_${reportData.receipt_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);

  } catch (error) {
    console.error('Error generating Material Receipt PDF:', error);
    res.status(500).json({ error: 'Failed to generate Material Receipt PDF' });
  }
}

async function generateMaterialReceiptPDF_new(req, res) {
  const document_id = req.body.document_id;
  
  try {
    const materialReceipt = await MaterialReceipt.getById(document_id, req);
    console.log("materialReceipt", materialReceipt)

    if (!materialReceipt) {
      return res.status(404).json({ message: "Material Receipt not found" });
    }

    // Fetch created by employee
    const createdBy = await Employee.getById(materialReceipt.created_by, req);
    materialReceipt.createdBy = createdBy;

    // Fetch vendor/supplier details (similar to customer in sales delivery)
    const vendor = await BusinessPartner.getById(materialReceipt.vendor_id, req);
    const billing = await BusinesspartnerAddress.getByBpId(materialReceipt.vendor_id, 'billing_address', req);
    let billing_address = '';
    if (billing && billing.length > 0) { 
      billing_address = billing[0]?.address || '';
    }
    vendor.billing_address = billing_address;
    
    // Fetch contact persons for vendor
    const contactPersons = await BPContactPerson.getByBpId(materialReceipt.vendor_id, req);
    vendor.contactPersons = contactPersons;

    // Fetch project
    const project = await BpProject.getById(materialReceipt.bp_project_id, req);
    
    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(materialReceipt.payment_term_id, req);

    materialReceipt.vendor = vendor;
    materialReceipt.project = project;
    materialReceipt.payment_terms = payment_terms;

    // Fetch items
    const items = await MaterialReceiptItems.getByInvoiceId(document_id, req);
    
    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const itemDetails = await Items.getById(element.item_id, req);
      element.item_code = itemDetails?.item_no || '';
      element.item_name = itemDetails?.name || '';
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.name || '';
      const costCenter = await CostCenter.getById(element.cost_center_id, req);
      element.cost_center_name = costCenter?.name || '';
    }
    materialReceipt.items = items;

    // Calculate totals
    const totals = {
      quantity: items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
      unit_price: items.reduce((sum, item) => sum + (parseFloat(item.unit_price) || 0), 0),
      total: items.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0),
      totalAmount: items.reduce((sum, item) => sum + (parseFloat(item.total_amount) || 0), 0)
    };
    
    // Fetch company details with header/footer images
    // const branch = await Branch.getById(materialReceipt.branch_id, req);
     const branch = await Branch.getById(1, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    materialReceipt.company = company;

    // Prepare report data
    const reportData = materialReceipt;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    // Generate HTML content using the same structure as sales delivery
    let htmlContent = generateMaterialReceiptHTML(reportData, totals);
    
    // Use your existing generatePDF function
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    // Send PDF as response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=material_receipt_${reportData.receipt_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); 

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

// Helper functions
const formatNumber = (num) => {
  return num ? parseFloat(num).toFixed(3) : '0.000';
};

// const formatDate = (dateString) => {
//   if (!dateString) return '';
//   const date = new Date(dateString);
//   return date.toLocaleDateString('en-GB');
// };

// HTML generation function with the same structure as sales delivery
const generateMaterialReceiptHTML = (reportData, totals) => {
  // Generate items HTML with transparent borders
  let itemCounter = 1;
  const itemsHTML = reportData.items.map((item, index) => {
    const quantity = parseFloat(item.quantity || 0);
    
    return `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_code || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_name || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">${formatNumber(quantity)}</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${item.uom_name || ''}</td>
    </tr>
  `;
  }).join('');

  // Calculate empty rows needed
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 20 - itemsCount);
  
  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from({ length: emptyRowsNeeded }, () => `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
    </tr>
  `).join('');

  // Generate receipt details (right side table)
  const receiptDetails = `
    <tr>
      <td width="24%">Document No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.receipt_no || ''}</b></td>
      <td width="25%">Document Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.document_date)}</b></td>
    </tr>
   <!-- <tr>
      <td>Posting Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.posting_date)}</td>
      <td>Document Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.document_date)}</td>
    </tr>
    <tr>
      <td>Due Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.due_date)}</td>
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ''}</td>
    </tr>-->
    <tr>
      <td>Reference 1 <span style="float:right">:</span></td>
      <td>${reportData.ref1 || ''}</td>
      <td>Reference 2 <span style="float:right">:</span></td>
      <td>${reportData.ref2 || ''}</td>
    </tr>
   <!-- <tr>
      <td>Journal <span style="float:right">:</span></td>
      <td>${reportData.journal_id || ''}</td>
      <td>Price List <span style="float:right">:</span></td>
      <td>${reportData.price_list_id || ''}</td>
    </tr>
    <tr>
      <td>Status <span style="float:right">:</span></td>
      <td>${reportData.status || ''}</td>
      <td></td>
      <td></td>
    </tr>-->
  `;

  // Main HTML - Using the same table structure as sales delivery
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px;"><b>MATERIAL RECEIPT</b></div>
        
       
        
        <!-- Items table - 5 columns -->
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;border-collapse: collapse;">
         <thead>
            <tr>
              <td colspan="2" style="vertical-align:top;padding:5px;" width="40%">
                <b><u>Details</u></b>
                <p style="margin: 5px 0;"><b>${reportData.vendor?.name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
  <p style="margin: 2px 0;">
  <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}<br>
  
  <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ""}
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ""}<br>
  
  <b>Email:</b> ${reportData.vendor?.contactPersons?.[0]?.email || ''}
</p>


              </td>
              <td colspan="3" style="vertical-align:top;padding:5px;" width="60%">
                <table class="table inner-table" style="height:100%">
                  ${receiptDetails}
                </table>
              </td>
            </tr>
            <tr>
              <td colspan="5" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                Project Code/Name &nbsp; : &nbsp; ${reportData.project?.code || ''} / ${reportData.project?.name || ''}
              </td>
            </tr>
          </thead>
        <tbody>
            <tr>
              <th style="text-align:center;">Sl.<br>No</th>
              <th style="text-align:center;">Item Code</th>
              <th style="text-align:center;">Description</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:center;">UOM</th>
            </tr>
          </tbody>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <!-- Final empty row -->
            <tr>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none; text-align: right;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
            </tr>
          </tbody>
          
            <tr>
              <td colspan="3" class="text-center" style="border-top: 1px solid black;text-align:right;">Total</td>
              <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.quantity)}</td>
              <td class="text-center" style="border-top: 1px solid black;"></td>
            </tr>
          
<tfoot>
            <tr>
            <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
              <u><b>Remarks</b></u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                ${reportData.remarks || 'Materials received as per agreed terms and conditions.'}
              </div>
            </td>
            <td colspan="2" style="padding: 8px; vertical-align: middle; text-align: right;">
              <strong>E & O.E</strong>
            </td>
          </tr>
          </tfoot>
        </table>
        
        <!-- Remarks row - 5 columns to match items table -->
        <table class="table inner-table" cellspacing="0" cellpadding="0" style="width: 100%; border: 1px solid black; border-top: none; margin-top: -1px;">
        
        </table>

<!-- Company Name and Signature Section -->
<div style="width:100%; margin-top: 10px; font-family: Arial, Helvetica, sans-serif;">
  <div style="display: flex; justify-content: space-between; align-items: flex-start;">
    <!-- Left side: Prepared By -->
    <div style="text-align: left; padding: 10px; align-self: flex-start;">
      
    </div>
    
    <!-- Middle: Checked By -->
    <div style="text-align: center; padding: 10px; align-self: flex-start;">
     
    </div>
    
    <!-- Right side: Company Name and Signature -->
    <div style="text-align: right; padding: 10px; align-self: flex-start;">
      For <strong>${reportData.company?.company_name || 'Company Name'}</strong><br><br>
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



async function generateMaterialIssuePDF_new(req, res) {
  const document_id = req.body.document_id;
  
  try {
    console.log('=== STARTING MATERIAL ISSUE PDF GENERATION ===');
    console.log('Document ID:', document_id);
    
    const materialIssue = await MaterialIssue.getById(document_id, req);
    
    if (!materialIssue) {
      console.log('❌ Material Issue not found!');
      return res.status(404).json({ message: "Material Issue not found" });
    }

    console.log('✅ Material Issue fetched');
    console.log('Material Issue ID:', materialIssue.id);
    console.log('=== CHECKING FOR VENDOR ID ===');
    console.log('materialIssue object keys:', Object.keys(materialIssue));
    
    // Check ALL possible vendor/customer fields
    const vendorId = materialIssue.vendor_id;
    const customerId = materialIssue.customer_id;
    const supplierId = materialIssue.supplier_id;
    const bpId = materialIssue.bp_id;
    const businessPartnerId = materialIssue.business_partner_id;
    
    console.log('vendor_id:', vendorId);
    console.log('customer_id:', customerId);
    console.log('supplier_id:', supplierId);
    console.log('bp_id:', bpId);
    console.log('business_partner_id:', businessPartnerId);
    
    // Determine which ID to use
    let businessPartnerIdToUse = null;
    if (vendorId) {
      businessPartnerIdToUse = vendorId;
      console.log('Using vendor_id:', businessPartnerIdToUse);
    } else if (customerId) {
      businessPartnerIdToUse = customerId;
      console.log('Using customer_id:', businessPartnerIdToUse);
    } else if (supplierId) {
      businessPartnerIdToUse = supplierId;
      console.log('Using supplier_id:', businessPartnerIdToUse);
    } else if (bpId) {
      businessPartnerIdToUse = bpId;
      console.log('Using bp_id:', businessPartnerIdToUse);
    } else if (businessPartnerId) {
      businessPartnerIdToUse = businessPartnerId;
      console.log('Using business_partner_id:', businessPartnerIdToUse);
    } else {
      console.log('⚠️ No business partner ID found in materialIssue');
      console.log('Will use fromWarehouse details instead');
    }
    
    // Fetch vendor/business partner if ID exists
    if (businessPartnerIdToUse) {
      console.log('=== FETCHING BUSINESS PARTNER ===');
      console.log('Business Partner ID to fetch:', businessPartnerIdToUse);
      
      const vendor = await BusinessPartner.getById(businessPartnerIdToUse, req);
      
      if (vendor) {
        console.log('✅ Business Partner fetched successfully');
        console.log('Business Partner object:', JSON.stringify(vendor, null, 2));
        console.log('Business Partner keys:', Object.keys(vendor));
        
        // Check what name field exists
        const vendorName = vendor.name || vendor.vendor_name || vendor.business_name || vendor.company_name || '';
        console.log('Vendor name found:', vendorName);
        
        // Fetch billing address
        console.log('Fetching billing address...');
        const billing = await BusinesspartnerAddress.getByBpId(businessPartnerIdToUse, 'billing_address', req);
        console.log('Billing address result:', billing);
        
        let billing_address = '';
        if (billing && Array.isArray(billing) && billing.length > 0) {
          billing_address = billing[0]?.address || '';
          console.log('Billing address extracted:', billing_address);
        } else {
          console.log('No billing address found or empty array');
        }
        
        // Fetch contact persons
        console.log('Fetching contact persons...');
        const contactPersons = await BPContactPerson.getByBpId(businessPartnerIdToUse, req);
        console.log('Contact persons result:', contactPersons);
        
        // Create vendor object with all data
        materialIssue.vendor = {
          vendor_name: vendorName,
          billing_address: billing_address,
          vat_no: vendor.vat_no || vendor.tax_number || vendor.vatin || '',
          contactPersons: contactPersons || []
        };
        
        console.log('✅ Vendor object created:', materialIssue.vendor);
      } else {
        console.log('❌ Business Partner not found or returned null');
      }
    }
    

    const requester = await Employee.getById(materialIssue.employee_id, req);

    materialIssue.requester = requester;

    // Fetch approver employee
   
    const approver = await Employee.getById(materialIssue.approver_id, req);
  
    materialIssue.approver = approver;

    // Fetch project details
    console.log('=== FETCHING PROJECT ===');
    console.log('Project ID:', materialIssue.project_id);
    const project = await BpProject.getById(materialIssue.project_id, req);
    console.log('Project fetched:', project ? 'YES' : 'NO');
    materialIssue.project = project;

    const costCenter = await CostCenter.getById(materialIssue.cost_center_id, req);
 
    materialIssue.costCenter = costCenter;

    // Fetch from warehouse details
   
    const fromWarehouse = await WareHouse.getById(materialIssue.from_warehouse_id, req);
 
    materialIssue.fromWarehouse = fromWarehouse;

    
    const toWarehouse = await WareHouse.getById(materialIssue.to_warehouse_id, req);
   
    materialIssue.toWarehouse = toWarehouse;

  
    const items = await MaterialIssueItems.getByInvoiceId(document_id, req);
    
    
    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const itemDetails = await Items.getById(element.item_id, req);
      element.item_code = itemDetails?.item_no || '';
      element.item_name = itemDetails?.name || '';
      const fromWarehouseItem = await WareHouse.getById(element.from_warehouse_id, req);
      element.from_warehouse_name = fromWarehouseItem?.name || '';
      const toWarehouseItem = await WareHouse.getById(element.to_warehouse_id, req);
      element.to_warehouse_name = toWarehouseItem?.name || '';
    }
    materialIssue.items = items;


    
    // Calculate totals
    const totals = {
      quantity: items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
      unit_cost: items.reduce((sum, item) => sum + (parseFloat(item.unit_cost) || 0), 0),
      total_cost: items.reduce((sum, item) => {
        const unitCost = parseFloat(item.unit_cost || 0);
        const quantity = parseFloat(item.quantity || 0);
        return sum + (unitCost * quantity);
      }, 0)
    };

    

    const branch = await Branch.getById(1, req);

    
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
   
    }
    materialIssue.company = company;

    if (materialIssue.vendor) {
     
      if (materialIssue.vendor.contactPersons && materialIssue.vendor.contactPersons.length > 0) {
        console.log('First contact person name:', materialIssue.vendor.contactPersons[0]?.name);
      } else {
        console.log('No contact persons found');
      }
    } else {
      console.log('⚠️ Vendor is undefined - will use warehouse details in PDF');
    }

    // Prepare report data
    const reportData = materialIssue;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    
    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

   
    let htmlContent = generateMaterialIssueHTML(reportData, totals);
    
  
    const htmlSample = htmlContent.substring(0, 2000);
 
    
    // Check for vendor name in HTML
    if (reportData.vendor && reportData.vendor.vendor_name) {
      if (htmlSample.includes(reportData.vendor.vendor_name)) {
        console.log('✅ Vendor name found in HTML');
      } else {
        console.log('❌ Vendor name NOT found in HTML');
      }
    }
    

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);


    // Send PDF as response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=material_issue_${reportData.issue_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); 


  } catch (error) {
    console.error('❌ Error generating PDF:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}


const generateMaterialIssueHTML = (reportData, totals) => {
  // Generate items HTML with transparent borders
  console.log("reportData.vendor?", reportData.vendor);
  
  let itemCounter = 1;
  const itemsHTML = reportData.items.map((item) => {
 
    const quantity = parseFloat(item.quantity || 0);
    
    return `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_code || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_name || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">${formatNumber(quantity)}</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${item.uom_name || ''}</td>
    </tr>
  `;
  }).join('');

  // Calculate empty rows needed
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 20 - itemsCount);
  
  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from({ length: emptyRowsNeeded }, () => `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: right;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
    </tr>
  `).join('');

  // Generate issue details (right side table) - EXACT same structure as material receipt
  const issueDetails = `
    <tr>
      <td width="24%">Document No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.issue_no || ''}</b></td>
      <td width="25%">Document Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.issue_date)}</b></td>
    </tr>
   
    <tr>
      <td>Ref 1 <span style="float:right">:</span></td>
      <td>${reportData.ref1 || ''}</td>
      <td>Ref 2 <span style="float:right">:</span></td>
      <td>${reportData.ref2|| ''}</td>
    </tr>
  `;

  // Main HTML - Using EXACT same table structure as material receipt
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px;"><b>${reportData.title_type || 'MATERIAL ISSUE'}</b></div>
        
      
        
        <!-- Items table -->
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;border-collapse: collapse;">
          <thead>
            <tr>
              <!-- Left side: Vendor Details (spans 2 columns) -->
              <td colspan="2" style="vertical-align:top;padding:5px;">
                <b><u>Details</u></b>
                <p><b>${reportData.vendor?.vendor_name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
                <p>
                  <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}<br>
                  <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''} 
                  <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
                  Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}
                </p>
              </td>
              <!-- Right side: Issue Details (spans 3 columns) -->
              <td colspan="3" style="vertical-align:top;padding:5px;">
                <table class="table inner-table" style="height:100%; width:100%;">
                  ${issueDetails}
                </table>
              </td>
            </tr>
            <tr>
              <td colspan="5" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                Project Code/Name &nbsp; : &nbsp; ${reportData.project?.code || ''} / ${reportData.project?.name || ''}
              </td>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th style="text-align:center;">Sl.<br>No</th>
              <th style="text-align:center;">Item Code</th>
              <th style="text-align:center;">Description</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:center;">UOM</th>
            </tr>
          </tbody>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <!-- Final empty row -->
            <tr>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none; text-align: right;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
            </tr>
          </tbody>
         
            <tr>
              <td colspan="3" class="text-center" style="border-top: 1px solid black;text-align:right;">Total</td>
              <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.quantity)}</td>
              <td class="text-center" style="border-top: 1px solid black;"></td>
            </tr>
           <tfoot>
            <tr>
            <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
              <u><b>Purpose / Remarks</b></u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                ${reportData.purpose || reportData.remarks || 'Materials issued as per request and approval.'}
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
  <div style="display: flex; justify-content: space-between; align-items: flex-start;">
    <!-- Left side: Prepared By -->
    <div style="text-align: left; padding: 10px; align-self: flex-start;">
      
    </div>
    
    <!-- Middle: Checked By -->
    <div style="text-align: center; padding: 10px; align-self: flex-start;">
      
    </div>
    
    <!-- Right side: Company Name and Signature -->
    <div style="text-align: right; padding: 10px; align-self: flex-start;">
      For <strong>${reportData.company?.company_name || 'Company Name'}</strong><br><br>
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


// Add this controller function
async function generateMaterialTransferPDF_new(req, res) {
  const document_id = req.body.document_id;
  
  try {
    console.log('=== STARTING MATERIAL TRANSFER PDF GENERATION ===');
    console.log('Document ID:', document_id);
    
    const materialTransfer = await MaterialTransfer.getById(document_id, req);
    
    if (!materialTransfer) {
      console.log('❌ Material Transfer not found!');
      return res.status(404).json({ message: "Material Transfer not found" });
    }

    console.log('✅ Material Transfer fetched');
    console.log('Material Transfer ID:', materialTransfer.id);
    console.log('=== CHECKING FOR VENDOR ID ===');
    console.log('materialTransfer object keys:', Object.keys(materialTransfer));
    
    // Fetch vendor/business partner if ID exists
    if (materialTransfer.vendor_id) {
      console.log('=== FETCHING VENDOR ===');
      console.log('Vendor ID to fetch:', materialTransfer.vendor_id);
      
      const vendor = await BusinessPartner.getById(materialTransfer.vendor_id, req);
      
      if (vendor) {
        console.log('✅ Vendor fetched successfully');
        
        // Fetch billing address
        const billing = await BusinesspartnerAddress.getByBpId(materialTransfer.vendor_id, 'billing_address', req);
        let billing_address = '';
        if (billing && Array.isArray(billing) && billing.length > 0) {
          billing_address = billing[0]?.address || '';
        }
        
        // Fetch contact persons
        const contactPersons = await BPContactPerson.getByBpId(materialTransfer.vendor_id, req);
        
        // Create vendor object with all data
        materialTransfer.vendor = {
          vendor_name: vendor.name || vendor.vendor_name || '',
          billing_address: billing_address,
          vat_no: vendor.vat_no || vendor.tax_number || '',
          contactPersons: contactPersons || []
        };
        
        console.log('✅ Vendor object created');
      } else {
        console.log('❌ Vendor not found or returned null');
      }
    }
    
    // Fetch contact person details
    console.log('=== FETCHING CONTACT PERSON ===');
    console.log('Contact Person ID:', materialTransfer.contact_person_id);
    if (materialTransfer.contact_person_id) {
      const contactPerson = await BPContactPerson.getById(materialTransfer.contact_person_id, req);
      console.log('Contact Person fetched:', contactPerson ? 'YES' : 'NO');
      materialTransfer.contactPerson = contactPerson;
    }

    // Fetch ship to address
    console.log('=== FETCHING SHIP TO ADDRESS ===');
    console.log('Ship To ID:', materialTransfer.ship_to_id);
    if (materialTransfer.ship_to_id) {
      const shipTo = await BusinesspartnerAddress.getById(materialTransfer.ship_to_id, req);
      console.log('Ship To fetched:', shipTo ? 'YES' : 'NO');
      materialTransfer.shipTo = shipTo;
    }

    // Fetch sales employee
    console.log('=== FETCHING SALES EMPLOYEE ===');
    console.log('Sales Employee ID:', materialTransfer.sales_emp_id);
    if (materialTransfer.sales_emp_id) {
      const salesEmployee = await Employee.getById(materialTransfer.sales_emp_id, req);
      console.log('Sales Employee fetched:', salesEmployee ? 'YES' : 'NO');
      materialTransfer.salesEmployee = salesEmployee;
    }

    // Fetch project details
    console.log('=== FETCHING PROJECT ===');
    console.log('Project ID:', materialTransfer.bp_project_id);
    const project = await BpProject.getById(materialTransfer.bp_project_id, req);
    console.log('Project fetched:', project ? 'YES' : 'NO');
    materialTransfer.project = project;

    // Fetch from warehouse details
    console.log('=== FETCHING FROM WAREHOUSE ===');
    console.log('From Warehouse ID:', materialTransfer.from_warehouse_id);
    const fromWarehouse = await WareHouse.getById(materialTransfer.from_warehouse_id, req);
    console.log('From Warehouse fetched:', fromWarehouse ? 'YES' : 'NO');
    materialTransfer.fromWarehouse = fromWarehouse;

    // Fetch to warehouse details
    console.log('=== FETCHING TO WAREHOUSE ===');
    console.log('To Warehouse ID:', materialTransfer.to_warehouse_id);
    const toWarehouse = await WareHouse.getById(materialTransfer.to_warehouse_id, req);
    console.log('To Warehouse fetched:', toWarehouse ? 'YES' : 'NO');
    materialTransfer.toWarehouse = toWarehouse;

    // Fetch items
    console.log('=== FETCHING ITEMS ===');
    const items = await MaterialTransferItems.getByInvoiceId(document_id, req);
    console.log('Items fetched count:', items ? items.length : 0);
    
    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      // const itemDetails = await Items.getById(element.item_id, req);
      // element.item_code = itemDetails?.item_no || '';
      // element.item_name = itemDetails?.name || '';
      const fromWarehouseItem = await WareHouse.getById(element.from_warehouse_id, req);
      element.from_warehouse_name = fromWarehouseItem?.name || '';
      const toWarehouseItem = await WareHouse.getById(element.to_warehouse_id, req);
      element.to_warehouse_name = toWarehouseItem?.name || '';
      
      // Fetch cost center
      if (element.cost_center_id) {
        const costCenter = await CostCenter.getById(element.cost_center_id, req);
        element.cost_center_name = costCenter?.name || '';
      }
    }
    materialTransfer.items = items;

    // Calculate totals
    const totals = {
      quantity: items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
      unit_price: items.reduce((sum, item) => sum + (parseFloat(item.unit_price) || 0), 0),
      total: items.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0),
      item_cost: items.reduce((sum, item) => sum + (parseFloat(item.item_cost) || 0), 0)
    };
    
    console.log('=== CALCULATED TOTALS ===');
    console.log('Total Quantity:', totals.quantity);
    console.log('Total Amount:', totals.total);
    
    // Fetch company details with header/footer images
    console.log('=== FETCHING COMPANY DETAILS ===');
    console.log('Branch ID:', materialTransfer.branch_id);
    const branch = await Branch.getById(materialTransfer.branch_id || 1, req);
    console.log('Branch fetched:', branch ? 'YES' : 'NO');
    
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
      console.log('Company fetched:', company ? 'YES' : 'NO');
    }
    materialTransfer.company = company;

    // FINAL CHECK BEFORE GENERATING HTML
    console.log('=== FINAL CHECK ===');
    console.log('materialTransfer.vendor:', materialTransfer.vendor);

    // Prepare report data
    const reportData = materialTransfer;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    console.log('=== PDF SETTINGS ===');
    console.log('Header Image URL:', headerImageUrl);
    console.log('Footer Image URL:', footerImageUrl);

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    // Generate HTML content
    console.log('=== GENERATING HTML ===');
    let htmlContent = generateMaterialTransferHTML(reportData, totals);
    
    // Use your existing generatePDF function
    console.log('=== GENERATING PDF ===');
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);
    console.log('✅ PDF generated successfully');

    // Send PDF as response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=material_transfer_${reportData.transfer_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); 
    console.log('✅ PDF sent to client');

  } catch (error) {
    console.error('❌ Error generating PDF:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

const generateMaterialTransferHTML = (reportData, totals) => {
  // Generate items HTML with transparent borders
  let itemCounter = 1;
  const itemsHTML = reportData.items.map((item) => {
    const quantity = parseFloat(item.quantity || 0);
    
    return `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_no || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.item_name || ''}</td>
     <!-- <td style="border-bottom: 1px solid transparent; text-align: left;">${item.from_warehouse_name || ''}</td>
      <td style="border-bottom: 1px solid transparent; text-align: left;">${item.to_warehouse_name || ''}</td>-->
      <td style="border-bottom: 1px solid transparent; text-align: right;">${formatNumber(quantity)}</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">${item.uom_name || ''}</td>
    </tr>
  `;
  }).join('');

  // Calculate empty rows needed
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 20 - itemsCount);
  
  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from({ length: emptyRowsNeeded }, () => `
    <tr>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
      
      <td style="border-bottom: 1px solid transparent; text-align: right;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent; text-align: center;">&nbsp;</td>
    </tr>
  `).join('');

  // Generate transfer details (right side table)
  const transferDetails = `
    <table class="table inner-table" style="height:100%; width:100%;">
    <tr>
      <td width="24%">Transfer No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.transfer_no || ''}</b></td>
      <td width="25%">Transfer Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.transfer_date)}</b></td>
    </tr>
    <tr>
      <td>Posting Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.posting_date)}</td>
      <td>Document Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.document_date)}</td>
    </tr>
    <tr>
      <td>From Warehouse <span style="float:right">:</span></td>
      <td>${reportData.fromWarehouse?.name || ''}</td>
      <td>To Warehouse <span style="float:right">:</span></td>
      <td>${reportData.toWarehouse?.name || ''}</td>
    </tr>
   <!-- <tr>
      <td>Contact Person <span style="float:right">:</span></td>
      <td>${reportData.contactPerson?.name || ''}</td>
      <td>Sales Employee <span style="float:right">:</span></td>
      <td>${reportData.salesEmployee?.name || ''}</td>
    </tr>
    <tr>
      <td>Status <span style="float:right">:</span></td>
      <td>${reportData.status || ''}</td>
      <td>Journal <span style="float:right">:</span></td>
      <td>${reportData.journal_id || ''}</td>
    </tr>-->
    </table>
  `;

  // Main HTML - Using the same structure as material receipt
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px;"><b>${reportData.title_type || 'MATERIAL TRANSFER'}</b></div>
        
        <!-- Main table with header and items -->
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width:100%; border-collapse: collapse;">
          <thead>
            <tr>
             <td colspan="2" style="vertical-align:top;padding:5px;">
                <b><u>Details</u></b>
                <p><b>${reportData.vendor?.vendor_name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
                <p>
                  <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}<br>
                  <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''} 
                  <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
                  Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}
                </p>
              </td>
          
              <!-- Right side: Transfer Details -->
              <td colspan="3" style="vertical-align:top;padding:5px;" width="60%">
              ${transferDetails}
                </td>
                </tr>
                  <tr>
              <td colspan="5" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                Project Code/Name &nbsp; : &nbsp; ${reportData.project?.code || ''} / ${reportData.project?.name || ''}
              </td>
            </tr>
              </td>
            </tr>
            
            <!-- Project row if exists -->
            ${reportData.project?.code || reportData.bp_project_id ? `
              <tr>
                <td colspan="4" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                  Project Code/Name &nbsp; : &nbsp; ${reportData.project?.code || ''} / ${reportData.project?.name || ''}
                </td>
              </tr>
            ` : ''}
            
            <!-- Items table header - Now with 6 columns -->
            <tr>
              <th style="text-align:center; width:8%;">Sl.<br>No</th>
              <th style="text-align:center; width:15%;">Item Code</th>
               <th style="text-align:center; width:30%;">Item Description</th>
             <!-- <th style="text-align:center; width:22%;">From<br>Warehouse</th>
              <th style="text-align:center; width:22%;">To<br>Warehouse</th>-->
              <th style="text-align:center; width:5%;">Qty</th>
              <th style="text-align:center; width:5%;">UOM</th>
            </tr>
          </thead>
          
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <!-- Final empty row -->
            <tr>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
           <!--   <td style="border-bottom: none; text-align: center;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>-->
              <td style="border-bottom: none; text-align: right;">&nbsp;</td>
              <td style="border-bottom: none; text-align: center;">&nbsp;</td>
            </tr>
          </tbody>
          
          <tfoot>
            <!-- Total row -->
            <tr>
              <td colspan="3" style="border-top: 1px solid black; text-align:right; padding: 4px 8px;">
                <b>Total</b>
              </td>
              <td style="border-top: 1px solid black; text-align: right; padding: 4px 8px;">
                <b>${formatNumber(totals.quantity)}</b>
              </td>
              <td style="border-top: 1px solid black;"></td>
            </tr>
            
            <!-- Remarks row -->
            <tr>
              <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
                <u><b>Transfer Remarks</b></u>
                <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                  ${reportData.remarks || reportData.journal_remarks || 'Materials transferred as per request and approval.'}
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
  <div style="display: flex; justify-content: space-between; align-items: flex-start;">
    <!-- Left side: Prepared By -->
    <div style="text-align: left; padding: 10px; align-self: flex-start;">
      
    </div>
    
    <!-- Middle: Checked By -->
    <div style="text-align: center; padding: 10px; align-self: flex-start;">
      
    </div>
    
    <!-- Right side: Company Name and Signature -->
    <div style="text-align: right; padding: 10px; align-self: flex-start;">
      For <strong>${reportData.company?.company_name || 'Company Name'}</strong><br><br>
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
module.exports = {
generateMaterialReceiptPDF,
  generateMaterialIssuePDF, 
  generatePDF,
  generateMaterialReceiptPDF_new,
  generateMaterialIssuePDF_new,
  generateMaterialTransferPDF_new 
};