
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

  
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

 
async function generatePurchaseCompareQuotationPDF(req, res) {
  const document_id = req.body.document_id;
  console.log("document_id single", document_id );
  

  try {
    const purchaseComparequote = await PurchaseComparequote.getById(document_id, req);
    // Fetch all data in parallel where possible
    const [enquiry, requestedBy, preferedBy] = await Promise.all([

      PurchaseEnquiry.getById(purchaseComparequote.enquiry_id, req),
      Employee.getById(purchaseComparequote.requested_by, req),
      Employee.getById(purchaseComparequote.prefered_by, req)
    ]);

    if (!purchaseComparequote) {
      return res.status(404).json({ error: 'Document not found' });
    }
    if(enquiry)
    {
      enquiry.project = await BpProject.getById(enquiry.bp_project_id, req);
    }
    // Assign fetched data
    purchaseComparequote.preferedBy = preferedBy;
    purchaseComparequote.enquiry = enquiry;
    purchaseComparequote.requestedBy = requestedBy;

    // Fetch additional data
    const [purchaseQuotation1, enquiryItems, attachments_list, branch_details] = await Promise.all([
      PurchaseComparequotationItems.getByInvoiceId(document_id, req),
      PurchaseEnquiryItems.getByEnquiryId(purchaseComparequote.enquiry_id, req),
      Files.getByParentId('purchase_comparequote', document_id, req),
      Branch.getById(purchaseComparequote.branch_id, req)
    ]);

    purchaseComparequote.enquiryQuotation = purchaseQuotation1;
    purchaseComparequote.items = enquiryItems;
    purchaseComparequote.attachments_list = attachments_list;

    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseComparequote.company = company_details;

    const company = purchaseComparequote?.company;
    // const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
    const headerImageUrl =   company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';


    // Generate HTML
    const sectionsHTML = generateComparsionHTML(purchaseComparequote);
    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

    // Send PDF as response (Express.js example)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'download; filename=sales_invoice.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer); return

    

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}
 

function generateComparsionHTML(data) {
  //  console.log(" data.enquiryQuotation:", data.enquiryQuotation)
  // Generate vendor headers and payment terms (same as before)
  const vendorHeaders = data.enquiryQuotation.map(quote => `
    <th colspan="4" style="text-align: center">${quote.name || 'N/A'}</th>
  `).join('');

  const paymentTerms = data.enquiryQuotation.map(quote => `
    <th colspan="4" style="text-align: center">${quote.payment_term_name || 'N/A'}</th>
  `).join('');

  // Page dimensions for landscape
  const PAGE_HEIGHT_MM = 500; // A4 landscape height
  const HEADER_HEIGHT_MM = 40;
  const FOOTER_HEIGHT_MM = 30;
  const ROW_HEIGHT_MM = 5; // Adjust based on your row content

  // Calculate items per page differently for first/last/middle pages
  const FIRST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - HEADER_HEIGHT_MM - FOOTER_HEIGHT_MM;
  const MIDDLE_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM + HEADER_HEIGHT_MM + FOOTER_HEIGHT_MM; // Full page for content (headers handled separately)
  const LAST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - HEADER_HEIGHT_MM - FOOTER_HEIGHT_MM;

  const FIRST_PAGE_ITEMS = Math.floor((FIRST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
  const MIDDLE_PAGE_ITEMS = Math.floor((MIDDLE_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
  const LAST_PAGE_ITEMS = Math.floor((LAST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);

  const TOTAL_PAGES = Math.max(1,
    Math.ceil(
      (data.items.length - FIRST_PAGE_ITEMS) / MIDDLE_PAGE_ITEMS
    ) + 1
  );

  let itemRows = '';
  let currentPageItems = 0;
  let currentPage = 1;

  data.items.forEach((item, i) => {
    // Determine if we need a page break
    let itemsOnCurrentPage;
    if (currentPage === 1) {
      itemsOnCurrentPage = FIRST_PAGE_ITEMS;
    } else if (currentPage === TOTAL_PAGES) {
      itemsOnCurrentPage = LAST_PAGE_ITEMS;
    } else {
      itemsOnCurrentPage = MIDDLE_PAGE_ITEMS;
    }

    if (currentPageItems >= itemsOnCurrentPage) {
      currentPage++;
      currentPageItems = 0;
      itemRows += `
      </tbody>
      </table>
      
      <table class="item-table">
      <thead>
        <tr>
          <th colspan="5">Item Details </th>
          ${vendorHeaders}
        </tr>
        <tr>
          <th>#</th>
          <th>Item No</th>
          <th>Item Name</th>
          <th>UOM</th>
          <th>Qty</th>
          ${data.enquiryQuotation.map(() => `
            <th>Currency</th>
            <th>Unit Price</th>
            <th>Total</th>
            <th>Select</th>
          `).join('')}
        </tr>
      </thead>
      <tbody>
    `;
    }

    // Generate item row
    const quoteItemCells = data.enquiryQuotation.map(quote => {
      const quoteItem = quote.items[i] || {};
       
      return `
       <td style="text-align: right">${(quote.currency_code || '') }</td>
      <td style="text-align: right">${(quoteItem.unit_price || 0).toFixed(3) }</td>
      <td style="text-align: right">${(quoteItem.total || 0).toFixed(3) }</td>
      <td style="text-align: center">
        <input type="radio" name="item_${item.id}" ${quoteItem.is_approved ? 'checked' : ''} readonly>
      </td>
    `;
    }).join('');

    itemRows += `
    <tr>
      <td style="text-align: center">${i + 1}</td>
      <td style="text-align: center">${item.item_no || ''}</td>
      <td style="text-align: left">${item.item_name || ''}</td>
      <td style="text-align: center">${item.uom_name || ''}</td>
      <td style="text-align: center">${item.quantity || '0.000'}</td>
      ${quoteItemCells}
    </tr>
  `;

    currentPageItems++;
  });

  // Calculate totals
  const totals = data.enquiryQuotation.map(quote => ({
    gross: quote.gross_amount || 0,
    tax: quote.tax || 0,
    total: quote.total || 0,
    freight: (quote.freight || 0),
    transportation_charges: quote.transportation_charges || 0,
    other_charges : quote.other_charges || 0,
     delivery_period: (quote.delivery_period || 'N/A'),
     payment_term_name: quote.payment_term_name,
     inco_terms : quote.inco_terms ||'',
     tax_applicable : quote.tax_applicable || 'No',
     grand_total : quote.total * quote.exchange_rate,
  }));

  // Generate total rows
  const totalRows = `
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">TOTAL Value(Document Currency)</td>
      ${totals.map(t => `
         <td></td>
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.total.toFixed(3)}</td>
        <td></td>
      `).join('')}
    </tr>
     <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">Transportation/Freight( OMR):</td>
      ${totals.map(t => `
         <td></td>
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.transportation_charges.toFixed(3)}</td>
        <td></td>
      `).join('')}
    </tr>
     <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">Other Expense( OMR):</td>
      ${totals.map(t => `
         <td></td>
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.other_charges.toFixed(3)}</td>
        <td></td>
      `).join('')}
    </tr>
     <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">TOTAL VALUE(OMR)</td>
      ${totals.map(t => `
         <td></td>
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.grand_total.toFixed(3)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">VAT Applicability:</td>
      ${totals.map(t => `
         
        <td colspan="4" style="text-align: center; font-weight: bold;">${t.tax_applicable}(${t.tax.toFixed(3)})</td>
         
      `).join('')}
    </tr>
     <tr>
         <td colspan="5" style="text-align: center; font-weight: bold;">Inco Terms:</td>
      ${totals.map(t => `
         
        <td colspan="4" style="text-align: center; font-weight: bold;">${t.inco_terms}</td>
         
      `).join('')}
    </tr>
       <tr>
         <td colspan="5" style="text-align: center; font-weight: bold;">Payment Terms:</td>
      ${totals.map(t => `
         
        <td colspan="4" style="text-align: center; font-weight: bold;">${t.payment_term_name}</td>
         
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">Delivery Period (Days)</td>
      ${totals.map(t => `
         
        <td colspan="4" style="text-align: center;">${t.delivery_period} </td>
      `).join('')}
    </tr>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; }
        table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; }
          thead { display: table-header-group; background: #f2f2f2; }
          tfoot { display: table-footer-group; background: #f2f2f2; }
          @media print {
            tr { page-break-inside: avoid; }
          }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .bold { font-weight: bold; }
        .signature-table { width: 100%; margin-top: 50px; }
        .signature-table td { border: none; padding: 5px; }
        .page-break {
          page-break-before: always;
          padding:40px;
          
          border:0px solid red;
        }
        @page {
          size: A4 landscape;
           
        }
      </style>
    </head>
    <body>
    <!--<div class="watermark">CONFIDENTIAL</div>-->
      <h2 style="text-align: center">Compare Quotation</h2>
      
      <div style="margin-bottom: 20px;">
        <table>
          <tr>
            <td><strong>Document No:</strong> ${data.comparequote_no || ''}</td>
            <td><strong>Date:</strong> ${formatDate(data.document_date) || ''}</td>
          </tr>
          <tr>
            <td><strong>Enquiry No:</strong> ${data.enquiry?.enquiry_no || ''}</td>
            <td><strong>Project Code/Name:</strong> ${data.enquiry?.project?.code || ''} / ${data.enquiry?.project?.name || ''}</td>
          </tr>
        </table>
      </div>

      <table>
        <thead>
          <tr>
            <th colspan="5">Item Details</th>
            ${vendorHeaders}
          </tr>
          
          <tr>
            <th>#</th>
            <th>Item No</th>
            <th>Item Name</th>
            <th>UOM</th>
            <th>Qty</th>
            ${data.enquiryQuotation.map(() => `
              <th>Currency</th>
              <th>Unit Price</th>
              <th>Total</th>
              <th>Select</th>
            `).join('')}
          </tr>
        </thead>
        <tbody>
          ${itemRows}
          ${totalRows}
        </tbody>
      </table>

      <div style="margin-top: 20px;">
        <strong>Comments:</strong> ${data.remarks || ''}
      </div>

      <table class="signature-table">
        <tr>
          <td><strong>Requested By:</strong><br>${data.buyer?.name || ''}</td>
          <td><strong>Purchased By:</strong><br></td>
          <td><strong>Operation Manager:</strong><br></td>
          <td><strong>GM:</strong><br></td>
          <td><strong>Director:</strong><br></td>
        </tr>
      </table>
    </body>
    </html>
  `;
}


async function generatePDF(htmlContent, headerImage, footerImage) {
  const browser = await puppeteer.launch({
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', // Your Chrome path
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
     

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
              .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 48px;
            color: rgba(128, 128, 128, 0.2);
            z-index: 1000;
            pointer-events: none;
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
      top: '26mm',
      right: '10mm',
      bottom: '10mm',
      left: '10mm',
    },
    displayHeaderFooter: true,
    headerTemplate: `<div style="text-align: center;  margin:0 10px;">
           <img src="data:image/png;base64,${headerImage}" style="margin-top:-15px;width: 100%; height: 90px;" />
        </div>`,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
         <!-- <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" /> -->
        </div>`,

  });

  await browser.close();
  return pdfBuffer;
}



///Compare Quotation multiple pdfs

async function generateCompareQuotationMultiplePdfFiles(req, res) {
  console.log('Received request body:', req.body);

  try {
        const compareQuoteIds = req.body.ids;
    
    
    if (!compareQuoteIds) {
      return res.status(400).json({ 
        error: 'IDs are required',
        details: 'Please provide "ids" or "compareQuoteIds" in the request body' 
      });
    }

    if (!Array.isArray(compareQuoteIds)) {
      return res.status(400).json({ 
        error: 'IDs must be an array',
        details: 'Please provide an array of compare quotation IDs' 
      });
    }

    if (compareQuoteIds.length === 0) {
      return res.status(400).json({ 
        error: 'IDs array is empty',
        details: 'Please provide at least one compare quotation ID' 
      });
    }

    // Create temp directory
    const tempDir = path.join(__dirname, 'temp_compare_quote_files');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const pdfFiles = [];
    const failedQuotes = [];

    // Process each compare quotation
    for (const quoteId of compareQuoteIds) {
      try {
        const pdfBuffer = await generateSingleCompareQuotationPDF(quoteId, req);
        const fileName = `compare_quotation_${quoteId}.pdf`;
        const filePath = path.join(tempDir, fileName);
        
        fs.writeFileSync(filePath, pdfBuffer);
        pdfFiles.push({ path: filePath, name: fileName });
      } catch (error) {
        console.error(`Error generating PDF for compare quotation ${quoteId}:`, error.message);
        failedQuotes.push({ quoteId, error: error.message });
      }
    }

    if (pdfFiles.length === 0) {
      return res.status(500).json({ 
        error: 'Failed to generate any PDF files',
        failedQuotes 
      });
    }

    // Create zip file
    const zipFileName = `compare_quotations_${Date.now()}.zip`;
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
    console.error('Error in generateCompareQuotationPdfFiles:', error);
    res.status(500).json({ 
      error: 'Failed to generate PDF files',
      details: error.message 
    });
  }
}

async function generateSingleCompareQuotationPDF(quoteId, req) {
  try {
    const purchaseComparequote = await PurchaseComparequote.getById(quoteId, req);
    
    if (!purchaseComparequote) {
      throw new Error(`Compare quotation ${quoteId} not found`);
    }

    // Fetch all data in parallel where possible
    const [enquiry, requestedBy, preferedBy] = await Promise.all([
      PurchaseEnquiry.getById(purchaseComparequote.enquiry_id, req),
      Employee.getById(purchaseComparequote.requested_by, req),
      Employee.getById(purchaseComparequote.prefered_by, req)
    ]);

    if(enquiry) {
      enquiry.project = await BpProject.getById(enquiry.bp_project_id, req);
    }

    // Assign fetched data
    purchaseComparequote.preferedBy = preferedBy;
    purchaseComparequote.enquiry = enquiry;
    purchaseComparequote.requestedBy = requestedBy;

    // Fetch additional data
    const [purchaseQuotation1, enquiryItems, attachments_list, branch_details] = await Promise.all([
      PurchaseComparequotationItems.getByInvoiceId(quoteId, req),
      PurchaseEnquiryItems.getByEnquiryId(purchaseComparequote.enquiry_id, req),
      Files.getByParentId('purchase_comparequote', quoteId, req),
      Branch.getById(purchaseComparequote.branch_id, req)
    ]);

    purchaseComparequote.enquiryQuotation = purchaseQuotation1;
    purchaseComparequote.items = enquiryItems;
    purchaseComparequote.attachments_list = attachments_list;

    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseComparequote.company = company_details;

    const company = purchaseComparequote?.company;
    // const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    // Generate HTML
    const sectionsHTML = generateComparsionHTML(purchaseComparequote);
    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

    return pdfBuffer;
  } catch (error) {
    console.error(`Error generating single compare quotation PDF for ${quoteId}:`, error);
    throw error;
  }
}

module.exports = {

    generatePurchaseCompareQuotationPDF,
    generateCompareQuotationMultiplePdfFiles
   
};
