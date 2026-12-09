const fs = require('fs');
const puppeteer = require('puppeteer');

const ServiceCall = require('../models/ServiceCall');
const ServiceCallCsrDays = require('../models/ServiceCallCsrDays');
const SpareItems = require('../models/SpareItems');
const WareHouse = require('../models/WareHouse');
const UomGroup = require('../models/UomGroup');
const Branch = require('../models/Branch');
const CompanyDetails = require('../models/CompanyDetails');
const BusinessPartner = require('../models/BusinessPartner');
const SpareDelivery = require('../models/SpareDelivery');
const SpareDeliveryItems = require('../models/SpareDeliveryItems');
const ServiceInvoice = require('../models/ServiceInvoice');
const SpareInvoice = require('../models/SpareInvoice');
const SpareInvoiceItems = require('../models/SpareInvoiceItems');
const BPContactPerson = require('../models/BPContactPerson');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const PaymentTerm = require('../models/PaymentTerm');
const Currency = require('../models/Currency');
const { chromium } = require('playwright');
const os = require('os');

const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-GB');
};

// Picks the first Chrome/Chromium install that actually exists on this
// machine, instead of trusting a single hardcoded path that may differ
// between dev boxes and the production server. Returns undefined (so
// Playwright falls back to its own bundled browser) if none are found.
function resolveChromeExecutablePath() {
  const candidates = os.platform() === 'win32'
    ? [
      'C:\\nexoraerp\\playwright-browsers\\chromium-1208\\chrome-win64\\chrome.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ]
    : os.platform() === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium'];

  return candidates.find((p) => fs.existsSync(p));
}

// async function generatePDF(htmlContent, headerImage, footerImage) {
//    const browser = await puppeteer.launch({
//       executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", // Your Chrome path
//       headless: true,
//       dumpio: true,
//     });

//   const page = await browser.newPage();
//   await page.setRequestInterception(true);

//   const html = `<!DOCTYPE html>
//     <html>
//       <head>
//         <style>
//           @page { size: A4; }
//           body { font-family: Helvetica, Calibri, Arial, sans-serif; font-size: 11.5px; margin: 0; padding: 0; }
//           .text-left { text-align: left; }
//           .text-right { text-align: right; }
//           .text-center { text-align: center; }
//           table { width: 100%; border-collapse: collapse; }
//           .table, .item-table { width: 100%; border-collapse: collapse; }
//           .table td, .table th, .item-table td, .item-table th { padding: 5px; text-align: left; border: 1px solid #000; }
//           .table th { background-color: #f2f2f2; border: 1px solid #000 !important; }
//           .table-outer-border { border: 1px solid #000; }
//           .label { font-weight: bold; white-space: nowrap; }
//         </style>
//       </head>
//       <body style='border:0px solid red;'>
//         <div class="content">
//           ${htmlContent}
//         </div>
//       </body>
//     </html>
//   `;

//   await page.setContent(html, { waitUntil: 'networkidle0' });

//   const pdfBuffer = await page.pdf({
//     format: 'A4',
//     printBackground: true,
//     margin: { top: '10mm', right: '5mm', bottom: '33mm', left: '5mm' },
//     displayHeaderFooter: true,
//     headerTemplate: ``,
//     footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
//         Page <span class="pageNumber"></span> of <span class="totalPages"></span>
//         <img src="data:image/png;base64,${footerImage}" style="margin-bottom:-20px;width: 100%; height: auto;" />
//       </div>`,
//   });

//   await browser.close();
//   return pdfBuffer;
// }
async function generatePDF(htmlContent, headerImage, footerImage) {
  //  const browser = await puppeteer.launch({
  //     executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", // Your Chrome path
  //     headless: true,
  //     dumpio: true,
  //   });

  // const page = await browser.newPage();
  // await page.setRequestInterception(true);

  const html = `<!DOCTYPE html>
    <html>
      <head>
        <style>
          @page { size: A4; }
          body { font-family: Helvetica, Calibri, Arial, sans-serif; font-size: 11.5px; margin: 0; padding: 0; }
          .text-left { text-align: left; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          table { width: 100%; border-collapse: collapse; }
          .table, .item-table { width: 100%; border-collapse: collapse; }
          .table td, .table th, .item-table td, .item-table th { padding: 5px; text-align: left; border: 1px solid #000; }
          .table th { background-color: #f2f2f2; border: 1px solid #000 !important; }
          .table-outer-border { border: 1px solid #000; }
          .label { font-weight: bold; white-space: nowrap; }
          .tables-container { width: 95%; margin: 0 auto; padding: 10px 0; }
          .table .inner-table td, .table .inner-table th { border: none; }
          table td p { padding: 0 !important; margin: 0; }
        </style>
      </head>
      <body style='border:0px solid red;'>
        <div class="content">
          ${htmlContent}
        </div>
      </body>
    </html>
  `;
  const executablePath = resolveChromeExecutablePath();

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {})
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

  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '10mm', right: '5mm', bottom: '33mm', left: '5mm' },
    displayHeaderFooter: true,
    headerTemplate: ``,
    footerTemplate: `<div style="text-align: center; font-size: 10px;margin:0 auto;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        ${footerImage ? `<img src="data:image/png;base64,${footerImage}" style="margin-bottom:-20px;width: 100%; height: auto;" />` : ''}
      </div>`,
  });

  await browser.close();
  return pdfBuffer;
}
// Spare Items notification's "View Document" downloads this PDF directly,
// instead of opening the Spare Items modal like other notification types do.
async function generateSpareItemsPDF(req, res) {
  try {
    const document_id = req.body.document_id;
    console.log('Generating Spare Items PDF for document_id:', document_id);
    const serviceCall = await ServiceCall.getById(parseInt(document_id), req);
    const AssignedEngineer = await ServiceCallCsrDays.getlastEnggname(document_id, req);
    if (!serviceCall) {
      return res.status(404).json({ status: 'error', message: 'Service Call not found' });
    }

    const items = await SpareItems.getByParentId(document_id, req);
    for (const item of items) {
      const warehouse = await WareHouse.getById(item.warehouse_id, req);
      item.warehouse_name = warehouse?.name || '';
      console.log('Item:', item.item_no, 'Warehouse:', item.warehouse_name, 'UOM ID:', item.uom_id);
      const uom = await UomGroup.getById(item.uom_id_group_id, req);
      item.uom_name = uom?.name || '';
    }

    const customer = serviceCall.customer_id ? await BusinessPartner.getById(serviceCall.customer_id, req) : null;

    const branch_details = await Branch.getById(serviceCall.branch, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    const headerImageUrl = company_details?.pdf_header_file || '';
    const footerImageUrl = company_details?.pdf_footer_file || '';
    const headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    const footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    const totalQty = items.reduce((sum, item) => sum + (parseFloat(item.qty) || 0), 0);

    const htmlContent = `
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SPARE ITEMS</b>
</div>

<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Service Call No</td>
          <td>: ${serviceCall.service_call_num || ''}</td>
          <td class="label">Service Call Date</td>
          <td>: ${formatDate(serviceCall.service_call_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer Name</td>
          <td>: ${serviceCall.customer_name || ''}</td>
          <td class="label">Customer Code</td>
          <td>: ${customer?.code || ''}</td>
        </tr>
        <tr>
          <td class="label">Contact Person</td>
          <td>: ${serviceCall.contact_person || ''}</td>
          <td class="label">Assigned Engineer</td>
          <td>: ${AssignedEngineer?.engineer_name || ''}</td>
        </tr>
        <tr>
          <td class="label">Call Status</td>
          <td>: ${serviceCall.call_status || ''}</td>
          <td></td>
          <td></td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse; margin-top: 15px;">
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Warehouse</th>
    </tr>
  </thead>
  <tbody>
    ${items.map((item, index) => `
      <tr>
        <td class="text-center">${index + 1}</td>
        <td class="text-center">${item.item_no || ''}</td>
        <td>${item.item_name || ''}</td>
        <td class="text-center">${item.uom_name || ''}</td>
        <td class="text-center">${item.qty ? parseFloat(item.qty).toFixed(3) : '0.000'}</td>
        <td class="text-center">${item.warehouse_name || ''}</td>
      </tr>
    `).join('')}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" class="text-right"><b>Total</b></td>
      <td class="text-center"><b>${totalQty.toFixed(3)}</b></td>
      <td></td>
    </tr>
  </tfoot>
</table>
`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=spare-items-${serviceCall.service_call_num || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating Spare Items PDF:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate Spare Items PDF' });
  }
}

// Spare Delivery notification's "View Document" downloads this PDF directly,
// same pattern as the Spare Items notification.
async function generateSpareDeliveryPDF(req, res) {
  try {
    const document_id = req.body.document_id;
    console.log('Generating Spare Delivery PDF for document_id:', document_id);
    const delivery = await SpareDelivery.getById(document_id, req);
    if (!delivery) {
      return res.status(404).json({ status: 'error', message: 'Spare Delivery not found' });
    }

    const items = await SpareDeliveryItems.getByDeliveryId(document_id, req);

    const customer = delivery.customer_id ? await BusinessPartner.getById(delivery.customer_id, req) : null;

    const branch_details = await Branch.getById(delivery.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    const headerImageUrl = company_details?.pdf_header_file || '';
    const footerImageUrl = company_details?.pdf_footer_file || '';
    const headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    const footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    const totalQty = items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);
    const isCourier = String(delivery.delivery_mode || '').trim().toLowerCase() === 'courier';

    const htmlContent = `
<div style="text-align:center; font-size: 17px; margin-top: 15px;">
  <b>SPARE DELIVERY</b>
</div>

<table class="table" style="margin-top: 20px;">
  <tr>
    <td style="vertical-align:top; padding:0px;">
      <table class="table inner-table" style="width: 100%;">
        <tr>
          <td class="label">Delivery No</td>
          <td>: ${delivery.delivery_no || ''}</td>
          <td class="label">Delivery Date</td>
          <td>: ${formatDate(delivery.delivery_date)}</td>
        </tr>
        <tr>
          <td class="label">Customer Name</td>
          <td>: ${delivery.name || ''}</td>
          <td class="label">Customer Code</td>
          <td>: ${customer?.code || ''}</td>
        </tr>
        <tr>
          <td class="label">Service Call No</td>
          <td>: ${delivery.service_call_no || ''}</td>
          <td class="label">Delivery Mode</td>
          <td>: ${delivery.delivery_mode || ''}</td>
        </tr>
        <tr>
          <td class="label">Courier / Employee</td>
          <td>: ${isCourier ? (delivery.courier_name || '') : (delivery.employee_name || '')}</td>
         ${isCourier
        ? `<td class="label">Tracking No</td>
               <td>: ${delivery.courier_tracking_no || ''}</td>`
        : ` <td class="label">Handed Over Date</td>
          <td>: ${delivery.handed_over_date ? formatDate(delivery.handed_over_date) : ''}</td>`}
        </tr>
        <tr>
         ${isCourier
        ?
        `<td class="label">Handed Over Date</td>
          <td>: ${delivery.handed_over_date ? formatDate(delivery.handed_over_date) : ''}</td>
          <td class="label">Status</td>
          <td>: ${delivery.status || ''}</td>`
        : `<td class="label">Status</td>
          <td>: ${delivery.status || ''}</td>
          <td class="label"></td>
          <td></td>`}
        </tr>
      </table>
    </td>
  </tr>
</table>

<table class="table table-outer-border" style="width: 100%; border-collapse: collapse; margin-top: 15px;">
  <thead>
    <tr>
      <th>Sl. No</th>
      <th>Item Code</th>
      <th>Description</th>
      <th>UOM</th>
      <th>Qty</th>
      <th>Warehouse</th>
    </tr>
  </thead>
  <tbody>
    ${items.map((item, index) => `
      <tr>
        <td class="text-center">${index + 1}</td>
        <td class="text-center">${item.item_no || ''}</td>
        <td>${item.item_name || item.item_name_master || ''}</td>
        <td class="text-center">${item.uom_name || ''}</td>
        <td class="text-center">${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}</td>
        <td class="text-center">${item.warehouse_name || item.warehouse_name_master || ''}</td>
      </tr>
    `).join('')}
  </tbody>
  <tfoot>
    <tr>
      <td colspan="4" class="text-right"><b>Total</b></td>
      <td class="text-center"><b>${totalQty.toFixed(3)}</b></td>
      <td></td>
    </tr>
  </tfoot>
</table>
`;

    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=spare-delivery-${delivery.delivery_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating Spare Delivery PDF:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate Spare Delivery PDF' });
  }
}

const formatMoney = (num) => {
  const n = parseFloat(num);
  return isNaN(n) ? '0.000' : n.toFixed(3);
};

function convertNumberToWords(amount) {
  const th = ['', 'Thousand', 'Million', 'Billion'];
  const dg = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const tn = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tw = ['Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function threeDigitToWords(num) {
    let str = '';
    const hundreds = Math.floor(num / 100);
    const tensUnits = num % 100;
    if (hundreds > 0) str += dg[hundreds] + ' Hundred ';
    if (tensUnits > 0) {
      if (tensUnits < 10) str += dg[tensUnits] + ' ';
      else if (tensUnits < 20) str += tn[tensUnits - 10] + ' ';
      else {
        str += tw[Math.floor(tensUnits / 10) - 2];
        if (tensUnits % 10) str += '-' + dg[tensUnits % 10];
        str += ' ';
      }
    }
    return str;
  }

  function numberToWords(num) {
    if (num === 0) return 'Zero';
    let str = '', i = 0;
    while (num > 0) {
      const chunk = num % 1000;
      if (chunk !== 0) str = `${threeDigitToWords(chunk).trim()} ${th[i]} ${str}`.trim();
      num = Math.floor(num / 1000);
      i++;
    }
    return str.trim();
  }

  const safeAmount = isNaN(parseFloat(amount)) ? 0 : parseFloat(amount);
  const [intPart, decimalPart] = safeAmount.toFixed(3).split('.');
  const whole = parseInt(intPart, 10);
  const fraction = decimalPart ? parseInt(decimalPart.padEnd(3, '0'), 10) : 0;

  const wholeWords = numberToWords(whole);
  const fractionWords = fraction > 0 ? ` and ${numberToWords(fraction)}/1000` : '';
  return `${wholeWords}${fractionWords} Only`;
}

// Plain bordered-table Service Invoice layout (reuses the standard
// .table / .table-outer-border rules from the shared generatePDF wrapper,
// same as the rest of the app's PDFs -- no cards, no rounded corners).
function getCompanyDisplayName(name) {
  return name === 'EFS' ? 'ENERGY FITNESS AND SPORTS' : 'TRINETHRAN ENTERPRISES';
}

function buildServiceInvoiceHTML(data) {
  const amount = parseFloat(data.amount) || 0;
  const taxAmount = parseFloat(data.tax_amount) || 0;
  const roundOff = parseFloat(data.round_off) || 0;
  const total = parseFloat(data.total) || (amount + taxAmount + roundOff);
  const currencyCode = data.currency?.code || '';
  const amountHeader = `Amount${currencyCode ? ` (${currencyCode})` : ''}`;

  const serviceEngineerName = data.service_engineer_name || data.assigned_engineer_name || '';
  const cleanPart = (v) => (v == null ? '' : String(v).trim());
  const companyAddress = [
    data.company?.address,
    data.company?.street_pobox,
    data.company?.street_no,
    data.company?.block,
    data.company?.building_floor,
    data.company?.city,
    data.company?.zip_code,
  ].map(cleanPart).filter((v) => v && v.toLowerCase() !== 'null').join(', ');
  const companyPhone = [data.company?.telephone1, data.company?.telephone2]
    .map(cleanPart).filter((v) => v && v.toLowerCase() !== 'null').join(' / ');
  const signCompanyName = data.company?.company_name || getCompanyDisplayName(data.BranchName);
  const termsList = [
    `Payment is due on or before ${formatDate(data.due_date) || 'the due date'}${data.payment_terms?.name ? ` (${data.payment_terms.name})` : ''}.`,
    `Payments in favour of ${signCompanyName}; quote the invoice number as reference.`,
    'Subject to Coimbatore jurisdiction only.',
  ];
  const termsHTML = termsList.map((t, i) => `${i + 1}. ${t}`).join('<br/>');
  const dueDateHTML = formatDate(data.due_date);
  // Due Date sits in the same two columns as Invoice Date above it (same
  // 25%/20% widths as row 1) so its label/value line up straight underneath.
  const paymentTermsRow = `<tr>
        <td width="25%">${data.payment_terms?.name ? 'Payment Terms :' : ''}</td>
        <td width="20%">${data.payment_terms?.name || ''}</td>
        <td width="10%"></td>
        <td width="25%">Due Date :</td>
        <td width="20%">${dueDateHTML}</td>
      </tr>`;

  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px; margin-bottom: 6px;"><b>SERVICE INVOICE</b></div>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width:100%">
          <tbody>
            <tr>
              <td style="vertical-align:top; padding:8px;" width="50%">
                <b><u>Company Details</u></b>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>${data.company?.company_name || getCompanyDisplayName(data.BranchName)}</b><br>
                  ${companyAddress}
                </p>
                <p style="margin:10px 0; line-height:1.8;">
                  ${data.company?.vat_no ? `<b>GST No:</b> ${data.company.vat_no}<br>` : ''}
                  ${companyPhone ? `<b>Ph:</b> ${companyPhone}` : ''}${cleanPart(data.company?.email) ? `&nbsp;&nbsp;&nbsp;<b>Email:</b> ${cleanPart(data.company.email)}` : ''}
                </p>
              </td>
              <td style="vertical-align:top; padding:8px;" width="50%">
                <b><u>Customer Details</u></b>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>${data.name || data.customer_name || ''}</b><br>
                  ${data.customer?.billing_address || data.branch_location || ''}
                </p>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>GST No:</b> ${data.customer?.vat_no || ''}<br>
                  ${data.contact_person ? `<b>Kind Attn:</b> ${data.contact_person}<br>` : ''}
                  ${data.mobile_number ? `<b>Ph:</b> ${data.mobile_number}` : ''}${data.email_id ? `&nbsp;&nbsp;&nbsp;<b>Email:</b> ${data.email_id}` : ''}
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;">
          <tr>
            <td style="padding:0;">
              <table class="table inner-table" style="table-layout:fixed;">
                <tr>
                  <td width="15%">Invoice No :</td>
                  <td width="18%"><b>${data.service_invoice_no || ''}</b></td>
                  <td width="15%" style="border-left:1px solid #000;">Invoice Date :</td>
                  <td width="18%"><b>${formatDate(data.invoice_date)}</b></td>
                  <td width="16%" style="border-left:1px solid #000;">Service Engineer :</td>
                  <td width="18%">${serviceEngineerName}</td>
                </tr>
                <tr>
                  <td>Payment Terms :</td>
                  <td>${data.payment_terms?.name || ''}</td>
                  <td style="border-left:1px solid #000;">Due Date :</td>
                  <td>${dueDateHTML}</td>
                  <td style="border-left:1px solid #000;"></td>
                  <td></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px; border-collapse: collapse;">
          <thead>
            <tr>
              <th style="text-align:center;">Description</th>
              <th style="text-align:right;">${amountHeader}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${'Service Charges'}</td>
              <td style="text-align:right;">${formatMoney(amount)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td style="text-align:right; padding:4px 8px;">Tax (${data.tax_percentage || 0}%)</td>
              <td style="text-align:right;">${formatMoney(taxAmount)}</td>
            </tr>
            <tr>
              <td style="text-align:right; padding:4px 8px;">Round Off</td>
              <td style="text-align:right;">${formatMoney(roundOff)}</td>
            </tr>
            <tr>
              <td style="text-align:right; font-weight:bold; background-color:#f2f2f2; padding:4px 8px;">Total${currencyCode ? ` ${currencyCode}` : ''}</td>
              <td style="text-align:right; font-weight:bold; background-color:#f2f2f2;">${formatMoney(total)}</td>
            </tr>
            <tr>
              <td colspan="2" style="font-size:10px; padding:6px 8px;">
                Amount in words: ${convertNumberToWords(total)}
              </td>
            </tr>
          </tfoot>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px; table-layout:fixed;">
          <tr>
            <td width="62%" style="vertical-align:top; padding:5px 8px;">
              <b style="font-size:10px;">Terms &amp; Conditions:</b>
              <div style="margin-top:3px; font-size:9px; line-height:1.4;">
                ${termsHTML}
              </div>
            </td>
            <td width="38%" style="vertical-align:top; padding:5px 8px;">
              <div style="height:50px; display:flex; flex-direction:column; justify-content:space-between; text-align:right;">
                <div>for <b>${signCompanyName}</b></div>
                <div>Authorised Signatory</div>
              </div>
            </td>
          </tr>
        </table>

        <!-- Remarks / Authorized Signature block disabled per request.
        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;">
          <tr>
            <td colspan="2" style="vertical-align:top; padding:10px;" width="60%">
              <u><b>Remarks</b></u>
              <div style="margin-top:5px;">
                ${(data.remarks || data.narration || 'Thank you for your business.').toString().replace(/\r\n|\r|\n/g, '<br/>')}
              </div>
            </td>
            <td style="vertical-align:middle; text-align:center; padding:10px;" width="40%">
              <div style="margin-bottom:24px;">For <b>${data.company?.company_name || 'Company'}</b></div>
              <div style="text-decoration:underline;">Authorized Signature</div>
            </td>
          </tr>
        </table>
        -->
      </div>
    </div>
  `;
}

function buildSpareInvoiceHTML(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  const subTotal = parseFloat(data.sub_total) || 0;
  const discount = parseFloat(data.discount) || 0;
  const taxAmount = parseFloat(data.tax) || 0;
  const roundOff = parseFloat(data.round_off) || 0;
  const total = parseFloat(data.total) || (subTotal - discount + taxAmount + roundOff);
  const currencyCode = data.currency?.code || '';
  const amountHeader = `Amount${currencyCode ? ` (${currencyCode})` : ''}`;

  const cleanPart = (v) => (v == null ? '' : String(v).trim());
  const companyAddress = [
    data.company?.address,
    data.company?.street_pobox,
    data.company?.street_no,
    data.company?.block,
    data.company?.building_floor,
    data.company?.city,
    data.company?.zip_code,
  ].map(cleanPart).filter((v) => v && v.toLowerCase() !== 'null').join(', ');
  const companyPhone = [data.company?.telephone1, data.company?.telephone2]
    .map(cleanPart).filter((v) => v && v.toLowerCase() !== 'null').join(' / ');
  const signCompanyName = data.company?.company_name || getCompanyDisplayName(data.BranchName);

  const termsList = [
    `Payment is due on or before ${formatDate(data.due_date) || 'the due date'} as per the agreed payment terms${data.PaymentName ? ` (${data.PaymentName})` : ''}.`,
    `All payments must be made in favour of ${signCompanyName} by cheque, demand draft or online transfer (NEFT / RTGS / UPI).`,
    'Please quote the invoice number as the reference with every payment.',
    'Overdue amounts may attract interest at 18% per annum from the due date until the date of payment.',
    'Taxes are charged as applicable under the prevailing GST regulations.',
    'Any tax deducted at source (TDS) must be supported by a valid TDS certificate.',
    'Bank charges, if any, are to be borne by the customer.',
    'Any discrepancy in this invoice must be reported in writing within 7 days of receipt, failing which the invoice will be deemed accepted.',
    'Goods once sold will not be taken back or exchanged.',
    'All disputes are subject to Coimbatore jurisdiction only.',
  ];
  const termsHTML = termsList.map((t, i) => `${i + 1}. ${t}`).join('<br/>');
  const dueDateHTML = formatDate(data.due_date);

  const itemRows = items.map((item, index) => `
    <tr>
      <td style="text-align:center;">${index + 1}</td>
      <td>${item.item_name || item.item_no || ''}</td>
      <td style="text-align:center;">${item.uom_name || ''}</td>
      <td style="text-align:right;">${item.quantity != null ? parseFloat(item.quantity).toFixed(3) : ''}</td>
      <td style="text-align:right;">${formatMoney(item.unit_price)}</td>
      <td style="text-align:right;">${formatMoney(item.total)}</td>
    </tr>
  `).join('');

  return `
    <div class="tables-container">
      <div class="table-section">
        <div style="text-align:center; font-size: 17px; margin-bottom: 6px;"><b>SPARE INVOICE</b></div>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="width:100%">
          <tbody>
            <tr>
              <td style="vertical-align:top; padding:8px;" width="50%">
                <b><u>Company Details</u></b>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>${data.company?.company_name || getCompanyDisplayName(data.BranchName)}</b><br>
                  ${companyAddress}
                </p>
                <p style="margin:10px 0; line-height:1.8;">
                  ${data.company?.vat_no ? `<b>GST No:</b> ${data.company.vat_no}<br>` : ''}
                  ${companyPhone ? `<b>Ph:</b> ${companyPhone}` : ''}${cleanPart(data.company?.email) ? `&nbsp;&nbsp;&nbsp;<b>Email:</b> ${cleanPart(data.company.email)}` : ''}
                </p>
              </td>
              <td style="vertical-align:top; padding:8px;" width="50%">
                <b><u>Customer Details</u></b>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>${data.name || data.customer_name || ''}</b><br>
                  ${data.customer?.billing_address || data.customer_default_address || ''}
                </p>
                <p style="margin:10px 0; line-height:1.8;">
                  <b>GST No:</b> ${data.customer?.vat_no || ''}<br>
                  ${data.contact_person_name ? `<b>Kind Attn:</b> ${data.contact_person_name}<br>` : ''}
                  ${data.contact_person_mobile ? `<b>Ph:</b> ${data.contact_person_mobile}` : ''}${data.contact_person_email ? `&nbsp;&nbsp;&nbsp;<b>Email:</b> ${data.contact_person_email}` : ''}
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px;">
          <tr>
            <td style="padding:0;">
              <table class="table inner-table" style="table-layout:fixed;">
                <tr>
                  <td width="15%">Invoice No :</td>
                  <td width="18%"><b>${data.invoice_no || ''}</b></td>
                  <td width="15%" style="border-left:1px solid #000;">Invoice Date :</td>
                  <td width="18%"><b>${formatDate(data.invoice_date)}</b></td>
                  <td width="16%" style="border-left:1px solid #000;">Sales Employee :</td>
                  <td width="18%">${data.sales_employee_name || ''}</td>
                </tr>
                <tr>
                  <td>Payment Terms :</td>
                  <td>${data.PaymentName || ''}</td>
                  <td style="border-left:1px solid #000;">Due Date :</td>
                  <td>${dueDateHTML}</td>
                  <td style="border-left:1px solid #000;">Service Call No :</td>
                  <td>${data.service_call_no || ''}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px; border-collapse: collapse;">
          <thead>
            <tr>
              <th style="text-align:center;">Sl No</th>
              <th style="text-align:center;">Description</th>
              <th style="text-align:center;">UOM</th>
              <th style="text-align:right;">Qty</th>
              <th style="text-align:right;">Rate</th>
              <th style="text-align:right;">${amountHeader}</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows || `<tr><td colspan="6" style="text-align:center;">No items</td></tr>`}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5" style="text-align:right; padding:4px 8px;">Sub Total</td>
              <td style="text-align:right;">${formatMoney(subTotal)}</td>
            </tr>
            ${discount ? `<tr>
              <td colspan="5" style="text-align:right; padding:4px 8px;">Discount</td>
              <td style="text-align:right;">${formatMoney(discount)}</td>
            </tr>` : ''}
            <tr>
              <td colspan="5" style="text-align:right; padding:4px 8px;">Tax</td>
              <td style="text-align:right;">${formatMoney(taxAmount)}</td>
            </tr>
            <tr>
              <td colspan="5" style="text-align:right; padding:4px 8px;">Round Off</td>
              <td style="text-align:right;">${formatMoney(roundOff)}</td>
            </tr>
            <tr>
              <td colspan="5" style="text-align:right; font-weight:bold; background-color:#f2f2f2; padding:4px 8px;">Total${currencyCode ? ` ${currencyCode}` : ''}</td>
              <td style="text-align:right; font-weight:bold; background-color:#f2f2f2;">${formatMoney(total)}</td>
            </tr>
            <tr>
              <td colspan="6" style="font-size:10px; padding:6px 8px;">
                Amount in words: ${convertNumberToWords(total)}
              </td>
            </tr>
          </tfoot>
        </table>

        <table class="table table-outer-border" cellspacing="5px" cellpadding="5px" style="margin-top:-1px; table-layout:fixed;">
          <tr>
            <td width="60%" style="vertical-align:top; padding:8px;">
              <b><u>Terms &amp; Conditions</u></b>
              <div style="margin-top:6px; font-size:10px; line-height:1.6;">
                ${termsHTML}
              </div>
            </td>
            <td width="40%" style="vertical-align:top; padding:8px;">
              <div style="height:100px; display:flex; flex-direction:column; justify-content:space-between; text-align:right;">
                <div>for <b>${signCompanyName}</b></div>
                <div>Authorised Signatory</div>
              </div>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

async function generateSpareInvoicePDF(req, res) {
  try {
    const document_id = req.body.document_id;
    const spareInvoice = await SpareInvoice.getById(document_id, req);

    if (!spareInvoice) {
      return res.status(404).json({ status: 'error', message: 'Spare invoice not found' });
    }

    spareInvoice.items = await SpareInvoiceItems.getByInvoiceId(document_id, req).catch(() => []);

    if (spareInvoice.customer_id) {
      const customer = await BusinessPartner.getById(spareInvoice.customer_id, req).catch(() => null);
      if (customer) {
        const billing = await BusinesspartnerAddress.getByBpId(spareInvoice.customer_id, 'billing_address', req).catch(() => []);
        customer.billing_address = billing?.[0]?.address || '';
        spareInvoice.customer = customer;
      }
    }

    if (spareInvoice.currency_id) {
      spareInvoice.currency = await Currency.getById(spareInvoice.currency_id, req).catch(() => null);
    }

    let company = {};
    if (spareInvoice.branch_id) {
      const branch = await Branch.getById(spareInvoice.branch_id, req).catch(() => null);
      if (branch?.company_id) {
        company = (await CompanyDetails.getById(branch.company_id, req).catch(() => ({}))) || {};
      }
    }
    spareInvoice.company = company;

    const headerImageUrl = company.pdf_header_file;
    const headerImage = headerImageUrl && fs.existsSync(headerImageUrl) ? fs.readFileSync(headerImageUrl, 'base64') : '';
    const footerImage = '';

    const htmlContent = buildSpareInvoiceHTML(spareInvoice);
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=spare-invoice-${spareInvoice.invoice_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating Spare Invoice PDF:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate Spare Invoice PDF' });
  }
}

async function generateServiceInvoicePDF(req, res) {
  try {
    const document_id = req.body.document_id;
    const serviceInvoice = await ServiceInvoice.getById(document_id, req);

    if (!serviceInvoice) {
      return res.status(404).json({ status: 'error', message: 'Service invoice not found' });
    }

    if (serviceInvoice.customer_id) {
      const customer = await BusinessPartner.getById(serviceInvoice.customer_id, req).catch(() => null);
      if (customer) {
        const billing = await BusinesspartnerAddress.getByBpId(serviceInvoice.customer_id, 'billing_address', req).catch(() => []);
        customer.billing_address = billing?.[0]?.address || '';
        customer.contactPersons = await BPContactPerson.getByBpId(serviceInvoice.customer_id, req).catch(() => []) || [];
        serviceInvoice.customer = customer;
      }
    }

    if (serviceInvoice.payment_term_id) {
      serviceInvoice.payment_terms = await PaymentTerm.getById(serviceInvoice.payment_term_id, req).catch(() => null);
    }

    if (serviceInvoice.currency_id) {
      serviceInvoice.currency = await Currency.getById(serviceInvoice.currency_id, req).catch(() => null);
    }

    let company = {};
    if (serviceInvoice.branch_id) {
      const branch = await Branch.getById(serviceInvoice.branch_id, req).catch(() => null);
      if (branch?.company_id) {
        company = (await CompanyDetails.getById(branch.company_id, req).catch(() => ({}))) || {};
      }
    }
    serviceInvoice.company = company;

    const headerImageUrl = company.pdf_header_file;
    const headerImage = headerImageUrl && fs.existsSync(headerImageUrl) ? fs.readFileSync(headerImageUrl, 'base64') : '';
    // Service Invoice shows only the page number in the footer, not the
    // company footer banner used by the other service PDFs.
    const footerImage = '';

    const htmlContent = buildServiceInvoiceHTML(serviceInvoice);
    const pdfBuffer = await generatePDF(htmlContent, headerImage, footerImage);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=service-invoice-${serviceInvoice.service_invoice_no || document_id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Error generating Service Invoice PDF:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate Service Invoice PDF' });
  }
}

module.exports = {
  generateSpareItemsPDF,
  generateSpareDeliveryPDF,
  generateServiceInvoicePDF,
  generateSpareInvoicePDF,
};
