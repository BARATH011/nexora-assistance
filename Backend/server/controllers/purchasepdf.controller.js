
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

const PurchaseAdvancepay = require("../models/PurchaseAdvancepay");
const PurchaseAdvancepayItems = require("../models/PurchaseAdvancepayItems");

const PurchaseQuotation = require("../models/PurchaseQuotation");
const PurchaseQuotationItems = require("../models/PurchaseQuotationItems");
const PurchaseCreditmemo = require("../models/PurchaseCreditmemo");
const PurchaseCreditmemoItems = require("../models/PurchaseCreditmemoItems");
// const Vendor = require("../models/Vendor");



require('dotenv').config();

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


const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};


////PURCHASE INDENT PDF////

async function generatePurchaseIndentPDF(req, res) {
  const document_id = req.body.document_id;
  const purchaseOrder = await PurchaseIndent.getById(document_id, req);

  if (purchaseOrder) {
    const buyer = await Employee.getById(purchaseOrder.sales_emp_id, req);
    purchaseOrder.buyer = buyer;
    const owner = await Employee.getById(purchaseOrder.owner_id, req);
    purchaseOrder.owner = owner;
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

    const branch_details = await Branch.getById(purchaseOrder.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseOrder.company = company_details;
  }

  const reportData = purchaseOrder;

  if (reportData.location_id) {
    const location = await Location.getById(reportData.location_id, req);
    reportData.location = location;
  }

  if (reportData.requested_by) {
    //const requested_by = await User.getById(reportData.requested_by, req);

    reportData.requested_by = await Employee.getById(reportData.requested_by, req)
  }

  if (reportData.prefered_by) {
    // const prefered_by = await User.getById(reportData.prefered_by, req);

    reportData.prefered_by = await Employee.getById(reportData.prefered_by, req)
  }

  const company = purchaseOrder?.company;
 // const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
  const headerImageUrl =  company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;
  console.log("headerImageUrl:", headerImageUrl);

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  const totalQty = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0);
  }, 0);

  try {

    let j = 1;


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
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${formatDate(item.required_date) || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${formatDate(item.commitment_date) || ''}</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${item.remarks || ''}</td>
        </tr>
      `;
    }).join('');

    const sectionsHTML = `
       <div class="tables-container">
          <div class="table-section">
            <div style="text-align:center; font-size: 17px;margin-bottom:10px"><b>PURCHASE INDENT</b></div>
            
           
                
                    <table class="table table-outer-border" cellspacing="5px" cellpadding="5px"  style="width: 100%;  border-collapse: collapse;">
                      <tr>
                        <td style="width: 25%; border: none;">Indent No</td>
                        <td style="width: 25%; border: none;">: <b>${reportData.indent_no || ''}</b></td>
                        <td style="width: 25%; border: none;">Indent Date</td>
                        <td style="width: 25%; border: none;">: <b>${formatDate(reportData.document_date)}</b></td>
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
                

                 <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width: 100%;margin-top:-1px;  border-collapse: collapse;">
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
                  <th style="text-align:center;border:1px solid #000!important;">Sl. No</th>
                  <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
                  <th style="text-align:center;border:1px solid #000!important;">Description</th>
                  <th style="text-align:center;border:1px solid #000!important;">UOM</th>
                  <th style="text-align:center;border:1px solid #000!important;">Qty</th>
                  <th style="text-align:center;border:1px solid #000!important;">Request Date</th>
                  <th style="text-align:center;border:1px solid #000!important;">Committed Date</th>
                  <th style="text-align:center;border:1px solid #000!important;">Remarks</th>
                </tr>
                  </thead>
                 <tbody>
                ${itemsHTML}
              </tbody>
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

            <table class="table inner-table" width="100%">
            
            <tr>
                  <td colspan="4" style="border-top: 0px solid #000;">
                    <strong>Comments :</strong> ${reportData.narration || ''}
                  </td>
                </tr>
            <tr>
              <td colspan="2"  style="text-align:center">
                <div class="prepared">
                  <p><b>Requested By</b></p>
                  
                 <div style="margin: 20px 0;  ">${reportData.requested_by?.name || ''}</div>
                </div>
              </td>
              <td colspan="2"  style="text-align:center">
                <div class="verified">
                  <p><b>Prepared By</b></p>
                 
                 <div style="margin: 20px 0; ">${reportData.prefered_by?.name || ''}</div>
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

/////// PURCHASE QUOTATION////////

async function generatePurchasequotePDF(req, res) {
  const document_id = req.body.document_id;
  const quote = await PurchaseQuotation.getById(document_id, req);

  if (!quote) {
    return res.status(404).json({ error: 'Purchase Quotation not found' });
  }

  // --- Enrich master data
  // Vendor (assume Vendor model exists)
  // try {
  //   quote.vendor = (quote.vendor_id && typeof Vendor !== 'undefined') ? await Vendor.getById(quote.vendor_id, req) : null;
  // } catch (e) { quote.vendor = null; }

  // Contact person (assume employee)
  quote.contact_person = quote.contact_person_id ? await Employee.getById(quote.contact_person_id, req) : null;

  // Project, buyer, owner, payment term
  quote.bp_project = quote.bp_project_id ? await BpProject.getById(quote.bp_project_id, req) : null;
  quote.buyer = quote.sales_emp_id ? await Employee.getById(quote.sales_emp_id, req) : null;
  quote.owner = quote.owner_id ? await Employee.getById(quote.owner_id, req) : null;
  quote.payment_terms = quote.payment_term_id ? await PaymentTerm.getById(quote.payment_term_id, req) : null;

  // Items
  const items = await PurchaseQuotationItems.getByQuotationId(document_id, req);
    // ? await PurchaseQuotationItems.getByParentId
    // : await PurchaseQuotationItems.getByQuotationId(document_id, req); // fallback if method name differs

  for (let i = 0; i < (items || []).length; i++) {
    const el = items[i];
    // Item details
    try { el.item_details = el.item_id ? await Items.getById(el.item_id, req) : null; } catch (e) { el.item_details = null; }

    // simple friendly fields used in template
    el.item_name = el.item_details?.name || el.item_no || '';
    el.uom_name = el.uom_code ? (await UomGroup.getById(el.uom_code, req))?.name || el.uom_code : '';
    el.tax_name = el.tax_code ? (await TaxGroups.getById(el.tax_code, req))?.name || el.tax_code : '';
    el.cost_center_name = el.cost_center_id ? (await CostCenter.getById(el.cost_center_id, req))?.name || '' : '';
    el.warehouse_name = el.warehouse_id ? (await WareHouse.getById(el.warehouse_id, req))?.name || '' : '';
    el.accounts = el.inventory_account_id ? (await ChartAccount.getById(el.inventory_account_id, req)) || [] : [];
    // ensure numeric fields
    el.quantity = el.quantity != null ? parseFloat(el.quantity) : 0;
    el.unit_price = el.unit_price != null ? parseFloat(el.unit_price) : 0;
    el.discount_percent = el.discount_percent != null ? parseFloat(el.discount_percent) : (el.discount && el.unit_price ? (el.discount / (el.unit_price * el.quantity || 1)) * 100 : 0);
    el.discount_amount = el.discount != null ? parseFloat(el.discount) : (el.total_after_discount != null ? (el.unit_price * el.quantity) - el.total_after_discount : 0);
    el.tax_rate = el.tax_rate != null ? parseFloat(el.tax_rate) : 0;
    el.tax_amount = el.tax_amount != null ? parseFloat(el.tax_amount) : 0;
    el.total_after_discount = el.total_after_discount != null ? parseFloat(el.total_after_discount) : (el.unit_price * el.quantity) - (el.discount_amount || 0) + (el.tax_amount || 0);
  }

  quote.items = items || [];

  // Branch/company/location
  const branch_details = quote.branch_id ? await Branch.getById(quote.branch_id, req) : null;
  let company_details = {};
  if (branch_details) {
    company_details = await CompanyDetails.getById(branch_details.company_id, req) || {};
  }
  quote.company = company_details;

  if (quote.location_id) {
    quote.location = await Location.getById(quote.location_id, req);
  }

  // prefered_by / prepared by (if used)
  if (quote.prefered_by) {
    try {
      const prefUser = await User.getById(quote.prefered_by, req);
      const emp = prefUser ? await Employee.getById(prefUser.emp_id, req) : null;
      quote.prefered_by_name = emp ? `${emp.first_name || ''} ${emp.last_name || ''}`.trim() : '';
    } catch (e) {
      quote.prefered_by_name = '';
    }
  }

  // Header/footer images
  const company = quote.company || {};
  const headerImageUrl = company.pdf_header_file || "uploads\\settings\\METCO_Logo.png";
  const footerImageUrl = company.pdf_footer_file || '';
  let headerImage = headerImageUrl ? (fs.existsSync(headerImageUrl) ? fs.readFileSync(headerImageUrl, 'base64') : '') : '';
  let footerImage = footerImageUrl ? (fs.existsSync(footerImageUrl) ? fs.readFileSync(footerImageUrl, 'base64') : '') : '';

  // Totals: prefer stored fields; fallback to calculation from items
const totalQty = quote.items?.reduce(
  (s, it) => s + (parseFloat(it.quantity) || 0),
  0
);

// DIRECT VALUES FROM DB (No Calculation)
const subTotal     = parseFloat(quote.sub_total)     || 0;
const discount     = parseFloat(quote.discount)      || 0;
const taxPercent   = parseFloat(quote.tax)           || 0;
const taxAmount    = parseFloat(quote.tax_amount)    || 0;
const tax    = parseFloat(quote.tax)    || 0;
const freight      = parseFloat(quote.freight)       || 0;
const total        = parseFloat(quote.total)         || 0;

  // Format helper (expecting formatDate is available in scope)
  try {
    const itemsHTML = quote.items.map((item, index) => {
      const isLast = index === quote.items.length - 1;
      const borderStyle = isLast ? "1px solid black" : "1px solid transparent";

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${index + 1}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_no || ''}</td>
          <td style="text-align: left; padding-left: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${item.item_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${item.uom_name || ''}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${(item.quantity || 0).toFixed(3)}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${(item.unit_price || 0).toFixed(2)}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${(item.discount_percent || 0).toFixed(2)}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${(item.discount_amount || 0).toFixed(2)}</td>
          <td style="text-align: center; vertical-align: middle; border-bottom: ${borderStyle}">${(item.tax_rate || 0).toFixed(2)}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${(item.tax_amount || 0).toFixed(2)}</td>
          <td style="text-align: right; padding-right: 8px; vertical-align: middle; border-bottom: ${borderStyle}">${(item.total_after_discount || 0).toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    const sectionsHTML = `
      <div class="tables-container">
        <div class="table-section">
          <div style="text-align:center; font-size: 17px;margin-bottom:10px"><b>PURCHASE QUOTATION</b></div>

          <table class="table table-outer-border" cellspacing="5" cellpadding="5" style="width:100%; border-collapse: collapse;">
            <tr>
              <td style="width:25%; border:none;">Quotation No</td>
              <td style="width:25%; border:none;">: <b>${quote.quotation_no || ''}</b></td>
              <td style="width:25%; border:none;">Quotation Date</td>
              <td style="width:25%; border:none;">: <b>${formatDate(quote.quotation_date || quote.document_date) || ''}</b></td>
            </tr>
            <tr>
              <td style="border:none;">Valid Until</td>
              <td style="border:none;">: ${formatDate(quote.valid_until) || ''}</td>
              <td style="border:none;">Vendor Ref</td>
              <td style="border:none;">: ${quote.vendor_ref_no || ''}</td>
            </tr>
            <tr>
              <td style="border:none;">Vendor</td>
              <td style="border:none;">: ${quote.vendor?.name || quote.name || ''}</td>
              <td style="border:none;">Contact Person</td>
              <td style="border:none;">: ${quote.contact_person ? `${quote.contact_person.first_name || ''} ${quote.contact_person.last_name || ''}`.trim() : ''}</td>
            </tr>
            <tr>
              <td style="border:none;">Project</td>
              <td style="border:none;">: ${quote.bp_project?.code || quote.bp_project?.name || ''}</td>
              <td style="border:none;">Currency / Exch Rate</td>
              <td style="border:none;">: ${quote.currency_type || ''} ${quote.exchange_rate ? '/ ' + parseFloat(quote.exchange_rate).toFixed(3) : ''}</td>
            </tr>
          </table>

          <table class="table table-outer-border" cellspacing="0" cellpadding="5" style="border:1px solid black; border-collapse: collapse; width:100%; table-layout: fixed; margin-top:6px;">
            <colgroup>
              <col style="width:5%"/>
              <col style="width:12%"/>
              <col style="width:25%"/>
              <col style="width:6%"/>
              <col style="width:6%"/>
              <col style="width:8%"/>
              <col style="width:8%"/>
              <col style="width:6%"/>
              <col style="width:8%"/>
              <col style="width:12%"/>
              <col style="width:12%"/>
            </colgroup>
            <thead>
              <tr>
                <th style="text-align:center;border:1px solid #000!important;">Sl. No</th>
                <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
                <th style="text-align:center;border:1px solid #000!important;">Description</th>
                <th style="text-align:center;border:1px solid #000!important;">UOM</th>
                <th style="text-align:center;border:1px solid #000!important;">Qty</th>
                <th style="text-align:center;border:1px solid #000!important;">Unit Price</th>
                <th style="text-align:center;border:1px solid #000!important;">Disc %</th>
                <th style="text-align:center;border:1px solid #000!important;">Disc Amt</th>
                <th style="text-align:center;border:1px solid #000!important;">Tax %</th>
                <th style="text-align:center;border:1px solid #000!important;">Tax Amt</th>
                <th style="text-align:center;border:1px solid #000!important;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
            </tbody>

            <tr>
              <td colspan="4" style="text-align:right;border-top:1px solid black;">Total:</td>
              <td style="text-align:right;border-top:1px solid black;">${totalQty.toFixed(3)}</td>
              <td colspan="6" style="border-top:1px solid black;"></td>
              <td style="text-align:right;border-top:1px solid black;">${subTotal.toFixed(2)}</td>
            </tr>

            <tfoot>
              <tr>
                <td colspan="8" style="border-top:1px solid transparent;"></td>
                <td colspan="2" style="text-align:right;padding:4px;"><b>Discount</b></td>
                <td style="text-align:right;padding:4px;">${discount.toFixed(2)}</td>
              </tr>
              <tr>
                <td colspan="8" style="border-top:0;"></td>
                <td colspan="2" style="text-align:right;padding:4px;"><b>Tax</b></td>
                <td style="text-align:right;padding:4px;">${tax.toFixed(2)}</td>
              </tr>
              <tr>
                <td colspan="8" style="border-top:0;"></td>
                <td colspan="2" style="text-align:right;padding:4px;"><b>Freight</b></td>
                <td style="text-align:right;padding:4px;">${freight.toFixed(2)}</td>
              </tr>
              <tr>
                <td colspan="8" style="border-top:0;"></td>
                <td colspan="2" style="text-align:right;padding:8px 4px;"><b>NET Amount</b></td>
                <td style="text-align:right;padding:8px 4px;"><b>${total.toFixed(2)}</b></td>
              </tr>
            </tfoot>
          </table>

          <table class="table inner-table" style="width:100%; border-collapse: collapse; margin-top:6px;">
            <tr>
              <td colspan="7" style="padding:4px;">
                <strong>Remarks :</strong> ${quote.narration || quote.remarks || ''}
              </td>
              <td colspan="4" style="text-align:center; padding:6px;">
                <div><b>Prepared By</b></div>
                <div style="margin:20px 0;">${quote.prefered_by_name || (quote.prefered_by?.name || '') || (quote.buyer ? `${quote.buyer.first_name || ''} ${quote.buyer.last_name || ''}` : '')}</div>
              </td>
            </tr>
          </table>

        </div>
      </div>
    `;

    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=purchase_quotation.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating Purchase Quotation PDF:', error);
    return res.status(500).json({ error: 'Failed to generate Purchase Quotation PDF' });
  }
}

//// purchase credit memo///////////
async function generatePurchasecreditmemoPDF(req, res) {
  try {
    const document_id = req.body.document_id;

    // 1️⃣ Fetch main record
    const creditMemo = await PurchaseCreditmemo.getById(document_id, req);
    if (!creditMemo) {
      return res.status(404).json({ error: "Purchase Credit Memo not found" });
    }

    // 2️⃣ Fetch related data
    creditMemo.vendor = creditMemo.vendor_id;
    creditMemo.contact_person = creditMemo.contact_person_id ? await Employee.getById(creditMemo.contact_person_id, req) : null;
    creditMemo.bp_project = creditMemo.bp_project_id ? await BpProject.getById(creditMemo.bp_project_id, req) : null;
    creditMemo.buyer = creditMemo.sales_emp_id ? await Employee.getById(creditMemo.sales_emp_id, req) : null;
    creditMemo.owner = creditMemo.owner_id ? await Employee.getById(creditMemo.owner_id, req) : null;
    creditMemo.payment_terms = creditMemo.payment_term_id ? await PaymentTerm.getById(creditMemo.payment_term_id, req) : null;

    // 3️⃣ Fetch items
    const items = await PurchaseCreditmemoItems.getByParentId(document_id, req);

    for (let i = 0; i < items.length; i++) {
      const row = items[i];
      const uom = row.uom_code ? await UomGroup.getById(row.uom_code, req) : null;
      const tax = row.tax_code ? await TaxGroups.getById(row.tax_code, req) : null;
      const cost_center = row.cost_center_id ? await CostCenter.getById(row.cost_center_id, req) : null;
      const warehouse = row.warehouse_id ? await WareHouse.getById(row.warehouse_id, req) : null;
      const accounts = row.inventory_account_id ? await ChartAccount.getById(row.inventory_account_id, req) : [];

      row.uom_name = uom?.name || "";
      row.tax_name = tax?.name || "";
      row.cost_center_name = cost_center?.name || "";
      row.warehouse_name = warehouse?.name || "";
      row.accounts = accounts;

      // Ensure numeric fields are 0 if null
      row.quantity = parseFloat(row.quantity) || 0;
      row.unit_price = parseFloat(row.unit_price) || 0;
      row.discount = parseFloat(row.discount) || 0;
      row.tax_rate = parseFloat(row.tax_rate) || 0;
      row.tax_amount = parseFloat(row.tax_amount) || 0;
      row.total = parseFloat(row.total) || 0;
    }

    creditMemo.items = items;

    // 4️⃣ Company & branch details
    const branch_details = creditMemo.branch_id ? await Branch.getById(creditMemo.branch_id, req) : null;
    creditMemo.company = branch_details ? await CompanyDetails.getById(branch_details.company_id, req) : {};

    // 5️⃣ Optional extra info
    if (creditMemo.location_id) creditMemo.location = await Location.getById(creditMemo.location_id, req);
    if (creditMemo.prefered_by) creditMemo.prefered_by = await Employee.getById(creditMemo.prefered_by, req);

    // 6️⃣ Header/footer images
    const company = creditMemo.company || {};
    const headerImage = company.pdf_header_file ? fs.readFileSync(company.pdf_header_file, "base64") : "";
    const footerImage = company.pdf_footer_file ? fs.readFileSync(company.pdf_footer_file, "base64") : "";

    // 7️⃣ Totals
    const totalQty = items.reduce((sum, i) => sum + (i.quantity || 0), 0);
    const subTotal = parseFloat(creditMemo.sub_total) || 0;
    const discount = parseFloat(creditMemo.discount) || 0;
    const tax = parseFloat(creditMemo.tax) || 0;
    const freight = parseFloat(creditMemo.freight) || 0;
    const netTotal = parseFloat(creditMemo.total) || 0;

    // 8️⃣ Items HTML
    const itemsHTML = items.map((item, idx) => `
    <tr>
  <td style="border:1px solid black; text-align:center; padding:4px;">${idx + 1}</td>
  <td style="border:1px solid black; text-align:center; padding:4px;">${item.item_no || ""}</td>
  <td style="border:1px solid black; text-align:left; padding:4px;">${item.item_name || ""}</td>
  <td style="border:1px solid black; text-align:center; padding:4px;">${item.uom_name || ""}</td>
  <td style="border:1px solid black; text-align:right; padding:4px;">${item.quantity.toFixed(3)}</td>
  <td style="border:1px solid black; text-align:right; padding:4px;">${item.unit_price.toFixed(2)}</td>
  <td style="border:1px solid black; text-align:right; padding:4px;">${item.discount.toFixed(2)}</td>
  <td style="border:1px solid black; text-align:right; padding:4px;">${item.tax_amount.toFixed(2)}</td>
  <td style="border:1px solid black; text-align:right; padding:4px;">${item.total.toFixed(2)}</td>
  <td style="border:1px solid black; text-align:left; padding:4px;">${item.remarks || ""}</td>
</tr>

    `).join("");

    // 9️⃣ Render PDF HTML
    const html = `
      <div>
        <div style="text-align:center; font-size:18px;"><b>PURCHASE CREDIT MEMO</b></div>
        <table width="100%">
          <tr>
            <td>Credit Memo No</td>
            <td>: ${creditMemo.credit_no || ""}</td>
            <td>Credit Date</td>
            <td>: ${formatDate(creditMemo.credit_date)}</td>
          </tr>
          <tr>
            <td>Vendor</td>
            <td>: ${creditMemo.vendor?.name || creditMemo.name || ""}</td>
            <td>Contact Person</td>
            <td>: ${creditMemo.contact_person ? `${creditMemo.contact_person.first_name || ""} ${creditMemo.contact_person.last_name || ""}` : ""}</td>
          </tr>
          <tr>
            <td>Project</td>
            <td>: ${creditMemo.bp_project?.code || ""} / ${creditMemo.bp_project?.name || ""}</td>
            <td>Buyer</td>
            <td>: ${creditMemo.buyer ? `${creditMemo.buyer.first_name || ""} ${creditMemo.buyer.last_name || ""}` : ""}</td>
          </tr>
          <tr>
            <td>Owner</td>
            <td>: ${creditMemo.owner ? `${creditMemo.owner.first_name || ""} ${creditMemo.owner.last_name || ""}` : ""}</td>
            <td>Payment Terms</td>
            <td>: ${creditMemo.payment_terms?.name || ""}</td>
          </tr>
        </table>

        <table width="100%" style="border-collapse: collapse; margin-top:10px;">
  <thead>
    <tr>
      <th style="border:1px solid black; padding:4px;">Sl.No</th>
      <th style="border:1px solid black; padding:4px;">Item Code</th>
      <th style="border:1px solid black; padding:4px;">Description</th>
      <th style="border:1px solid black; padding:4px;">UOM</th>
      <th style="border:1px solid black; padding:4px;">Qty</th>
      <th style="border:1px solid black; padding:4px;">Unit Price</th>
      <th style="border:1px solid black; padding:4px;">Discount</th>
      <th style="border:1px solid black; padding:4px;">Tax Amount</th>
      <th style="border:1px solid black; padding:4px;">Total</th>
      <th style="border:1px solid black; padding:4px;">Remarks</th>
    </tr>
  </thead>
  <tbody>${itemsHTML}</tbody>
         <tr>
  <td colspan="4" style="text-align:right; font-weight:bold; border-top:1px solid black;">Total</td>
  <td style="text-align:right; font-weight:bold; border-top:1px solid black;">${totalQty.toFixed(3)}</td>
  <td colspan="4" style="border-top:1px solid black;"></td>
  <td style="text-align:right; font-weight:bold; border-top:1px solid black;">${subTotal.toFixed(2)}</td>
</tr>
<tr>
  <td colspan="8" style="text-align:right; border-top:1px solid black;">Discount</td>
  <td colspan="2" style="text-align:right; border-top:1px solid black;">${discount.toFixed(2)}</td>
</tr>
<tr>
  <td colspan="8" style="text-align:right; border-top:1px solid black;">Tax</td>
  <td colspan="2" style="text-align:right; border-top:1px solid black;">${tax.toFixed(2)}</td>
</tr>
<tr>
  <td colspan="8" style="text-align:right; border-top:1px solid black;">Freight</td>
  <td colspan="2" style="text-align:right; border-top:1px solid black;">${freight.toFixed(2)}</td>
</tr>
<tr>
  <td colspan="8" style="text-align:right; font-weight:bold; border-top:2px solid black;">Net Total</td>
  <td colspan="2" style="text-align:right; font-weight:bold; border-top:2px solid black;">${netTotal.toFixed(2)}</td>
</tr>

        </table>

        <div style="margin-top:20px;">
          <table width="100%">
            <tr>
              <td>Prepared By: ${creditMemo.prefered_by ? `${creditMemo.prefered_by.first_name || ""} ${creditMemo.prefered_by.last_name || ""}` : ""}</td>
              <td>Approved By: _____________________</td>
            </tr>
          </table>
        </div>

        <div style="margin-top:10px;"><b>Remarks:</b> ${creditMemo.remarks || creditMemo.narration || ""}</div>
      </div>
    `;

    // 10️⃣ Generate PDF
    const pdfBuffer = await generatePDF(html, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=purchase_credit_memo.pdf");
    return res.end(pdfBuffer);

  } catch (error) {
    console.error("Error generating Purchase Credit Memo PDF:", error);
    return res.status(500).json({ error: "PDF generation failed" });
  }
}

//// purchase credit memo///////////


/////// PURCHASE QUOTATION////////


async function generatePurchaseAdvancePaymentPDF(req, res) {
  try {
    const document_id = req.body.document_id;

    // 1️⃣ Fetch main record from PurchaseAdvancepay
    const purchaseAdvance = await PurchaseAdvancepay.getById(document_id, req);

    if (!purchaseAdvance) {
      return res.status(404).json({ error: "Record not found" });
    }

    // 2️⃣ Fetch related data
    const buyer = await Employee.getById(purchaseAdvance.sales_emp_id, req);
    purchaseAdvance.buyer = buyer;

    const owner = await Employee.getById(purchaseAdvance.owner_id, req);
    purchaseAdvance.owner = owner;

    const bp_project = await BpProject.getById(purchaseAdvance.bp_project_id, req);
    purchaseAdvance.bp_project = bp_project;

    purchaseAdvance.payment_terms = await PaymentTerm.getById(purchaseAdvance.payment_term_id, req);

    // 3️⃣ Fetch items from PurchaseAdvancepayItems
    const items = await PurchaseAdvancepayItems.getByInvoiceId(document_id, req);

    for (let i = 0; i < items.length; i++) {
      const row = items[i];

      const uom = await UomGroup.getById(row.uom_code, req);
      row.uom_name = uom?.name;

      const tax = await TaxGroups.getById(row.tax_code, req);
      row.tax_name = tax?.name;

      const cost_center = await CostCenter.getById(row.cost_center_id, req);
      row.cost_center_name = cost_center?.name;

      const warehouse = await WareHouse.getById(row.warehouse_id, req);
      row.warehouse_name = warehouse?.name;

      const accounts = await ChartAccount.getById(row.inventory_account_id, req);
      row.accounts = accounts || [];
    }

    purchaseAdvance.items = items;

    // 4️⃣ Fetch company details
    const branch_details = await Branch.getById(purchaseAdvance.branch_id, req);
    let company_details = {};

    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseAdvance.company = company_details;

    // 5️⃣ Additional details (requested_by, prefered_by)
    if (purchaseAdvance.location_id) {
      purchaseAdvance.location = await Location.getById(purchaseAdvance.location_id, req);
    }

    if (purchaseAdvance.requested_by) {
      purchaseAdvance.requested_by = await Employee.getById(purchaseAdvance.requested_by, req);
    }

    if (purchaseAdvance.prefered_by) {
      purchaseAdvance.prefered_by = await Employee.getById(purchaseAdvance.prefered_by, req);
    }

    // 6️⃣ Header & Footer images
    const company = purchaseAdvance.company || {};

    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : "";
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : "";

    // 7️⃣ Total quantity
    const totalQty = items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);

    // ---------------------------------------------------------
    // 8️⃣ Render HTML (same layout as Purchase Indent)
    // ---------------------------------------------------------
    const itemsHTML = items.map((item, index) => `
      <tr>
        <td style="text-align:center">${index + 1}</td>
        <td style="text-align:center">${item.item_no || ""}</td>
        <td style="text-align:left">${item.item_name || ""}</td>
        <td style="text-align:center">${item.uom_name || ""}</td>
        <td style="text-align:center">${parseFloat(item.quantity || 0).toFixed(3)}</td>
        <td style="text-align:center">${formatDate(item.required_date)}</td>
        <td style="text-align:center">${formatDate(item.commitment_date)}</td>
        <td style="text-align:left">${item.remarks || ""}</td>
      </tr>
    `).join("");

    const sectionsHTML = `
      <div>
        <div style="text-align:center; font-size:18px;"><b>PURCHASE ADVANCE PAYMENT</b></div>

        <table width="100%" class="table-outer-border">
          <tr>
            <td>Advance No</td>
            <td>: <b>${purchaseAdvance.invoice_no || ""}</b></td>
            <td>Advance Date</td>
            <td>: <b>${formatDate(purchaseAdvance.invoice_date)}</b></td>
          </tr>

          <tr>
            <td>Project Code/Name</td>
<td colspan="3">: ${(purchaseAdvance.bp_project?.code ?? "")} / ${(purchaseAdvance.bp_project?.name ?? "")}</td>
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
              <th>Request Date</th>
              <th>Committed Date</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>${itemsHTML}</tbody>
          <tr>
            <td colspan="4" style="text-align:right;">Total</td>
            <td style="text-align:center">${totalQty.toFixed(3)}</td>
            <td colspan="3"></td>
          </tr>
        </table>

        <div><b>Comments:</b> ${purchaseAdvance.narration || ""}</div>
      </div>
    `;

    // 9️⃣ Generate PDF
    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=purchase_advance_payment.pdf");
    return res.end(pdfBuffer);

  } catch (error) {
    console.error("Error generating Purchase Advance PDF:", error);
    return res.status(500).json({ error: "PDF generation failed" });
  }
}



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
  const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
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
               <tfoot>
                <tr>
                  <td colspan="4" style="text-align: right;border-top:1px solid black;">Total:</td>
                  <td style="text-align: right;border-top:1px solid black;">${totalQty.toFixed(3)}</td>
                  <td colspan="6" style="border-top:1px solid black;"></td>
                </tr>
                
             </tfoot>
             </table>
              <table class="table table-outer-border style="width: 100%; height: 100%; border-collapse: collapse;border: 0px solid rgb(255, 255, 255);">
  
 <tr>
<td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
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
  <td colspan="4" class="text-left" style="border-top: 1px solid black !important; padding: 4px 0;">
    <div style="display: flex; flex-direction: column; margin: 0 -2px;">
      <div style="display: flex; border-bottom: 1px solid rgb(0, 0, 0); padding: 4px;">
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
              style="border: 1px solid black; border-collapse: collapse; width: 100%; table-layout: fixed;">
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
                  <th style="text-align:center;border:1px solid #000!important;">Discount</th>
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
            <table class="table inner-table" style="width: 100%; border-collapse: collapse;">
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


///GRN PDF///
async function generatePurchaseReceiptPDF(req, res) {
  let po_nos = [];
  const document_id = req.body.document_id;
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
    // for (let index = 0; index < items.length; index++) {
    //   const element = items[index];
    //   const uom = await UomGroup.getById(element.uom_code, req);
    //   element.uom_name = uom?.name;
    //   const warehouse = await WareHouse.getById(element.warehouse_id, req);
    //   element.warehouse_name = warehouse?.warehouse_name;
    // }
    purchaseReceipt.items = items;

    // const uniqueBaseIds = [...new Set(items.filter(item => item.base_id).map(item => item.base_id))];


    // console.log("uniqueBaseIds:",uniqueBaseIds);


    const po_qty_added = await PurchaseOrderItems.getPoQty(purchaseReceipt.items, req)
    purchaseReceipt.items = po_qty_added.items;
    po_nos = po_qty_added.po_nos

  

     console.log("po_qty_added.po_nos ", po_qty_added.po_nos);

    const branch_details = await Branch.getById(purchaseReceipt.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseReceipt.company = company_details;
  }
  let po_nos_str = po_nos.join(", ");
  const reportData = purchaseReceipt;

  const company = purchaseReceipt?.company;
  // const headerImageUrl = "uploads\\settings\\METCO_Logo.png" || company?.pdf_header_file;
  const headerImageUrl =   company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;
  console.log("headerImageUrl:", headerImageUrl);
  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';



  try {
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
              ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
            </td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle};">
              ${item.receipt_count || ''}
            </td> 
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

    footerHTML += ` <tr>
                  <td colspan="4" style="text-align: right;border-top:1px solid black;">Total:</td>
                  <td style="text-align: right;border-top:1px solid black;">${totalPOQty.toFixed(3)}</td>
                  <td style="text-align: right;border-top:1px solid black;">${totalGRNQty.toFixed(3)}</td>
                  <td colspan="4" style="border-top:1px solid black;"></td>
                </tr>
                  
              <tfoot>
                <tr>
                  <td colspan="11" style="text-align: right;border-bottom:1px solid transparent;line-height:0px;padding:0; ">&nbsp;</td>
                  
                </tr>
                
              </tfoot>  `;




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
                <td style="border: none !important;">: ${po_nos_str || ''}</td>
              </tr>
              <tr style="border: none !important;">
                <td style="border: none !important;">Supp. DO Number</td>
                <td style="border: none !important;">: ${reportData.vendor_ref_no || ''}</td>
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
         <th rowspan="2" style="text-align:center;   border:1px solid #000;  vertical-align: middle;">Count</th>  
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


    const pdfBuffer = await generatePDF(sectionsHTML, headerImage, footerImage);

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

async function generatePurchaseReceiptPDF_new(req, res) {
  const document_id = req.body.document_id;
  
  const purchaseReceipt = await PurchaseReceipt.getById(document_id, req);
  
  if (purchaseReceipt) {
    // Fetch vendor details
    const vendor = await BusinessPartner.getById(purchaseReceipt.vendor_id, req);
    
    // Fetch contact persons for vendor
    const contactPersons = await BPContactPerson.getByBpId(purchaseReceipt.vendor_id, req);
    vendor.contactPersons = contactPersons;

    // Fetch address for vendor
    const billing = await BusinesspartnerAddress.getByBpId(purchaseReceipt.vendor_id, 'billing_address', req);
    let billing_address = '';
    if (billing) {
      billing_address = billing[0]?.address;
    }
    vendor.billing_address = billing_address;

    // Fetch buyer
    const buyer = await Employee.getById(purchaseReceipt.sales_emp_id, req);
    purchaseReceipt.buyer = buyer;

    // Fetch project
    const project = await BpProject.getById(purchaseReceipt.bp_project_id, req);
    purchaseReceipt.project = project;

    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(purchaseReceipt.payment_term_id, req);
    purchaseReceipt.payment_terms = payment_terms;

    // Fetch items
    const items = await PurchaseReceiptItems.getByParentId(document_id, req);
    
    // Process each item
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.warehouse_name;
    }
    
    // Get PO quantities
    const po_qty_added = await PurchaseOrderItems.getPoQty(items, req);
    purchaseReceipt.items = po_qty_added.items;
    
    // Calculate totals
    const totals = {
      po_qty: purchaseReceipt.items.reduce((sum, item) => sum + (parseFloat(item.po_qty) || 0), 0),
      grn_qty: purchaseReceipt.items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
      count: purchaseReceipt.items.reduce((sum, item) => sum + (parseFloat(item.receipt_count) || 0), 0)
    };
    
    // Set vendor data
    purchaseReceipt.vendor = vendor;

    // Fetch company details with header/footer images
    const branch = await Branch.getById(purchaseReceipt.branch_id, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    purchaseReceipt.company = company;

    // Prepare report data
    const reportData = purchaseReceipt;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    try {
      // Generate HTML content using the same structure as sales delivery
      // let htmlContent = generatePurchaseReceiptHTML(reportData, totals);
      // Get PO numbers from items
  // const po_nos = [...new Set(reportData.items.filter(item => item.base_no).map(item => item.base_no))];
  // const po_nos_str = po_nos.join(", ");

    let po_nos_str = '';
  if (reportData.remarks) {
   
    const poMatch = reportData.remarks.match(/(PO[\/\- ]\w+\/\d+\/\d+)|(PO[\/\- ][A-Za-z0-9\/\-]+)/i);
    if (poMatch && poMatch[0]) {
      po_nos_str = poMatch[0].trim();
    }
  }
  

  // Calculate how many empty rows we need
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 22 - itemsCount);

  // Generate items HTML with transparent borders
  let itemCounter = 1;
  const itemsHTML = reportData.items.map((item, index) => {
    return `
    <tr>
      <td style="border-bottom: 1px solid transparent;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent;">${item.item_no || ''}</td>
      <td style="border-bottom: 1px solid transparent;">${item.item_name || ''}</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">${item.uom_name || ''}</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${formatNumber(item.po_qty)}</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${formatNumber(item.quantity)}</td>
    </tr>
  `;
  }).join('');

  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from({ length: emptyRowsNeeded }, () => `
    <tr>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
    </tr>
  `).join('');

  // Generate receipt details (right side table)
  const receiptDetails = `
    <tr>
      <td width="24%">GRN No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.receipt_no || ''}</b></td>
      <td width="25%">GRN Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.receipt_date)}</b></td>
    </tr>
    <tr>
      <td>PO No <span style="float:right">:</span></td>
      <td>${po_nos_str || ''}</td>
      <td>Buyer <span style="float:right">:</span></td>
      <td>${reportData.buyer?.name || ''}</td>
    </tr>
    <tr>
      <td>Bill/DO No <span style="float:right">:</span></td>
      <td>${reportData.bill_do_no || ''}</td>
      <td>Bill/DO Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.bill_date)}</td>
    </tr>
    <tr>
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ''}</td>
    </tr>
  `;

  // Main HTML - Using the same table structure as sales delivery
  let htmlContent = `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px; width: 100%;"><b>GOODS RECEIPT NOTE</b></div>
        
        <table class="table table-outer-border" cellspacing="0" cellpadding="0" style="width: 100%; margin-top: 10px;border-bottom: 1px solid transparent;">
          <tbody>
            <tr>
              <td style="vertical-align:top; padding:8px;" width="40%">
                <b><u>Supplier Details</u></b>
                <p style="margin: 5px 0;">
                  <b>${reportData.vendor?.name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
                <p style="margin: 5px 0;">
                  <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}<br>
                  <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}
                  &nbsp;&nbsp;&nbsp;
                  <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
                  <b>Email:</b> ${reportData.vendor?.contactPersons?.[0]?.email || ''}
                </p>
              </td>
              <td style="vertical-align:top; padding:0px;" width="60%">
                <table class="table inner-table" style="width: 100%; height:100%;">
                  ${receiptDetails}
                </table>
              </td>
            </tr>
             <tr>
                <td colspan="2" class="text-left" style="font-weight:bold; border-top: 1px solid black; border-bottom:none; padding: 4px 8px;">
                  Project Code/Name &nbsp; : &nbsp; ${
                    reportData.project?.code || ""
                  } / ${reportData.project?.name || ""}
                </td>
              </tr>
          </tbody>
        </table>
        
   
        <table class="table items-table" cellspacing="0" cellpadding="0" style="width: 100%; border: 1px solid black; border-bottom: 1px solid transparent">
          <thead>
            <tr>
              <th style="width: 5%; text-align: center;">Sl.<br>No</th>
              <th style="width: 15%; text-align: center;">Item Code</th>
              <th style="width: 50%; text-align: center;">Description</th>
              <th style="width: 10%; text-align: center;">UOM</th>
              <th style="width: 10%; text-align: center;">PO<br>Qty</th>
              <th style="width: 10%; text-align: center;">GRN<br>Qty</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <tr>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="text-align: center; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
            </tr>
          </tbody>
        
            <tr>
              <td colspan="4" style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>Total</b>
              </td>
              <td style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>${formatNumber(totals.po_qty)}</b>
              </td>
              <td style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>${formatNumber(totals.grn_qty)}</b>
              </td>
            </tr>
           <tfoot>
          <tr>
            <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
              <u><b>Comments</b></u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                ${reportData.narration || 'Goods received as per purchase order.'}
              </div>
            </td>
            <td colspan="3" style="padding: 8px; vertical-align: middle; text-align: right;">
              <strong>E & O.E</strong>
            </td>
          </tr>
           </tfoot>
        </table>
        
    

        <!-- Company Name and Signature Section -->
        <div style="width:100%; margin-top: 10px; font-family: Arial, Helvetica, sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
              <div style="text-align: left; align-self: flex-start;">
              <strong>Received in Good Condition</strong><br><br>
            </div>
            <div style="text-align: center;">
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
      // Use your existing generatePDF function
      const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

      // Send PDF as response
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'download; filename=purchase_receipt.pdf');
      res.setHeader('Content-Length', pdfBuffer.length);

      res.end(pdfBuffer); 
      return;

    } catch (error) {
      console.error('Error generating PDF:', error);
      res.status(500).json({ error: 'Failed to generate PDF' });
    }
  } else {
    return res.status(404).json({ message: "Purchase Receipt not found" });
  }
}
// Format number function (same as sales invoice)
const formatNumber = (num) => {
  return num ? parseFloat(num).toFixed(3) : '0.000';
};


const generatePurchaseReceiptHTML = (reportData, totals) => {
  // Get PO numbers from items
  // const po_nos = [...new Set(reportData.items.filter(item => item.base_no).map(item => item.base_no))];
  // const po_nos_str = po_nos.join(", ");

    let po_nos_str = '';
  if (reportData.remarks) {
   
    const poMatch = reportData.remarks.match(/(PO[\/\- ]\w+\/\d+\/\d+)|(PO[\/\- ][A-Za-z0-9\/\-]+)/i);
    if (poMatch && poMatch[0]) {
      po_nos_str = poMatch[0].trim();
    }
  }
  

  // Calculate how many empty rows we need
  const itemsCount = reportData.items.length;
  const emptyRowsNeeded = Math.max(0, 22 - itemsCount);

  // Generate items HTML with transparent borders
  let itemCounter = 1;
  const itemsHTML = reportData.items.map((item, index) => {
    return `
    <tr>
      <td style="border-bottom: 1px solid transparent;">${itemCounter++}</td>
      <td style="border-bottom: 1px solid transparent;">${item.item_no || ''}</td>
      <td style="border-bottom: 1px solid transparent;">${item.item_name || ''}</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">${item.uom_name || ''}</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${formatNumber(item.po_qty)}</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">${formatNumber(item.quantity)}</td>
    </tr>
  `;
  }).join('');

  // Generate empty rows with transparent borders
  const emptyRowsHTML = Array.from({ length: emptyRowsNeeded }, () => `
    <tr>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: center; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
      <td style="text-align: right; border-bottom: 1px solid transparent;">&nbsp;</td>
    </tr>
  `).join('');

  // Generate receipt details (right side table)
  const receiptDetails = `
    <tr>
      <td width="24%">GRN No <span style="float:right">:</span></td>
      <td width="25%"><b>${reportData.receipt_no || ''}</b></td>
      <td width="25%">GRN Date <span style="float:right">:</span></td>
      <td width="26%"><b>${formatDate(reportData.receipt_date)}</b></td>
    </tr>
    <tr>
      <td>PO No <span style="float:right">:</span></td>
      <td>${po_nos_str || ''}</td>
      <td>Buyer <span style="float:right">:</span></td>
      <td>${reportData.buyer?.name || ''}</td>
    </tr>
    <tr>
      <td>Bill/DO No <span style="float:right">:</span></td>
      <td>${reportData.bill_do_no || ''}</td>
      <td>Bill/DO Date <span style="float:right">:</span></td>
      <td>${formatDate(reportData.bill_date)}</td>
    </tr>
    <tr>
      <td>Payment Terms <span style="float:right">:</span></td>
      <td>${reportData.payment_terms?.name || ''}</td>
    </tr>
  `;

  // Main HTML - Using the same table structure as sales delivery
  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px; width: 100%;"><b>GOODS RECEIPT NOTE</b></div>
        
        <table class="table table-outer-border" cellspacing="0" cellpadding="0" style="width: 100%; margin-top: 10px;border-bottom: 1px solid transparent;">
          <tbody>
            <tr>
              <td style="vertical-align:top; padding:8px;" width="40%">
                <b><u>Supplier Details</u></b>
                <p style="margin: 5px 0;">
                  <b>${reportData.vendor?.name || ''}</b><br>
                  ${reportData.vendor?.billing_address || ''}
                </p>
                <p style="margin: 5px 0;">
                  <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}<br>
                  <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}
                  &nbsp;&nbsp;&nbsp;
                  <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
                  <b>Email:</b> ${reportData.vendor?.contactPersons?.[0]?.email || ''}
                </p>
              </td>
              <td style="vertical-align:top; padding:0px;" width="60%">
                <table class="table inner-table" style="width: 100%; height:100%;">
                  ${receiptDetails}
                </table>
              </td>
            </tr>
             <tr>
                <td colspan="2" class="text-left" style="font-weight:bold; border-top: 1px solid black; border-bottom:none; padding: 4px 8px;">
                  Project Code/Name &nbsp; : &nbsp; ${
                    reportData.project?.code || ""
                  } / ${reportData.project?.name || ""}
                </td>
              </tr>
          </tbody>
        </table>
        
   
        <table class="table items-table" cellspacing="0" cellpadding="0" style="width: 100%; border: 1px solid black; border-bottom: 1px solid transparent">
          <thead>
            <tr>
              <th style="width: 5%; text-align: center;">Sl.<br>No</th>
              <th style="width: 15%; text-align: center;">Item Code</th>
              <th style="width: 50%; text-align: center;">Description</th>
              <th style="width: 10%; text-align: center;">UOM</th>
              <th style="width: 10%; text-align: center;">PO<br>Qty</th>
              <th style="width: 10%; text-align: center;">GRN<br>Qty</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
            ${emptyRowsHTML}
            <tr>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="border-bottom: none;">&nbsp;</td>
              <td style="text-align: center; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
              <td style="text-align: right; border-bottom: none;">&nbsp;</td>
            </tr>
          </tbody>
        
            <tr>
              <td colspan="4" style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>Total</b>
              </td>
              <td style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>${formatNumber(totals.po_qty)}</b>
              </td>
              <td style="border-top: 1px solid black; padding: 4px 8px; text-align: right;">
                <b>${formatNumber(totals.grn_qty)}</b>
              </td>
            </tr>
           <tfoot>
          <tr>
            <td colspan="3" style="padding: 8px; vertical-align: top; border-right: 1px solid black; text-align: left;">
              <u><b>Comments</b></u>
              <div style="width: 95%; font-size: 11px; word-break: break-word; padding: 5px 0;">
                ${reportData.narration || 'Goods received as per purchase order.'}
              </div>
            </td>
            <td colspan="3" style="padding: 8px; vertical-align: middle; text-align: right;">
              <strong>E & O.E</strong>
            </td>
          </tr>
           </tfoot>
        </table>
        
    

        <!-- Company Name and Signature Section -->
        <div style="width:100%; margin-top: 10px; font-family: Arial, Helvetica, sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
              <div style="text-align: left; align-self: flex-start;">
              <strong>Received in Good Condition</strong><br><br>
            </div>
            <div style="text-align: center;">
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

async function generatePDF(htmlContent, headerImage, footerImage) {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', 
    headless: true
  });
  //  const browser = await puppeteer.launch({
  //     headless: "new",
  //     args: ["--no-sandbox", "--disable-setuid-sandbox"],
  //   });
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
                border:1px solid red;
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
      // top: '26mm',
      top: '30mm',
      right: '10mm',
      bottom: '10mm',
      left: '10mm',
    },
    displayHeaderFooter: true,
    // headerTemplate: `<div style="text-align: left;  margin:0 10px;border:0px solid red;">
    //        <img src="data:image/png;base64,${headerImage}" style="margin-top:-15px;width: 100%; height: 90px;" />
    //     </div>`,
     headerTemplate: `<div style="text-align: center; margin:0 auto;">
          <img src="data:image/png;base64,${headerImage}" style="margin-top:-5px;width: 100%; height: 80px;" />
        </div>`,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          
         <!-- <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" /> -->
        </div>`,

  });

  await browser.close();
  return pdfBuffer;
}


async function generatePurchaseAdvancePDF(req, res) {
  const document_id = req.body.document_id;

  try {
    // Fetch purchase advance payment document
    const purchaseAdvance = await PurchaseAdvancepay.getById(document_id, req);

    if (!purchaseAdvance) {
      return res.status(404).json({ message: "Purchase Advance Payment not found" });
    }

    // Fetch buyer and owner (using sales_emp_id and owner_id from purchase_advancepay)
    const buyer = await Employee.getById(purchaseAdvance.sales_emp_id, req);
    purchaseAdvance.buyer = buyer;

    const owner = await Employee.getById(purchaseAdvance.owner_id, req);
    purchaseAdvance.owner = owner;

    // Fetch vendor details (instead of customer)
    const vendor = await BusinessPartner.getById(
      purchaseAdvance.vendor_id,
      req
    );
    
    const billing = await BusinesspartnerAddress.getByBpId(
      purchaseAdvance.vendor_id,
      "billing_address",
      req
    );
    
    let billing_address = "";
    if (billing && billing.length > 0) {
      billing_address = billing[0]?.address || "";
    }
    vendor.billing_address = billing_address;

    // Fetch contact persons for vendor
    const contactPersons = await BPContactPerson.getByBpId(
      purchaseAdvance.vendor_id,
      req
    );
    vendor.contactPersons = contactPersons;

    // Fetch project
    const project = await BpProject.getById(purchaseAdvance.bp_project_id, req);

    // Fetch payment terms
    const payment_terms = await PaymentTerm.getById(
      purchaseAdvance.payment_term_id,
      req
    );

    purchaseAdvance.vendor = vendor;
    purchaseAdvance.project = project;
    purchaseAdvance.payment_terms = payment_terms;

    // Fetch items
    const items = await PurchaseAdvancepayItems.getByInvoiceId(document_id, req);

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
      
      // Fetch inventory account if needed
      if (element.inventory_account_id) {
        const inventoryAccount = await ChartAccount.getById(element.inventory_account_id, req);
        element.inventory_account_name = inventoryAccount?.name;
      }
    }
    
    purchaseAdvance.items = items;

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
        (sum, item) => sum + (parseFloat(item.footer_discount || item.discount) || 0),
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
    const branch = await Branch.getById(purchaseAdvance.branch_id, req);
    let company = {};
    if (branch) {
      company = await CompanyDetails.getById(branch.company_id, req);
    }
    purchaseAdvance.company = company;

    // Fetch location
    if (purchaseAdvance.location_id) {
      const location = await Location.getById(purchaseAdvance.location_id, req);
      purchaseAdvance.location = location;
    }

    // Fetch authorizer details
    const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails(
      "Purchase Advance Payment",
      purchaseAdvance.id,
      req
    );
    purchaseAdvance.approvedBy = inboxAuthorizer;

    const Authorizer = await ApprovalInboxAuthorizer.getAuthorizer(
      "Purchase Advance Payment",
      purchaseAdvance.id,
      req
    );
    purchaseAdvance.authorizer = Authorizer;

    // Fetch currency
    purchaseAdvance.currency = await Currency.getById(
      purchaseAdvance.currency_id,
      req
    );

    // Prepare report data
    const reportData = purchaseAdvance;
    const headerImageUrl = company.pdf_header_file;
    const footerImageUrl = company.pdf_footer_file;

    let headerImage = headerImageUrl
      ? fs.readFileSync(headerImageUrl, "base64")
      : "";
    let footerImage = footerImageUrl
      ? fs.readFileSync(footerImageUrl, "base64")
      : "";

    // Generate HTML content
    let htmlContent = generatePurchaseAdvanceHTML(reportData, totals);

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
      `attachment; filename=purchase_advance_${purchaseAdvance.invoice_no || document_id}.pdf`
    );
    res.setHeader("Content-Length", pdfBuffer.length);

    res.end(pdfBuffer);
    return;

  } catch (error) {
    console.error("Error generating Purchase Advance Payment PDF:", error);
    res.status(500).json({ 
      error: "Failed to generate Purchase Advance Payment PDF",
      details: error.message 
    });
  }
}
function convertNumberToWordsSafe(num) {
  // Handle null, undefined, or non-number inputs
  if (num === null || num === undefined || isNaN(num))
    return "Zero Dirhams Only";

  // Convert to number safely and call original function
  return convertNumberToWords(Number(num));
}
// HTML Generator Function for Purchase Advance Payment
const generatePurchaseAdvanceHTML = (reportData, totals) => {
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
  const emptyRowsNeeded = Math.max(0, 20 - itemsCount);
  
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
   
    <td>Supplier Ref <span style="float:right">:</span></td>
    <td>${reportData.vendor_ref_no || ""}</td>
       <td>Currency <span style="float:right">:</span></td>
    <td>${reportData.currency?.code || ""} (${reportData.exchange_rate || '1.000'})</td>
  </tr>

 <tr>
    <td>Transaction Type <span style="float:right">:</span></td>
    <td style="white-space: nowrap;">${reportData.transaction_type || reportData.purchase_type || ""}</td>
</tr>

  <tr>
   
     <td>Payment Terms <span style="float:right">:</span></td>
    <td style="white-space: nowrap;">${reportData.payment_terms?.name || ""}</td>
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
                <b>${(reportData.print_type_name || 'PURCHASE ADVANCE PAYMENT').toUpperCase()}</b>
            </div>
       
            
            <table class="table table-outer-border" cellspacing="0" cellpadding="4" style="border-collapse: collapse;">
                <thead>
            
                    <tr>
                        <td colspan="3" style="vertical-align:top;padding:8px 0px 0px 8px;" >
                            <b class="underline">Supplier Details</b>
                            <p style="margin: 5px 0; line-height: 1.4;">
                                <b>${reportData.vendor?.name || ""}</b><br>
                                ${reportData.vendor?.billing_address || ""}
                            </p>
                            <p style="margin: 5px 0; line-height: 1.4;">
                                <b>VATIN:</b> ${reportData.vendor?.vat_no || ""}<br>
                                <b>Contact Person:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ""}
                                &nbsp;&nbsp;&nbsp;&nbsp;
                                <b>Phone:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ""}<br>
                                <b>Email:</b> ${reportData.vendor?.contactPersons?.[0]?.email || ""}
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
                            ${reportData.project_name ? `Project: ${reportData.project_name}` : 
                              `Project: ${reportData.project?.code || ""} - ${reportData.project?.name || ""}`}
                        </td>
                    </tr>
                
                   <tr>
            <th style="text-align: center; width: 5%;">Sl No</th>
            <th style="text-align: center; width: 8%;">Item Code</th>
            <th style="text-align: center; width: 40%;">Description</th> 
            <th style="text-align: center; width: 3%;">UOM</th>
            <th style="text-align: center; width: 6%;">Qty</th>
            <th style="text-align: center; width: 8%;">Rate (${reportData.currency?.code || ''})</th>
            <th style="text-align: center; width: 6%;">Dis<br/>count</th>
            <th style="text-align: center; width: 9%;">Gross Amount</th>
            <th style="text-align: center; width: 2%;">VAT %</th>
            <th style="text-align: center; width: 8%;">VAT Amount</th>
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
                            Amount in words: ${convertNumberToWordsSafe(reportData.total || 0)}
                        </td>
                    </tr>
                    
                    <!-- Footer Signatures -->
                    <tr>
                        <td colspan="6" style="padding: 8px 6px; border-top: 1px solid #000; font-weight: normal;">
                            <div style="text-decoration: underline;  font-weight: normal;">
                               <strong>Declaration</strong> 
                            </div>
                            <div style="font-size: 11px; line-height: 1.4; font-weight: normal;">
                                This is an advance payment made to the vendor against future deliveries/services. 
                                All terms and conditions as per the purchase agreement apply.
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
  generatePurchaseIndentPDF,
  generatePurchaseEnquiryPDF,
  generatePurchaseReceiptPDF,
  generatePurchaseAdvancePaymentPDF,
  generatePurchasequotePDF,
  generatePurchasecreditmemoPDF,
  generatePurchaseReceiptPDF_new,
  generatePurchaseAdvancePDF
  // generatePurchaseCompareQuotationPDF,

};
