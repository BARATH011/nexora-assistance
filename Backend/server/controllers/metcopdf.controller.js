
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
const JobTransmittalItems = require('../models/JobTransmittalItems');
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
    let htmlContent = generateHTML(reportData, indent_no);

    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer


    // const htmlContent = "<div>Test comtetrn</div>"
    // Launch puppeteer

    // Full HTML
    const html = `
  <!DOCTYPE html>
  <html>
  <head>
      <style>
          @page {
          size:'A4';
               margin: 30mm 10mm 40mm 10mm;
          }
          body {
              font-family: Helvetica, Calibri, Arial, sans-serif;
              font-size: 11.5px;
              margin: 0;
              padding: 0;
          }
          .content {
              margin: 50px 20px;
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
      <div class="pdf-page"> 

      <div class="content">
          ${htmlContent}
          
      </div>

     </div>
  </body>
  </html><img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />

  `;
    // PDF options with repeated headers and footers
    //    const options = {
    //       format: 'A4',
    //       orientation: 'portrait',
    //       margin: {
    //         top: '15mm',
    //         bottom: '25mm',
    //         left: '10mm',
    //         right: '10mm',
    //       },
    //       header: {
    //         height: '15mm',
    //         contents: `<div style="text-align: center; height: 15mm; display: flex; align-items: center; justify-content: center;">
    //           <img src="data:image/png;base64,${headerImage}" style="max-height: 15mm; width: 50%;" />
    //         </div>`,
    //       },
    //   footer: {
    //     height: '20mm',
    //     contents: `<div style="text-align: center; font-size: 10px;">
    //       <div style="text-align: right; margin-bottom: 5px;">Page {{page}} of {{pages}}</div>
    //       <img src="data:image/png;base64,${footerImage}" style="width: 100%; max-height: 15mm; object-fit: contain;" />
    //     </div>`,
    //   },
    // };
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '30mm',    // Top margin includes header height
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
     
                    <div style="text-align: right;margin-right:10px">Page {{page}} of {{pages}}</div>
             
                  <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                 </div>`,
      },
      printBackground: true,
      displayHeaderFooter: true,
      preferCSSPageSize: true,
      // This ensures margins are respected:
      border: {
        top: '0mm',
        right: '0mm',
        bottom: '0mm',
        left: '0mm'
      }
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

// const getFilePath = (filename) => {
//   const fileUrl = process.env.fileUrl; // should be an absolute path
//   const fullPath = path.join(fileUrl, filename);

//   if (fs.existsSync(fullPath)) {
//     return fullPath;
//   } else {
//     console.warn(`⚠️ File not found: ${fullPath}`);
//     return null;
//   }
// };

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


const generateHTML1 = (reportData, indent_nos, reportType = 'purchase_order') => {


  // Calculate empty rows needed (similar to your Angular logic)
  const maxHeight = 500; // px
  const approximateRowHeight = 20; // px
  const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 1;

  // Split data into sections if needed
  const tableSections = [];
  let currentSection = [];
  let sectionIndex = 1;

  reportData.items.forEach((item, index) => {
    if (currentSection.length >= rowsPerTable) {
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

  const termsAndConditionsHTML = `
     <div class="page-break"></div>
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
            <p>Seller warrants that all services rendered hereunder, if any, will be performed in a professional and workmanlike manner in accordance with the applicable professional industry standards of diligence, care and skills currently recognized in seller's industry. The warranties contained herein shall begin at the time of performance, receipt at the time of performance, receipt at the delivery location or installation, if applicable, whichever is later, unless a later time is specified in the manufacturer policy stated in the project description. Such warranties shall survive for greater of (a) one year (b) the standard warranty term provided by seller to its customer, or (c) as provided under applicable law. Notwithstanding anything to the contrary contained herein, the foregoing shall not limit any additional warranty or warranty period otherwise agreed to by the parties in writing. The warranties contained herein shall survive any inspection, delivery, performance, acceptance, or payment by METCO of the goods or services. METCO may, at its option return for credit or require prompt replacement or correction of any of the goods or services which do not conform to the foregoing warranties at seller's expenses. In the event that seller fails to make such replacement or correction, METCO shall have the right to obtain such replacement or correction from other sources. Any and all increased costs and expenses thereby incurred by METCO in obtaining replacement or correction shall be set off against any moneys due or become due to seller or shall be recoverable as damaged hereunder. Corrected or replaced goods or services shall be subject to the terms and conditions of this purchase order in the same manner and to the same extent as goods or services originally delivered hereunder. If part of the goods to be delivered or Services to be performed hereunder defective or nonconforming. METCO may cancel any unshipped portion of the goods or cancel any unperformed services, as the case may be, covered by the Purchase order. The rights of METCO provided in this Paragraph 15 shall be in addition to any other rights provided by law, this purchase order, or any other contract.</p>
        </div>
          <div class="page-break"></div>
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
  `;
  let j = 1;
  // Generate HTML for each section
  const sectionsHTML = tableSections.map(section => {
    // let borderStyle1 = !section.isLast ? "1px solid transparent" : "1px solid black";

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
            ${item.uom_name || ''}
          </td>
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
          </td>
          
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${item.unit_price ? parseFloat(item.unit_price).toFixed(3) : '0.000'}
          </td>
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${item.footer_discount ? parseFloat(item.footer_discount).toFixed(3) : '0.000'}
          </td>
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${item.total ? parseFloat(item.total).toFixed(3) : '0.000'}
          </td>
          <td class="text-center" style="text-align: center; border-bottom: ${borderStyle}">
            ${item.tax_rate || '0'}
          </td>
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${item.tax_amount ? parseFloat(item.tax_amount).toFixed(3) : '0.000'}
          </td>
          <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
            ${(parseFloat(item.total || 0) + parseFloat(item.tax_amount || 0)).toFixed(3)}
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
      itemsHTML += `
       <td colspan="11" class="text-left" style="vertical-align: top; border-bottom: 1px solid black !important; padding: 0px !important;"
          >
          <tr>
    <th colspan="3" class="text-center" style="border-bottom: 1px solid black !important; padding-left: 300px;">Total
    </th>
     <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
    <th class="text-center"
        style="border-bottom: 1px solid black !important;text-align: right;">${sumofQuantity1.toFixed(3)}</th>
   
    <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
    <th class="text-center" style="border-bottom: 1px solid black !important;text-align: right;">${sumOfDiscount1.toFixed(3)} </th>
    <th class="text-center"
        style="border-bottom: 1px solid black !important;text-align: right;"> ${sumOfTaxableValue1.toFixed(3)}</th>
    <th class="text-center"
        style="border-bottom: 1px solid black !important;text-align: center;">${sumOfTax1}</th>
    <th class="text-center"
        style="border-bottom: 1px solid black !important;text-align: right;">${sumOfTaxAmount1.toFixed(3)} </th>
    <th class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
        ${sumOfTotalAmount1.toFixed(3)}</th>
</tr>
</td>
`;
    }
    // Generate empty rows HTML with borders only on last empty row of last section

    /* selvi */

    const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
      // Only add border if:
      // 1. This is the last section AND
      // 2. This is the last empty row AND
      // 3. There are no items in this section (or it would have been handled by itemsHTML)
      const shouldHaveBorder = section.isLast &&
        index === section.emptyRows - 1 &&
        section.items.length === 0;
      const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

      return `
        <tr class="empty-row1">
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
        </tr>
        `;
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
      footerHTML += `  
       <td colspan="11" class="text-left" style="vertical-align: top; border-bottom: 1px solid black !important; padding: 0px !important;"
          >
          <tr>
                            <th colspan="3" class="text-center" style="border-top: 1px solid black !important; padding-left: 300px;">Total
                            </th>
                             <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
                            <th class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;">${sumofQuantity.toFixed(3)}</th>
                           
                            <th class="text-center" style="border-bottom: 1px solid black !important;"> </th>
                            <th class="text-center" style="border-bottom: 1px solid black !important;text-align: right;">${sumOfDiscount.toFixed(3)} </th>
                            <th class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;"> ${sumOfTaxableValue.toFixed(3)}</th>
                            <th class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: center;">${sumOfTax}</th>
                            <th class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;">${sumOfTaxAmount.toFixed(3)} </th>
                            <th class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
                                ${sumOfTotalAmount.toFixed(3)}</th>
                        </tr>
                        </td>
                        `;
      footerHTML += `
  <tfoot>
   
       
          <td colspan="6" class="text-left" style="vertical-align: top; border-bottom: 1px solid black !important; padding: 2px !important;"
          >
            <u>Remarks</u>
            <div style="width: 470px; font-size: 11px; word-break: break-word; overflow-wrap: break-word; white-space: pre-line; hyphens: auto;">
              Delivery of all supplier goods will be subjected to quality and quality acceptance within the two days of goods delivered to site. only received acknowledgment will be provided on delivery note at the time of delivery
            </div>
          </td>
       
     
      
      <td colspan="5" class="text-right" style="padding:0px">
        <table style="border:0px;height:100%;">
          <tr>
            <td colspan="3" style="border-top:0px!important;border-left:0px;border-bottom: 1px solid black !important;" class="text-right">
              Total Amount:
            </td>
            <td style="border-top:0px;border-right:0px;border-bottom: 1px solid black !important;" class="text-right">
              <div style="text-align: right;">${reportData.sub_total ? parseFloat(reportData.sub_total).toFixed(3) : '0.000'}</div>
            </td>
          </tr>
                  <tr>
                <td colspan="3" class="text-right" style="border-top:0px;border-left:0px;border-bottom: 1px solid black !important;">
                    Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%):
                </td>
                <td class="text-right" style="border-top:0px;border-right:0px;border-bottom: 1px solid black !important;" style="text-align: right;">
                    <div style="text-align: right;">${reportData.discount ? parseFloat(reportData.discount).toFixed(3) :
          '0.000'}</div>
                </td>
            </tr>
          <tr>
            <td colspan="3" class="text-right" style="border-top:0px;border-left:0px;border-bottom: 1px solid black !important;">
              Gross Amount :
            </td>
            <td class="text-right" style="border-top:0px;border-right:0px;border-bottom: 1px solid black !important;">
              <div style="text-align: right;">${reportData.gross_amount ? parseFloat(reportData.gross_amount).toFixed(3) : '0.000'}</div>
            </td>
          </tr>
          <tr>
            <td colspan="3" style="border-top:0px;border-left:0px;border-bottom: 1px solid black !important;" class="text-right">VAT (${sumOfTax}%)</td>
            <td style="border-top:0px;border-right:0px;border-bottom: 1px solid black !important;" class="text-right">
              <div style="text-align: right;">${reportData.tax ? parseFloat(reportData.tax).toFixed(3) : '0.000'}</div>
            </td>
          </tr>
          <tr>
            <th colspan="3" style="border-top:0px;border-left:0px!important;border-bottom: 0px solid black !important;" class="text-right">
              <strong>Net Amount ${reportData.currency?.code || ''}:</strong>
            </th>
            <th style="border-top:0px;border-right:0px;border-bottom: 0px solid black !important;" class="text-right">
              <div style="text-align: right;"><strong>${reportData.total ? parseFloat(reportData.total).toFixed(3) : '0.000'}</strong></div>
            </th>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
       
          <td colspan="11" class="text-left" style="vertical-align: top; border-bottom: 1px solid black !important; padding: 2px !important;   font-size: 10px;"
          >
             Amount in words:  ${convertNumberToWords(sumOfTotalAmount)}
            
          </td>
    </tr>
    
        <tr>
        <td colspan="11" class="text-left" style="vertical-align: top; border-bottom: 1px solid black !important; padding: 2px !important;">
            <u style="margin: 0; padding: 0;">scope of works</u>
            <div style="margin: 0 !important; padding: 0 !important; width: 470px; font-size: 10px; word-break: break-word; overflow-wrap: break-word; white-space: pre-line; hyphens: auto; line-height: 1.2;">
              ${reportData.terms_condition || ''}
            </div>
          </td>
          </tr>

    <tr>


    <tr>
      <td colspan="11" style="border-bottom: 1px solid black !important;">
        <table class="table inner-table" width="100%">
          <tr>
            <td colspan="2" class="text-center">
              <div class="prepared" style="text-align: center;">
                <p><b> Prepared By</b></p>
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
                <p><b> Verified By</b></p>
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

    
  </tfoot>
`;


    }
    let title = '';
    let report_details = ``;

    title = 'PURCHASE ORDER';
    report_details = `<tr>
                        <td width="21%">PO No </td>
                        <td width="35%">: <b>${reportData.order_no || ''}</b></td>
                        <td width="17%">PO Date </td>
                        <td width="27%">: <b>${formatDate(reportData.order_date)}</b> </td>
                      </tr>
                      <tr>
                        <td width="21%">PI No </td>
                        <td width="35%">: <b>${indent_nos[0] || ''}</b></td>
                        <td width="17%">METCO VATIN</td>
                        <td width="27%">: <b>${reportData.company?.vat_no || ''}</b> </td>
                      </tr>
                      <tr>
                        <td style="white-space: pre-wrap">Supplier's Ref</td>
                        <td>: ${reportData.vendor_ref_no || ''}</td>
                        <td style="white-space: pre-wrap">Payment Terms</td>
                        <td>: ${reportData.payment_terms?.name || ''}</td>
                      </tr>
                      <tr>
                        <td>Delivary Location</td>
                        <td>: ${reportData.destination || ''}</td>
                        
                      </tr>`;


    return `<div class="tables-container">
        <div class="table-section">
          <div style="text-align:center; font-size: 17px;"><b>${title}</b></div>
          <table class="table table-outer-border table-container" cellspacing="5px" cellpadding="5px"
            style="border: 1px solid black;  border-collapse: collapse;">
            <tbody>
              <tr>
                <td colspan="3" style="vertical-align:top;padding:8px 0px 0px 8px;">
                  <b><u>Supplier Details</u></b>
                  <p><b>Supplier Code: ${reportData.vendor?.code || ''}</b><br>
                  <p><b>${reportData.vendor?.name || ''}</b><br>
                    ${reportData.vendor?.billing_address ? reportData.vendor.billing_address : ''}
                  </p>
                  <p> <b>VATIN:</b> ${reportData.vendor?.vat_no || ''}&nbsp;&nbsp;
                      <b>CRNO:</b> ${reportData.vendor?.cr_no || ''}<br>
                     <b>Kind Attn:</b> ${reportData.vendor?.contactPersons?.[0]?.name || ''}&nbsp;&nbsp;
                     <b>Ph:</b> ${reportData.vendor?.contactPersons?.[0]?.mobile || ''}<br>
                   
                    Email: ${reportData.vendor?.contactPersons?.[0]?.email || ''}</p>
                </td>
                <td colspan="8" style="vertical-align:top;padding:0px;">
                  <table class="table inner-table" style="height:100%">
                     ${report_details}
                    
                  </table>
                </td>
              </tr>
              <tr>
                   <td colspan="11" class="text-left" style="vertical-align: top; font-weight:bold; border-bottom: 1px solid black !important; padding: 2px !important; width: 470px; font-size: 10px;"
                    >
                      Project Code/Name &nbsp; : &nbsp;  ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}
                      
                    </td>
                
              </tr>
              <tr>
                <th style="text-align:center;border:1px solid #000!important;">Sl.<br>No</th>
                <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
                <th style="text-align:center;border:1px solid #000;width:200px;">Desription of Goods / Service</th>
                 <th style="text-align:center;border:1px solid #000;">UOM</th>
                <th style="text-align:center;border:1px solid #000;">Qty</th>
               
                <th style="text-align:center;border:1px solid #000;">Rate</th>
                <th style="text-align:center;border:1px solid #000;">Dis<br>count</th>
                <th style="text-align:center;border:1px solid #000;">Gross<br> Amount</th>
                <th style="text-align:center;border:1px solid #000;">VAT<br> %</th>
                <th style="text-align:center;border:1px solid #000;">VAT<br> Amount</th>
                <th style="text-align:center;border:1px solid #000;">Total<br> Amount</th>
              </tr>
              ${itemsHTML}
              ${emptyRowsHTML}


            </tbody>
            ${footerHTML}
          </table>
              <div class="example-text" style="margin-top: 10px; font-size: 14px; color: #333;">
                  <b>Accepted: <br>&nbsp;&nbsp;${reportData.vendor?.name || ''}<b>
                 <br> <br> <br> <br>
              </div>
              <div class="example-text" style="margin-top: 10px; font-size: 14px; color: #333;">
                  <b>Validity: <b><br>&nbsp;&nbsp; This PO is valid till ${formatDate(reportData.valid_until) || ''}
                 
              </div>
             
              <div class="example-text" style="margin-top: 10px; font-size: 14px; color: #333;">
                  <b><u>Terms and Conditions:</u><b> <br>&nbsp;&nbsp;<p>1.General Terms and conditions are attached herewith</p>
              </div>
             
            ${termsAndConditionsHTML}
        </div>
        </div>
        
         ${!section.isLast ? '<div class="new-page"></div>' : ''}
      `;


  }).join('');



  // Generate Terms and Conditions HTML (without outer HTML tags)

  // Add CSS for terms and conditions to main style block
  // Main CSS with improved page break handling
  const mainCSS = `
    body {
      font-family: Helvetica, Calibri, Arial, sans-serif;
      font-size: 11.5px;
      margin: 0;
      padding: 0;
    }
    .header {
      text-align: center;
      margin-bottom: 5px;
    }
    .header img {
      width: 100%;
      max-height: 120px;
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
      text-align: left;
      border: 1px solid #000;
    }
    .table th {
      background-color: #f2f2f2;
      border: 1px solid #000!important;
    }
    .table-outer-border {
      border: 1px solid #000;
    }
    .tables-container {
      width: 95%;
      margin: 0 auto;
      padding: 10px 0;
    }
    .table-section {
      margin-bottom: 20px;
    }
    .new-page {
      page-break-after: always;
      page-break-before: always;
      min-height: 10mm;
    }
    /* Terms container with forced page break */
    .page-break {
  page-break-before: always;
  break-before: page;
}
    .terms-container {
     page-break-inside: avoid;
      font-family: Arial, sans-serif, Helvetica, Calibri;
      font-size: 10px;
      line-height: 1.4;
      color: #333;
      
      
     padding: 25mm 15px 15px 15px;
      margin-top: 0;
     padding-top: 50px;
  margin: 0 auto;
 
    }
    .page-break {
  page-break-before: always;
  page-break-after: always;
  height: 0;
  visibility: hidden;
}
    .terms-container h5 {
      font-size: 10px;
      text-align: center;
      margin-bottom: 10px;
    }
    .terms-container h6 {
      font-size: 8px;
      margin: 15px 0 10px;
    }
    .terms-container p {
    font-size: 7px;
      
      text-align: justify;
    }
      .terms-container ol {
    font-size: 7px;
      
      text-align: justify;
    } 
    .clause {
      margin-bottom: 15px;
    }
    /* Prevent page breaks inside important sections */
    .no-break-inside {
      page-break-inside: avoid;
    }

    .page-break {
  page-break-after: always;
  height: 0;
  visibility: hidden;
}
  `;

  // Generate the full HTML document
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>${mainCSS}</style>
      </head>
      <body>
        
        <div class="tables-container">
          ${sectionsHTML}
        </div>
        
        
      </body>
    </html>
  `;
};

const generateHTML = (reportData, indent_nos, reportType = 'purchase_order') => {
  // Constants for page layout
  const PAGE_HEIGHT_MM = 297; // A4 height in mm (portrait)
  const HEADER_HEIGHT_MM = 25;
  const FOOTER_HEIGHT_MM = 20;
  const ROW_HEIGHT_MM = 5;

  // Calculate items per page for different sections
  const FIRST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - HEADER_HEIGHT_MM - FOOTER_HEIGHT_MM;
  const MIDDLE_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - FOOTER_HEIGHT_MM;
  const LAST_PAGE_CONTENT_HEIGHT = PAGE_HEIGHT_MM - FOOTER_HEIGHT_MM;

  const FIRST_PAGE_ITEMS = Math.floor((FIRST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
  const MIDDLE_PAGE_ITEMS = Math.floor((MIDDLE_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);
  const LAST_PAGE_ITEMS = Math.floor((LAST_PAGE_CONTENT_HEIGHT - 10) / ROW_HEIGHT_MM);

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

  const TOTAL_PAGES = calculateTotalPages(reportData.items.length);

  // Helper functions
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  };

  const formatNumber = (num) => {
    return num ? parseFloat(num).toFixed(3) : '0.000';
  };


  const getFilePath = (path) => {
    return path || '';
  };

  // Generate empty rows
  const generateEmptyRows = (count, hasBorder = false) => {
    return Array(count).fill().map(() => `
      <tr>
        <td colspan="11" style="border-bottom: ${hasBorder ? '1px solid black' : 'none'}">&nbsp;</td>
      </tr>
    `).join('');
  };

  // Generate item rows with page breaks
  let itemRows = '';
  let currentPage = 1;
  let currentPageItems = 0;
  let itemCounter = 1;

  reportData.items.forEach((item, index) => {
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

      // Close current table and start new page
      itemRows += `
        </tbody>
        </table>
        <div class="page-break"></div>
        <table class="item-table">
          <thead>
            <tr>
              <th style="text-align:center;border:1px solid #000!important;">Sl.No</th>
              <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
              <th style="text-align:center;border:1px solid #000;width:200px;">Description</th>
              <th style="text-align:center;border:1px solid #000;">UOM</th>
              <th style="text-align:center;border:1px solid #000;">Qty</th>
              <th style="text-align:center;border:1px solid #000;">Rate</th>
              <th style="text-align:center;border:1px solid #000;">Dis<br>count</th>
              <th style="text-align:center;border:1px solid #000;">Gross<br>Amount</th>
              <th style="text-align:center;border:1px solid #000;">VAT<br>%</th>
              <th style="text-align:center;border:1px solid #000;">VAT<br>Amount</th>
              <th style="text-align:center;border:1px solid #000;">Total<br>Amount</th>
            </tr>
          </thead>
          <tbody>
      `;
    }

    // Generate item row
    const isLastItem = index === reportData.items.length - 1;
    const borderStyle = isLastItem ? "1px solid black" : "1px solid transparent";

    itemRows += `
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

    currentPageItems++;
  });

  // Generate footer HTML
  const footerHTML = `
    <tfoot>
      <tr>
        <td colspan="3" class="text-center" style="border-top: 1px solid black; padding-left: 300px;">Total</td>
        <td class="text-center" style="border-top: 1px solid black;"></td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.quantity)}</td>
        <td class="text-center" style="border-top: 1px solid black;"></td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.discount)}</td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxableValue)}</td>
        <td class="text-center" style="border-top: 1px solid black; text-align: center;">${avgTax}</td>
        <td class="text-center" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.taxAmount)}</td>
        <td class="text-right" style="border-top: 1px solid black; text-align: right;">${formatNumber(totals.totalAmount)}</td>
      </tr>
      
      <tr>
        <td colspan="6" class="text-left" style="padding: 2px;">
          <u>Remarks</u>
          <div style="width: 470px; font-size: 11px; word-break: break-word;">
            Delivery of all supplier goods will be subjected to quality and quantity acceptance within two days of delivery.
          </div>
        </td>
        <td colspan="5" class="text-right" style="padding:0px">
          <table style="border:0px; height:100%;">
            <tr>
              <td colspan="3" class="text-right">Total Amount:</td>
              <td class="text-right">${formatNumber(reportData.sub_total)}</td>
            </tr>
            <tr>
              <td colspan="3" class="text-right">Discount (${reportData.discount_percent ? parseFloat(reportData.discount_percent).toFixed(1) : '0.0'}%):</td>
              <td class="text-right">${formatNumber(reportData.discount)}</td>
            </tr>
            <tr>
              <td colspan="3" class="text-right">Gross Amount:</td>
              <td class="text-right">${formatNumber(reportData.gross_amount)}</td>
            </tr>
            <tr>
              <td colspan="3" class="text-right">VAT (${avgTax}%)</td>
              <td class="text-right">${formatNumber(reportData.tax)}</td>
            </tr>
            <tr>
              <th colspan="3" class="text-right">Net Amount ${reportData.currency?.code || ''}:</th>
              <th class="text-right">${formatNumber(reportData.total)}</th>
            </tr>
          </table>
        </td>
      </tr>
       <tr>
        <td colspan="11" class="text-left" style="font-size: 10px; padding: 2px;">
          Amount in words: ${convertNumberToWords(totals.totalAmount)}
        </td>
      </tr>
      <tr>
        <td colspan="11" class="text-left" style="padding: 2px;">
          <u>Scope of Works</u>
          <div style="width: 470px; font-size: 10px; word-break: break-word;">
            ${reportData.terms_condition || ''}
          </div>
        </td>
        
      </tr>
      
     
      
      <tr>
        <td colspan="11" style="border-bottom: 1px solid black;">
          <table class="table inner-table" width="100%">
            <tr>
              <td colspan="2" class="text-center">
                <div class="prepared">
                  <p><b>Prepared By</b></p>
                  ${reportData.buyer?.signature ? `
                    <div><img src="${getFilePath(reportData.buyer.signature)}" width="100px" alt="User Sign"></div>
                  ` : '<div><br><br></div>'}
                  <p>${reportData.buyer?.name || ''}</p>
                </div>
              </td>
              <td colspan="2" class="text-center">
                <div class="verified">
                  <p><b>Verified By</b></p>
                  ${reportData.authorizer?.[0]?.signature ? `
                    <div><img src="${getFilePath(reportData.authorizer[0].signature)}" width="100px" alt="User Sign"></div>
                  ` : '<div><br><br></div>'}
                  <p>${reportData.authorizer?.[0]?.authorizer_name || ''}</p>
                </div>
              </td>
              <td colspan="2" class="text-center">
                <div class="approved">
                  <p><b>Approved By</b></p>
                  ${reportData.authorizer?.[1]?.signature ? `
                    <div><img src="${getFilePath(reportData.authorizer[1].signature)}" width="100px" alt="User Sign"></div>
                  ` : '<div><br><br></div>'}
                  <p>${reportData.authorizer?.[1]?.authorizer_name || ''}</p>
                </div>
              </td>
              <td colspan="2" class="text-center">
                <div class="authorized">
                  <p><b>Authorized By</b></p>
                  ${reportData.authorizer?.[2]?.signature ? `
                    <div><img src="${getFilePath(reportData.authorizer[2].signature)}" width="100px" alt="User Sign"></div>
                  ` : '<div><br><br></div>'}
                  <p>${reportData.authorizer?.[2]?.authorizer_name || ''}</p>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </tfoot>
  `;

  // Generate report details
  const reportDetails = `
    <tr>
      <td width="21%">PO No</td>
      <td width="35%">: <b>${reportData.order_no || ''}</b></td>
      <td width="17%">PO Date</td>
      <td width="27%">: <b>${formatDate(reportData.order_date)}</b></td>
    </tr>
    <tr>
      <td width="21%">PI No</td>
      <td width="35%">: <b>${indent_nos[0] || ''}</b></td>
      <td width="17%">METCO VATIN</td>
      <td width="27%">: <b>${reportData.company?.vat_no || ''}</b></td>
    </tr>
    <tr>
      <td>Supplier's Ref</td>
      <td>: ${reportData.vendor_ref_no || ''}</td>
      <td>Payment Terms</td>
      <td>: ${reportData.payment_terms?.name || ''}</td>
    </tr>
    <tr>
      <td>Delivery Location</td>
      <td>: ${reportData.destination || ''}</td>
      <td></td>
      <td></td>
    </tr>
  `;

  // Generate terms and conditions (same as your original)

  const termsAndConditionsHTML = `
  <div class="page-break"></div>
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
             <p>(ii) Any violation or infringement by goods or Services provided hereunder of any patent, copyright, trademark, and trade secret, or any other contractual right, proprietary right or intellectual property right, of any third party (collectively, any "Claims").</p>
         </div>
         
         <p>If any Claim should be asserted or action commenced against METCO for which METCO is entitled to indemnification hereunder, Seller (a) Shall, upon METCO's demand, promptly undertake the METCO's sole discretion, may elect to defend any claim on its own behalf. In either case, Seller will, upon demand, pay all reasonable attorney's fees and others cost or expenses incurred by METCO in connection with such defense, any judgement or award resulting from any such claim or action and any settlement paid by METCO with seller's consent, which shall not be withheld unreasonably. This indemnification shall survive delivery of the Goods to or performance of the services for METCO, as the case may be, and any subsequent sale or other transfer of the goods or services to a third party. METCO's remedies hereunder are cumulative and in addition to those provided by law or any other contract.</p>
     </div>
     
   
     
     <div class="clause">
         <h6>9. Quality Requirements for Goods</h6>
         <p>Seller shall provide and maintain an inspection system, including tests and test reports, acceptable to METCO in its reasonable discretion covering the inspection of Goods provided under this purchase order, and seller shall tender to METCO for acceptance only such goods that have been inspected in accordance with such inspection system and that been determined by seller to conform to the Purchase order requirements. However, all goods provided under this purchase order are subject to final inspection and acceptance within a reasonable time after actual delivery and METCO shall have the right to reject any defective or non-conforming Goods despite of any prior inspection by seller. Payment for any goods shall not be deemed an acceptance thereof.</p>
     </div>
      <div class="page-break"></div>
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
       <div class="page-break"></div>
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
`;

  // Main CSS
  const mainCSS = `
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
    @page {
      size: A4;
      margin-top: 20mm;
      margin-bottom: 20mm;
    }
      .text-right{
      text-align:right;
      }
  `;

  // Generate the full HTML document
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>${mainCSS}</style>
      </head>
      <body>
        <div class="tables-container">
          <div class="table-section">
            <div style="text-align:center; font-size: 17px;"><b>PURCHASE ORDER</b></div>
            <table class="table table-outer-border" cellspacing="5px" cellpadding="5px">
              <tbody>
                <tr>
                  <td colspan="3" style="vertical-align:top;padding:8px 0px 0px 8px;">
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
                  <td colspan="8" style="vertical-align:top;padding:0px;">
                    <table class="table inner-table" style="height:100%">
                      ${reportDetails}
                    </table>
                  </td>
                </tr>
                <tr>
                  <td colspan="11" class="text-left" style="font-weight:bold; border-bottom: 1px solid black; padding: 2px;">
                      Project Code/Name &nbsp; : &nbsp;  ${reportData.bp_project?.code || ''} / ${reportData.bp_project?.name || ''}
                  </td>
                </tr>
                <tr>
                  <th style="text-align:center;">Sl.<br>No</th>
                  <th style="text-align:center;">Item Code</th>
                  <th style="text-align:center;width:200px;">Description</th>
                  <th style="text-align:center;">UOM</th>
                  <th style="text-align:center;">Qty</th>
                  <th style="text-align:center;">Rate</th>
                  <th style="text-align:center;">Dis<br>count</th>
                  <th style="text-align:center;">Gross<br>Amount</th>
                  <th style="text-align:center;">VAT<br>%</th>
                  <th style="text-align:center;">VAT<br>Amount</th>
                  <th style="text-align:center;">Total<br>Amount</th>
                </tr>
                ${itemRows}
              </tbody>
              ${footerHTML}
            </table>
            
            <div style="margin-top: 10px; font-size: 14px;">
              <b>Accepted: <br>&nbsp;&nbsp;${reportData.vendor?.name || ''}<b>
              <br><br><br><br>
            </div>
             <div class="example-text" style="margin-top: 10px; font-size: 14px; color: #333;">
                  <b>Validity: <b><br>&nbsp;&nbsp; This PO is valid till ${formatDate(reportData.valid_until) || ''}
                 
              </div>
            
            <div style="margin-top: 10px; font-size: 14px;">
              <b><u>Terms and Conditions:</u><b> <br>&nbsp;&nbsp;
              <p>1. General Terms and conditions are attached herewith</p>
            </div>
            
            ${termsAndConditionsHTML}
          </div>
        </div>
      </body>
    </html>
  `;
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
  // 
  // const htmlContent = req.body.html;
  // const company = req.body.company;
  // const reportData = req.body.reportData;
  // const items = reportData.items; // Assuming items list is sent in the request
  const purchaseOrder = await SalesOrder.getById(document_id, req);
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
    const items = await SalesOrderItems.getByOrderId(document_id, purchaseOrder.revision_id, req);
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
    let htmlContent = generateHTML(reportData, 'sales_order');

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
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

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
  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  const totalQty = reportData.items.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0);
  }, 0);

  try {
    // HTML Generation
    const maxHeight = 630; // Reduced to accommodate footer
    const approximateRowHeight = 20; // Slightly reduced row height
    const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 1;

    const tableSections = [];
    let currentSection = [];
    let sectionIndex = 1;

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

    let j = 1;
    const sectionsHTML = tableSections.map(section => {
      let itemsHTML = section.items.map((item, i) => {
        const isLastItemInSection = i === section.items.length - 1;
        let borderStyle = !section.isLast && isLastItemInSection ? "1px solid black" : "1px solid transparent";

        return `
          <tr style="height: ${approximateRowHeight}px;">
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${j++}</td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${item.item_no || ''}</td>
            <td style="border-bottom: ${borderStyle}; text-align: left; padding-left: 8px; vertical-align: middle;">${item.item_name || ''}</td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${item.uom_name || ''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
            </td>
            
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${formatDate(item.required_date) || ''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${formatDate(item.commitment_date) || ''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: left; padding-left: 8px; vertical-align: middle;">
              ${item.remarks || ''}
            </td>
          </tr>
        `;
      }).join('');

      // Generate empty rows HTML
      const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
        const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
        const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

        return `
          <tr style="height: ${approximateRowHeight}px;">
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          </tr>
        `;
      }).join('');

      let footerHTML = ``;
      if (section.isLast) {
        footerHTML += `
          <tfoot>
            <tr style="background-color:rgb(182, 182, 182);">
                 <td colspan="4" style="text-align: right; border-top: 1px solid black; font-weight: bold;">Total:</td>
              <td style="text-align: right; border-top: 1px solid black; font-weight: bold;">
                ${totalQty.toFixed(3)}
              </td>
              <td colspan="3" style="border-top: 1px solid black;"></td>
            </tr>
            <tr>
              <td colspan="8" class="text-left" style="border-top: 1px solid black !important;">
                <strong>Comments :</strong> ${reportData.narration || ''}
              </td>
            </tr>

            <tr>
        <td colspan="8" style="padding: 10px 0; border: none;">
          <div style="width: 100%; white-space: nowrap;">
            <!-- Requested By -->
            <div style="display: inline-block; width: 49%; text-align: center;">
              <div style="font-weight: bold;">Requested By</div>
              <div style="margin: 10px 0; min-height: 20px;">${reportData.requested_by?.name || '[Requested By]'}</div>
            
            </div>
            
            <!-- Approved By -->
            <div style="display: inline-block; width: 49%; text-align: center;">
              <div style="font-weight: bold;">Prepared By</div>
              <div style="margin: 10px 0; min-height: 20px;">${reportData.prefered_by?.name || ''}</div>
             
            </div>
          </div>
        </td>
      </tr>
   
          </tfoot>
        `;
      }

      return `
        <div class="tables-container">
          <div class="table-section">
            <div style="text-align:center; font-size: 17px;"><b>PURCHASE INDENT</b></div>
            <table class="table table-outer-border" cellspacing="0" cellpadding="5"
              style="border: 1px solid black; border-collapse: collapse; width: 100%; table-layout: fixed;">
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
              <tbody>
                <tr>
                  <td colspan="8" style="vertical-align:top;padding:0px;">
                    <table class="table inner-table" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="width: 15%; border: none;">Indent No</td>
                        <td style="width: 25%; border: none;">: <b>${reportData.indent_no || ''}</b></td>
                        <td style="width: 15%; border: none;">Indent Date</td>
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
                  </td>
                </tr>
                <tr>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Sl. No</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Item Code</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Description</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">UOM</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Qty</th>
                  
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Request Date</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Committed Date</th>
                  <th style="text-align:center;border:1px solid #000!important;background-color:rgb(182, 182, 182);">Remarks</th>
                </tr>
                ${itemsHTML}
                ${emptyRowsHTML}
              </tbody>
              ${footerHTML}
            </table>
          </div>
          ${!section.isLast ? '<div class="new-page"></div>' : ''}
        </div>
      `;
    }).join('');

    // Full HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 20mm 10mm 40mm 10mm;
              }
              body {
                  font-family: Helvetica, Calibri, Arial, sans-serif;
                  font-size: 11.5px;
                  margin: 0;
                  padding: 0;
                  height: 100%;
              }
              .content {
                  margin: 30px 20px;
                  min-height: calc(100% - 60px);
                  position: relative;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              .text-left { text-align: left; }
              .text-right { text-align: right; }
              .text-center { text-align: center; }
              table {
                  width: 100%;
                  border-collapse: collapse;
                  table-layout: fixed;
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
                  border: 1px solid #000;
                  vertical-align: middle;
              }
              .table th {
                  background-color: #f2f2f2;
                  border: 1px solid #000!important;
              }
              .table-outer-border {
                  border: 1px solid #000;
              }
              .tables-container {
                  font-family: Arial, sans-serif, Helvetica, Calibri;
                  font-size: 11.5px;
                  width: 95%;
                  margin: 0 auto;
                  padding: 10px 0px 0px 0px;
                  height: 100%;
              }
              .table-section {
                  margin-bottom: 0px;
                  height: calc(100vh - 150px);
              }
              .new-page {
                  page-break-before: always;
                  min-height: 10mm;
              }
          </style>
      </head>
      <body>
          <div class="content">
              ${sectionsHTML}
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;

    // PDF options
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',
        bottom: '40mm',
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm',
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
        </div>`,
      },
      footer: {
        height: '25mm',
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
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_indent.pdf');
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}





////PURCHASE ENQUIRY PDF////
// async function generatePurchaseEnquiryPDF(req, res) {
//   const document_id = req.body.document_id;
//   const purchaseEnquiry = await PurchaseEnquiry.getById(document_id, req);

//   if (purchaseEnquiry) {
//     const buyer = await Employee.getById(purchaseEnquiry.sales_emp_id, req);
//     purchaseEnquiry.buyer = buyer;
//     const owner = await Employee.getById(purchaseEnquiry.owner_id, req);
//     purchaseEnquiry.owner = owner;
//     const bp_project = await BpProject.getById(purchaseEnquiry.bp_project_id, req);
//     purchaseEnquiry.bp_project = bp_project;

//     const items = await PurchaseEnquiryItems.getByParentId(document_id, req);
//     for (let index = 0; index < items.length; index++) {
//       const element = items[index];
//       const itemDetails = await Items.getById(element.item_id, req);
//       element.item_name = itemDetails?.name;
//       const uom = await UomGroup.getById(element.uom_code, req);
//       element.uom_name = uom?.name;
//     }
//     purchaseEnquiry.items = items;

//     const branch_details = await Branch.getById(purchaseEnquiry.branch_id, req);
//     let company_details = {};
//     if (branch_details) {
//       company_details = await CompanyDetails.getById(branch_details.company_id, req);
//     }
//     purchaseEnquiry.company = company_details;
//   }

//   const reportData = purchaseEnquiry;
//   const company = purchaseEnquiry?.company;
//   const headerImageUrl = company?.pdf_header_file;
//   const footerImageUrl = company?.pdf_footer_file;

//   let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
//   let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

//   try {
//     // HTML Generation - Integrated directly
//     const maxHeight = 860; // px
//     const approximateRowHeight = 40; // px
//     const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 1;

//     const tableSections = [];
//     let currentSection = [];
//     let sectionIndex = 1;

//     reportData.items.forEach((item, index) => {
//       if (currentSection.length >= rowsPerTable) {
//         const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
//         tableSections.push({
//           items: [...currentSection],
//           emptyRows: emptyRowsNeeded,
//           isLast: false
//         });
//         currentSection = [];
//       }
//       currentSection.push(item);
//     });

//     if (currentSection.length > 0) {
//       const emptyRowsNeeded = Math.max(0, rowsPerTable - currentSection.length);
//       tableSections.push({
//         items: currentSection,
//         emptyRows: emptyRowsNeeded,
//         isLast: true
//       });
//     }

//     let j = 1;
//     const sectionsHTML = tableSections.map(section => {
//       let itemsHTML = section.items.map((item, i) => {
//         const isLastItemInSection = i === section.items.length - 1;
//         let borderStyle = !section.isLast && isLastItemInSection ? "1px solid black" : "1px solid transparent";

//         return `
//           <tr>
//             <td style="border-bottom: ${borderStyle}">${j++}</td>
//             <td style="border-bottom: ${borderStyle}">${item.item_no || ''}</td>
//             <td style="border-bottom: ${borderStyle}">${item.item_name || ''}</td>
//             <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
//               ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
//             </td>
//             <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}">
//               ${item.uom_name || ''}
//             </td>
//              <td style="border-bottom: ${borderStyle}">
//               ${item.remarks || ''}
//             </td>
//           </tr>
//         `;
//       }).join('');

//       // Generate empty rows HTML
//       const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
//         const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
//         const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

//         return `
//           <tr class="empty-row">
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//             <td style="border-bottom: ${borderStyle}">&nbsp;</td>
//           </tr>
//         `;
//       }).join('');

//       let footerHTML = ``;
//       if (section.isLast) {
//         footerHTML += `
//           <tfoot>
//             <tr>
//               <td colspan="6" class="text-left" style="border-top: 1px solid black !important;">
//                 Comments : ${reportData.narration || ''}
//               </td>
//             </tr>
//           </tfoot>
//         `;
//       }

//       return `
//         <div class="tables-container">
//           <div class="table-section">
//             <div style="text-align:center; font-size: 17px;"><b>PURCHASE ENQUIRY</b></div>
//             <table class="table table-outer-border table-container" cellspacing="5px" cellpadding="5px"
//               style="border: 1px solid black; border-collapse: collapse;">
//               <tbody>
//                 <tr>
//                   <td colspan="6" style="vertical-align:top;padding:0px;">
//                     <table class="table inner-table" style="height:100%">
//                       <tr>
//                         <td width="21%">Enquiry No</td>
//                         <td width="35%">: <b>${reportData.enquiry_no || ''}</b></td>
//                         <td width="17%">Enquiry Date</td>
//                         <td width="27%">: <b>${formatDate(reportData.enquiry_date)}</b></td>
//                       </tr>
//                       <tr>
//                         <td>Destination</td>
//                         <td>: ${reportData.destination || ''}</td>
//                         <td>Project</td>
//                         <td>: ${reportData.bp_project?.name || ''}</td>
//                       </tr>
//                     </table>
//                   </td>
//                 </tr>
//                 <tr>
//                   <th style="text-align:center;border:1px solid #000!important;">Sl. No</th>
//                   <th style="text-align:center;border:1px solid #000!important;">Item Code</th>
//                   <th style="text-align:center;border:1px solid #000;width:200px;">Description</th>
//                   <th style="text-align:center;border:1px solid #000;">Qty</th>
//                   <th style="text-align:center;border:1px solid #000;">UOM</th>
//                   <th style="text-align:center;border:1px solid #000;">Remarks</th>
//                 </tr>
//                 ${itemsHTML}
//                 ${emptyRowsHTML}
//               </tbody>
//               ${footerHTML}
//             </table>
//           </div>
//           ${!section.isLast ? '<div class="new-page"></div>' : ''}
//         </div>
//       `;
//     }).join('');

//     // Full HTML
//     const html = `
//       <!DOCTYPE html>
//       <html>
//       <head>
//           <style>
//               @page {
//                   margin: 20mm 10mm 40mm 10mm;
//               }
//               body {
//                   font-family: Helvetica, Calibri, Arial, sans-serif;
//                   font-size: 11.5px;
//                   margin: 0;
//                   padding: 0;
//               }
//               .content {
//                   margin: 30px 20px;
//               }
//               .header, .footer {
//                   width: 100%;
//                   text-align: center;
//               }
//               .header img, .footer img {
//                   width: 100%;
//                   height: auto;
//               }
//               .invoice-container {
//                   font-family: Arial, sans-serif, Helvetica, Calibri;
//                   font-size: 11px;
//                   margin: 0 auto;
//                   padding: 10px;
//               }
//               .text-left { text-align: left; }
//               .text-right { text-align: right; }
//               .text-center { text-align: center; }
//               table {
//                   width: 100%;
//                   border-collapse: collapse;
//               }
//               .table, .item-table {
//                   width: 100%;
//                   border-collapse: collapse;
//               }
//               .table .inner-table td, .table .inner-table th {
//                   border: none;
//               }
//               .table td, .table th, .item-table td, .item-table th {
//                   padding: 2px;
//                   text-align: left;
//                   border: 1px solid #000;
//               }
//               .table th {
//                   background-color: #f2f2f2;
//                   border: 1px solid #000!important;
//               }
//               .table-outer-border {
//                   border: 1px solid #000;
//               }
//               .tables-container {
//                   font-family: Arial, sans-serif, Helvetica, Calibri;
//                   font-size: 11.5px;
//                   width: 95%;
//                   margin: 0 auto;
//                   padding: 10px 0px 0px 0px;
//               }
//               .table-section {
//                   margin-bottom: 0px;
//               }
//               .new-page {
//                   page-break-before: always;
//                   min-height: 10mm;
//               }
//           </style>
//       </head>
//       <body>
//           <div class="content">
//               ${sectionsHTML}
//           </div>
//       </body>
//       </html>
//       <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
//       <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
//     `;

//     // PDF options
//     const options = {
//       format: 'A4',
//       orientation: 'portrait',
//       margin: {
//         top: '20mm',
//         bottom: '40mm',
//         left: '10mm',
//         right: '10mm',
//       },
//       header: {
//         height: '18mm',
//         contents: `<div style="text-align: center; font-size: 10px;">
//           <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
//         </div>`,
//       },
//       footer: {
//         height: '25mm',
//         contents: `<div style="text-align: center; font-size: 10px;">
//           <div style="text-align: right;">Page {{page}} of {{pages}}</div>
//           <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
//         </div>`,
//       },
//     };

//     pdf.create(html, options).toBuffer((err, buffer) => {
//       if (err) {
//         return res.status(500).send('Failed to generate PDF');
//       }

//       res.setHeader('Content-Type', 'application/pdf');
//       res.setHeader('Content-Disposition', 'attachment; filename=purchase_enquiry.pdf');
//       res.setHeader('Content-Length', buffer.length);
//       res.end(buffer);
//     });
//   } catch (error) {
//     console.error('Error generating PDF:', error);
//     res.status(500).json({ error: 'Failed to generate PDF' });
//   }
// }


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
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  try {
    // HTML Generation
    const maxHeight = 630; // Reduced to accommodate footer
    const approximateRowHeight = 20; // Slightly reduced row height
    const rowsPerTable = Math.floor(maxHeight / approximateRowHeight) - 1;

    const tableSections = [];
    let currentSection = [];
    let sectionIndex = 1;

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

    let j = 1;

    const sectionsHTML = tableSections.map(section => {
      let itemsHTML = section.items.map((item, i) => {
        const isLastItemInSection = i === section.items.length - 1;
        let borderStyle = !section.isLast && isLastItemInSection ? "1px solid black" : "1px solid transparent";

        return `
          <tr style="height: ${approximateRowHeight}px;">
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">${j++}</td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${item.item_no || ''}">${item.item_no || ''}</td>
             <td style="border-bottom: ${borderStyle}; text-align: left; padding-left: 8px; vertical-align: middle;">${item.item_name || ''}</td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
              ${item.uom_name || ''}
            </td>
            <td style="border-bottom: ${borderStyle}; text-align: center; vertical-align: middle;">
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

      // Generate empty rows HTML
      const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
        const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
        const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

        return `
          <tr style="height: ${approximateRowHeight}px;">
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          </tr>
        `;
      }).join('');

      let footerHTML = ``;
      if (section.isLast) {
        footerHTML += `
              <tfoot>
 <tr>
<td colspan="7" class="text-left" style="padding: 0; vertical-align: top; height: 80px;">
  <table style="width: 100%; height: 100%; border-collapse: collapse;border: 0px solid rgb(255, 255, 255);">
    <tr>
      <td style="border-bottom: 1px solid rgb(0, 0, 0); padding: 4px; height: 50%; vertical-align: top;">
        <div><span style="font-weight: bold;">Comments:</span> ${reportData.narration || ''}</div>
      </td>
    </tr>
    <tr>
      <td style="padding: 4px; height: 50%; vertical-align: top;">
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
    <tr>
      <td colspan="7" class="text-left" style="border-top: 1px solid black !important; padding: 4px;">
        <div style="font-weight: bold;">Supplier Details:</div>
        <div style="min-height: 80px; border: none; padding: 4px; margin-top: 2px;">${''}</div>
      </td>
       <td colspan="4" style="padding: 10px 0; border: none;">
              <div style="width: 100%; white-space: nowrap; text-align: left; margin-left:10px;">
                <!-- Prepared By -->
                <div style="display: inline-block; width: 49%; text-align: left;">
                  <div style="font-weight: bold;">Prepared By</div>
                  <div style="margin: 10px 0; min-height: 20px;">${reportData.prefered_by?.name || '[Prepared By]'}</div>
                </div>
              </div>
            </td>
    </tr>
   
    
  </tfoot>

        `;
      }

      return `
        <div class="tables-container">
          <div class="table-section">
            <div style="text-align:center; font-size: 17px;"><b>PURCHASE ENQUIRY</b></div>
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
              <tbody>
                <tr>
                  <td colspan="11" style="vertical-align:top;padding:0px;">
                    <table class="table inner-table" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="width: 21%; border: none;">Enquiry No</td>
                        <td style="width: 35%; border: none;">: <b>${reportData.enquiry_no || ''}</b></td>
                        <td style="width: 17%; border: none;">Enquiry Date</td>
                        <td style="width: 27%; border: none;">: <b>${formatDate(reportData.enquiry_date)}</b></td>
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
                  </td>
                </tr>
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
                ${itemsHTML}
                ${emptyRowsHTML}
              </tbody>
              ${footerHTML}
            </table>
          </div>
          ${!section.isLast ? '<div class="new-page"></div>' : ''}
        </div>
      `;
    }).join('');



    // Full HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 20mm 10mm 40mm 10mm;
              }
              body {
                  font-family: Helvetica, Calibri, Arial, sans-serif;
                  font-size: 11.5px;
                  margin: 0;
                  padding: 0;
                  height: 100%;
              }
              .content {
                  margin: 30px 20px;
                  min-height: calc(100% - 60px);
                  position: relative;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              .text-left { text-align: left; }
              .text-right { text-align: right; }
              .text-center { text-align: center; }
              table {
                  width: 100%;
                  border-collapse: collapse;
                  table-layout: fixed;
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
                  border: 1px solid #000;
                  vertical-align: middle;
              }
              .table th {
                  background-color: #f2f2f2;
                  border: 1px solid #000!important;
              }
              .table-outer-border {
                  border: 1px solid #000;
              }
              .tables-container {
                  font-family: Arial, sans-serif, Helvetica, Calibri;
                  font-size: 11.5px;
                  width: 95%;
                  margin: 0 auto;
                  padding: 10px 0px 0px 0px;
                  height: 100%;
              }
              .table-section {
                  margin-bottom: 0px;
                  height: calc(100vh - 150px);
              }
              .new-page {
                  page-break-before: always;
                  min-height: 10mm;
              }
               .table td, .table th {
              padding: 1px 2px;  /* Reduced padding */
              line-height: 1.2;   /* Tighter line spacing */
             }
             .table-section {
              margin-bottom: 0px;
              height: calc(100vh - 200px); /* Adjusted height */
          }
        
          tr {
              height: ${approximateRowHeight}px;
              line-height: ${approximateRowHeight - 5}px;
          }   
          </style>
      </head>
      <body>
          <div class="content">
              ${sectionsHTML}
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;

    // PDF options
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '20mm',
        bottom: '40mm',
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm',
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: 100px;" />
        </div>`,
      },
      footer: {
        height: '25mm',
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
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_enquiry.pdf');
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
    });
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
    for (let index = 0; index < items.length; index++) {
      const element = items[index];
      const uom = await UomGroup.getById(element.uom_code, req);
      element.uom_name = uom?.name;
      const warehouse = await WareHouse.getById(element.warehouse_id, req);
      element.warehouse_name = warehouse?.warehouse_name;
    }
    purchaseReceipt.items = items;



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

  const reportData = purchaseReceipt;

  const company = purchaseReceipt?.company;
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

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

    let j = 1;
    const sectionsHTML = tableSections.map(section => {
      let itemsHTML = section.items.map((item, i) => {
        const isLastItemInSection = i === section.items.length - 1;
        let borderStyle = !section.isLast && isLastItemInSection ? "1px solid black" : "1px solid transparent";

        // Split warranty into 3 parts if it exists
        const warrantyParts = item.warranty ? item.warranty.split('|') : ['---', '---', '---'];

        return `
          <tr>
            <td style="border-bottom: ${borderStyle};text-align: center">${j++}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.item_no || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.item_name || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.uom_name || ''}</td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle};text-align: center">
              ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
            </td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle}; border-right: 1px solid black;text-align: center">
    ${item.po_qty ? parseFloat(item.po_qty) : ''}
  </td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black;text-align: center">${item.warranty_si_no || '---'}</td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black;text-align: center">${item.warranty_duration_days || '---'}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${formatDate(item.warranty_expiry_date) || '---'}</td>
          </tr>
        `;
      }).join('');

      const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
        const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
        const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

        return `
          <tr class="empty-row">
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}; border-right: 1px solid black">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          </tr>
        `;
      }).join('');

      let footerHTML = ``;
      if (section.isLast) {
        footerHTML += `

  <div style="margin-top: 10px; border-bottom: 1px solid black; padding-top: 2px; margin-bottom: 30px">
  <strong>Comments:</strong> ${reportData.narration || ''}
</div>
    <tfoot>
 
      <tr>
        <td colspan="8" style="padding-top: 20px; border: none !important;margin-top: 15px">
          <table width="100%" style="border: none; border-collapse: collapse;">
            <tr>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Prepared By</strong><br>
                ${reportData.buyer?.name || ''}
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Verified By</strong><br>
                [Verified Name]
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Approved By</strong><br>
                [Approved Name]
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Authorized By</strong><br>
                [Authorized Name]
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </tfoot>
  `;
      }

      return `
        <div class="tables-container">
          <div class="table-section">
           <table class="table table-outer-border table-container" cellspacing="0" cellpadding="5px"
      style="border: 1px solid black; border-collapse: collapse; margin-bottom: 15px;">
      <tbody>
        <tr>
          <!-- Left title section - keeps its right border -->
          <td colspan="4" style="vertical-align: middle; text-align: left; border-right: 1px solid black;">
            <div style="font-size: 17px;"><b>GOODS RECEIPT NOTE</b></div>
          </td>
          
          <!-- Right GRPO section - remove all borders -->
          <td colspan="4" style="vertical-align:top; border: none !important;">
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
                <td style="border: none !important;">: ${po_nos[0] || ''}</td>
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
      <th style="text-align:center; border-left:1px solid #000; border-right:none; border-bottom:none; vertical-align: middle;">SL NO</th>
      <th style="text-align:center; border-left:none; border-right:none; border-bottom:none; vertical-align: middle;">ITEM CODE</th>
      <th style="text-align:center; border-left:none; border-right:none; border-bottom:none; vertical-align: middle;">ITEM DESCRIPTION</th>
      <th style="text-align:center; border-left:none; border-right:none; border-bottom:none; vertical-align: middle;">UOM</th>
      <th style="text-align:center; border-left:none; border-right:none; border-bottom:none; vertical-align: middle;">QTY</th>
      <th style="text-align:center; border-left:none; border-right:1px solid #000; border-bottom:none; vertical-align: middle;">PO QTY</th>
      <th colspan="3" style="text-align:center; border:1px solid #000; vertical-align: middle;">WARRANTY</th>
    </tr>

    <!-- Sub-header Row -->
    <tr style="vertical-align: middle;">
      <!-- Empty space for first 6 columns -->
      <th colspan="6" style="border-left:1px solid #000; border-right:1px solid #000; border-top:none; border-bottom:none;"></th>
      
      <!-- WARRANTY sub-headers -->
      <th style="text-align:center; border:1px solid #000; border-top:none; vertical-align: middle;">Serial No</th>
      <th style="text-align:center; border:1px solid #000; border-top:none; vertical-align: middle;">Duration</th>
      <th style="text-align:center; border:1px solid #000; border-top:none; border-right:1px solid #000; vertical-align: middle;">Expiry Date</th>
    </tr>
  </thead>
  <tbody>
    ${itemsHTML}
    ${emptyRowsHTML}
  </tbody>
</table>

 ${footerHTML}
          </div>
          ${!section.isLast ? '<div class="new-page"></div>' : ''}
        </div>
      `;
    }).join('');

    // Full HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 40mm 10mm 40mm 10mm;
              }
              body {
                  font-family: Arial, sans-serif;
                  font-size: 11px;
                  margin: 0;
                  padding: 0;
              }
              .content {
                  margin: 50px 20px;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              table {
                  width: 100%;
                  border-collapse: collapse;
              }
              .table td, .table th {
                  padding: 5px;
                  border: 1px solid #000;
              }
              .table th {
                  background-color: #f2f2f2;
              }
              .text-right {
                  text-align: right;
              }
              .text-center {
                  text-align: center;
              }
              .tables-container {
                  width: 95%;
                  margin: 0 auto;
                  padding: 10px 0px 0px 0px ;
              }
              .new-page {
                  page-break-before: always;
              }
              .empty-row {
                  height: 20px;
              }
          </style>
      </head>
      <body>
          <div class="content">
              ${sectionsHTML}
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;

    // PDF options
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '40mm',
        bottom: '40mm',
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm',
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
        </div>`,
      },
      footer: {
        height: '25mm',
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
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_receipt.pdf');
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}


async function generatePurchaseCompareQuotationPDF1(req, res) {
  const document_id = req.body.document_id;
  const purchaseComparequote = await PurchaseComparequote.getById(document_id, req);
  if (purchaseComparequote) {
    const preferedBy = await Employee.getById(purchaseComparequote.prefered_by, req);
    purchaseComparequote.preferedBy = preferedBy;
    const enquiry = await PurchaseEnquiry.getById(purchaseComparequote.enquiry_id, req);
    purchaseComparequote.enquiry = enquiry;
    //const contactPersons = await BPContactPerson.getByBpId(purchaseComparequote.vendor_id);
    //vendor.contactPersons = contactPersons;
    const requestedBy = await Employee.getById(purchaseComparequote.requested_by, req);
    purchaseComparequote.requestedBy = requestedBy;

    // const items = await PurchaseComparequoteItems.getByInvoiceId(id, req);
    // for (let index = 0; index < items.length; index++) {
    //   const element = items[index];
    //   const items1 = await Items.getById(element.item_id, req);
    //   element.items = items1;
    // }
    // purchaseComparequote.items = items;
    const purchaseQuotation1 = await PurchaseComparequotationItems.getByInvoiceId(document_id, req);

    purchaseComparequote.enquiryQuotation = purchaseQuotation1;

    const enquiryItems = await PurchaseEnquiryItems.getByEnquiryId(purchaseComparequote.enquiry_id, req)
    purchaseComparequote.items = enquiryItems;
    const attachments_list = await Files.getByParentId('purchase_comparequote', document_id, req);
    purchaseComparequote.attachments_list = attachments_list;

    const branch_details = await Branch.getById(purchaseComparequote.branch_id, req);
    let company_details = {};
    if (branch_details) {
      company_details = await CompanyDetails.getById(branch_details.company_id, req);
    }
    purchaseComparequote.company = company_details;
  }

  const reportData = purchaseComparequote;
  console.log("reportData", reportData);

  const company = purchaseComparequote?.company;
  const headerImageUrl = company?.pdf_header_file;
  const footerImageUrl = company?.pdf_footer_file;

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

    let j = 1;
    const sectionsHTML = tableSections.map(section => {
      let itemsHTML = section.items.map((item, i) => {
        const isLastItemInSection = i === section.items.length - 1;
        let borderStyle = !section.isLast && isLastItemInSection ? "1px solid black" : "1px solid transparent";


        return `
          <tr>
            <td style="border-bottom: ${borderStyle};text-align: center">${j++}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.item_no || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.item_name || ''}</td>
            <td style="border-bottom: ${borderStyle};text-align: center">${item.uom_name || ''}</td>
            <td class="text-right" style="text-align: right; border-bottom: ${borderStyle};text-align: center">
              ${item.quantity ? parseFloat(item.quantity).toFixed(3) : '0.000'}
            </td>
          </tr>
        `;
      }).join('');

      const emptyRowsHTML = Array(section.emptyRows).fill().map((_, index) => {
        const shouldHaveBorder = section.isLast && index === section.emptyRows - 1;
        const borderStyle = shouldHaveBorder ? "1px solid black" : "1px solid transparent";

        return `
          <tr class="empty-row">
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
            <td style="border-bottom: ${borderStyle}">&nbsp;</td>
           
          </tr>
        `;
      }).join('');

      let footerHTML = ``;
      if (section.isLast) {
        footerHTML += `

  <div style="margin-top: 10px; border-bottom: 1px solid black; padding-top: 2px; margin-bottom: 30px">
  <strong>Comments:</strong> ${reportData.narration || ''}
</div>
    <tfoot>
 
      <tr>
        <td colspan="8" style="padding-top: 20px; border: none !important;margin-top: 15px">
          <table width="100%" style="border: none; border-collapse: collapse;">
            <tr>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Prepared By</strong><br>
                ${reportData.buyer?.name || ''}
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Verified By</strong><br>
                [Verified Name]
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Approved By</strong><br>
                [Approved Name]
              </td>
              <td width="25%" style="border: none !important; text-align: left; padding: 0;">
                <strong>Authorized By</strong><br>
                [Authorized Name]
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </tfoot>
  `;
      }

      return `
        <div class="tables-container">
          <div class="table-section">
              <div style="font-size: 17px; text-align:center;"><b>Comparsion Quotation</b></div>

                <div class=" col-sm-12 row item_contents">
                                            <div class="table-wrapper">
                                                <div class="frozen-column">
                                                    <table class="table table-bordered">
                                                        <thead>
                                                            <tr>
                                                                <th colspan="5">Enquiry / Supplier Details</th>
                                                            </tr>
                                                            <tr>
                                                                <th colspan="5">Payment Terms</th>
                                                            </tr>
                                                            <tr>
                                                                <th>#</th>
                                                                <th class="sticky-column">Item No</th>
                                                                <th class="sticky-column">Item Name</th>
                                                                <th class="sticky-column">UOM</th>
                                                                <th class="sticky-column">Qty</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                           ${itemsHTML}
                                                            <tr>
                                                                <td colspan="5" class="text-center;bold-font">TOTAL
                                                                </td>
                                                            </tr>
                                                            <tr>
                                                                <td colspan="5" class="text-center;bold-font">VAT
                                                                    (%):</td>
                                                            </tr>
                                                            <tr>
                                                                <td colspan="5" class="text-center;bold-font">AMOUNT
                                                                </td>
                                                            </tr>

                                                            <tr>
                                                                <td colspan="5" class="text-center;bold-font">
                                                                    Delivery</td>
                                                            </tr>
                                                            <tr *ngIf="model.items.length === 0">
                                                                <td colspan="5">&nbsp;</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>

                                                <div class="scrollable-content">

                                                    <table class="table table-bordered">
                                                        <thead>
                                                            <tr>
                                                                <!-- First header row: Vendor names -->

                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <th colspan="4" class="text-center">{{
                                                                        quote.name }}</th>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <!-- Second header row: Payment terms -->

                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <th colspan="4" class="text-center">{{
                                                                        quote.payment_term_name }}</th>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <!-- Third header row: Column headers for each vendor -->

                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <th>Qty</th>
                                                                    <th>Unit Price</th>
                                                                    <th>Total</th>
                                                                    <th class="text-center"><input type="radio"
                                                                            name="selectAllSuppliers"
                                                                            [checked]="isSupplierFullySelected(quote.id)"
                                                                            (change)="selectAllForSupplier(quote.id)"
                                                                            [disabled]="true">
                                                                    </th>
                                                                </ng-container>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            <!-- Assuming all quotes have the same items in the same order -->
                                                            <tr *ngFor="let item of getCommonItems(); let i = index">

                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <td class="text-right">{{
                                                                        quote.items[i].quantity | numberFormat }}
                                                                    </td>
                                                                    <td class="text-right"
                                                                        [ngClass]="{'highlight': quote.items[i].is_lowest_price === 'Yes'}">
                                                                        {{ quote.items[i].unit_price | numberFormat
                                                                        }}
                                                                    </td>
                                                                    <td class="text-right">{{ quote.items[i].total |
                                                                        numberFormat }}</td>
                                                                    <td> <input type="radio" name="item_{{item.id}}"
                                                                            [checked]="quote.items[i].is_approved"
                                                                            [disabled]="true"
                                                                            (change)="onQuoteApprovalChange(item.item_id, quote.id, $event)">
                                                                    </td>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <td></td>
                                                                    <td></td>
                                                                    <td class="text-right">{{ quote.gross_amount |
                                                                        numberFormat }}</td>
                                                                    <td></td>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <td></td>
                                                                    <td></td>
                                                                    <td class="text-right">{{ quote.tax |
                                                                        numberFormat}}</td>
                                                                    <td></td>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <td></td>
                                                                    <td></td>
                                                                    <td class="text-right">{{ quote.total |
                                                                        numberFormat}}</td>
                                                                    <td></td>
                                                                </ng-container>
                                                            </tr>
                                                            <tr>
                                                                <ng-container
                                                                    *ngFor="let quote of model.enquiryQuotation">
                                                                    <td></td>
                                                                    <td></td>
                                                                    <td class="text-right"> &nbsp;</td>
                                                                    <td></td>
                                                                </ng-container>
                                                            </tr>
                                                        </tbody>
                                                    </table>

                                                </div>
                                            </div>
                                        </div>
 
  

 ${footerHTML}
          </div>
          ${!section.isLast ? '<div class="new-page"></div>' : ''}
        </div>
      `;
    }).join('');

    // Full HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 40mm 10mm 40mm 10mm;
              }
              body {
                  font-family: Arial, sans-serif;
                  font-size: 11px;
                  margin: 0;
                  padding: 0;
              }
              .content {
                  margin: 50px 20px;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              table {
                  width: 100%;
                  border-collapse: collapse;
              }
              .table td, .table th {
                  padding: 5px;
                  border: 1px solid #000;
              }
              .table th {
                  background-color: #f2f2f2;
              }
              .text-right {
                  text-align: right;
              }
              .text-center {
                  text-align: center;
              }
              .tables-container {
                  width: 95%;
                  margin: 0 auto;
                  padding: 10px 0px 0px 0px ;
              }
              .new-page {
                  page-break-before: always;
              }
              .empty-row {
                  height: 20px;
              }
                  .table-wrapper {
  display: flex;
}

.frozen-column {
  flex: 0 0 auto;
  /* Fixed width */
}

.scrollable-content {
  flex: 1;
  /* Take remaining space */
  overflow-x: auto;
}

.table {
  border-collapse: collapse;
  width: 100%;
}


.table th {
  //background: #ccc;
  background-color: var(--table-header-background);
  color: var(--table-header-text-color);
  font-weight: bold;
  // box-shadow: 5px -3px 5px 0 rgba(0, 0, 0, 0.33);
}

.table th,
.table td {
  padding: 8px 16px;

  border: 1px solid #000;

}

.frozen-column .table {
  width: auto;
  /* Only as wide as its content */
}

.scrollable-content .table {
  width: 100%;
}

.btn-eye {
  padding: 0px 15px !important;
}

.table-success {
  background-color: #d1e7dd !important;
}

.bold-font {
  font-weight: bold;
}
          </style>
      </head>
      <body>
          <div class="content">
              ${sectionsHTML}
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;

    // PDF options
    const options = {
      format: 'A4',
      orientation: 'portrait',
      margin: {
        top: '40mm',
        bottom: '40mm',
        left: '10mm',
        right: '10mm',
      },
      header: {
        height: '18mm',
        contents: `<div style="text-align: center; font-size: 10px;">
          <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
        </div>`,
      },
      footer: {
        height: '25mm',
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
      res.setHeader('Content-Disposition', 'attachment; filename=purchase_receipt.pdf');
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}


async function generatePurchaseCompareQuotationPDF(req, res) {
  const document_id = req.body.document_id;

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
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';


    // Generate HTML
    const sectionsHTML = generateComparsionHTML(purchaseComparequote);


    // Full HTML
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 40mm 10mm 40mm 10mm;
              }
              body {
                  font-family: Arial, sans-serif;
                  font-size: 11px;
                  margin: 0;
                  padding: 0;
              }
              .content {
                  margin: 50px 20px;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              table {
                  width: 100%;
                  border-collapse: collapse;
              }
              .table td, .table th {
                  padding: 5px;
                  border: 1px solid #000;
              }
              .table th {
                  background-color: #f2f2f2;
              }
              .text-right {
                  text-align: right;
              }
              .text-center {
                  text-align: center;
              }
              .tables-container {
                  width: 95%;
                  margin: 0 auto;
                  padding: 10px 0px 0px 0px ;
              }
              .new-page {
                  page-break-before: always;
              }
              .empty-row {
                  height: 20px;
              }
                  .table-wrapper {
  display: flex;
}

.frozen-column {
  flex: 0 0 auto;
  /* Fixed width */
}

.scrollable-content {
  flex: 1;
  /* Take remaining space */
  overflow-x: auto;
}

.table {
  border-collapse: collapse;
  width: 100%;
}


.table th {
  //background: #ccc;
  background-color: var(--table-header-background);
  color: var(--table-header-text-color);
  font-weight: bold;
  // box-shadow: 5px -3px 5px 0 rgba(0, 0, 0, 0.33);
}

.table th,
.table td {
  padding: 8px 16px;

  border: 1px solid #000;

}

.frozen-column .table {
  width: auto;
  /* Only as wide as its content */
}

.scrollable-content .table {
  width: 100%;
}

.btn-eye {
  padding: 0px 15px !important;
}

.table-success {
  background-color: #d1e7dd !important;
}

.bold-font {
  font-weight: bold;
}

          </style>
      </head>
      <body>
          <div class="content">
              ${sectionsHTML}
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;
    // PDF options
    const options = {
      format: 'A4',
      orientation: 'landscape',
      margin: {
        top: '40mm',
        bottom: '30mm',
        left: '15mm',
        right: '15mm',
      },
      header: {
        height: '18mm',
        contents: `<div style="text-align: center;">
           <img src="data:image/png;base64,${headerImage}" style="width: 95%; height: 100px;" />
        </div>`,
      },
      footer: {
        height: '25mm',
        contents: `<div style="text-align: center; font-size: 10px;">
          <div style="text-align: right;">Page {{page}} of {{pages}}</div>
          <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
        </div>`,
      },
    };

    // Generate PDF
    pdf.create(html, options).toBuffer((err, buffer) => {
      if (err) {
        console.error('PDF generation error:', err);
        return res.status(500).send('Failed to generate PDF');
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=compare_quotation_${document_id}.pdf`);
      res.send(buffer);
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

function generateComparsionHTML1(data) {
  // Generate vendor headers
  const vendorHeaders = data.enquiryQuotation.map(quote => `
    <th colspan="3" style="text-align: center">${quote.name || 'N/A'}</th>
  `).join('');

  // Generate payment terms
  const paymentTerms = data.enquiryQuotation.map(quote => `
    <th colspan="3" style="text-align: center">${quote.payment_term_name || 'N/A'}</th>
  `).join('');

  // Generate item rows
  const itemRows = data.items.map((item, i) => {
    const itemCells = data.enquiryQuotation.map(quote => {
      const quoteItem = quote.items[i] || {};
      return `
       
        <td style="text-align: right">${quoteItem.unit_price || '0.00'}</td>
        <td style="text-align: right">${quoteItem.total || '0.00'}</td>
        <td style="text-align: center">
          <input type="radio" name="item_${item.id}" ${quoteItem.is_approved ? 'checked' : ''} disabled>
        </td>
      `;
    }).join('');

    return `
      <tr>
        <td style="text-align: center">${i + 1}</td>
        <td style="text-align: center">${item.item_no || ''}</td>
        <td style="text-align: left">${item.item_name || ''}</td>
        <td style="text-align: center">${item.uom_name || ''}</td>
        <td style="text-align: center">${item.quantity || '0.000'}</td>
        ${itemCells}
      </tr>
    `;
  }).join('');


  // Calculate totals
  const totals = data.enquiryQuotation.map(quote => ({
    gross: quote.gross_amount || 0,
    tax: quote.tax || 0,
    total: quote.total || 0,
    delivery: quote.delivery_terms || 'N/A'
  }));

  // Generate total rows
  const totalRows = `
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">TOTAL</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.gross.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">VAT (%):</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.tax.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">AMOUNT</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.total.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">Delivery</td>
      ${totals.map(t => `
        <td colspan="3" style="text-align: center;">${t.delivery}</td>
      `).join('')}
    </tr>
  `;


  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 5px; border: 1px solid #000; }
        th { background-color: #f2f2f2; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .bold { font-weight: bold; }
        .signature-table { width: 100%; margin-top: 50px; }
        .signature-table td { border: none; padding: 5px; }
      </style>
    </head>
    <body>
      <h2 style="text-align: center">Compare Quotation</h2>
      
      <div style="margin-bottom: 20px;">
        <table>
          <tr>
            <td><strong>Document No:</strong> ${data.comparequote_no || ''}</td>
            <td><strong>Date:</strong> ${data.document_date || ''}</td>
          </tr>
          <tr>
            <td><strong>Enquiry No:</strong> ${data.enquiry?.enquiry_no || ''}</td>
            <td><strong>Status:</strong> ${data.status || ''}</td>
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
            <th colspan="5">Payment Terms</th>
            ${paymentTerms}
          </tr>
          <tr>
            <th>#</th>
            <th>Item No</th>
            <th>Item Name</th>
            <th>UOM</th>
            <th>Qty</th>
            ${data.enquiryQuotation.map(() => `
              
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

function generateComparsionHTML(data) {
  // Page dimensions for landscape
  // const PAGE_HEIGHT_MM = 160; // A4 landscape height
  // const HEADER_HEIGHT_MM = 40;
  // const FOOTER_HEIGHT_MM = 30;
  // const CONTENT_HEIGHT_MM = PAGE_HEIGHT_MM - HEADER_HEIGHT_MM - FOOTER_HEIGHT_MM;
  // const ROW_HEIGHT_MM = 5; // Adjust based on your row content
  // const ITEMS_PER_PAGE = Math.floor((CONTENT_HEIGHT_MM - 10) / ROW_HEIGHT_MM);
  // const TOTAL_PAGES = Math.ceil(data.items.length / ITEMS_PER_PAGE)
  // Generate vendor headers and payment terms (same as before)
  const vendorHeaders = data.enquiryQuotation.map(quote => `
    <th colspan="3" style="text-align: center">${quote.name || 'N/A'}</th>
  `).join('');

  const paymentTerms = data.enquiryQuotation.map(quote => `
    <th colspan="3" style="text-align: center">${quote.payment_term_name || 'N/A'}</th>
  `).join('');

  // Page dimensions for landscape
  const PAGE_HEIGHT_MM = 160; // A4 landscape height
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
      <div class="page-break"></div>
      <table class="item-table">
      <thead>
        <tr>
          <th colspan="5">Item Details (Page ${currentPage}/${TOTAL_PAGES})</th>
          ${vendorHeaders}
        </tr>
        <tr>
          <th>#</th>
          <th>Item No</th>
          <th>Item Name</th>
          <th>UOM</th>
          <th>Qty</th>
          ${data.enquiryQuotation.map(() => `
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
      <td style="text-align: right">${quoteItem.unit_price || '0.00'}</td>
      <td style="text-align: right">${quoteItem.total || '0.00'}</td>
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
    delivery: quote.delivery_terms || 'N/A'
  }));

  // Generate total rows
  const totalRows = `
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">TOTAL</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.gross.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">VAT (%):</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.tax.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">AMOUNT</td>
      ${totals.map(t => `
        <td colspan="2" style="text-align: right; font-weight: bold;">${t.total.toFixed(2)}</td>
        <td></td>
      `).join('')}
    </tr>
    <tr>
      <td colspan="5" style="text-align: center; font-weight: bold;">Delivery</td>
      ${totals.map(t => `
        <td colspan="3" style="text-align: center;">${t.delivery_period}</td>
      `).join('')}
    </tr>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 5px; border: 1px solid #000; }
        th { background-color: #f2f2f2; }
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
          margin-top: 40mm;
          margin-bottom: 30mm;
        }
      </style>
    </head>
    <body>
      <h2 style="text-align: center">Compare Quotation</h2>
      
      <div style="margin-bottom: 20px;">
        <table>
          <tr>
            <td><strong>Document No:</strong> ${data.comparequote_no || ''}</td>
            <td><strong>Date:</strong> ${data.document_date || ''}</td>
          </tr>
          <tr>
            <td><strong>Enquiry No:</strong> ${data.enquiry?.enquiry_no || ''}</td>
            <td><strong>Status:</strong> ${data.status || ''}</td>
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
            <th colspan="5">Payment Terms</th>
            ${paymentTerms}
          </tr>
          <tr>
            <th>#</th>
            <th>Item No</th>
            <th>Item Name</th>
            <th>UOM</th>
            <th>Qty</th>
            ${data.enquiryQuotation.map(() => `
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


/////////////Job Transmittal/////////////

// async function generateJobTransmittalPDF(req, res) {
//   try {
//     const document_id = req.body.document_id;
//     console.log("document_id", document_id);

//     const shift = await JobTransmittal.getById(document_id, req);
//     if (!shift) {
//       return res.status(404).json({ status: 'error', message: 'JobTransmittal not found' });
//     }

//     // Process the data (same as before)
//     shift.sales_order_revision_id = shift.sales_order_revision_id ? shift.sales_order_revision_id.split(",") : [];
//     const sales_order_revision = await SalesOrder.getByIdRevisionIds(1,[1,1,1], req);
//     shift.sales_order_revision = sales_order_revision || [];
    
//     const customer = await BusinessPartner.getById(shift.client_id, req);
//     if (customer) {
//       const contactPersons = await BPContactPerson.getByBpId(shift.client_id, req);
//       if (contactPersons) {
//         customer.contactPersons = contactPersons;
//       }
//       shift.client_name = customer.name;
//     }
    
//     const bp_project = await BpProject.getById(shift.job_id, req);
//     if (bp_project) {
//       shift.job = bp_project;
//       shift.job_name = bp_project?.name;
//       shift.job_code = bp_project?.code;
//     }
    
//     const main_contractor = await BusinessPartner.getById(shift.main_contractor_id, req);
//     if (main_contractor) {
//       const main_contactPersons = await BPContactPerson.getByBpId(shift.main_contractor_id, req);
//       if (main_contactPersons) {
//         main_contractor.contactPersons = main_contactPersons;
//       }
//     }
//     shift.main_contractor = main_contractor || {};
//     shift.main_contractor_name = main_contractor?.name || '';
    
//     const consultant = await Employee.getById(shift.consultant_id, req);
//     if (consultant) {
//       shift.consultant = consultant;
//     }
    
//     const estimatedBy = await Employee.getById(shift.estimated_by, req);
//     shift.estimatedBy = estimatedBy;
    
//     const project_manager = await Employee.getById(shift.project_manager_id, req);
//     shift.project_manager = project_manager;
    
//     const planned_engineer = await Employee.getById(shift.planned_engineer_id, req);
//     shift.planned_engineer = planned_engineer;
    
//     shift.job_details = await JobTransmittalItems.getByParentId(shift.id, shift.revision_id, req);
    
//     const preparedBy = await Employee.getById(shift.prepared_by, req);
//     shift.preparedBy = preparedBy;
    
//     const notedBy = await Employee.getById(shift.noted_by, req);
//     shift.notedBy = notedBy;
    
//     const approvedBy = await Employee.getById(shift.approved_by, req);
//     shift.approvedBy = approvedBy;
    
//     const sales_order = await SalesOrder.getById(shift.sales_order_id, req);
//     shift.sales_order = sales_order;
    
//     const branch = await Branch.getById(shift.branch_id, req);
//     shift.branch = branch;

//     // Get company details for header/footer
//     const branch_details = await Branch.getById(shift.branch_id, req);
//     let company_details = {};
//     if (branch_details) {
//       company_details = await CompanyDetails.getById(branch_details.company_id, req);
//     }
//     shift.company = company_details;

//     const reportData = shift;

//     // Get header and footer images
//     const company = reportData?.company;
//     const headerImageUrl = company?.pdf_header_file;
//     const footerImageUrl = company?.pdf_footer_file;

//     let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
//     let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

//     // Calculate height for job details section
//     const maxHeight = 200; // Maximum height for job details section
//     const rowHeight = 10; // Approximate height per row
//     const visibleRows = Math.floor(maxHeight / rowHeight);
//     const hasMoreRows = reportData.job_details && reportData.job_details.length > visibleRows;

//     // Generate HTML for Job Details table
//     const jobDetailsHTML = reportData.job_details && reportData.job_details.length > 0 ? 
//       reportData.job_details.slice(0, visibleRows).map((item, index) => `
//         <tr style="height: ${rowHeight}px;">
//           <td style="text-align: center;">${index + 1}</td>
//           <td>${item.division_code || ''}</td>
//           <td>${item.division_name || ''}</td>
//           <td>${item.department || ''}</td>
//           <td style="text-align: right;">${item.contract_value || ''}</td>
//           <td style="text-align: right;">${item.estimate_value || ''}</td>
//           <td>${item.remarks || ''}</td>
//           <td style="text-align: right;">${item.prev_revised_amount || ''}</td>
//         </tr>
//       `).join('') : `
//         <tr style="height: ${rowHeight}px;">
//           <td colspan="8" style="text-align: center;">No job details available</td>
//         </tr>
//       `;

//     // Full HTML with updated styling
//     const html = `
//       <!DOCTYPE html>
//       <html>
//       <head>
//           <style>
//               @page {
//                   margin: 0;
//               }
//               body {
//                   font-family: Helvetica, Calibri, Arial, sans-serif;
//                   font-size: 11.5px;
//                   margin: 0;
//                   padding: 0;
//               }
//               .header, .footer {
//                   width: 100%;
//                   text-align: center;
//               }
//               .header img, .footer img {
//                   width: 100%;
//                   height: auto;
//               }
//               .content {
//                   margin: 0 20px;
//                   padding-top: 10px;
//               }
//           .header-container {
//             height: 15mm; /* Reduced header space */
//             margin-bottom: 1mm; /* Space after header */
//         }
//         .title {
//             text-align: center;
//             font-size: 14px;
//             font-weight: bold;
//             margin: 1mm 0 1mm 0; /* Compact margins */
//             text-transform: uppercase;
//         }

//               .header-info {
//                  border: 1px solid #000;
//                  padding: 10px;
//                  margin-bottom: 15px;

//               }
//               .info-table {
//                   width: 100%;
//                   border-collapse: collapse;
//                   margin-bottom: 10px;
//               }
//               .info-table td {
//                   padding: 3px 5px;
//                   vertical-align: top;
//               }
//               .info-table .label {
//                   width: 30%;
//                   font-weight: bold;
//               }
//               .job-details-container {
//                   height: ${maxHeight}px;
//                   overflow: hidden;
//                   position: relative;
//                   margin-bottom: 10px;
//               }
//               .job-details-table {
//                   width: 100%;
//                   border-collapse: collapse;
//                   border: 1px solid #000;
//               }
//               .job-details-table th, .job-details-table td {
//                   padding: 3px 5px;
//                   border-right: 1px solid #000;
//                   border-bottom: 1px solid #000;
//               }
//               .job-details-table th {
//                   background-color: #f2f2f2;
//                   text-align: center;
//               }
//               .job-details-table tr:last-child td {
//                   border-bottom: 1px solid #000;
//               }
//               .section-title {
//                   font-weight: bold;
//                   margin: 10px 0 5px 0;
//               }
//               .footer-notes {
//                   margin-top: 10px;
//                   font-style: italic;
//               }
//               .more-rows-notice {
//                   text-align: center;
//                   font-style: italic;
//                   padding: 5px;
//                   background-color: #f2f2f2;
//                   border: 1px solid #ddd;
//                   border-top: none;
//               }
 
 
 
//               .terms-box {
//                   border: 1px solid #000;
//                   min-height: 50px;
//                   padding: 5px;
//                   margin-bottom: 10px;
//               }


//               .more-rows-notice {
//                   text-align: center;
//                   font-style: italic;
//                   padding: 5px;
//                   background-color: #f2f2f2;
//                   border: 1px solid #ddd;
//                   border-top: none;
//               }
//           </style>
//       </head>
//       <body>
//           <div class="content">
//              <div class="header-container"></div> 
//     <div class="title">JOB TRANSMITTAL</div>
              
//               <!-- Header Information with top and bottom borders -->
//               <div class="header-info">
//                   <table class="info-table">
//                       <tr>
//                           <td class="label">Location</td>
//                           <td>: ${reportData.location || ''}</td>
//                           <td class="label">Consultant</td>
//                           <td>: ${reportData.consultant?.name || 'Sunil Pillai'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Project Code</td>
//                           <td>: ${reportData.job_code || 'PKJ00001'}</td>
//                           <td class="label">Contact Person</td>
//                           <td>: ${reportData.consultant?.contactPersons?.[0]?.name || ''}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Project Name</td>
//                           <td>: ${reportData.job_name || 'Project1'}</td>
//                           <td class="label">Enquiry No</td>
//                           <td>: ${reportData.enquiry_no || ''}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Customer Name</td>
//                           <td>: ${reportData.client_name || 'DUMMY'}</td>
//                           <td class="label">Estimate No</td>
//                           <td>: ${reportData.estimate_no || '12'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Department</td>
//                           <td>: ${reportData.department || ''}</td>
//                           <td class="label">Estimate Value</td>
//                           <td>: ${reportData.estimate_value || '10'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Main Contractor</td>
//                           <td>: ${reportData.main_contractor_name || 'DUMMY'}</td>
//                           <td class="label">Estimated By</td>
//                           <td>: ${reportData.estimatedBy?.name || 'Salium Aly'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Contact Person</td>
//                           <td>: ${reportData.main_contractor?.contactPersons?.[0]?.name || ''}</td>
//                           <td class="label">Payment Terms</td>
//                           <td>: ${reportData.payment_terms || ''}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">No</td>
//                           <td>: ${reportData.no || ''}</td>
//                           <td class="label">Contract Value in OMR</td>
//                           <td>: ${reportData.contract_value || '90'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Document Date</td>
//                           <td>: ${formatDate(reportData.document_date || 'Jul 9, 2025')}</td>
//                           <td class="label">Contract Status</td>
//                           <td>: ${reportData.contract_status || ''}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Project Manager</td>
//                           <td>: ${reportData.project_manager?.name || 'Bala Bala'}</td>
//                           <td class="label">Start Date</td>
//                           <td>: ${formatDate(reportData.start_date || 'Jun 30, 2025')}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Other Dept. Involved</td>
//                           <td>: ${reportData.other_dept_involved || 'no'}</td>
//                           <td class="label">End Date</td>
//                           <td>: ${formatDate(reportData.end_date || 'Aug 20, 2025')}</td>
//                       </tr>
//                       <tr>
//                           <td class="label">Sales Order Ref</td>
//                           <td>: ${reportData.sales_order_ref || ''}</td>
//                           <td class="label">Contract Duration</td>
//                           <td>: ${reportData.contract_duration || '2'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label"></td>
//                           <td></td>
//                           <td class="label">To Be Finalized By</td>
//                           <td>: ${reportData.to_be_finalized_by || ''}</td>
//                       </tr>
//                       <tr>
//                           <td class="label"></td>
//                           <td></td>
//                           <td class="label">Planned Engineer</td>
//                           <td>: ${reportData.planned_engineer?.name || 'Alan Joseph'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label"></td>
//                           <td></td>
//                           <td class="label">Branch</td>
//                           <td>: ${reportData.branch?.name || 'HSC'}</td>
//                       </tr>
//                       <tr>
//                           <td class="label"></td>
//                           <td></td>
//                           <td class="label">Revision</td>
//                           <td>: ${reportData.revision || ''}</td>
//                       </tr>
//                   </table>
//               </div>
              
//               <div class="section-title">Details of Jobs & Sub-jobs</div>
              
//                            <div class="job-details-container">
//                   <table class="job-details-table">
//                       <thead>
//                           <tr>
//                               <th style="width: 5%;">#</th>
//                               <th style="width: 10%;">Division Code</th>
//                               <th style="width: 20%;">Division Name</th>
//                               <th style="width: 15%;">Department</th>
//                               <th style="width: 15%;">Contract Value</th>
//                               <th style="width: 15%;">Estimate Value</th>
//                               <th style="width: 15%;">Remarks</th>
//                               <th style="width: 5%;">Prev. Revised Amount</th>
//                           </tr>
//                       </thead>
//                       <tbody>
//                           ${jobDetailsHTML}
//                       </tbody>
//                   </table>
//                   ${hasMoreRows ? `<div class="more-rows-notice">... more items not shown ...</div>` : ''}
//               </div>
              
//               <!-- Terms and Conditions Box -->
//               <div class="terms-box">
//                   <strong>Terms and Conditions:</strong>
//                   <div>${reportData.terms_conditions || ''}</div>
//               </div>
              
//               <!-- Signature Rows -->
//    <table width="100%" cellspacing="0" cellpadding="0" border="0" style="border: 1px solid #000;">
//   <tr>
//     <td width="33%" align="center" style="padding: 10px;">
//       <strong>Prepared By</strong><br>
//       ${reportData.preparedBy?.name || '&nbsp;'}
//     </td>
//     <td width="34%" align="center" style="border-left: 1px solid #ddd; border-right: 1px solid #ddd; padding: 10px;">
//       <strong>Noted By</strong><br>
//       ${reportData.notedBy?.name || '&nbsp;'}
//     </td>
//     <td width="33%" align="center" style="padding: 10px;">
//       <strong>Approved By</strong><br>
//       ${reportData.approvedBy?.name || '&nbsp;'}
//     </td>
//   </tr>
// </table>
//           </div>
//       </body>
//       </html>
//       <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
//       <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
//     `;

//     // PDF options with adjusted header margin
//     const options = {
//          format: 'A4',
//     margin: {
//         top: '10mm',  // Reduced top margin
//     },
//     header: {
//         height: '15mm', // Compact header height
//         contents: `
//             <div style="
//                 text-align: center;
//                 padding-top: 2mm; /* Minimal padding */
//                 height: 15mm;
                
//             ">
//                 <img src="data:image/png;base64,${headerImage}" 
//                      style="
//                          width: 100%; 
//                          height: auto;
//                          max-height: 20mm; /* Constrain image height */
//                      " />
//             </div>`,
//     },
//       footer: {
//         height: '25mm',
//         contents: `<div style="text-align: center; font-size: 10px;">
//           <div style="text-align: right;">Page {{page}} of {{pages}}</div>
//           <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
//         </div>`,
//       },
//     };

//     pdf.create(html, options).toBuffer((err, buffer) => {
//       if (err) {
//         return res.status(500).send('Failed to generate PDF');
//       }

//       res.setHeader('Content-Type', 'application/pdf');
//       res.setHeader('Content-Disposition', `attachment; filename=JobTransmittal_${document_id}.pdf`);
//       res.setHeader('Content-Length', buffer.length);
//       res.end(buffer);
//     });
//   } catch (error) {
//     console.error('Error generating PDF:', error);
//     res.status(500).json({ error: 'Failed to generate PDF' });
//   }
// }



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

    // Get header and footer images
    const company = reportData?.company;
    const headerImageUrl = company?.pdf_header_file;
    const footerImageUrl = company?.pdf_footer_file;

    let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
    let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

    
    const maxHeight = 200; 
    const rowHeight = 15; 
    const visibleRows = Math.floor(maxHeight / rowHeight);
    const totalItems = reportData.job_details ? reportData.job_details.length : 0;
    const emptyRowsNeeded = Math.max(0, visibleRows - totalItems);

    // Generate HTML for Job Details table
    // const jobDetailsHTML = reportData.job_details && reportData.job_details.length > 0 ? 
    //   reportData.job_details.map((item, index) => `
    //     <tr style="height: ${rowHeight}px;">
    //       <td style="text-align: center;">${index + 1}</td>
    //       <td>${item.division_code || ''}</td>
    //       <td>${item.division_name || ''}</td>
    //       <td>${item.department || ''}</td>
    //       <td style="text-align: right;">${item.contract_value || ''}</td>
    //       <td style="text-align: right;">${item.estimate_value || ''}</td>
    //       <td>${item.remarks || ''}</td>
    //       <td style="text-align: right;">${item.prev_revised_amount || ''}</td>
    //     </tr>
    //   `).join('') : `
    //     <tr style="height: ${rowHeight}px;">
    //       <td colspan="8" style="text-align: center;">No job details available</td>
    //     </tr>
    //   `;

    const jobDetailsHTML = reportData.job_details && reportData.job_details.length > 0 ? 
  reportData.job_details.map((item, index) => {
    const isLastDataRow = index === reportData.job_details.length - 1;
    const borderBottomStyle = isLastDataRow ? 'border-bottom: none;' : 'border-bottom: 1px solid #000;';
    return `
      <tr style="height: ${rowHeight}px;">
        <td style="text-align: center; ${borderBottomStyle}">${index + 1}</td>
        <td style="${borderBottomStyle}">${item.division_code || ''}</td>
        <td style="${borderBottomStyle}">${item.division_name || ''}</td>
        <td style="${borderBottomStyle}">${item.department || ''}</td>
        <td style="text-align: right; ${borderBottomStyle}">${item.contract_value || ''}</td>
        <td style="text-align: right; ${borderBottomStyle}">${item.estimate_value || ''}</td>
        <td style="${borderBottomStyle}">${item.remarks || ''}</td>
        <td style="text-align: right; ${borderBottomStyle}">${item.prev_revised_amount || ''}</td>
      </tr>
    `;
  }).join('') : `
    <tr style="height: ${rowHeight}px;">
      <td colspan="8" style="text-align: center;">No job details available</td>
    </tr>
  `;


    // Generate empty rows HTML
    const emptyRowsHTML = Array(emptyRowsNeeded).fill().map((_, index) => {
      const isLastRow = index === emptyRowsNeeded - 1;
      const borderStyle = isLastRow ? "1px solid black" : "1px solid transparent";
      
      return `
        <tr style="height: ${rowHeight}px;">
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
          <td style="border-bottom: ${borderStyle}">&nbsp;</td>
        </tr>
      `;
    }).join('');

   
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <style>
              @page {
                  margin: 0;
              }
              body {
                  font-family: Helvetica, Calibri, Arial, sans-serif;
                  font-size: 11.5px;
                  margin: 0;
                  padding: 0;
              }
              .header, .footer {
                  width: 100%;
                  text-align: center;
              }
              .header img, .footer img {
                  width: 100%;
                  height: auto;
              }
              .content {
                  margin: 0 20px;
                  padding-top: 10px;
              }
              .header-container {
                  height: 15mm; /* Reduced header space */
                  margin-bottom: 1mm; /* Space after header */
              }
              .title {
                  text-align: center;
                  font-size: 14px;
                  font-weight: bold;
                  margin: 1mm 0 1mm 0; /* Compact margins */
                  text-transform: uppercase;
              }
              .header-info {
                  border: 1px solid #000;
                  padding: 10px;
                  margin-bottom: 15px;
              }
              .info-table {
                  width: 100%;
                  border-collapse: collapse;
                  margin-bottom: 10px;
              }
              .info-table td {
                  padding: 3px 5px;
                  vertical-align: top;
              }
              .info-table .label {
                  width: 30%;
                  font-weight: bold;
              }
              .job-details-container {
                  min-height: ${maxHeight}px;
                  position: relative;
                  margin-bottom: 10px;
              }
              .job-details-table {
                  width: 100%;
                  border-collapse: collapse;
                  border: 1px solid #000;
              }
            .job-details-table th {
    padding: 3px 5px;
    border-right: 1px solid #000;
    border-bottom: 1px solid #000;
    background-color: #f2f2f2;
    text-align: center;
}

.job-details-table td {
    padding: 3px 5px;
    border-right: 1px solid #000;
}

.job-details-table tr:not(:last-child) td {
    border-bottom: 1px solid #000;
}
              .section-title {
                  font-weight: bold;
                  margin: 10px 0 5px 0;
              }
              .footer-notes {
                  margin-top: 10px;
                  font-style: italic;
              }
              .more-rows-notice {
                  text-align: center;
                  font-style: italic;
                  padding: 5px;
                  background-color: #f2f2f2;
                  border: 1px solid #ddd;
                  border-top: none;
              }
              .terms-box {
                  border: 1px solid #000;
                  min-height: 50px;
                  padding: 5px;
                  margin-bottom: 10px;
              }
              .signature-table {
                  width: 100%;
                  border-collapse: collapse;
                  border: 1px solid #000;
              }
              .signature-table td {
                  padding: 10px;
                  text-align: center;
                  border-right: 1px solid #ddd;
              }
              .signature-table td:last-child {
                  border-right: none;
              }
          </style>
      </head>
      <body>
          <div class="content">
              <div class="header-container"></div> 
              <div class="title">JOB TRANSMITTAL</div>
              
              <!-- Header Information with top and bottom borders -->
              <div class="header-info">
                  <table class="info-table">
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
              </div>
              
              <div class="section-title">Details of Jobs & Sub-jobs</div>
              
              <div class="job-details-container">
                  <table class="job-details-table">
                      <thead>
                          <tr>
                              <th style="width: 5%;">#</th>
                              <th style="width: 10%;">Division Code</th>
                              <th style="width: 20%;">Division Name</th>
                              <th style="width: 15%;">Department</th>
                              <th style="width: 15%;">Contract Value</th>
                              <th style="width: 15%;">Estimate Value</th>
                              <th style="width: 15%;">Remarks</th>
                              <th style="width: 5%;">Prev. Revised Amount</th>
                          </tr>
                      </thead>
                      <tbody>
                          ${jobDetailsHTML}
                          ${emptyRowsHTML}
                      </tbody>
                  </table>
              </div>
              
              <!-- Terms and Conditions Box -->
              <div class="terms-box">
                  <strong>Terms and Conditions:</strong>
                  <div>${reportData.terms_conditions || ''}</div>
              </div>
              
              <!-- Signature Rows -->
              <table class="signature-table">
                  <tr>
                      <td width="33%">
                          <strong>Prepared By</strong><br>
                          ${reportData.preparedBy?.name || '&nbsp;'}
                      </td>
                      <td width="34%">
                          <strong>Noted By</strong><br>
                          ${reportData.notedBy?.name || '&nbsp;'}
                      </td>
                      <td width="33%">
                          <strong>Approved By</strong><br>
                          ${reportData.approvedBy?.name || '&nbsp;'}
                      </td>
                  </tr>
              </table>
          </div>
      </body>
      </html>
      <img src="data:image/png;base64,${headerImage}" style="width: 90%; height: auto;display:none" />
      <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
    `;

    // PDF options with adjusted header margin
    const options = {
      format: 'A4',
      margin: {
          top: '10mm',  
      },
      header: {
          height: '15mm', 
          contents: `
              <div style="
                  text-align: center;
                  padding-top: 2mm; 
                  height: 15mm;
              ">
                  <img src="data:image/png;base64,${headerImage}" 
                       style="
                           width: 100%; 
                           height: auto;
                           max-height: 20mm; 
                       " />
              </div>`,
      },
      footer: {
        height: '25mm',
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
      res.setHeader('Content-Disposition', `attachment; filename=JobTransmittal.pdf`);
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

module.exports = {

  generatePurchaseOrderPDF,
  generateReturnPDF,
  generateSalesInvoicePDF,
  generateSalesOrderPDF,
  generateSalesDeliveryPDF,
  generatePurchaseReceiptPDF,
  generatePurchaseInvoicePDF,
  generatePurchaseIndentPDF,
  generatePurchaseEnquiryPDF,
  generatePurchaseCompareQuotationPDF,
  generateJobTransmittalPDF
};
