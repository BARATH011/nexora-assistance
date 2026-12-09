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

const PaymentMeans = require('../models/PaymentMeans');

const IncomingPayments = require('../models/IncomingPayments');
const IncomingPaymentsItems = require('../models/IncomingPaymentsItems');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');

const OutgoingPayments = require('../models/OutgoingPayments');
const OutgoingPaymentsItems = require('../models/OutgoingPaymentsItems');



function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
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
    format: "A4",
    printBackground: true,
    margin: {
      top: "30mm",
      right: "10mm",
      bottom: "30mm",
      left: "10mm",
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
function normalizeToArray(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [data];
}


async function generateIncomingPaymentPDF(req, res) {
  const document_id = req.body.document_id;

  try {
    /* ================= MAIN RECORD ================= */
    const incomingPayment = await IncomingPayments.getById(document_id, req);

    if (!incomingPayment) {
      return res.status(404).json({
        status: 'error',
        message: 'Incoming Payment not found'
      });
    }

    /* ================= VENDOR WITH CONTACT PERSONS ================= */
    if (incomingPayment.vendor_id) {
      const vendor = await BusinessPartner.getById(incomingPayment.vendor_id, req);
      const contactPersons = await BPContactPerson.getByBpId(incomingPayment.vendor_id, req);
      vendor.contactPersons = contactPersons;
      incomingPayment.vendor = vendor;
    }

    /* ================= PROJECT ================= */
    const bp_project = await BpProject.getById(incomingPayment.bp_project_id, req);
    incomingPayment.bp_project = bp_project;

    /* ================= ITEMS WITH GL ACCOUNTS ================= */
    const items = await IncomingPaymentsItems.getByParentId(incomingPayment.id, req);
    
    // Add GL account information for items if bp_type is 3
    if (incomingPayment.bp_type == 3) {
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
      }
    }
    
    incomingPayment.items = items;

    /* ================= PAYMENT MEANS WITH DETAILS ================= */
    const payment_means = await PaymentMeans.getByBaseId("incoming_payments", incomingPayment.id, req);
    if (payment_means) {
      payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
      payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
      payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
      payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
      payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
    }
    incomingPayment.payment_means = payment_means;

    /* ================= BRANCH & COMPANY ================= */
    const branch = incomingPayment.branch_id
      ? await Branch.getById(incomingPayment.branch_id, req)
      : {company_id:1};

    const company = branch
      ? await CompanyDetails.getById(branch.company_id, req)
      : {};

    incomingPayment.company = company;

    /* ================= HEADER & FOOTER ================= */
    const headerImage = company?.pdf_header_file
      ? fs.readFileSync(company.pdf_header_file, 'base64')
      : '';

    const footerImage = company?.pdf_footer_file
      ? fs.readFileSync(company.pdf_footer_file, 'base64')
      : '';

    /* ================= CALCULATE TOTALS ================= */
    const totalAmount = items.reduce(
      (sum, row) => sum + (parseFloat(row.amount) || 0),
      0
    );

    // Calculate payment means totals
    let checkTotal = 0;
    let bankTransferTotal = 0;
    let cashTotal = 0;
    let creditCardTotal = 0;

    if (payment_means) {
      if (payment_means.check_details) {
        checkTotal = payment_means.check_details.reduce(
          (sum, check) => sum + (parseFloat(check.amount) || 0),
          0
        );
      }
      
      bankTransferTotal = parseFloat(payment_means.bank_transfer_amount) || 0;
      cashTotal = parseFloat(payment_means.cash_amount) || 0;
      creditCardTotal = parseFloat(payment_means.credit_card_amount) || 0;
    }

    /* ================= ITEMS HTML ================= */
    const itemsHTML = items.length
      ? items.map((row, i) => {
          // For GL type payments, show GL account
          const glAccountInfo = incomingPayment.bp_type == 3 && row.gl_account
            ? `<br/><small>GL: ${row.gl_account.account_code} - ${row.gl_account.account_name}</small>`
            : '';
            
          return `
          <tr>
            <td style="text-align:center">${i + 1}</td>
            <td>${row.base_document_no || ''}</td>
            <td>${row.base_document_type || ''}</td>
            <td>${row.remarks || ''}${glAccountInfo}</td>
            <td style="text-align:right">${(+row.amount || 0).toFixed(2)}</td>
          </tr>
        `}).join('')
      : `
          <tr>
            <td colspan="5" style="text-align:center">No Records</td>
          </tr>
        `;

    /* ================= PAYMENT MEANS HTML ================= */
    let paymentMeansHTML = '';
    if (payment_means) {
      // Check details table
      let checkDetailsHTML = '';
      if (payment_means.check_details && payment_means.check_details.length > 0) {
        checkDetailsHTML = payment_means.check_details.map((check, i) => `
          <tr>
            <td style="text-align:center">${i + 1}</td>
            <td>${check.bank_name || ''}</td>
            <td>${check.check_no || ''}</td>
            <td>${formatDate(check.check_date)}</td>
            <td style="text-align:right">${(+check.amount || 0).toFixed(2)}</td>
          </tr>
        `).join('');
      }

      paymentMeansHTML = `
        <div style="margin-top: 20px;">
          <h3 style="text-align: center;">Payment Details</h3>
          <table width="100%" class="table-outer-border" style="margin-top: 10px;">
            <tr>
              <td><b>Payment Method</b></td>
              <td><b>Amount</b></td>
              <td><b>Account</b></td>
            </tr>
            ${checkTotal > 0 ? `
            <tr>
              <td>Check</td>
              <td style="text-align:right">${checkTotal.toFixed(2)}</td>
              <td>${payment_means.check_accounts?.account_code || ''} - ${payment_means.check_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${bankTransferTotal > 0 ? `
            <tr>
              <td>Bank Transfer</td>
              <td style="text-align:right">${bankTransferTotal.toFixed(2)}</td>
              <td>${payment_means.bank_transfer_accounts?.account_code || ''} - ${payment_means.bank_transfer_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${cashTotal > 0 ? `
            <tr>
              <td>Cash</td>
              <td style="text-align:right">${cashTotal.toFixed(2)}</td>
              <td>${payment_means.cash_accounts?.account_code || ''} - ${payment_means.cash_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${creditCardTotal > 0 ? `
            <tr>
              <td>Credit Card</td>
              <td style="text-align:right">${creditCardTotal.toFixed(2)}</td>
              <td>${payment_means.credit_card ? 'Card ending with ' + payment_means.credit_card.card_last_four : ''}</td>
            </tr>` : ''}
            <tr>
              <td><b>Total</b></td>
              <td style="text-align:right"><b>${totalAmount.toFixed(2)}</b></td>
              <td></td>
            </tr>
          </table>
          
          ${checkDetailsHTML ? `
          <h4 style="margin-top: 15px;">Check Details</h4>
          <table class="table" width="100%" style="margin-top: 10px;">
            <thead>
              <tr>
                <th>Sl.No</th>
                <th>Bank</th>
                <th>Check No</th>
                <th>Check Date</th>
                <th style="text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${checkDetailsHTML}
            </tbody>
          </table>
          ` : ''}
        </div>
      `;
    }

    /* ================= VENDOR CONTACT HTML ================= */
    let vendorContactHTML = '';
    if (incomingPayment.vendor?.contactPersons && incomingPayment.vendor.contactPersons.length > 0) {
      const primaryContact = incomingPayment.vendor.contactPersons.find(cp => cp.is_primary) || incomingPayment.vendor.contactPersons[0];
      if (primaryContact) {
        vendorContactHTML = `
          <tr>
            <td>Contact Person</td>
            <td colspan="3">: ${primaryContact.contact_person_name || ''} (${primaryContact.designation || ''})</td>
          </tr>
          <tr>
            <td>Contact Phone</td>
            <td colspan="3">: ${primaryContact.phone_no || ''} / ${primaryContact.mobile_no || ''}</td>
          </tr>
          <tr>
            <td>Email</td>
            <td colspan="3">: ${primaryContact.email || ''}</td>
          </tr>
        `;
      }
    }

    /* ================= MAIN HTML ================= */
    const htmlContent = `
<div style="text-align:center;font-size:18px;margin-top:15px;">
  <b>INCOMING PAYMENT</b>
</div>

<table width="100%" class="table-outer-border" style="margin-top:20px;">
  <tr>
    <td>Payment No</td>
    <td>: <b>${incomingPayment.document_no || ''}</b></td>
    <td>Payment Date</td>
    <td>: <b>${formatDate(incomingPayment.posting_date)}</b></td>
  </tr>
  <tr>
    <td>Vendor</td>
    <td colspan="3">: ${incomingPayment.vendor?.name || ''}</td>
  </tr>
  ${vendorContactHTML}
  <tr>
    <td>Project</td>
    <td colspan="3">: ${incomingPayment.bp_project?.code || ''} - ${incomingPayment.bp_project?.name || ''}</td>
  </tr>
  <tr>
    <td>Business Type</td>
    <td colspan="3">: ${incomingPayment.bp_type == 3 ? 'GL Payment' : 'Vendor Payment'}</td>
  </tr>
  
</table>

<table class="table" width="100%" style="margin-top:20px;">
  <thead>
    <tr>
      <th>Sl.No</th>
      <th>Document No</th>
      <th>Type</th>
      <th>Remarks</th>
      <th style="text-align:right">Amount</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align:right"><b>Total</b></td>
      <td style="text-align:right"><b>${totalAmount.toFixed(2)}</b></td>
    </tr>
  </tfoot>
</table>

${paymentMeansHTML}


`;

    /* ================= PDF ================= */
    const pdfBuffer = await generatePDF(
      htmlContent,
      headerImage,
      footerImage
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=incoming_payment_${incomingPayment.document_no || document_id}.pdf`
    );

    return res.end(pdfBuffer);

  } catch (error) {
    console.error('❌ Error generating Incoming Payment PDF:', error);
    return res.status(500).json({
      status: 'error',
      message: 'PDF generation failed'
    });
  }
}



async function generateOutgoingPaymentPDF(req, res) {
  const document_id = req.body.document_id;

  try {
    /* ================= MAIN RECORD ================= */
    const outgoingPayment = await OutgoingPayments.getById(document_id, req);

    if (!outgoingPayment) {
      return res.status(404).json({
        status: 'error',
        message: 'Outgoing Payment not found'
      });
    }

    /* ================= VENDOR WITH CONTACT PERSONS ================= */
    if (outgoingPayment.vendor_id) {
      const vendor = await BusinessPartner.getById(outgoingPayment.vendor_id, req);
      const contactPersons = await BPContactPerson.getByBpId(outgoingPayment.vendor_id, req);
      vendor.contactPersons = contactPersons;
      outgoingPayment.vendor = vendor;
    }

    /* ================= PROJECT ================= */
    const bp_project = await BpProject.getById(outgoingPayment.bp_project_id, req);
    outgoingPayment.bp_project = bp_project;

    /* ================= ITEMS WITH GL ACCOUNTS ================= */
    const items = await OutgoingPaymentsItems.getByParentId(outgoingPayment.id, req);
    
    // Add GL account information for items if bp_type is 3
    if (outgoingPayment.bp_type == 3) {
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
      }
    }
    
    outgoingPayment.items = items;

    /* ================= PAYMENT MEANS WITH DETAILS ================= */
    const payment_means = await PaymentMeans.getByBaseId("outgoing_payments", outgoingPayment.id, req);
    if (payment_means) {
      payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
      payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
      payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
      payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
      payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
    }
    outgoingPayment.payment_means = payment_means;

    /* ================= BRANCH & COMPANY ================= */
    const branch = outgoingPayment.branch_id
      ? await Branch.getById(outgoingPayment.branch_id, req)
      : {company_id : 1};

    const company = branch
      ? await CompanyDetails.getById(branch.company_id, req)
      : {};

    outgoingPayment.company = company;

    /* ================= HEADER & FOOTER ================= */
    const headerImage = company?.pdf_header_file
      ? fs.readFileSync(company.pdf_header_file, 'base64')
      : '';

    const footerImage = company?.pdf_footer_file
      ? fs.readFileSync(company.pdf_footer_file, 'base64')
      : '';

    /* ================= CALCULATE TOTALS ================= */
    const totalAmount = items.reduce(
      (sum, row) => sum + (parseFloat(row.amount) || 0),
      0
    );

    // Calculate payment means totals
    let checkTotal = 0;
    let bankTransferTotal = 0;
    let cashTotal = 0;
    let creditCardTotal = 0;

    if (payment_means) {
      if (payment_means.check_details) {
        checkTotal = payment_means.check_details.reduce(
          (sum, check) => sum + (parseFloat(check.amount) || 0),
          0
        );
      }
      
      bankTransferTotal = parseFloat(payment_means.bank_transfer_amount) || 0;
      cashTotal = parseFloat(payment_means.cash_amount) || 0;
      creditCardTotal = parseFloat(payment_means.credit_card_amount) || 0;
    }

    /* ================= ITEMS HTML ================= */
    const itemsHTML = items.length
      ? items.map((row, i) => {
          // For GL type payments, show GL account
          const glAccountInfo = outgoingPayment.bp_type == 3 && row.gl_account
            ? `<br/><small>GL: ${row.gl_account.account_code} - ${row.gl_account.account_name}</small>`
            : '';
            
          return `
          <tr>
            <td style="text-align:center">${i + 1}</td>
            <td>${row.base_document_no || ''}</td>
            <td>${row.base_document_type || ''}</td>
            <td>${row.remarks || ''}${glAccountInfo}</td>
            <td style="text-align:right">${(+row.amount || 0).toFixed(2)}</td>
          </tr>
        `}).join('')
      : `
          <tr>
            <td colspan="5" style="text-align:center">No Records</td>
          </tr>
        `;

    /* ================= PAYMENT MEANS HTML ================= */
    let paymentMeansHTML = '';
    if (payment_means) {
      // Check details table
      let checkDetailsHTML = '';
      if (payment_means.check_details && payment_means.check_details.length > 0) {
        checkDetailsHTML = payment_means.check_details.map((check, i) => `
          <tr>
            <td style="text-align:center">${i + 1}</td>
            <td>${check.bank_name || ''}</td>
            <td>${check.check_no || ''}</td>
            <td>${formatDate(check.check_date)}</td>
            <td style="text-align:right">${(+check.amount || 0).toFixed(2)}</td>
          </tr>
        `).join('');
      }

      paymentMeansHTML = `
        <div style="margin-top: 20px;">
          <h3 style="text-align: center;">Payment Details</h3>
          <table width="100%" class="table-outer-border" style="margin-top: 10px;">
            <tr>
              <td><b>Payment Method</b></td>
              <td><b>Amount</b></td>
              <td><b>Account</b></td>
            </tr>
            ${checkTotal > 0 ? `
            <tr>
              <td>Check</td>
              <td style="text-align:right">${checkTotal.toFixed(2)}</td>
              <td>${payment_means.check_accounts?.account_code || ''} - ${payment_means.check_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${bankTransferTotal > 0 ? `
            <tr>
              <td>Bank Transfer</td>
              <td style="text-align:right">${bankTransferTotal.toFixed(2)}</td>
              <td>${payment_means.bank_transfer_accounts?.account_code || ''} - ${payment_means.bank_transfer_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${cashTotal > 0 ? `
            <tr>
              <td>Cash</td>
              <td style="text-align:right">${cashTotal.toFixed(2)}</td>
              <td>${payment_means.cash_accounts?.account_code || ''} - ${payment_means.cash_accounts?.account_name || ''}</td>
            </tr>` : ''}
            ${creditCardTotal > 0 ? `
            <tr>
              <td>Credit Card</td>
              <td style="text-align:right">${creditCardTotal.toFixed(2)}</td>
              <td>${payment_means.credit_card ? 'Card ending with ' + payment_means.credit_card.card_last_four : ''}</td>
            </tr>` : ''}
            <tr>
              <td><b>Total</b></td>
              <td style="text-align:right"><b>${totalAmount.toFixed(2)}</b></td>
              <td></td>
            </tr>
          </table>
          
          ${checkDetailsHTML ? `
          <h4 style="margin-top: 15px;">Check Details</h4>
          <table class="table" width="100%" style="margin-top: 10px;">
            <thead>
              <tr>
                <th>Sl.No</th>
                <th>Bank</th>
                <th>Check No</th>
                <th>Check Date</th>
                <th style="text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${checkDetailsHTML}
            </tbody>
          </table>
          ` : ''}
        </div>
      `;
    }

    /* ================= VENDOR CONTACT HTML ================= */
    let vendorContactHTML = '';
    if (outgoingPayment.vendor?.contactPersons && outgoingPayment.vendor.contactPersons.length > 0) {
      const primaryContact = outgoingPayment.vendor.contactPersons.find(cp => cp.is_primary) || outgoingPayment.vendor.contactPersons[0];
      if (primaryContact) {
        vendorContactHTML = `
          <tr>
            <td>Contact Person</td>
            <td colspan="3">: ${primaryContact.contact_person_name || ''} (${primaryContact.designation || ''})</td>
          </tr>
          <tr>
            <td>Contact Phone</td>
            <td colspan="3">: ${primaryContact.phone_no || ''} / ${primaryContact.mobile_no || ''}</td>
          </tr>
          <tr>
            <td>Email</td>
            <td colspan="3">: ${primaryContact.email || ''}</td>
          </tr>
        `;
      }
    }

    /* ================= MAIN HTML ================= */
    const htmlContent = `
<div style="text-align:center;font-size:18px;margin-top:15px;">
  <b>OUTGOING PAYMENT</b>
</div>

<table width="100%" class="table-outer-border" style="margin-top:20px;">
  <tr>
    <td>Payment No</td>
    <td>: <b>${outgoingPayment.document_no || ''}</b></td>
    <td>Payment Date</td>
    <td>: <b>${formatDate(outgoingPayment.posting_date)}</b></td>
  </tr>
  <tr>
    <td>Vendor</td>
    <td colspan="3">: ${outgoingPayment.vendor?.name || ''}</td>
  </tr>
  ${vendorContactHTML}
  <tr>
    <td>Project</td>
    <td colspan="3">: ${outgoingPayment.bp_project?.code || ''} - ${outgoingPayment.bp_project?.name || ''}</td>
  </tr>
  <tr>
    <td>Business Type</td>
    <td colspan="3">: ${outgoingPayment.bp_type == 3 ? 'GL Payment' : 'Vendor Payment'}</td>
  </tr>
  
</table>

<table class="table" width="100%" style="margin-top:20px;">
  <thead>
    <tr>
      <th>Sl.No</th>
      <th>Document No</th>
      <th>Type</th>
      <th>Remarks</th>
      <th style="text-align:right">Amount</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" style="text-align:right"><b>Total</b></td>
      <td style="text-align:right"><b>${totalAmount.toFixed(2)}</b></td>
    </tr>
  </tfoot>
</table>

${paymentMeansHTML}


`;

    /* ================= PDF ================= */
    const pdfBuffer = await generatePDF(
      htmlContent,
      headerImage,
      footerImage
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=outgoing_payment_${outgoingPayment.document_no || document_id}.pdf`
    );

    return res.end(pdfBuffer);

  } catch (error) {
    console.error('❌ Error generating Outgoing Payment PDF:', error);
    return res.status(500).json({
      status: 'error',
      message: 'PDF generation failed'
    });
  }
}



module.exports = {
generateIncomingPaymentPDF,
generateOutgoingPaymentPDF
};