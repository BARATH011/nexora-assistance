const os = require('os'); 
const { chromium } = require('playwright'); 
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
const BranchDetails = require('../models/BranchDetails');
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
const SalesQuotation = require('../models/SalesQuotation');
const SalesInvoiceItems = require('../models/SalesInvoiceItems');
const SalesOrder = require('../models/SalesOrder');
const SalesOrderItems = require('../models/SalesOrderItems');
const SalesDelivery = require('../models/SalesDelivery');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const PurchaseIndent = require('../models/PurchaseIndent');
const PurchaseIndentItems = require('../models/PurchaseIndentItems');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
require('dotenv').config();
const JSZip = require('jszip');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');

async function generatePurchaseOrderPDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseOrder.getById(document_id, req);
  if (purchaseOrder) {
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
    const items = await PurchaseOrderItems.getByOrderId(document_id, req);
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
    let htmlContent = generateHTML(reportData);

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_order.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}

const getFilePath = (filename) => {
  const fileUrl = process.env.fileUrl;
  return fileUrl + filename;
};


const generateSalesOrderHTML = (reportData) => {
  const items = [...(reportData.items || [])].sort((a, b) => (a.id || 0) - (b.id || 0));

  const company = reportData.company || {};
  let headerImgB64 = '';
  try {
    headerImgB64 = company.pdf_header_file
      ? fs.readFileSync(company.pdf_header_file, 'base64')
      : '';
  } catch (e) {
    headerImgB64 = '';
  }

  const companyHeaderHTML = `
    <div style="margin-bottom:8px;text-align:center;">
      <span style="display:inline-block;background-color:#e8e8e8;border:1px solid #999;border-radius:5px;padding:8px 28px;font-size:16px;font-weight:bold;letter-spacing:0.5px;color:#222;">SALES ORDER</span>
    </div>
    <table style="width:100%;border-collapse:collapse;margin:0;border:1px solid #000;border-bottom:none;table-layout:fixed;">
      <tr>
        <td style="border:none;vertical-align:middle;width:65%;padding:6px 10px;word-wrap:break-word;">
          <div style="font-weight:bold;font-size:14px;color:#1a1a1a;">${company?.company_name || ''}</div>
          <div style="font-size:11px;line-height:1.5;margin-top:3px;color:#333;">
            ${company?.street_pobox && company.street_pobox !== 'null' ? company.street_pobox + ', ' : ''}
            ${company?.street_no && company.street_no !== 'null' ? company.street_no + ', ' : ''}
            ${company?.address && company.address !== 'null' ? company.address : ''}
          </div>
          <div style="font-size:11px;line-height:1.5;color:#333;">
            ${company?.city && company.city !== 'null' ? company.city + ', ' : ''}
            ${company?.state_name && company.state_name !== 'null' ? company.state_name + ' - ' : ''}
            ${company?.zip_code && company.zip_code !== 'null' ? company.zip_code : ''}
          </div>
          <div style="font-size:11px;margin-top:3px;color:#333;font-weight:600;">GSTIN: ${company?.vat_no || ''}</div>
        </td>
        <td style="border:none;vertical-align:middle;width:35%;text-align:right;padding:4px 8px;">
          ${headerImgB64 ? `<img src="data:image/png;base64,${headerImgB64}" style="max-width:110px;height:auto;object-fit:contain;" />` : ''}
        </td>
      </tr>
    </table>
  `;

  const itemsHTML = (items).map((item, i) => `
  <tr>
    <td style="text-align:center; padding:6px 8px; line-height:1.4; border:1px solid #000;">${i + 1}</td>
    <td style="text-align:center; padding:6px 8px; line-height:1.4; border:1px solid #000;">${item.item_no || ''}</td>
    <td class="item-name" style="padding:6px 8px; line-height:1.4; border:1px solid #000;">${item.item_name || ''}</td>
    <td class="text-right" style="text-align:right; padding:6px 8px; line-height:1.4; border:1px solid #000;">${item.quantity ? parseFloat(item.quantity).toFixed(2) : '0.00'}</td>
    <td class="text-center" style="text-align:center; padding:6px 8px; line-height:1.4; border:1px solid #000;">${item.uom_name || ''}</td>
    <td class="text-right" style="text-align:right; padding:6px 8px; line-height:1.4; border:1px solid #000;">${(() => {
  const sp = parseFloat(item.sold_price);
  if (!isNaN(sp) && sp !== 0) return sp.toFixed(2);
  const qty = parseFloat(item.quantity) || 1;
  const derived = (parseFloat(item.total) || 0) / qty;
  return derived.toFixed(2);
})()}</td>
    <td class="text-right" style="text-align:right; padding:6px 8px; line-height:1.4; border:1px solid #000;">${(parseFloat(item.total || 0) + parseFloat(item.tax_amount || 0)).toFixed(2)}</td>
  </tr>
`).join('');

  const sumofQuantity = (items).reduce((s, it) => s + (parseFloat(it.quantity) || 0), 0);
  const sumOfTotalAmount = (items).reduce((s, it) => s + (parseFloat(it.total) || 0) + (parseFloat(it.tax_amount) || 0), 0);

  const MIN_ROWS_PER_PAGE = 20; 
  const itemCount = (items).length;
  const fillerRowsNeeded = itemCount < MIN_ROWS_PER_PAGE ? (MIN_ROWS_PER_PAGE - itemCount) : 0;

  const emptyRowsHTML = Array(fillerRowsNeeded).fill(`
  <tr style="border: none; height: 25px;">
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
    <td style="padding:6px 8px; line-height:1.4; border-top: none; border-bottom: none; border-left: 1px solid #000; border-right: 1px solid #000;">&nbsp;</td>
  </tr>
`).join('');

  return ` 
    <div class="tables-container">
      <div class="table-section">
        
        ${companyHeaderHTML}
        <table class="table table-outer-border table-container" cellspacing="5px" cellpadding="5px"
          style="border:1px solid black; border-collapse: collapse; margin-top:0;">
          <tbody>
            <tr>
              <td colspan="2" style="vertical-align:top;padding:8px 0px 0px 8px;">
                <b><u>Supplier Details</u></b>
                <p><b>${reportData.vendor?.name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
                <p>GST NO: ${reportData.vendor?.vat_no || ''}<br>
                  Ph: ${reportData.vendor?.mobile || reportData.vendor?.contactPersons?.[0]?.mobile || ''}</p>
              </td>
              <td colspan="9" style="vertical-align:top;padding:0px;">
                <table class="table inner-table" style="height:100%;width:100%;">
                  <colgroup><col style="width:35%;"><col style="width:65%;"></colgroup>
                  <tr>
                    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Order No :</b></td>
                    <td style="padding:3px 4px;vertical-align:top;">${reportData.order_no || ''}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Order Date :</b></td>
                    <td style="padding:3px 4px;vertical-align:top;">${formatDate(reportData.order_date)}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Based on the Sales Quotation :</b></td>
                    <td style="padding:3px 4px;vertical-align:top;">${reportData.quotation_no || ''}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Sales Employee :</b></td>
                    <td style="padding:3px 4px;vertical-align:top;">${reportData.buyer?.name || ''}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Branch :</b></td>
                    <td style="padding:3px 4px;vertical-align:top;white-space:nowrap;">${reportData.branch_showroom?.name || ''}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- ONE continuous table — no page splitting, no empty filler rows -->
        <table class="table table-outer-border table-container" cellspacing="5px" cellpadding="5px"
          style="border:1px solid black; border-collapse: collapse; margin-top:-1px; height: 700px;">
          <thead>
  <tr>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">Sl.<br>No</th>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">Item Code</th>
    <th style="text-align:center; padding:6px 8px; width:200px; border:1px solid #000;">Description of Goods / Service</th>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">Qty</th>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">UOM</th>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">Sold<br> Price</th>
    <th style="text-align:center; padding:6px 8px; border:1px solid #000;">Total<br> Amount</th>
  </tr>
</thead>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
          <tr>
              <th colspan="3" class="text-right" style="border:1px solid #000;">Total</th>
              <th style="text-align:right; border:1px solid #000;">${sumofQuantity.toFixed(2)}</th>
              <th style="border:1px solid #000;"></th>
              <th style="border:1px solid #000;"></th>
              <th style="text-align:right; border:1px solid #000;">${sumOfTotalAmount.toFixed(2)}</th>
            </tr>
            <tr>
              <td colspan="3" style="vertical-align:top;padding:5px; border:1px solid #000;">
                <strong>Comments :</strong> ${reportData.narration || reportData.remarks || ''}
              </td>
              <td colspan="4" style="padding:5px;vertical-align:top; border:1px solid #000;">
                <table style="width:100%;border-collapse:collapse;border:0px;">
                  <tr><td style="border:0px;padding:2px 4px;">Total Amount :</td>
                      <td style="border:0px;padding:2px 4px;text-align:right;">${sumOfTotalAmount.toFixed(2) || ''}</td></tr>
                  <tr><td style="border:0px;padding:2px 4px;">Freight :</td>
                     <td style="border:0px;padding:2px 4px;text-align:right;">${(() => {
  const headerFreight = parseFloat(reportData.freight);
  if (!isNaN(headerFreight) && headerFreight !== 0) return headerFreight.toFixed(2);
  const detailFreight = parseFloat(reportData.freight_charges?.[0]?.net_amount);
  return (!isNaN(detailFreight) ? detailFreight : 0).toFixed(2);
})()}</td></tr>
                  <tr><td style="border:0px;padding:2px 4px;">GST :</td>
                      <td style="border:0px;padding:2px 4px;text-align:right;">${reportData.tax ? parseFloat(reportData.tax).toFixed(2) : '0.00'}</td></tr>
                 <tr><td style="border:0px;padding:2px 4px;font-weight:bold;">Net Amount ${reportData.currency?.code || ''} :</td>
        <td style="border:0px;padding:2px 4px;text-align:right;font-weight:bold;">${(() => {
const total = parseFloat(sumOfTotalAmount) || 0;
const tax = parseFloat(reportData.tax) || 0;
const headerFreight = parseFloat(reportData.freight);
const freight = (!isNaN(headerFreight) && headerFreight !== 0)
  ? headerFreight
  : (parseFloat(reportData.freight_charges?.[0]?.net_amount) || 0);
return (total + tax + freight).toFixed(2);
})()}</td></tr>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
};

const generateHTML = (reportData, reportType = 'purchase_order') => {
  let companyHeaderHTML = '';
  if (reportType === 'sales_order') {
    const company = reportData.company || {};
    let headerImgB64 = '';
    try {
      headerImgB64 = company.pdf_header_file
        ? fs.readFileSync(company.pdf_header_file, 'base64')
        : '';
    } catch (e) {
      headerImgB64 = '';
    }

    companyHeaderHTML = `
  <table style="width:100%;border-collapse:collapse;margin:0;border:1px solid #000;border-bottom:none;table-layout:fixed;">
    <tr>
      <td style="border:none;vertical-align:middle;width:65%;padding:6px 10px;word-wrap:break-word;">
        <div style="font-weight:bold;font-size:14px;color:#1a1a1a;">${company?.company_name || ''}</div>
        <div style="font-size:8px;line-height:1.4;margin-top:2px;color:#333;">
          ${company?.street_pobox && company.street_pobox !== 'null' ? company.street_pobox + ', ' : ''}
          ${company?.street_no && company.street_no !== 'null' ? company.street_no + ', ' : ''}
          ${company?.address && company.address !== 'null' ? company.address : ''}
        </div>
        <div style="font-size:8px;line-height:1.4;color:#333;">
          ${company?.city && company.city !== 'null' ? company.city + ', ' : ''}
          ${company?.state_name && company.state_name !== 'null' ? company.state_name + ' - ' : ''}
          ${company?.zip_code && company.zip_code !== 'null' ? company.zip_code : ''}
        </div>
        <div style="font-size:8px;margin-top:2px;color:#333;font-weight:500;">GSTIN: ${company?.vat_no || ''}</div>
      </td>
      <td style="border:none;vertical-align:middle;width:35%;text-align:right;padding:4px 8px;">
        ${headerImgB64 ? `<img src="data:image/png;base64,${headerImgB64}" style="max-width:110px;height:auto;object-fit:contain;" />` : ''}
      </td>
    </tr>
  </table>
`;
  }

  const hideVat = reportType === 'sales_order';
  const totalCols = hideVat ? 7 : 10;
  const leftColspan = totalCols - 6; 

  const maxHeight = 800; // px
  const approximateRowHeight = 35; // px
  const companyHeaderRows = reportType === 'sales_order' ? 4 : 0; 
  const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 3;
  const rowsPerTableFirstPage = Math.max(1, rowsPerTable - companyHeaderRows);

  
  const tableSections = [];
  let currentSection = [];
  let sectionIndex = 1;

  reportData.items.forEach((item, index) => {
    const currentLimit = tableSections.length === 0 ? rowsPerTableFirstPage : rowsPerTable;
    if (currentSection.length >= currentLimit) {
      const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
      tableSections.push({
        title: `Table ${sectionIndex++}`,
        items: [...currentSection],
        emptyRows: emptyRowsNeeded,
        isLast: false
      });
      currentSection = [];
    }
    currentSection.push(item);
  });

  // Add the last section
  if (currentSection.length > 0) {
    const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
    tableSections.push({
      title: `Table ${sectionIndex}`,
      items: currentSection,
      emptyRows: emptyRowsNeeded,
      isLast: true
    });
  }
  let j = 1;
  // Generate HTML for each section
  const sectionsHTML = tableSections.map((section, sectionIdx) => {
    

    let itemsHTML = section.items.map((item, i) => {
      const isLastItemInSection = i === section.items.length - 1;
      let borderStyle = '';
      if (!section.isLast)
        borderStyle = isLastItemInSection ? "1px solid black" : "1px solid transparent";
      else
        borderStyle = "1px solid transparent";
      return `
  <tr>
    <td style="border-bottom: ${borderStyle}">${j++}</td>
    <td style="border-bottom: ${borderStyle}">${item.item_no || ''}</td>
    <td style="border-bottom: ${borderStyle}">${item.item_name || ''}</td>
    <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
  ${item.quantity ? parseFloat(item.quantity).toFixed(2) : '0.00'}
</td>
<td class="text-center" style="text-align: center; border-bottom: ${borderStyle}">
  ${item.uom_name || ''}
</td>
${hideVat ? `
<td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
  ${item.sold_price ? parseFloat(item.sold_price).toFixed(2) : '0.00'}
</td>
` : `
<td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
  ${item.unit_price ? parseFloat(item.unit_price).toFixed(2) : '0.00'}
</td>
<td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
  ${item.total ? parseFloat(item.total).toFixed(2) : '0.00'}
</td>
`}
    ${!hideVat ? `
    <td class="text-center" style="text-align: center; border-bottom: ${borderStyle}">
      ${item.tax_rate || '0'}
    </td>
    <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
      ${item.tax_amount ? parseFloat(item.tax_amount).toFixed(2) : '0.00'}
    </td>
    ` : ''}
    <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
      ${(parseFloat(item.total || 0) + parseFloat(item.tax_amount || 0)).toFixed(2)}
    </td>
  </tr>
  `;
    }).join('');

    let total_tax1 = section.items.reduce((sum, item) => sum + item.tax_rate, 0);
    let sumOfTax1 = total_tax1 / section.items.length;
    let sumofQuantity1 = section.items.reduce((sum, item) => sum + item.quantity, 0);
    let sumOfTaxableValue1 = section.items.reduce((sum, item) => sum + item.total, 0);
    let sumOfTaxAmount1 = section.items.reduce((sum, item) => sum + item.tax_amount, 0);
    let sumOfTotalAmount1 = section.items.reduce((sum, item) => sum + item?.total + item?.tax_amount, 0);
    let sumOfDiscount1 = section.items.reduce((sum, item) => sum + item.footer_discount, 0);
    if (!section.isLast) {
  itemsHTML += `<tr>
  <th colspan="3" class="text-right" style="border-bottom: 1px solid black !important;">Total
  </th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;">${sumofQuantity1.toFixed(2)}</th>
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  ${hideVat ? `
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  ` : `
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;"> ${sumOfTaxableValue1.toFixed(2)}</th>
  `}
  ${!hideVat ? `
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: center;">${sumOfTax1}</th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;">${sumOfTaxAmount1.toFixed(2)} </th>
  ` : ''}
  <th class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
      ${sumOfTotalAmount1.toFixed(2)}</th>
</tr>`;
}
    // Generate empty rows HTML with borders only on last empty row of last section
    // const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
    //   // Only add border if:
    //   // 1. This is the last section AND
    //   // 2. This is the last empty row AND
    //   // 3. There are no items in this section (or it would have been handled by itemsHTML)
    //   const shouldHaveBorder = section.isLast &&
    //     index === section.emptyRows - 1 &&
    //     section.items.length === 0;
    //   const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

    //   return `
    //     <tr class="empty-row1">
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
    //     </tr>
    //     `;
    // }).join('');
    const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
      const shouldHaveBorder = section.isLast &&
        index === section.emptyRows - 1 &&
        section.items.length === 0;
      const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";
      const tds = Array(totalCols).fill(`<td style="border-bottom: ${borderStyle}">&nbsp;</td>`).join('');

      return `<tr class="empty-row1">${tds}</tr>`;
    }).join('');
    let total_tax = reportData.items.reduce((sum, item) => sum + item.tax_rate, 0);
    let sumOfTax = total_tax / reportData.items.length;
    let sumofQuantity = reportData.items.reduce((sum, item) => sum + item.quantity, 0);
    let sumOfTaxableValue = reportData.items.reduce((sum, item) => sum + item.total, 0);
    let sumOfTaxAmount = reportData.items.reduce((sum, item) => sum + item.tax_amount, 0);
    let sumOfTotalAmount = reportData.items.reduce((sum, item) => sum + item?.total + item?.tax_amount, 0);
    let sumOfDiscount = reportData.items.reduce((sum, item) => sum + item.footer_discount, 0);
    let footerHTML = ``;
    if (section.isLast) {
  footerHTML += `  <tr>
  <th colspan="3" class="text-right" style="border-top: 1px solid black !important;">Total
  </th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;">${sumofQuantity.toFixed(2)}</th>
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  ${hideVat ? `
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  ` : `
  <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;"> ${sumOfTaxableValue.toFixed(2)}</th>
  `}
  ${!hideVat ? `
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: center;">${sumOfTax}</th>
  <th class="text-center"
      style="border-bottom: 1px solid black !important;text-align: right;">${sumOfTaxAmount.toFixed(2)} </th>
  ` : ''}
  <th class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
      ${sumOfTotalAmount.toFixed(2)}</th>
</tr>`;
      footerHTML += `
  <tfoot>
    <tr>
      <td colspan="${totalCols - 4}" class="text-left" style="border-bottom: 1px solid black !important;border-top: 1px solid black !important;vertical-align:top;padding:5px;">
        <strong>Comments :</strong> ${reportData.narration || ''}
      </td>
      <td colspan="4" style="border-top: 1px solid black !important;border-bottom: 1px solid black !important;padding:5px;vertical-align:top;width:30%;">
        <table style="width:100%;border-collapse:collapse;border:0px;">
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;width:55%;"><strong>Total Amount :</strong></td>
            <td style="border:0px;padding:2px 4px;text-align:right;width:45%;">${reportData.sub_total ? parseFloat(reportData.sub_total).toFixed(2) : '0.00'}</td>
          </tr>
          ${reportType !== 'sales_order' ? `
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;">Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%) :</td>
            <td style="border:0px;padding:2px 4px;text-align:right;">${reportData.discount ? parseFloat(reportData.discount).toFixed(2) : '0.00'}</td>
          </tr>
          ` : ''}
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;">Gross Amount :</td>
            <td style="border:0px;padding:2px 4px;text-align:right;">${reportData.gross_amount ? parseFloat(reportData.gross_amount).toFixed(2) : '0.00'}</td>
          </tr>
          ${reportType === 'sales_order' ? `
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;">Freight :</td>
            <td style="border:0px;padding:2px 4px;text-align:right;">${reportData.freight_charges?.[0]?.amount ? parseFloat(reportData.freight_charges[0].amount).toFixed(2) : (reportData.freight_amount ? parseFloat(reportData.freight_amount).toFixed(2) : (reportData.freight ? parseFloat(reportData.freight).toFixed(2) : '0.00'))}</td>
          </tr>
          ` : ''}
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;">${reportType === 'sales_order' ? 'GST' : 'VAT'} :</td>
            <td style="border:0px;padding:2px 4px;text-align:right;">${reportData.tax ? parseFloat(reportData.tax).toFixed(2) : '0.00'}</td>
          </tr>
          <tr>
            <td style="border:0px;padding:2px 4px;text-align:left;white-space:nowrap;font-weight:bold;">Net Amount ${reportData.currency?.code || ''} :</td>
            <td style="border:0px;padding:2px 4px;text-align:right;font-weight:bold;">${reportData.total ? parseFloat(reportData.total).toFixed(2) : '0.00'}</td>
          </tr>
        </table>
      </td>
    </tr>
    <!-- Signature section for purchase_order -->
    ${reportType == 'purchase_order' ? `
    <tr>
      <td colspan="7" class="text-left" style="vertical-align: top;border-bottom: 1px solid black !important;padding:5px;">
        <u>Terms and Conditions</u>
        <div style="width:100%;font-size:10px;word-break:break-all;overflow-wrap:break-word;white-space:pre-line;hyphens:auto;">${reportData.terms_condition || ''}</div>
      </td>
      <td colspan="4" style="border-bottom: 1px solid black !important;"></td>
    </tr>
    <tr>
      <td colspan="11" style="border-bottom: 1px solid black !important;padding:5px;">
        <table class="table inner-table" width="100%">
          <tr>
            <td colspan="2" class="text-center">
              <div class="prepared" style="text-align: center;">
                <p><b>Prepared By</b></p>
                ${reportData.buyer?.signature ? `
                  <div>
                    <img src="${getFilePath(reportData.buyer.signature)}" width="100px" alt="User Sign">
                  </div>
                ` : '<div><br><br></div>'}
                <p>${reportData.buyer?.name || ''}</p>
              </div>
            </td>
            <td colspan="2" class="text-center">
              <div class="verified" style="text-align: center;">
                <p><b>Verified By</b></p>
                ${reportData.authorizer?.[0]?.signature ? `
                  <div>
                    <img src="${getFilePath(reportData.authorizer[0].signature)}" width="100px" alt="User Sign">
                  </div>
                ` : '<div><br><br></div>'}
                <p>${reportData.authorizer?.[0]?.authorizer_name || ''}</p>
              </div>
            </td>
            <td colspan="2" class="text-center">
              <div class="approved" style="text-align: center;">
                <p><b>Approved By</b></p>
                ${reportData.authorizer?.[1]?.signature ? `
                  <div>
                    <img src="${getFilePath(reportData.authorizer[1].signature)}" width="100px" alt="User Sign">
                  </div>
                ` : '<div><br><br></div>'}
                <p>${reportData.authorizer?.[1]?.authorizer_name || ''}</p>
              </div>
            </td>
            <td colspan="2" class="text-center">
              <div class="authorized" style="text-align: center;">
                <p><b>Authorized By</b></p>
                ${reportData.authorizer?.[2]?.signature ? `
                  <div>
                    <img src="${getFilePath(reportData.authorizer[2].signature)}" width="100px" alt="User Sign">
                  </div>
                ` : '<div><br><br></div>'}
                <p>${reportData.authorizer?.[2]?.authorizer_name || ''}</p>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    ` : ''}
    ${reportType == "purchase_return" ? `
    <tr>
      <td colspan="7" style="border-bottom: 1px solid black !important;padding:5px;">
        ${company_name}
      </td>
      <td colspan="4" style="border-bottom: 1px solid black !important;"></td>
    </tr>
    ` : ''}
  </tfoot>
`;
    }
    let title = '';
    let report_details = ``;
    if (reportType == "purchase_order") {
  title = 'PURCHASE ORDER';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">PO No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.order_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">PO Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.order_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Supplier's Ref / PQ No</td>
    <td style="padding:3px 4px;">: ${reportData.vendor_ref_no || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Mode/Terms of Payment</td>
    <td style="padding:3px 4px;">: ${reportData.payment_terms?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "purchase_indent") {
  title = 'PURCHASE INDENT';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">Indent No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.indent_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">Indent Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.indent_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "purchase_enquiry") {
  title = 'PURCHASE ENQUIRY';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">Enquiry No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.enquiry_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">Enquiry Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.enquiry_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "purchase_invoice") {
  title = 'PURCHASE INVOICE';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">Invoice No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.order_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">Invoice Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.order_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Supplier's Ref / PQ No</td>
    <td style="padding:3px 4px;">: ${reportData.vendor_ref_no || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Mode/Terms of Payment</td>
    <td style="padding:3px 4px;">: ${reportData.payment_terms?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "sales_order") {
  title = 'SALES ORDER';
  report_details = `<tr>
    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Order No :</b></td>
    <td style="padding:3px 4px;vertical-align:top;">${reportData.order_no || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Order Date :</b></td>
    <td style="padding:3px 4px;vertical-align:top;">${formatDate(reportData.order_date)}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Based on the Quotation :</b></td>
    <td style="padding:3px 4px;vertical-align:top;">${reportData.quotation_no || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Sales Employee :</b></td>
    <td style="padding:3px 4px;vertical-align:top;">${reportData.buyer?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;vertical-align:top;"><b>Branch :</b></td>
    <td style="padding:3px 4px;vertical-align:top;">${reportData.branch_showroom?.name || ''}</td>
  </tr>`;
}
else if (reportType == "sales_delivery") {
  title = 'DELIVERY ORDER';
  report_details = `<tr>
    <td style="padding:3px 4px;white-space:nowrap;width:21%;">Delivery No</td>
    <td style="padding:3px 4px;width:35%;">: <b>${reportData.delivery_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">Delivery Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.delivery_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Supplier's Ref / PQ No</td>
    <td style="padding:3px 4px;">: ${reportData.customer_ref_no || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Mode/Terms of Payment</td>
    <td style="padding:3px 4px;">: ${reportData.payment_terms?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "sales_invoice") {
  title = 'SALES INVOICE';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">Invoice No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.invoice_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">Invoice Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.invoice_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Supplier's Ref / PQ No</td>
    <td style="padding:3px 4px;">: ${reportData.customer_ref_no || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Mode/Terms of Payment</td>
    <td style="padding:3px 4px;">: ${reportData.payment_terms?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Destination</td>
    <td style="padding:3px 4px;">: ${reportData.destination || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
  </tr>`;
}
else if (reportType == "purchase_return") {
  title = 'PURCHASE RETURN';
  report_details = `<tr>
    <td width="21%" style="padding:3px 4px;white-space:nowrap;">PR No</td>
    <td width="35%" style="padding:3px 4px;">: <b>${reportData.return_no || ''}</b></td>
    <td width="17%" style="padding:3px 4px;white-space:nowrap;">PR Date</td>
    <td width="27%" style="padding:3px 4px;">: <b>${formatDate(reportData.return_date)}</b></td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Supplier's Ref / PQ No</td>
    <td style="padding:3px 4px;">: ${reportData.vendor_ref_no || ''}</td>
    <td style="padding:3px 4px;white-space:nowrap;">Mode/Terms of Payment</td>
    <td style="padding:3px 4px;">: ${reportData.payment_terms?.name || ''}</td>
  </tr>
  <tr>
    <td style="padding:3px 4px;white-space:nowrap;">Project</td>
    <td style="padding:3px 4px;">: ${reportData.bp_project?.name || ''}</td>
    <td style="padding:3px 4px;"></td>
    <td style="padding:3px 4px;"></td>
  </tr>`;
}
    return `<div class="tables-container">
        <div class="table-section">
          <div style="text-align:center; font-size: 17px;margin-bottom:4px;"><b>${title}</b></div>
          ${sectionIdx === 0 ? companyHeaderHTML : ''}
          <table class="table table-outer-border table-container" cellspacing="5px" cellpadding="5px"
            style="border: 1px solid black;  border-collapse: collapse;margin-top:0;">
            <tbody>
              <tr>
                <td colspan="2" style="vertical-align:top;padding:8px 0px 0px 8px;">
                  <b><u>Supplier Details</u></b>
                  <p><b>${reportData.vendor?.name || ''}</b><br>
                    ${reportData.vendor?.billing_address ? reportData.vendor.billing_address : ''}
                  </p>
                  <p>GST NO: ${reportData.vendor?.vat_no || ''}<br>
                    Ph: ${reportData.vendor?.mobile || reportData.vendor?.contactPersons?.[0]?.mobile || ''}</p>
                </td>
                <td colspan="9" style="vertical-align:top;padding:0px;">
                  <table class="table inner-table" style="height:100%;width:100%;table-layout:fixed;">
                    <colgroup>
                      <col style="width:35%;">
                      <col style="width:65%;">
                    </colgroup>
                      ${report_details}
                  </table>
                </td>
              </tr>
              <tr>
  <th style="text-align:center;border:1px solid #000!important;">Sl.<br>No</th>
  <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
  <th style="text-align:center;border:1px solid #000;width:200px;">Description of Goods / Service</th>
  <th style="text-align:center;border:1px solid #000;">Qty</th>
  <th style="text-align:center;border:1px solid #000;">UOM</th>
  ${hideVat ? `
  <th style="text-align:center;border:1px solid #000;">Sold<br> Price</th>
  ` : `
  <th style="text-align:center;border:1px solid #000;">Rate</th>
  <th style="text-align:center;border:1px solid #000;">Gross<br> Amount</th>
  `}
  ${!hideVat ? `
  <th style="text-align:center;border:1px solid #000;">VAT<br> %</th>
  <th style="text-align:center;border:1px solid #000;">VAT<br> Amount</th>
  ` : ''}
  <th style="text-align:center;border:1px solid #000;">Total<br> Amount</th>
</tr>
              ${itemsHTML}
              ${emptyRowsHTML}
            </tbody>
            ${footerHTML}
          </table>
         
        </div>
        </div>
         ${!section.isLast ? '<div class="new-page"></div>' : ''}
      `;
  }).join('');

  const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .invoice-container {
              font-family: Arial, sans-serif, Helvetica, Calibri;
              font-size: 15px;
              width: 100%;
              margin: 0 auto;
              padding: 10px;
            }
            .header {
              text-align: center;
              margin-bottom: 5px;
            }
            .header img {
              width: 100%;
            }
            .header-image {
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
            table {
              width: 100%;
              border-collapse: collapse;
            }
            .table, .item-table {
              width: 100%;
              border-collapse: collapse;
            }
            .table .inner-table td, .table .inner-table th {
              border: none;
            }
            .table td, .table th, .item-table td, .item-table th {
              padding: 2px;
              text-align: left;
              border: 1px solid #000;
            }
            .table th {
              background-color: #f2f2f2;
              border: 1px solid #000!important;
            }
            .table-bottom-highlight th, .table-bottom-highlight td {
              border-bottom: 2px solid rgb(146, 200, 240);
            }
            .item-table tbody td {
              border-left: 1px solid #000;
              border-right: 1px solid #000;
            }
            .item-table tbody tr:last-child td {
              border-bottom: 1px solid #000;
            }
            .table tfoot td {
              font-weight: bold;
            }
            .table-outer-border {
              border: 1px solid #000;
            }
            table td p {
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
            .tables-container {
  font-family: Arial, sans-serif, Helvetica, Calibri;
  font-size: 11.5px;
  width: 95%;
  margin: 0 auto;
  padding: 10px 0px 0px 0px ;
  border:0px solid red;
}
            .table-section {
              margin-bottom: 0px;
            }
            .table-section h2 {
              color: #333;
              margin-bottom: 10px;
            }
            .table-container {
              margin-bottom: 0px;
              border: 1px solid #ddd;
            }
            th, td {
              border: 1px solid #ddd;
              padding: 8px;
              text-align: left;
            }
            th {
              background-color: #f2f2f2;
              position: sticky;
              top: 0;
            }
            .empty-row {
              height: 20px;
            }
            .empty-row td {
              border: 1px solid #eee;
            }
            .footer-row {
              background-color: #f2f2f2;
              font-weight: bold;
              position: sticky;
              bottom: 0;
            }
            tfoot {
              display: table-footer-group;
              position: sticky;
              bottom: 0;
              background-color: white;
            }
            .new-page {
              #page-break-after: always;
               page-break-before: always;
               min-height: 10mm;
            }
          </style>
        </head>
        <body>
            
            ${sectionsHTML}
           
        </body>
      </html>
    `;

  return htmlContent;
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};



async function generateReturnPDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseReturn.getById(document_id, req);
  if (purchaseOrder) {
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
    const items = await PurchaseReturnItems.getByDeliveryId(document_id, req);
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
    const attachments_list = await Files.getByParentId('purchase_return', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("purchase_return", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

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
    let htmlContent = generateHTML(reportData, 'purchase_return');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '10mm',   
        contents: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_return.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}



async function generateSalesInvoicePDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await SalesInvoice.getById(document_id, req);
  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    purchaseOrder.buyer = buyer;
    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    const vendor = await BusinessPartner.getById(purchaseOrder.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.customer_id, req);
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.customer_id, 'billing_address', req);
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
      const accounts = await ChartAccount.getById(element.inventory_account_id, req);
      element.accounts = accounts || [];

    }
    purchaseOrder.items = items;
    const attachments_list = await Files.getByParentId('sales_invoice', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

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
    let htmlContent = generateHTML(reportData, 'sales_invoice');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_invoice.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}



async function generateSalesOrderPDF(req, res) {
  const document_id = req.body.document_id;
  let vendor = null;
  let branch_details = null;

  console.log("document_id:", document_id);
  const salesOrder = await SalesOrder.getById(document_id, req);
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

// 🔍 DEBUG START
console.log('🔍 Total items:', items.length);
items.forEach((it, idx) => {
  console.log(`🔍 item[${idx}] id=${it.id} quotation_id=${it.quotation_id} base_type=${it.base_type} base_id=${it.base_id}`);
});
// 🔍 DEBUG END

try {
  const quotationRef = items.find(it => it.quotation_id);
  console.log('🔍 quotationRef found:', quotationRef); // 🔍 DEBUG

  if (quotationRef && quotationRef.quotation_id) {
    console.log('🔍 Calling SalesQuotation.getById with:', quotationRef.quotation_id); // 🔍 DEBUG
    const quotationOrder = await SalesQuotation.getById(quotationRef.quotation_id, req);
    console.log('🔍 quotationOrder result:', quotationOrder); // 🔍 DEBUG
    salesOrder.quotation_no = quotationOrder?.quotation_no || '';
  } else {
    console.log('🔍 No quotationRef with quotation_id — falling back to empty'); // 🔍 DEBUG
    salesOrder.quotation_no = '';
  }
} catch (err) {
  console.error('🔍 Error resolving quotation_no from quotation_id:', err); // 🔍 DEBUG — full stack
  salesOrder.quotation_no = '';
}

console.log('🔍 Final salesOrder.quotation_no:', salesOrder.quotation_no); // 🔍 DEBUG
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

    const branch_showroom_details = await BranchDetails.getById(salesOrder.branch_showroom_id, req);
    salesOrder.branch_showroom = branch_showroom_details;

    salesOrder.currency = await Currency.getById(salesOrder.currency_id, req);
  }

  const reportData = salesOrder;
  const company = salesOrder?.company;
  const headerImageUrl = company?.pdf_header_file || "";
  const footerImageUrl = company?.pdf_footer_file || "";

  let headerImage = headerImageUrl
    ? fs.readFileSync(headerImageUrl, "base64")
    : "";
  let footerImage = footerImageUrl
    ? fs.readFileSync(footerImageUrl, "base64")
    : "";

  try {
    // ================================================================
    // IMPORTANT: Using generateSalesOrderHTML (the new format)
    // NOT generateHTML (the old format)
    // ================================================================
    let htmlContent = generateSalesOrderHTML(reportData);

    // Full HTML
    const html = `
<!DOCTYPE html>
<html>
<head>
    <style>
        @page { }
        body {
            font-family: Helvetica, Calibri, Arial, sans-serif;
            font-size: 11.5px;
            margin: 0;
            padding: 0;
        }
        .content { margin: 30px 20px; }
        .header, .footer { width: 100%; text-align: center; }
        .header img, .footer img { width: 100%; height: auto; }
        .invoice-container {
            font-family: Arial, sans-serif, Helvetica, Calibri;
            font-size: 11px;
            margin: 0 auto;
            padding: 10px;
        }
        .header { text-align: center; margin-bottom: 5px; }
        .header img { width: 100%; }
        .header-image { height:120px; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .company-info { width: 50%; }
        .doc-info { width: 50%; text-align: right; }
        .contact-info {
            border-bottom: 1px solid #000;
            padding-bottom: 10px;
            margin-bottom: 10px;
        }
        table { width: 100%; border-collapse: collapse; }
        .table, .item-table { width: 100%; border-collapse: collapse; }
        .table .inner-table td, .table .inner-table th { border: none; }
        .table td, .table th, .item-table td, .item-table th {
            padding: 5px;
            text-align: left;
            border: 1px solid #000;
        }
        .table th {
            background-color: #f2f2f2;
            border: 1px solid #000!important;
        }
        .table-bottom-highlight th, .table-bottom-highlight td {
            border-bottom: 2px solid rgb(146, 200, 240);
        }
        .item-table tbody td {
            border-left: 1px solid #000;
            border-right: 1px solid #000;
        }
        .item-table tbody tr:last-child td { border-bottom: 1px solid #000; }
        .table tfoot td { font-weight: bold; }
        .table-outer-border { border: 1px solid #000; }
        table td p { padding:0px!important; margin:0px; }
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
        .signature p { margin: 0; }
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
        thead { display: table-header-group; }
        tfoot { display: table-footer-group; }
        tr { page-break-inside: avoid; }
        table { page-break-inside: auto; }
    </style>
</head>
<body>
    <div class="content">
        ${htmlContent}
    </div>
</body>
</html>
<img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
`;

// ================================================================
// BROWSER PATH - MANUAL SWITCH FOR LOCAL VS SERVER
// ================================================================

const { chromium } = require('playwright');
const os = require('os');

let executablePath;

// ================================================================
// 🔵 FOR LOCAL DEVELOPMENT (Windows) - UNCOMMENT THIS:
// ================================================================
// browser = await puppeteer.launch({
//       headless: 'new',
//       args: ['--no-sandbox', '--disable-setuid-sandbox']
//     });
// ================================================================
// 🟢 FOR SERVER (Linux) - UNCOMMENT THIS INSTEAD:
// ================================================================
// executablePath = '/usr/bin/google-chrome';
// console.log('🟢 Using SERVER Chrome path:', executablePath);

// ================================================================
// BROWSER PATH - MATCHING generatePDFNew (Working for Sales Quotation)
// ================================================================

if (os.platform() === 'win32') {
    executablePath = 'C:\\nexoraerp\\playwright-browsers\\chromium-1208\\chrome-win64\\chrome.exe';
    console.log('🔵 Windows detected - Using LOCAL Chrome path');
} else if (os.platform() === 'darwin') {
    executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    console.log('🍎 Mac detected');
} else {
    executablePath = '/usr/bin/google-chrome';
    console.log('🟢 Linux detected - Using SERVER Chrome path');
} 

const browser = await chromium.launch({
    headless: true,
    executablePath
});

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const buffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', right: '10mm', bottom: '15mm', left: '10mm' },
      displayHeaderFooter: true,
      headerTemplate: `<div></div>`,
      footerTemplate: `<div style="text-align:center;font-size:10px;width:100%;">
                          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
                        </div>`,
    });
    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=sales_order.pdf');
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);

  } catch (error) {
    console.error("Error generating Sales Order PDF:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to generate Sales Order PDF" });
    }
  }
}




// --- Puppeteer launch helper: works on your local Windows machine AND the live Linux server ---
async function launchBrowser() {
  const launchOptions = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage", // avoids crashes in low-memory Docker/VPS environments
    ],
  };

  // Only force a Windows Chrome path when actually running on Windows (local dev).
  // On the Linux server, let Puppeteer use its own bundled Chromium — no executablePath needed.
  if (process.platform === "win32") {
    launchOptions.executablePath =
      "C:/Program Files/Google/Chrome/Application/chrome.exe";
  }
  // Optional: allow overriding via env var if you ever install Chrome manually on the server
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  return puppeteer.launch(launchOptions);
}

// --- Safe local-file reader for header/footer images ---
// Prevents a crash if pdf_header_file/pdf_footer_file is a URL, missing, or an invalid path.
function safeReadImageBase64(filePath) {
  try {
    if (!filePath) return "";
    if (/^https?:\/\//i.test(filePath)) {
      // It's a remote URL, not a local path — fs.readFileSync can't read it.
      // Either download it first, or store/serve these as local paths instead.
      console.warn(
        `pdf header/footer image looks like a URL, not a local path: ${filePath}`
      );
      return "";
    }
    if (!fs.existsSync(filePath)) {
      console.warn(`pdf header/footer image not found on disk: ${filePath}`);
      return "";
    }
    return fs.readFileSync(filePath, "base64");
  } catch (err) {
    console.warn(`Failed to read pdf header/footer image (${filePath}):`, err.message);
    return "";
  }
}




async function generateSalesDeliveryPDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await SalesDelivery.getById(document_id, req);

  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    purchaseOrder.buyer = buyer;
    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    const vendor = await BusinessPartner.getById(purchaseOrder.customer_id, req);
    const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.customer_id, req);
    vendor.contactPersons = contactPersons;
    const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.customer_id, 'billing_address', req);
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
    const items = await SalesDeliveryItems.getByDeliveryId(document_id, req);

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
    const attachments_list = await Files.getByParentId('sales_invoice', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

    purchaseOrder.currency = await Currency.getById(purchaseOrder.currency_id, req);

  }
  const reportData = purchaseOrder;

  const items = purchaseOrder?.items; // A
  const company = purchaseOrder?.company;
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  //console.log("reportData:",reportData);return;
  try {

    // Generate HTML content
    let htmlContent = generateHTML(reportData, 'sales_delivery');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_invoice.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}



async function generatePurchaseInvoicePDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseInvoice.getById(document_id, req);
  if (purchaseOrder) {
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
    const items = await PurchaseInvoiceItems.getByInvoiceId(document_id, req);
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
    const attachments_list = await Files.getByParentId('sales_invoice', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

    purchaseOrder.currency = await Currency.getById(purchaseOrder.currency_id, req);

  }
  const reportData = purchaseOrder;
  const items = purchaseOrder?.items; // A
  const company = purchaseOrder?.company;
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  //console.log("reportData:",reportData);return;
  try {

    // Generate HTML content
    let htmlContent = generateHTML(reportData, 'purchase_invoice');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        // top: '20mm',    // Top margin includes header height
        top: '30mm',
        bottom: '20mm', // Bottom margin includes footer height
        left: '15mm',
        right: '15mm',
      },
      header: {
        height: '25mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
           <img src="data:image/png;base64,${headerImage}" style="margin-top:-5px;width: 80%; height: 80px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_invoice.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}


async function generatePurchaseIndentPDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseIndent.getById(document_id, req);
  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    purchaseOrder.buyer = buyer;
    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    purchaseOrder.owner = owner;
    // const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);
    // const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
    // vendor.contactPersons = contactPersons;
    // const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.vendor_id, 'billing_address', req);
    // let billing_address = '';
    // if (bill_addresses) {
    //   billing_address = bill_addresses[0]?.address;
    // }
    // vendor.billing_address = billing_address;
    // purchaseOrder.vendor = vendor;
    const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
    purchaseOrder.bp_project = bp_project;



    purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
    const items = await PurchaseIndentItems.getByParentId(document_id, req);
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
    const attachments_list = await Files.getByParentId('sales_invoice', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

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
    let htmlContent = generateHTML(reportData, 'purchase_indent');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_invoice.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}


async function generatePurchaseEnquiryPDF(req, res) {
  const document_id = req.body.document_id;
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await PurchaseEnquiry.getById(document_id, req);
  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    purchaseOrder.buyer = buyer;
    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    purchaseOrder.owner = owner;
    // const vendor = await BusinessPartner.getById(purchaseOrder.vendor_id, req);
    // const contactPersons = await BPContactPerson.getByBpId(purchaseOrder.vendor_id, req);
    // vendor.contactPersons = contactPersons;
    // const bill_addresses = await BusinesspartnerAddress.getByBpId(purchaseOrder.vendor_id, 'billing_address', req);
    // let billing_address = '';
    // if (bill_addresses) {
    //   billing_address = bill_addresses[0]?.address;
    // }
    // vendor.billing_address = billing_address;
    // purchaseOrder.vendor = vendor;
    const bp_project = await BpProject.getById(purchaseOrder.bp_project_id, req);
    purchaseOrder.bp_project = bp_project;



    purchaseOrder.payment_terms = await PaymentTerm.getById(purchaseOrder.payment_term_id, req);
    const items = await PurchaseEnquiryItems.getByParentId(document_id, req);
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const itemDetails = await Items.getById(element.item_id, req);
      element.item_name = itemDetails?.name;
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
    const attachments_list = await Files.getByParentId('sales_invoice', document_id, req);
    purchaseOrder.attachments_list = attachments_list;
    const freight_charges = await FreightCharges.getFreightCharges("sales_invoice", document_id, req);
    purchaseOrder.freight_charges = freight_charges;

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;

    // const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails("Purchase Orders", purchaseOrder.id, req);

    // purchaseOrder.approvedBy = inboxAuthorizer;

    // const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer("Purchase Orders", purchaseOrder.id, req);
    // purchaseOrder.authorizer = Authorizer;

    purchaseOrder.currency = await Currency.getById(purchaseOrder.currency_id, req);

  }
  const reportData = purchaseOrder;
  const items = purchaseOrder?.items; // A
  const company = purchaseOrder?.company;
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  //console.log("reportData:",reportData);return;
  try {

    // Generate HTML content
    let htmlContent = generateHTML(reportData, 'purchase_enquiry');

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 30px 20px;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
      </style>
  </head>
  <body>
      

      <div class="content">
          ${htmlContent}
          
      </div>

     
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',    // Top margin includes header height
        bottom: '40mm', // Bottom margin includes footer height
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm', // Ensures header height is respected
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
      </div>`,
      },
      footer: {
        height: '25mm', // Height of the footer
        contents: `<div style="text-align: center; font-size: 10px;">
     
                    <div style="text-align: right;">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
    };

    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_invoice.pdf');
      res.setHeader('Content-Length', buffer.length);

      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }

}
const calculatePageBreaks = (html, approxLineHeight = 5) => {
  const lines = html.split('\n');
  const maxPageHeight = 257; // mm
  let currentHeight = 0;
  let pages = [];
  let currentPage = [];

  lines.forEach(line => {
    const lineHeight = line.includes('<table') ? 15 : approxLineHeight;

    if (currentHeight + lineHeight > maxPageHeight) {
      pages.push(currentPage.join('\n'));
      currentPage = [];
      currentHeight = 0;
    }

    currentPage.push(line);
    currentHeight += lineHeight;
  });

  if (currentPage.length > 0) {
    pages.push(currentPage.join('\n'));
  }

  return pages.map(page => `<br class="page-break">${page}Test bala`).join('');
};
async function generateSamplePagePDF1(req, res) {
  try {
    let headerImageUrl = 'uploads\\settings\\metco_header.png';
    let footerImageUrl = 'uploads\\settings\\metco_footer.png';
    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
              size:'A4';
               margin: 40mm 10mm 40mm 10mm;
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 50px 20px;
                border: 1px solid #ccc;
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
  padding: 10px;
}

.header {
   text-align: center;
  margin-bottom: 5px;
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
  .pdf-page {
      
      width: 270mm;  /* A4 width - margins */
      page-break-after: always;
      position: relative;
       margin: 50px auto;
      
    }
    
     

    .page-break {
     page-break-before: always;
     border:1px solid red;
      padding:15px;
    
  }
      </style>
  </head>
  <body>
       <div class="pdf-page">

      <div class="content" >
           
     
    <div class="terms-container" style="">
    
     <h5 style="text-align: center;">General Purchase Order Terms and Conditions</h5>
    
        
        
        
        <div class="definition">
            <p>In the terms and conditions below, Middle East Technical Services LLC shall 
            be referred to as "METCO", 
            the company supplying goods and/or services under this purchase order 
            (the "Purchase Order") shall be referred to as the "Seller" 
            and the goods and/or services described in and provided pursuant to this purchase order 
            are referred to as "Goods" or "Services" as the case may be.</p>
        </div>
        
        <div class="clause">
            <h6>1. Acknowledgement and Acceptance</h6>
            <p>Acceptance of this purchase order by seller constitutes acceptance of all the terms and conditions stated herein. To the extent that any project description documents, attached hereto, if any ("Project Description"), Quotation, Order acceptance, confirmation, invoice or other documents of seller contains conflicting, differing, or additional terms from the terms and condition herein, the terms and conditions herein will control and all such conflicting, differing or additional terms are rejected by METCO, are considered a material alteration hereof, and shall have no effect unless expressly agreed to in writing by METCO. Seller's signed acknowledgement of the purchase order, or Sellers of payment for goods or Performance of Services, or Provisional of any rental services or acceptance of payment of goods or services shall conclusively affirm Seller's agreement to these terms and conditions. If this purchase order is not signed and returned to METCO, either by email or Fax, METCO, at its option, may cancel this Purchase Order at any time.</p>
        </div>
        
        <div class="clause">
            <h6>2. Damage During Delivery</h6>
            <p>Delivery of Goods under this Purchase Order shall be by METCO stores at Barka or other destination as specified by METCO and the risk of loss or damage shall remain with Seller until actual delivery to METCO. Seller shall be responsible for damage sustained during delivery. Any resulting claims against carriers shall be the responsibility of seller. Replacement of any damaged goods shall be the sole responsibility of seller.</p>
        </div>
        
        <div class="clause">
            <h6>3. Packaging</h6>
            <p>All packages, cases, crates, etc., are to be marked with seller's name and the applicable METCO purchase order number. A packing list must accompany each shipment of goods. METCO shall not be responsible or liable for any packaging charges, unless otherwise agreed to herein by METCO.</p>
        </div>
        
        <div class="clause">
            <h6>4. Delivery</h6>
            <p>The Delivery and performance requirements, manner of delivery and specified dates of this purchase order shall be strictly adhered to and shall not be modified without the prior written acceptance of METCO. Time is of the essence. In the event of failure to deliver or perform by the dates specified in this purchase order, METCO reserves the right to cancel such purchase order in total or any unexecuted part of such purchase order. Goods not shipped in time to meet delivery requirements and dates under a purchase order, at METCO's option, shall be delivered at the fastest means available, at the sole expense of seller. Wherever demanded, the supplier shall provide the production and supply schedule and progress reports at the specified intervals. The Delivery terms mentioned in this order is as per INCOTERMS 2010 or latest revision thereof.</p>
        </div>
        
       
        
        <div class="clause">
            <h6>5. Hire of Plant & Equipment</h6>
            <p>Hire of plant / or equipment is limited to the period mentioned in this purchase order. Any extension of hire shall be made only based on written order from METCO, without which no claims shall be entertained for the period exceeding the original hiring period. Adequate and proper maintenance and valid insurance for manpower/equipment shall by the hirer at their cost and efforts. Any maintenance and repair services for hired plant / equipment, if required during period of hire shall be done by seller at seller's cost and in time to prevent downtime without affecting the project works. No charges will be paid during Hire of plant / or equipment breakdown or idling time unless approved by METCO in writing.</p>
        </div>
        
        <div class="clause">
            <h6>6. Delay in Supply</h6>
            <p>In the event of failure by seller to deliver any goods or perform any services contained in this purchase order, other than as a result of acts of God, force majeure, civil commotions, fire, war, perils of the sea, or METCO's written request, METCO shall have the rights to cancel all or any remaining part of this purchase order, without payment of compensation, and obtain delivery or performance from other sources. Any or All increased costs and expenses thereby incurred by METCO in obtaining such delivery or performance shall be setoff against any moneys due or to become due to seller or shall be recoverable as damages hereunder. Penalty shall be applicable for this order towards delay in delivery of materials/services at the rate of half percent per week or thereof delays occurred, subject to a maximum of ten percent of the total order value. Accordingly, the penalty shall be adjusted in the amounts due to the seller.</p>
        </div>
        
        <div class="clause">
            <h6>7. Changes</h6>
            <p>Except as otherwise provided herein, this purchase order may not be amended, modified, supplemented, cancelled or discharged, except in writing signed METCO and seller. Except as modified herein, any modification of any project description shall be at seller's sole cost and expense, unless seller notifies METCO of such modification and METCO approves such modification in writing.</p>
        </div>
       
        <div class="clause">
            <h6>8. Indemnity</h6>
            <p>Sellers shall protect, indemnify and hold harmless METCO, its successors, assigns, affiliates, employees, agents, customers, and users of its products and services (collectively, the "Affiliates"), of and from any claim, loss, damage ( whether of personal injury, property damage, or direct or consequential damage or economic loss), deficiency, action, demand, judgement, cost or expense ( including, without limitation, reasonable attorney's fee) arising out of or resulting from the Goods sold or Services rendered hereunder, or from any act or omission of seller, its agent, employees or subcontractors, or which otherwise arises as a result of.</p>
             
            <div class="sub-clause">
                <p>(i) Seller's performance of its obligations hereunder.</p>
                 <div class="page-break" style="border:1px solid red;">&nbsp;</div>
                <p>(ii) Any violation or infringement by goods or Services provided hereunder of any patent, copyright, trademark, and trade secret, or any other contractual right, proprietary right or intellectual property right, of any third party (collectively, any "Claims").</p>
            </div>
            
            <p>If any Claim should be asserted or action commenced against METCO for which METCO is entitled to indemnification hereunder, Seller (a) Shall, upon METCO's demand, promptly undertake the METCO's sole discretion, may elect to defend any claim on its own behalf. In either case, Seller will, upon demand, pay all reasonable attorney's fees and others cost or expenses incurred by METCO in connection with such defense, any judgement or award resulting from any such claim or action and any settlement paid by METCO with seller's consent, which shall not be withheld unreasonably. This indemnification shall survive delivery of the Goods to or performance of the services for METCO, as the case may be, and any subsequent sale or other transfer of the goods or services to a third party. METCO's remedies hereunder are cumulative and in addition to those provided by law or any other contract.</p>
        </div>
        
     
        
        <div class="clause">
            <h6>9. Quality Requirements for Goods</h6>
            <p>Seller shall provide and maintain an inspection system, including tests and test reports, acceptable to METCO in its reasonable discretion covering the inspection of Goods provided under this purchase order, and seller shall tender to METCO for acceptance only such goods that have been inspected in accordance with such inspection system and that been determined by seller to conform to the Purchase order requirements. However, all goods provided under this purchase order are subject to final inspection and acceptance within a reasonable time after actual delivery and METCO shall have the right to reject any defective or non-conforming Goods despite of any prior inspection by seller. Payment for any goods shall not be deemed an acceptance thereof.</p>
        </div>
        
        <div class="clause">
            <h6>10. Quality Requirements for Services</h6>
            <p>Seller shall provide and maintain a system of inspection and oversight acceptable to METCO in its reasonable discretion to ensure all Services provided under this Purchase order will be diligently performed in accordance with the Project Description, if applicable, and the applicable industry practices and standards of diligence, care and skill currently recognized in seller's industry. The adequacy of the performance of the services provided under this purchase order are subject to final inspection within a reasonable time after actual performance and METCO shall have the right to terminate any purchase order that fails to meet the oversight requirements and minimum quality standards provided in this paragraph 10.</p>
            
            <div class="sub-clause">
                <p>(i) Seller shall provide for the material inspection test certificates or/and Factory test certificates or/and Third-party certificates or/and Mill test Certificates as required or/and as applicable mentioning the relevant standard codes involved for materials and testing and the compliance to the relevant standards. The certificate should consist of the material traceability, sampling method also.</p>
                <p>(ii) METCO shall have a right to inspect the inventories of the materials/services at various stage if production and witness tests directly or through anybody appointed by METCO. If required, the seller should submit a quality assurance plan.</p>
            </div>
        </div>
        
        <div class="clause">
            <h6>11. Return of Defective Goods</h6>
            <p>All Good supplied under this purchase order that do not meet with the approval of METCO, that are shipped contrary to Purchase order instructions, or that are in excess of the quality or quantities ordered under this purchase order, will be returned to seller or held pending a mutual agreement between METCO and seller regarding their disposition, subject to seller's risk of loss and sole expense.</p>
        </div>
        
        <div class="clause">
            <h6>12. Acknowledgement of Receipt of Goods</h6>
            <p>Copy of delivery notes duly signed by our representative giving designation and project name shall be taken at the time of delivery of materials without fails. Purchase order copy must accompany seller delivery notes. Acknowledgement for the receipt of materials will be given by METCO's storekeeper / personal while receiving the goods. However, this does not absolve the supplier from their responsibilities in making food of any defects / shortages at supplier's risk and cost, which were found so during internal qc inspection procedure in quality and quantity of materials supplied.</p>
        </div>
        
        <div class="clause">
            <h6>13. Invoice for Goods and Services</h6>
            <p>Unless otherwise indicated in this purchase order, METCO shall render payment as per the mentioned from the date of delivery and acceptance of goods or provision of services, or from the date of a conforming invoice, whichever is later. All invoices for payment shall include the purchase order number and summary of total purchase order value, total value of goods provided, or services performed to date of invoice, total value of invoicing to date and value of the current invoice. Invoices for payment not including such information may be returned to seller without payment.</p>
        </div>
        
       
        
        <div class="clause">
            <h6>14. Compliance with Laws</h6>
            <p>Seller agrees to comply the laws, rules, and regulations, including and any amendments thereto existing from time to time in suitmate of Oman. Seller shall, in accordance with paragraph 8, indemnify and hold METCO harmless against any liability arising out of or resulting from seller's failure to so comply. Upon request, seller shall supply METCO with copies of compliance reports and any other information necessary to demonstrate compliance with this paragraph 14.</p>
        </div>
        
        <div class="clause">
            <h6>15. Warranty</h6>
            <p>Seller warrants it is a merchant as defined in the uniform commercial code. Seller warrants that all goods delivered hereunder, if any, will:</p>
            <div class="sub-clause">
                <p>(i) be merchantable</p>
                <p>(ii) be free from defects of design, material, or workmanship</p>
                <p>(iii) conform strictly to the specifications, descriptions, drawings, or sample specified or furnished to METCO</p>
                <p>(iv) be free from security interests, liens, or encumbrances</p>
                <p>(v) be fit and safe for their intended purpose</p>
               
                <p>(vi) be safe and appropriate for the purpose for which such goods or services are normally used</p>
            </div>
               <div class="page-break" style="border:1px solid red;">&nbsp;</div>
            <p>Seller warrants that all services rendered hereunder, if any, will be performed in a professional and workmanlike manner in accordance with the applicable professional industry standards of diligence, care and skills currently recognized in seller's industry. The warranties contained herein shall begin at the time of performance, receipt at the time of performance, receipt at the delivery location or installation, if applicable, whichever is later, unless a later time is specified in the manufacturer policy stated in the project description. Such warranties shall survive for greater of (a) one year (b) the standard warranty term provided by seller to its customer, or (c) as provided under applicable law. Notwithstanding anything to the contrary contained herein, the foregoing shall not limit any additional warranty or warranty period otherwise agreed to by the parties in writing. The warranties contained herein shall survive any inspection, delivery, performance, acceptance, or payment by METCO of the goods or services. METCO may, at its option return for credit or require prompt replacement or correction of any of the goods or services which do not conform to the foregoing warranties at seller's expenses. In the event that seller fails to make such replacement or correction, METCO shall have the right to obtain such replacement or correction from other sources. Any and all increased costs and expenses thereby incurred by METCO in obtaining replacement or correction shall be set off against any moneys due or become due to seller or shall be recoverable as damaged hereunder. Corrected or replaced goods or services shall be subject to the terms and conditions of this purchase order in the same manner and to the same extent as goods or services originally delivered hereunder. If part of the goods to be delivered or Services to be performed hereunder defective or nonconforming. METCO may cancel any unshipped portion of the goods or cancel any unperformed services, as the case may be, covered by the Purchase order. The rights of METCO provided in this Paragraph 15 shall be in addition to any other rights provided by law, this purchase order, or any other contract.</p>
        </div>
        
        <div class="clause">
            <h6>16. Test, Guarantee Certificate, Manual</h6>
            <p>The seller shall submit all test, calibration, warranty and guarantee certificates, installation and maintenance manuals and all other documents as applicable for the products and services while delivering the materials or handling over the works at our stores / site or while certification of invoices for services. Submission of such documents is an integral part of supply or performance of services without which the payment will be held till compliance to the submission of such documents.</p>
        </div>
        
        <div class="clause">
            <h6>17. Assignment</h6>
            <p>Seller shall not delegate any duties, nor assign any rights or claims under this purchase order or for the breech hereof, without the prior written consent of METCO. Any such attempted delegation or assignment shall be void. Any change of control of seller shall be deemed an assignment hereunder.</p>
        </div>
        
       
        
        <div class="clause">
            <h6>18. Termination</h6>
            <p>This purchase order, or portion hereof, may be terminated by METCO at any time with or without cause. As used hereof, the term "cause" shall include, but not be limited to (a) a breech by seller of any of the terms hereof, including any warranty made in connection with the purchase ordered hereunder or (b) any allegation that any of the goods or services furnished hereunder infringes any patent, trademark, copyright, or other proprietary right of any third party, or violates any statute, ordinance or administrative order, rules or regulations.</p>
        </div>
        
        <div class="clause">
            <h6>19. Taxes</h6>
            <p>Seller is responsible for payment to the proper taxing authority of all sales, use and similar taxes, if any. The seller shall mention the portion of taxes separately in the invoice.</p>
        </div>
        
        <div class="clause">
            <h6>20. Confidentiality</h6>
            <p>Seller will neither use any confidential information (as defined below) for any purpose other than in performing its duties hereunder nor disclose the existence of this purchase order or any information contained herein without the express written the consent of METCO. "Confidential Information" includes, but not limited to, all designs, articles, and other proprietary information developed by METCO, supplied to METCO, or made accordingly to METCO's direction.</p>
        </div>
        
        <div class="clause">
            <h6>21. Limitation of Liability</h6>
            <p>To the extent permitted by law, in no event will METCO (including any subsidiaries of METCO or other related entities) be liable for any lost revenues, lost profits, incidental, indirect, consequential, special, or punitive damages relating to this purchase order.</p>
        </div>
        
        <div class="clause">
            <h6>22. Insurance</h6>
            <p>Seller shall maintain in effect, at its expense, insurance of such types and in such amounts as is commercially reasonable in connection with the conduct of its business, including, without limitation, Insurance coverage for its liability and indemnity obligations hereunder.</p>
        </div>
        
        <div class="clause">
         
            <h6>23. Independent Status</h6>
            <p>Seller acknowledges that is an independent business acting as in independent contractor. Though Seller may perform services, no agent, representative or employee of seller shall be or be considered an agent or employee of METCO.</p>
        </div>
        
        <div class="clause">
            <h6>24. Bankruptcy</h6>
            <p>In the event of any proceedings, voluntary or involuntary, in bankruptcy by or against seller, the inability of seller to meet its dept as they become due, or in the event of the appointment, with or without seller's consent, of an assignee for the benefit of creditor or of a receiver, then METCO shall be entitled, as its sole option, to cancel any unfilled part of this purchase order without any liability whatsoever.</p>
        </div>
        
      
        
        <div class="clause">
            <h6>25. Nonwaiver</h6>
            <p>METCO's failure to enforce any provisions of this purchase order or rights hereunder shall not operate as a waiver of such provisions or rights and the same shall remain in full force and effects for the duration of this purchase order.</p>
        </div>
         <div class="page-break" style="border:1px solid red;">&nbsp;</div>
        <div class="clause">
            <h6>26. Setoff and Counterclaims</h6>
            <p>All claims for moneys due to become due from METCO shall be subject to deduction by METCO for any setoff or counterclaims arising out of this or any other of METCO's purchase from seller.</p>
        </div>
        
        <div class="clause">
            <h6>27. Severability</h6>
            <p>If any provision of this purchase order shall under any circumstance be deemed invalid or inoperative, this purchase order shall be construed with the invalid or inoperative provision deleted, and the rights and obligations of the parties shall be construed and enforced accordingly.</p>
        </div>
        
        <div class="clause">
            <h6>28. Governing law</h6>
            <p>This purchase order and the acceptance of it shall be a contract made in sultanate of Oman and governed by the law thereof, without giving effect to conflicts of law principles, and the United Nations convention on contracts for the international sale of goods shall not apply to such contract.</p>
        </div>
        
        <div class="clause">
            <h6>29. Cancellation Clause for Purchase Order</h6>
            <ol>
                <li>Cancellation for Convenience: The Buyer reserves the right to cancel this Purchase Order at any time, without cause, by providing written notice to the Supplier. Upon such cancellation, the Supplier shall cease all work related to this Purchase Order and shall deliver any goods or services completed prior to the cancellation date.</li>
                <li>Failure to Meet Delivery Schedule: The Purchase Order may be canceled if the Supplier fails to meet the agreed delivery schedule or does not deliver goods or services by the specified deadlines, unless the delay is caused by circumstances beyond the Supplier's control, which must be communicated in writing to the Buyer.</li>
                <li>Non-Compliance with Quality Standards: If the Supplier fails to meet the agreed-upon quality standards or specifications for the goods/services provided, the Buyer reserves the right to cancel the Purchase Order immediately. Any goods that do not meet the required standards must be replaced at no additional cost.</li>
                <li>Financial Instability: In the event of the Supplier's insolvency, bankruptcy, or other financial issues that affect their ability to fulfill the terms of this Purchase Order, the Buyer may cancel the order without penalty.</li>
                <li>Failure to Provide Documentation: The Buyer may cancel this Purchase Order if the Supplier fails to provide necessary documentation (e.g., certificates of compliance, licenses, or regulatory approvals) as required by law or the Purchase Order itself.</li>
                <li>Breach of Terms and Conditions: Any breach of the terms and conditions of this Purchase Order by the Supplier, including but not limited to misrepresentation, non-performance, or violation of applicable laws, will provide grounds for immediate cancellation.</li>
                <li>Force Majeure Events: If an event of force majeure (such as natural disasters, war, or other unforeseeable events) prevents the Supplier from fulfilling the Purchase Order, the Buyer may cancel the order without penalty after assessing the situation.</li>
                <li>Change in Business Needs: The Buyer may cancel the Purchase Order at any time due to changes in its internal business needs, budget, or priorities. In such cases, the Supplier will be compensated for any work already performed or goods delivered up to the cancellation date.</li>
                <li>Supplier's Failure to Maintain Insurance: If the Supplier fails to maintain the necessary insurance coverages as outlined in the Purchase Order, the Buyer reserves the right to cancel the order immediately, without incurring any further liability.</li>
                <li>Non-Delivery or Incomplete Delivery: If the Supplier does not deliver all or part of the ordered goods or services, the Buyer may cancel the Purchase Order. The Buyer will not be liable for any costs associated with the undelivered portion of the order.</li>
                <li>Cancellation of Main Contract with Client: In the event that the Buyer's main contract with its client is canceled or the work is halted due to any unforeseen circumstances or inconvenience, the Buyer reserves the right to cancel this Purchase Order, in whole or in part, without penalty. Any costs incurred up to the date of cancellation will be evaluated for reimbursement to the Supplier.</li>
            </ol>
        </div>
        
        
    </div>
  
      </div>

     </div>
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;


    // Usage:

    //const breakPoints = calculatePageBreaks(html);
    const pdfBuffer = await generatePDF(html);

    // Send PDF as response (Express.js example)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=sales_invoice.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer);
    //res.send(pdfBuffer);

    // // PDF options with repeated headers and footers
    // const options = {
    //   format: 'A4',
    //   orientation: 'portrait',
    //   margin: {
    //     top: '40mm',    // Top margin includes header height
    //     bottom: '40mm', // Bottom margin includes footer height
    //     left: '10mm',
    //     right: '10mm',
    //   },
    //   header: {
    //     height: '18mm', // Ensures header height is respected
    //     contents: `<div style="text-align: center; font-size: 10px;">
    //       <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
    //   </div>`,
    //   },
    //   footer: {
    //     height: '25mm', // Height of the footer
    //     contents: `<div style="text-align: center; font-size: 10px;">

    //                 <div style="text-align: right;">Page {{page}} of {{pages}}</div>

    //               <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
    //              </div>`,
    //   },
    // };

    // pdf.create(html, options).toBuffer((err, buffer) => {
    //   if (err) {
    //     return res.status(500).send('Failed to generate PDF');
    //   }

    //   res.setHeader('Content-Type', 'application/pdf');
    //   res.setHeader('Content-Disposition', 'inline; filename=sales_invoice.pdf');
    //   res.setHeader('Content-Length', buffer.length);

    //   res.end(buffer);
    // });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}



// async function generatePDF(htmlContent) {
//   const browser = await puppeteer.launch({ headless: true });
//   const page = await browser.newPage();

//   // Set HTML content
//   await page.setContent(htmlContent, {
//     waitUntil: 'networkidle0',
//   });

//   // Generate PDF with proper page breaks
//   const pdfBuffer = await page.pdf({
//     format: 'A4',
//     printBackground: true,
//     margin: {
//       top: '20mm',
//       right: '10mm',
//       bottom: '20mm',
//       left: '10mm',
//     },
//   });

//   await browser.close();
//   return pdfBuffer;
// }



async function generateSamplePagePDF(req, res) {
  // Create a new browser instance
  const browser = await puppeteer.launch({ headless: "new" });
  const zip = new JSZip();
  req.headers['x-database'] = "mazain_db";
  try {
    // Generate PDFs (similar to above example)
    for (let i = 1; i <= 3; i++) {

      let po_nos = [];
      let document_id = i;
      const purchaseReceipt = await PurchaseReceipt.getById(document_id, req);

      if (purchaseReceipt) {
        const vendor = await BusinessPartner.getById(purchaseReceipt.vendor_id, req);
        purchaseReceipt.vendor = vendor;

        const buyer = await Employee.getById(purchaseReceipt.sales_emp_id, req);
        purchaseReceipt.buyer = buyer;

        const bp_project = await BpProject.getById(purchaseReceipt.bp_project_id, req);
        purchaseReceipt.bp_project = bp_project;

        const payment_terms = await PaymentTerm.getById(purchaseReceipt.payment_term_id, req);
        purchaseReceipt.payment_terms = payment_terms;

        const items = await PurchaseReceiptItems.getByParentId(document_id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const uom = await UomGroup.getById(element.uom_code, req);
          element.uom_name = uom?.name;
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse_name = warehouse?.warehouse_name;
        }
        purchaseReceipt.items = items;



        // const po_qty_added = await PurchaseOrderItems.getPoQty(purchaseReceipt.items, req)
        // purchaseReceipt.items = po_qty_added.items;
        // po_nos = po_qty_added.po_nos

        // console.log("po_qty_added.po_nos ", po_qty_added.po_nos);

        const branch_details = await Branch.getById(purchaseReceipt.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        purchaseReceipt.company = company_details;
      }

      const reportData = purchaseReceipt;

      const company = purchaseReceipt?.company;
      const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
      const footerImageUrl = company?.pdf_footer_file;
      console.log("headerImageUrl:", headerImageUrl);
      let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
      let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';


      // HTML Generation
      const maxHeight = 550;
      const approximateRowHeight = 30;
      const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 1;

      const tableSections = [];
      let currentSection = [];
      let sectionIndex = 1;

      // reportData.items = reportData.items.concat(reportData.items);
      // OR using spread operator:
      //reportData.items = [...reportData.items, ...reportData.items];

      reportData.items.forEach((item, index) => {
        if (currentSection.length >= rowsPerTable) {
          const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
          tableSections.push({
            items: [...currentSection],
            emptyRows: emptyRowsNeeded,
            isLast: false
          });
          currentSection = [];
        }
        currentSection.push(item);
      });

      if (currentSection.length > 0) {
        const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
        tableSections.push({
          items: currentSection,
          emptyRows: emptyRowsNeeded,
          isLast: true
        });
      }

      const totalPOQty = reportData.items.reduce((sum, item) => {
        return sum + (parseFloat(item.po_qty) || 0);
      }, 0);

      const totalGRNQty = reportData.items.reduce((sum, item) => {
        return sum + (parseFloat(item.quantity) || 0);
      }, 0);


      let j = 1;

      let itemsHTML = reportData.items.map((item, index) => {
        const isLastItem = index === reportData.items.length - 1;
        const borderStyle = isLastItem ? "1px solid black" : "1px solid transparent";

        // Split warranty into 3 parts if it exists
        const warrantyParts = item.warranty ? item.warranty.split('|') : ['---', '---', '---'];

        return `
          <tr>
            <td style="border-bottom: ${borderStyle};text-align: center">${j++}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.item_no || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: left">${item.item_name || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.uom_name || ''}</td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}; border-right: 1px solid black;">
    ${item.po_qty ? parseFloat(item.po_qty).toFixed(3) : '0.000'}
  </td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle};">
              ${item.quantity ? parseFloat(item.quantity).toFixed(2) : '0.00'}
            </td>
          <!--   <td class="text-right" style="text-align: right; border-bottom: ${borderStyle};">
              ${item.counter || ''}
            </td> -->
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black;text-align: center">${item.warranty_si_no || '---'}</td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black;text-align: center">${item.warranty_duration_days || '---'}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${formatDate(item.warranty_expiry_date) || '---'}</td>
          </tr>
        `;
      }).join('');

      // const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
      //   const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
      //   const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

      //   return `
      //     <tr class="empty-row">
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
      //       <td style="border-bottom: ${borderStyle}">&nbsp;</td>
      //     </tr>
      //   `;
      // }).join('');

      let footerHTML = ``;

      footerHTML += `
     <tfoot>
        <tr>
          <td colspan="4" style="text-align: right; border-top: 2px solid black; border-bottom: 1px solid black; font-weight: bold;">Total:</td>
          <td style="text-align: right; border-top: 2px solid black; border-bottom: 1px solid black; font-weight: bold;">${totalPOQty.toFixed(3)}</td>
          <td style="text-align: right; border-top: 2px solid black; border-bottom: 1px solid black; font-weight: bold;">${totalGRNQty.toFixed(3)}</td>
          <td colspan="3" style="border-top: 2px solid black; border-bottom: 1px solid black;"></td>
        </tr>
     </tfoot>`;




      const sectionsHTML = `
        <div class="tables-container">
          <div class="table-section">
           <table class="table table-outer-border table-container" cellspacing="0" cellpadding="5px"
      style="border: 1px solid black; border-collapse: collapse; margin-bottom: 15px;">
      <tbody>
        <tr>
          <!-- Left title section - keeps its right border -->
          <td colspan="4" width="50%" style="vertical-align: middle; text-align: center; border-right: 1px solid black;">
            <div style="font-size: 17px;"><b>GOODS RECEIPT NOTE</b></div>
          </td>
          
          <!-- Right GRPO section - remove all borders -->
          <td colspan="4" width="50%" style="vertical-align:top; border: none !important;">
            <table class="table inner-table" style="height:100%; width: 100%; border: none !important;">
              <tr style="border: none !important;">
                <td width="40%" style="border: none !important;">GRN Number</td>
                <td width="60%" style="border: none !important;">: <b>${reportData.receipt_no || ''}</b></td>
              </tr>
              <tr style="border: none !important;">
                <td style="border: none !important;">GRN Date</td>
                <td style="border: none !important;">: <b>${reportData.receipt_date ? new Date(reportData.receipt_date).toLocaleDateString() : ''}</b></td>
              </tr>
              <tr style="border: none !important;">
                <td style="border: none !important;">Supplier PO No</td>
                <td style="border: none !important;">: ${po_nos.length > 0 ? po_nos[0] : '' || ''}</td>
              </tr>
              <tr style="border: none !important;">
                <td style="border: none !important;">Supp. DO Number</td>
                <td style="border: none !important;">: ${reportData.mrs_no || ''}</td>
              </tr>
            </table>
          </td>
        </tr>
      </tbody>
</table>

            <table class="table table-outer-border table-container" cellspacing="0" cellpadding="5px"
              style="border: 1px solid black; border-collapse: collapse; margin-bottom: 15px;">
              <tbody>
                <tr>
                  <td width="50%" style="vertical-align:top; border-right: 1px solid black; padding: 8px;">
                    <b>Supplier :</b>
                    <p style="margin-top: 4px;"><b>${reportData.vendor?.name || ''}</b></p>
                  </td>
                  <td width="50%" style="vertical-align:top; padding: 8px;">
                    <b>Actual Delivery Date :</b>
                    <p style="margin-top: 4px;"><b>${reportData.receipt_date ? new Date(reportData.receipt_date).toLocaleDateString() : ''}</b></p>
                  </td>
                </tr>
              </tbody>
            </table>

        <table class="table table-outer-border table-container" cellspacing="0" cellpadding="5px"
      style="border: 1px solid black; border-collapse: collapse; margin-bottom: 15px;">
      <tbody>
        <tr>
          <td style="padding: 3px;">
            <strong>Warehouse:</strong> ${reportData.items[0]?.warehouse_name || ''}
          </td>
        </tr>
      </tbody>
</table>



<table class="table table-outer-border table-container" cellspacing="0" cellpadding="5px"
  style="border: none !important; border-collapse: collapse; margin-bottom: 15px; width: 100%;">
  <thead>
    <!-- Main Header Row -->
    <tr style="vertical-align: middle;">
      <th rowspan="2" style="text-align:center;  border-right:1px solid #000;  vertical-align: middle;">SL NO</th>
      <th rowspan="2"  style="text-align:center; border:1px solid #000;  vertical-align: middle;">ITEM CODE</th>
      <th  rowspan="2" style="text-align:center; border:1px solid #000;    vertical-align: middle;">ITEM DESCRIPTION</th>
      <th rowspan="2"  style="text-align:center; border:1px solid #000;  vertical-align: middle;">UOM</th>
      <th rowspan="2"  style="text-align:center;  border:1px solid #000;  vertical-align: middle;">PO QTY</th>
      <th rowspan="2" style="text-align:center;   border:1px solid #000;  vertical-align: middle;">GRN QTY</th>
       <!-- <th rowspan="2" style="text-align:center;   border:1px solid #000;  vertical-align: middle;">Count</th> -->
      <th colspan="3" style="text-align:center; border:1px solid #000; vertical-align: middle;">WARRANTY</th>
    </tr>

    <!-- Sub-header Row -->
    <tr>
      <!-- Empty space for first 6 columns -->
       
      <!-- WARRANTY sub-headers -->
      <th style="text-align:center; border:1px solid #000; border-top:none; vertical-align: middle;">Serial No</th>
      <th style="text-align:center; border:1px solid #000; border-top:none; vertical-align: middle;">Duration</th>
      <th style="text-align:center; border:1px solid #000; border-top:none; border-right:1px solid #000; vertical-align: middle;">Expiry Date</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
   
  </tbody>
  ${footerHTML}
</table>
 
          <table class="table inner-table" width="100%" style="border-collapse: collapse;">
          <tr>
        <td colspan="4" style=" ">
          <div style=" ">
  <strong>Comments:</strong> ${reportData.narration || ''}
</div>
        </td>
        </tr>
            <tr>
              <td width="25%" style="text-align: center; ">
                <strong>Prepared By</strong><br>
                <div style="margin: 20px 0;  ">${reportData.buyer?.name || ''}</div>
              </td>
              <td width="25%" style=" text-align: center;">
                <strong>Verified By</strong><br>
               <div style="margin: 20px 0;  ">${reportData.verified_by?.name || ''}</div>
              </td>
              <td width="25%" style="text-align: center;">
                <strong>Approved By</strong><br>
               <div style="margin: 20px 0;  ">${reportData.approved_by?.name || ''}</div>
              </td>
              <td width="25%" style="text-align: center;">
                <strong>Authorized By</strong><br>
                <div style="margin: 20px 0;  ">${reportData.authorized_by?.name || ''}</div>
              </td>
            </tr>
          </table>
 
          </div>
         
        </div>
      `;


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
          ${sectionsHTML}
        </div>

        
      </body>
    </html>
  `;
      const page = await browser.newPage();
      await page.setContent(html);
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
        headerTemplate: `<div style="text-align: left;  margin:0 10px;border:0px solid red;">
           <img src="data:image/png;base64,${headerImage}" style="margin-top:-15px;width: 100%; height: 90px;" />
        </div>`,
        footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
         <!-- <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" /> -->
        </div>`,

      });

      zip.file(`report_${i}.pdf`, pdfBuffer);
      await page.close();
    }
    const tempZipPath = path.join(__dirname, 'temp_reports.zip');
    // Send ZIP directly to client
    const zipContent = await zip.generateAsync({ type: 'nodebuffer' });
    fs.writeFileSync(tempZipPath, zipContent);

    // 3. Send ZIP to client and delete after download completes
    res.download(tempZipPath, 'reports.zip', (err) => {
      // This callback runs after download finishes or errors
      try {
        if (fs.existsSync(tempZipPath)) {
          fs.unlinkSync(tempZipPath);
          console.log('Temporary ZIP file deleted');
        }
      } catch (cleanupErr) {
        console.error('Error deleting temporary ZIP:', cleanupErr);
      }

      if (err) {
        console.error('Download failed:', err);
      }
    });
    // res.set('Content-Type', 'application/zip');
    // res.set('Content-Disposition', 'attachment; filename=reports.zip');
    // res.send(zipContent);
  } finally {
    await browser.close();
  }
}


module.exports = {

  generatePurchaseOrderPDF,
  generateReturnPDF,
  generateSalesInvoicePDF,
  generateSalesOrderPDF,
  generateSalesDeliveryPDF,

  generatePurchaseInvoicePDF,
  generatePurchaseIndentPDF,
  generatePurchaseEnquiryPDF,
  generateSamplePagePDF
};
