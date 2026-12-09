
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
const IncoTerms = require('../models/IncoTerms');
const PurchaseReason = require('../models/PurchaseReason');
const { createCanvas } = require('canvas');
const CostcenterCategory = require('../models/CostcenterCategory');
const CostProfitCenter = require('../models/CostProfitCenter');
const CostHead = require('../models/CostHead');
const Position = require('../models/Position');
const PayElement = require('../models/PayElement');
const Leave = require('../models/Leave');
const BranchDetails = require('../models/BranchDetails');
const Source = require('../models/Source');
const EnquiryProductCode = require("../models/enquiryProductCode");
const States = require("../models/State");
const City = require("../models/City");
require('dotenv').config();

const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      //const price_list = await PaymentTerm.getAllDropDown();
       const leave_list = await Leave.getAll(req);
      const costcenter_category_list = await CostcenterCategory.getAllDropDown(req);
      const period_indicator_list = await PeriodIndicator.getAll(req);
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      // const cost_center_list = await CostProfitCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('All', req);
      const location_list = await Location.getAllDropDown(req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      let chartAccountData = [1, 2, 3, 4, 5, 6, 7, 8];
      //let chartAccounts = await ChartAccount.getTreeById(chartAccountData, req); 
      let chartAccounts = await ChartAccount.getAll(req);
      const input_taxgroup_list = await TaxGroups.getAllDropDown('All', req);
      const output_taxgroup_list = await TaxGroups.getAllDropDown('All', req);
      const currency_list = await Currency.getAllDropDown(req);
      const department_list = await Department.getAllDropDown(req);
      const position_list = await Position.getAllDropDown(req);
      const item_groups_list = await ItemGroups.getAllDropDown(req);

      const source_list = await Source.getAllDropDown(req);
      const enquiry_product_code_list = await EnquiryProductCode.fetchEnquiryProductCodeDropdown(req);
      // chartAccounts = await Promise.all(chartAccounts.map(async item => {
      //   await assignLevels(item, 1); // Start with level 1 for the root nodes
      //   return item;
      // }));
      const serial_document_list = await MenuSettings.getBySerialNo(req);


      const result9 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from price_list as a where is_active=1`
        );
      const price_list = result9.recordset;


      const result27 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from issue_method as a where is_active=1`
        );
      const issue_method_list = result27.recordset;

      const country_list = await Country.getAllDropDown(req);
      const state_list = await States.getAllDropDown(req);
      const city_list = await City.getAllDropDown(req);

      const document_category_list = await DocumentCategory.getAll(req);
      for (let index = 0; index < document_category_list.length; index++) {
        const element = document_category_list[index];
        element.children = await MenuSettings.getByCategoryId(element.id, req);
      }

      const users_list = await User.getAllDropDown(req);
      const emp_list = await Employee.getAllDropDown(req);
      const machine_category_list = await MachineCategory.getAllDropDown(req);
      const chartaccount_list = chartAccounts;
      const emp_type_list = await EmployeeType.getAllDropDown(req);
      const holiday_list = await HolidayItem.getAll(req);
      const payroll_setup = await PayrollSetup.getAll(req);
      const type_list = await Types.getAllDropDown(req);
      const division_list = await Divisions.getAllDropDown(req);
      const project_list = await BpProject.getAllDropDown(req);
      const vehicle_category_list = await VehicleCategory.getAllDropDown(req);
      const payperiod_list = await PayPeriod.getAllDropDown(req);
      const bank_list = await Bank.getAllDropDown(req);
      const branch_list = await Branch.getAllDropDown(req);
      const incoterm_list = await IncoTerms.getAllDropDown(req);
      const reason_list = await PurchaseReason.getAllDropDown(req);
      const company_list = await CompanyDetails.getAllDropDown(req);
      //const fixed_asset_id = await ItemGroups.getByName('Fixed Asset');
      const userId = req.user.id;
      const userbranch_list = await UsersBranch.getDropdownByUserId(userId, req);
      const certifiacte_list = await Certificate.getAll(req);
      // console.log("fixed_asset_id:",fixed_asset_id);


      const result28 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name from parameter_type  where is_active=1`
        );
      const parameter_type_list = result28.recordset;
      const cost_heads_list = await CostHead.getBySelected(req);

      const result29 = await (await getConnection(req))
        .request()
        .query(
          `SELECT id, name, type from pay_element_type as a where is_active=1`
        );
      const pay_element_type = result29.recordset;
      const type_pay_element_list = pay_element_type.reduce((acc, item) => {
        const key = item.type === 'Addition' ? 'Additions' : 'Deductions';
        if (!acc[key]) acc[key] = [];
        acc[key].push(item.name);
        return acc;
      }, {});

      const addition_account = await PayElement.getAllDropDown('Additions',req);
      const deduction_account = await PayElement.getAllDropDown('Deductions',req);
      const branchshowroom_list = await BranchDetails.getAllDropDown(req);
      var data = {
        branchshowroom_list,
        leave_list,
        addition_account,
        deduction_account,
        type_pay_element_list,
        cost_heads_list,
        parameter_type_list,
        costcenter_category_list,
        company_list,
        branch_list,
        incoterm_list,
        reason_list,
        certifiacte_list,
        userbranch_list,
        //  fixed_asset_id,
        serial_document_list,
        bank_list,
        payperiod_list,
        project_list,
        division_list,
        type_list,
        vehicle_category_list,
        payroll_setup,
        holiday_list,
        emp_type_list,
        document_category_list,
        department_list,
        position_list,
        currency_list,
        country_list,
        state_list,
        city_list,
        price_list,
        location_list,
        chartaccount_list,
        warehouse_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        tax_group_list,
        period_indicator_list,
        input_taxgroup_list,
        output_taxgroup_list,
        item_groups_list,
        users_list,
        emp_list,
        machine_category_list,
        issue_method_list,
        source_list,
        enquiry_product_code_list,
      };
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}
// Recursively assign levels to chart accounts and their children
const assignLevels = async (node, level,req) => {
  node.level = level;
  const children = await ChartAccount.getByParentId(node.id, req);
  if (children.length > 0) {
    await Promise.all(children.map(async child => {
      await assignLevels(child, level + 1, req); // Increment level for children

      return child;
    }));
    node.children = children;
  }
};

//   const generatePDF = async (req, res) => {
//     try {
//       console.log('Launching browser...');
//       browser = await puppeteer.launch();
//       console.log('Browser launched.');

//       const page = await browser.newPage();
//       console.log('New page created.');

//       await page.setContent('test');
//       console.log('Content set.');

//       const pdf = await page.pdf({ format: 'A4' });
//       console.log('PDF generated.');

//       res.set({
//           'Content-Type': 'application/pdf',
//           'Content-Length': pdf.length,
//       });
//       console.log('Headers set.');

//       res.send(pdf);
//       console.log('PDF sent.');
//   } catch (error) {
//       console.error('Error during PDF generation: ', error);
//       res.status(500).json({ status: 'error', message: 'Failed to generate PDF', error: error.message });
//   } finally {
//       if (browser) {
//           await browser.close();
//           console.log('Browser closed.');
//       }
//   }

// };

const generatePDF1 = async (req, res) => {
  let browser;
  try {
    console.log('Launching browser...');
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    console.log('New page created.');
    // await page.setContent(`
    //     <html>
    //         <body>
    //             <h1>Main Content</h1>
    //             <p>This is the main content of the PDF.</p>
    //         </body>
    //     </html>
    // `);
    // console.log('Content set.');

    await page.setContent('<html><body><p>Test PDF Content</p></body></html>');
    console.log('Content set.');

    const pdfBuffer = await page.pdf();

    // const pdfBuffer = await page.pdf({
    //     format: 'A4',
    //     displayHeaderFooter: true,
    //     headerTemplate: `
    //         <div style="font-size:10px; width:100%; text-align:center;">
    //             <span class="date"></span>
    //             <span class="title"></span>
    //         </div>
    //     `,
    //     footerTemplate: `
    //         <div style="font-size:10px; width:100%; text-align:center;">
    //             <span class="pageNumber"></span> / <span class="totalPages"></span>
    //         </div>
    //     `,
    //     margin: {
    //         top: '100px',    // Increase top margin to accommodate the header
    //         bottom: '100px', // Increase bottom margin to accommodate the footer
    //     },
    //     printBackground: true,
    // });

    // Save PDF to disk for inspection
    //fs.writeFileSync('output.pdf', pdfBuffer);
    //await browser.close();

    // Send the PDF as a response
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
    console.log('PDF sent.');
  } catch (error) {
    console.error('Error during PDF generation: ', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate PDF', error: error.message });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}




async function generatePDF(req, res) {
  // const html = '<h1>Hello World!</h1><p>This is a PDF generated using html-pdf.</p>';

  // pdf.create(html).toBuffer((err, buffer) => {
  //     if (err) return res.status(500).send('Error generating PDF');

  //     // Send the PDF as a response
  //     res.set({
  //         'Content-Type': 'application/pdf',
  //         'Content-Length': buffer.length,
  //     });
  //     res.send(buffer);
  // });

  const htmlContent = req.body.html;

  const fileUrl = process.env.fileUrl;
  //console.log("fileUrl:",fileUrl);
  const headerImageUrl = await Settings.getByName('pdf_header_image', req);
  const footerImageUrl = await Settings.getByName('pdf_footer_image', req);

  //const imagePath = path.join(__dirname, 'uploads', 'settings', 'logo.PNG');
  //const imagePath = path.join('D:', 'ERP_PROJECT', 'backend', 'backend', 'uploads', 'settings', 'logo.PNG');

  //console.log("imagePath:",imagePath);
  // Convert to file:// URL and replace backslashes with forward slashes
  //const imageFileUrl = `file:///${imagePath.replace(/\\/g, '/')}`;
  //const imageFileUrl = 'uploads/settings/logo.PNG';
  console.log("fileUrl:", headerImageUrl);
  const headerImage = fs.readFileSync(headerImageUrl.current_value, 'base64');
  //console.log('headerImage:', headerImage);

  //const footerImageUrl = 'uploads/settings/footer.PNG';
  const footerImage = fs.readFileSync(footerImageUrl.current_value, 'base64');

  // HTML content to convert into PDF
  const html = `
<!DOCTYPE html>
<html>
  <head>
    <style>
      body {
        font-family: Arial, sans-serif;
        margin: 0;
        padding: 0;
        font-size: 15px;
      }
      h1 {
        color: #333;
      }
      p {
        font-size: 12px;
      }
      .content {
        
         margin: 20px 40px;
      }
      .new-page {
        page-break-before: always; /* Force a page break before this section */
        margin-top: 120px;
      }
    </style>
  </head>
  <body> 
  
    <div class="content">
    ${htmlContent}
    </div>
    
     
  </body>
</html><img src="data:image/png;base64,${headerImage}" style="width: 100%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
`;


  // <img src="${imageFileUrl}" style="width: 100%; height: auto;" />
  // PDF options, including header and footer
  const options = {
    format: 'A4',
    orientation: 'portrait',

    header: {
      margin: {
        top: '30mm',    // Top margin includes header height
        bottom: '40px', // Bottom margin includes footer height
        left: '40mm',
        right: '40mm',
      },
      height: '30mm', // Height of the header
      contents: `<div style="text-align: center; font-size: 10px; margin-top:-50px border:1px solid red;"> 
              
                <img src="data:image/png;base64,${headerImage}" style="width: 100%; height: auto;" />
               </div>`,

    },
    footer: {
      height: '20mm', // Height of the footer
      contents: `<div style="text-align: center; font-size: 10px;">
    <table width="90%" align="center" style="border:1px solid #444;"><tr><td>This is system generated document there is no signature required</td>
      <td></td>
      <td></td>
             <td>   <span>Page {{page}} of {{pages}}</span></td>
                </tr></table>
                <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
               </div>`,
    },


  };

  // Create PDF

  pdf.create(html, options).toBuffer((err, buffer) => {
    if (err) {
      return res.status(500).send('Failed to generate PDF');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=generated.pdf');
    res.setHeader('Content-Length', buffer.length);

    res.end(buffer);
  });

}



async function generateCompanyPDF(req, res) {


  const htmlContent = req.body.html;
  const company = req.body.company;
  const fileUrl = process.env.fileUrl;

  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  console.log("fileUrl:", headerImageUrl);
  let headerImage = '';
  if (headerImageUrl) {
    headerImage = fs.readFileSync(headerImageUrl, 'base64');
  }

  let footerImage = '';
  if (footerImageUrl) {
    footerImage = fs.readFileSync(footerImageUrl, 'base64');
  }
  // HTML content to convert into PDF
  const html = `
 <!DOCTYPE html>
<html>
  <head>
    <style>
      body {
        font-family: Helvetica, Calibri, Arial, sans-serif;
        margin: 0;
        padding: 0;
        font-size: 12px;
      }

      .content {
        margin: 20px 40px; /* Adjusted margin */
      }

      .new-page {
        page-break-before: always;
        margin-top: 0; /* Remove top margin to avoid overlap */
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
    </style>
  </head>
  <body>
    <div class="content">
      ${htmlContent}
    </div>
  </body>
</html><img src="data:image/png;base64,${headerImage}" style="width: 100%; height: auto;display:none"  />
<img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;display:none" />
`;


  // <img src="${imageFileUrl}" style="width: 100%; height: auto;" />
  // PDF options, including header and footer
  const options = {
    format: 'A4',
    orientation: 'portrait',
    margin: {
      top: '30mm',    // Top margin includes header height
      bottom: '40px', // Bottom margin includes footer height
      left: '40mm',
      right: '40mm',
    },
    header: {
      height: '30mm', // Ensures header height is respected
      contents: `<div style="text-align: center; font-size: 10px;">
            <img src="data:image/png;base64,${headerImage}" style="width: 100%; height: 100px;" />
        </div>`,
    },
    footer: {
      height: '20mm', // Height of the footer
      contents: `<div style="text-align: center; font-size: 10px;">
       
                    <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
                   </div>`,
    },
    // footer: {
    //     height: '10mm',
    //     contents: `<div style="text-align: center; font-size: 10px;">
    //         <table width="90%" align="center">
    //             <tr>
    //                 <td> </td>
    //                 <td style="text-align: right;">Page {{page}} of {{pages}}</td>
    //             </tr>
    //         </table>

    //     </div>`,
    // },
  };

  // const options = {
  //   format: 'A4',
  //   orientation: 'portrait',

  //   header: {
  //     margin: {
  //       top: '0px',    // Top margin includes header height
  //       bottom: '40px', // Bottom margin includes footer height
  //       left: '20px',
  //       right: '20px',
  //     },
  //     height: '40mm', // Height of the header
  //     contents: `<div style="text-align: center; font-size: 10px; margin-top:-50px border:1px solid red;"> 

  //               <img src="data:image/png;base64,${headerImage}" style="width: 100%; height: auto;" />
  //              </div>`,

  //   },
  //   footer: {
  //     height: '30mm', // Height of the footer
  //     contents: `<div style="text-align: center; font-size: 10px;">
  //   <table width="90%" align="center" style="border:1px solid #444;"><tr><td>This is system generated document there is no signature required</td>
  //     <td></td>
  //     <td></td>
  //            <td>   <span>Page {{page}} of {{pages}}</span></td>
  //               </tr></table>
  //               <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
  //              </div>`,
  //   },


  // };

  // Create PDF

  pdf.create(html, options).toBuffer((err, buffer) => {
    if (err) {
      return res.status(500).send('Failed to generate PDF');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=generated.pdf');
    res.setHeader('Content-Length', buffer.length);

    res.end(buffer);
  });

}



async function generatePDF2(req, res) {
  try {
    const htmlContent = req.body.html;

    const headerImageUrl = await Settings.getByName('pdf_header_image');
    const footerImageUrl = await Settings.getByName('pdf_footer_image');

    const headerImage = fs.readFileSync(headerImageUrl.current_value, 'base64');
    const footerImage = fs.readFileSync(footerImageUrl.current_value, 'base64');

    const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          @page {
            size: A4;
            margin: 0; /* This will be overridden by the header and footer heights */
          }

          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 0;
            font-size: 12px;
          }

          .content {
            margin: 100px 70px 70px 50px; /* Default margin */
          }

          .new-page {
            page-break-before: always;
          }
        </style>
      </head>
      <body>
        <div class="content">
          ${htmlContent}
        </div>
        <div class="new-page">
          <div class="content">
            ${htmlContent}
          </div>
        </div>
      </body>
    </html>
    `;

    const browser = await puppeteer.launch();
    const page = await browser.newPage();

    await page.setContent(html, { waitUntil: 'load' });

    // Add headers and footers
    const pdfBuffer = await page.pdf({
      format: 'A4',
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size:10px; text-align: center; width: 100%;">
          <img src="data:image/png;base64,${headerImage}" style="width: 100%; height: auto;" />
        </div>
      `,
      footerTemplate: `
        <div style="font-size:10px; text-align: center; width: 100%;">
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
          <img src="data:image/png;base64,${footerImage}" style="width: 100%; height: auto;" />
        </div>
      `,
      margin: {
        top: '60px',    // Top margin includes header height
        bottom: '40px', // Bottom margin includes footer height
        left: '20px',
        right: '20px',
      }
    });

    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=generated.pdf');
    res.setHeader('Content-Length', pdfBuffer.length);

    res.end(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to generate PDF');
  }
}



const approvalDocument = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const document_category = await DocumentCategory.getAll(req);
      for (let index = 0; index < document_category.length; index++) {
        const element = document_category[index];
        element.children = await MenuSettings.getByCategoryId(element.id, req);
      }

      res.status(200).json({ status: 'success', data: document_category });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}




async function generatePOPDF(req, res) {
  const htmlContent = req.body.html;
  const company = req.body.company;
  const reportData = req.body.reportData;
  const items = reportData.items; // Assuming items list is sent in the request

  const headerImageUrl = company.pdf_header_file;
  const footerImageUrl = company.pdf_footer_file;

  let headerImage = headerImageUrl ? fs.readFileSync(headerImageUrl, 'base64') : '';
  let footerImage = footerImageUrl ? fs.readFileSync(footerImageUrl, 'base64') : '';

  let headerContent = `     <div class="invoice-container" #content style="margin-top: 0px;">
                
                <div style="text-align:center; font-size: 17px;"><b>PURCHASE ORDER</b></div>
                <table class="table table-outer-border" cellspacing="5px" cellpadding="5px"
                    style="border: 1px solid black; border-collapse: collapse;">
                    <tbody>
                         
                        <tr>
                            <td colspan="4" style="vertical-align:top;padding:8px 0px 0px 8px;">
                              <b><u>Supplier Details</u></b>
                                <p><b>${reportData.vendor?.name} </b> <br>
                                     
                                    ${reportData.vendor?.billing_address || ''}
                                     </p>
                                <p> VATIN: ${reportData.vendor?.vat_no || ''} <br>
                                    Ph: ${reportData.vendor?.contactPersons[0]?.mobile || ''}</p>
                                 
                            </td>
                            <td colspan="7" style="vertical-align:top;padding:0px;font-size: 11px;;">
                                <table class="table inner-table">
                                    <tr>
                                        <td width="21%">PO No </td>
                                        <td width="35%">: <b>${reportData?.order_no}</b></td>
                                        <td width="17%">PO Date </td>
                                        <td width="27%">: <b>${format(new Date(reportData?.order_date), "dd-MMM-yyyy")}</b> </td>
                                    </tr>
                                    <tr>
                                        <td [ngStyle]="{'white-space': 'pre-wrap'}">Supplier's Ref / PQ No </td>
                                        <td>: ${reportData?.vendor_ref_no || ''}</td>
                                        <td [ngStyle]="{'white-space': 'pre-wrap'}">Mode/Terms of Payment </td>
                                        <td>: ${reportData?.payment_terms?.name || ''} </td>
                                    </tr>
                                    <tr>
                                        <td>Destination</td>
                                        <td>: ${reportData?.destination || ''}</td>
                                        <td>Project  </td>
                                        <td>: ${reportData?.bp_project?.name || ''} </td>
                                    </tr>
                                </table>
                              </td>
                        </tr>

                      
                        `;

  let prepareSignImage = ''
  let preparedUser_sign = reportData.buyer?.signature;
  if (preparedUser_sign) {
    prepareSignImage = fs.readFileSync(preparedUser_sign, 'base64');
  }


  let verifiedSignImage = ''
  let verifiedUser_sign = reportData.authorizer[0]?.signature;
  if (verifiedUser_sign) {
    verifiedSignImage = fs.readFileSync(verifiedUser_sign, 'base64');
  }


  let approverSignImage = '';
  let approverUser_sign = reportData.authorizer[1]?.signature;
  if (approverUser_sign) {
    approverSignImage = fs.readFileSync(approverUser_sign, 'base64');
  }
  let authorizerSignImage = '';
  let authorizerUser_sign = reportData.authorizer[2]?.signature;
  if (authorizerUser_sign) {
    authorizerSignImage = fs.readFileSync(authorizerUser_sign, 'base64');
  }

  let total_tax = reportData.items.reduce((sum, item) => sum + item.tax_rate, 0);
  let sumOfTax = total_tax / reportData.items.length;
  let sumofQuantity = reportData.items.reduce((sum, item) => sum + item.quantity, 0);
  let sumOfTaxableValue = reportData.items.reduce((sum, item) => sum + item.total, 0);
  let sumOfTaxAmount = reportData.items.reduce((sum, item) => sum + item.tax_amount, 0);
  let sumOfTotalAmount = reportData.items.reduce((sum, item) => sum + item?.total + item?.tax_amount, 0);
  let sumOfDiscount = reportData.items.reduce((sum, item) => sum + item.footer_discount, 0);
  let footerContent = `
                      <tr>
                            <td colspan="3" class="text-right" style="border-bottom: 1px solid black !important;">Total
                            </td>
                            <td class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;">${sumofQuantity.toFixed(3)}</td>
                            <td class="text-center" style="border-bottom: 1px solid black !important;"> </td>
                            <td class="text-center" style="border-bottom: 1px solid black !important;"> </td>
                            <td class="text-center" style="border-bottom: 1px solid black !important;">${sumOfDiscount.toFixed(3)} </td>
                            <td class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;"> ${sumOfTaxableValue.toFixed(3)}</td>
                            <td class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: center;">${sumOfTax}</td>
                            <td class="text-center"
                                style="border-bottom: 1px solid black !important;text-align: right;">${sumOfTaxAmount.toFixed(3)} </td>
                            <td class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
                                ${sumOfTotalAmount.toFixed(3)}</td>
                        </tr>
                        <tr>
                            <td colspan="7" class="text-left" style="border-bottom: 1px solid black !important;">
                                Comments : ${reportData?.narration || ''}</td>
                            <td colspan="3" style="border-bottom: 1px solid black !important;" class="text-right">
                                Total Amount:</td>
                            <td style="border-bottom: 1px solid black !important; text-align: right!important;">
                                ${reportData.sub_total.toFixed(3)}</td>
                        </tr>
                        <tr>
                            <td colspan="7" rowspan="4" class="text-left"
                                style="vertical-align: top;border-bottom: 1px solid black !important;">
                                <u>Terms and Conditions</u>
                                <div style="white-space': pre-wrap" >${reportData?.terms_condition}
                                </div>
                            </td>
                            <td colspan="3" class="text-right" style="border-bottom: 1px solid black !important;">
                                Discount (${(reportData.discount_percent || 0).toFixed(1)}%):</td>
                            <td class="text-right" style="border-bottom: 1px solid black !important; text-align: right!important;">
                                ${(reportData.discount || 0).toFixed(3)}
                            </td>

                        </tr>
                        <tr>

                            <td colspan="3" style="border-bottom: 1px solid black !important; ">Gross
                                Amount :
                            </td>
                            <td style="border-bottom: 1px solid black !important;  text-align: right!important;">
                                ${reportData?.gross_amount.toFixed(3)}</td>
                        </tr>
                        <tr>

                            <td colspan="3" style="border-bottom: 1px solid black !important;">VAT
                                (${sumOfTax + "%"}) :
                            </td>
                            <td style="border-bottom: 1px solid black !important; text-align: right!important;">
                                ${reportData.tax.toFixed(3)}</td>
                        </tr>
                        <tr>

                            <th colspan="3" style="border-bottom: 1px solid black !important;" class="text-right">
                                <strong>Net Amount ${reportData?.currency?.code}:</strong>
                            </th>
                            <th style="border-bottom: 1px solid black !important; text-align: right!important;">
                                <strong> ${reportData.total.toFixed(3)}</strong>
                            </th>
                        </tr>
                       
                        <tr>
                            <td colspan="11" style="border-bottom: 1px solid black !important;">
                                <table class="table inner-table" width="100%">
                                    <tr>
                                        <td colspan="2" class="text-center">
                                            <div class="prepared" style=" text-align: center;">
                                                <p><b> Prepared By</b></p> 
                                                 <div>
                                                      ${prepareSignImage
      ? `<img src="data:image/png;base64,${prepareSignImage}" width="100px" alt="User Sign">`
      : '<br><br>'}
                                                  </div>
                                                   
                                                <p>${reportData.buyer?.name || ''}</p>
                                            </div>
                                        </td>
                                        <td colspan="2" class="text-center">
                                            <div class="verified" style=" text-align: center;">
                                                <p><b> Verified By</b></p>
                                                 <div>
                                                      ${verifiedSignImage
      ? `<img src="data:image/png;base64,${verifiedSignImage}" width="100px" alt="User Sign">`
      : '<br><br>'}
                                                  </div>
                                                <p>${reportData?.authorizer[0]?.authorizer_name || ''}</p>
                                            </div>
                                        </td>
                                        <td colspan="2" class="text-center">
                                            <div class="approved" style=" text-align: center;">
                                                <p><b>Approved By</b></p> 
                                                   <div>
                                                      ${approverSignImage
      ? `<img src="data:image/png;base64,${approverSignImage}" width="100px" alt="User Sign">`
      : '<br><br>'}
                                                  </div>
                                                    
                                                <p>${reportData?.authorizer[1]?.authorizer_name || ''}</p>
                                            </div>
                                        </td>
                                        <td colspan="2" class="text-center">
                                            <div class="authorized" style=" text-align: center;">
                                                <p><b>Authorized By</b></p>
                                                    <div>
                                                      ${authorizerSignImage
      ? `<img src="data:image/png;base64,${authorizerSignImage}" width="100px" alt="User Sign">`
      : '<br><br>'}
                                                  </div>
                                                     
                                                <p>${reportData?.authorizer[2]?.authorizer_name || ''}</p>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </tbody>
                </table>

            </div>
`;

  // Split items into pages (each page should contain max 15 items)
  const itemsPerFirstPage = 25;
  const minRowsFirstPage = 20; // First page must have at least 15 rows
  const itemsPerMiddlePages = 30;
  const itemsPerLastPage = 20;

  let paginatedContent = '';
  let totalItems = items.length;
  let i = 0;
  //let isSinglePage = totalItems <= minRowsFirstPage;
  let isSinglePage = totalItems <= itemsPerFirstPage; // Corrected condition
  let serial_no = 1;
  let pages = paginateItems(items);
  pages.forEach((page, pageIndex) => {
    let isFirstPage = pageIndex === 0;
    let isLastPage = page.isLastPage;
    let pageItems = page.items;
    let emptyRows = page.emptyRows || 0;

    paginatedContent += headerContent + `
    <colgroup>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
        <col>
    </colgroup>
      <tr>
          <th style="text-align:center">S.<br>No</th>
          <th style="text-align:center">Item Code</th>
          <th style="text-align:center;">Desription of Goods / Service</th>
          <th style="text-align:center">Qty</th>
          <th style="text-align:center">UOM</th>
          <th style="text-align:center">Rate</th>
          <th style="text-align:center">Dis</th>
          <th style="text-align:center">Gross Amount</th>
          <th style="text-align:center">VAT<br>%</th>
          <th style="text-align:center">VAT Amount</th>
          <th style="text-align:center">Total Amount</th>
      </tr>
     <tbody>
  ${pageItems
        .map((item, index) => {
          // Check if this is the last row of the page
          let isLastRow = index === pageItems.length - 1;
          let borderStyle = '';
          if (isLastPage) {
            borderStyle = "1px solid transparent";
          }
          else {
            borderStyle = isLastRow ? "1px solid black" : "1px solid transparent";
          }
          //
          sumOfTax += item.tax_rate;
          return `
        <tr>
          <td style="border-bottom:${borderStyle}">${serial_no++}</td>
          <td style="border-bottom:${borderStyle}">${item.item_no}</td>
            <td style="border-bottom:${borderStyle};width:200px; max-width:200px;white-space: pre-wrap;word-wrap:break-word;">${item.item_name}</td>
         
          <td style="border-bottom:${borderStyle};text-align:right;">${item.quantity.toFixed(3)}</td>
          <td style="border-bottom:${borderStyle}">${item.uom_name}</td>
          <td style="border-bottom:${borderStyle};text-align:right;">${(item.unit_price || 0).toFixed(3)}</td>
          <td style="border-bottom:${borderStyle};text-align:right;">${(item.footer_discount !== null && item.footer_discount !== undefined) ? item.footer_discount.toFixed(3) : "0.000"}</td>
          <td style="border-bottom:${borderStyle};text-align:right;">${(item.total || 0).toFixed(3)}</td>
          <td style="border-bottom:${borderStyle};text-align:center;">${(item.tax_rate || 0)}</td>
          <td style="border-bottom:${borderStyle};text-align:right;">${(item.tax_amount || 0).toFixed(3)}</td>
          <td style="border-bottom:${borderStyle};text-align:right;">${(item.total + item.tax_amount).toFixed(3)}</td>
        </tr>`;
        })
        .join('')}

        
</tbody>

  `;

    // Add empty rows for last page
    for (let j = 0; j < emptyRows; j++) {
      let isLastRow = j === emptyRows - 1;
      let borderStyle = isLastRow ? "1px solid black" : "1px solid transparent";
      paginatedContent += `
    <tr>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
        <td style="border-bottom:${borderStyle}">&nbsp;</td>
    </tr>
    `;
    }
    // Add footer only on the last page
    if (isLastPage) {
      paginatedContent += footerContent;
    }

    paginatedContent += `</tbody></table>`;

    // Add page break if there are more pages
    if (pageIndex < pages.length - 1) {
      paginatedContent += `<div class="new-page"></div>`;
    }
    // paginatedContent += (`Page ${pageIndex + 1}: ${page.items.length} items, Empty Rows: ${page.emptyRows || 0}, Last Page: ${page.isLastPage}`);

  });
  //   while (i < totalItems || (isSinglePage && i === 0)) {
  //     let pageLimit;
  //     let isLastPage = false;
  //     let isFirstPage = i === 0;

  //     if (isSinglePage) {
  //         pageLimit = Math.max(minRowsFirstPage, totalItems); 
  //         isLastPage = true; // Make sure it’s treated as the last page
  //     } else if (isFirstPage) {
  //         pageLimit = itemsPerFirstPage;
  //     } else if (i + itemsPerMiddlePages < totalItems) {
  //         pageLimit = itemsPerMiddlePages;
  //     } else {
  //         pageLimit = itemsPerLastPage;
  //         isLastPage = true;
  //     }

  //     if (isSinglePage) {
  //       // If total items fit within the first page, treat it as the last page too
  //       pageLimit = Math.max(minRowsFirstPage, totalItems);
  //       isLastPage = true;
  //     } else if (isFirstPage) {
  //       pageLimit = Math.max(minRowsFirstPage, Math.min(itemsPerFirstPage, totalItems));
  //     } else if (i + itemsPerMiddlePages < totalItems) {
  //       pageLimit = itemsPerMiddlePages;
  //     } else {
  //       pageLimit = itemsPerLastPage;
  //       isLastPage = true;
  //     }

  //     let pageItems = items.slice(i, i + pageLimit);
  //     paginatedContent += headerContent + `
  //     <colgroup>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //         <col>
  //     </colgroup>
  //       <tr>
  //           <th style="text-align:center">S.<br>No</th>
  //           <th style="text-align:center">Item Code</th>
  //           <th style="text-align:center;">Desription of Goods / Service</th>
  //           <th style="text-align:center">Qty</th>
  //           <th style="text-align:center">UOM</th>
  //           <th style="text-align:center">Rate</th>
  //           <th style="text-align:center">Dis</th>
  //           <th style="text-align:center">Gross Amount</th>
  //           <th style="text-align:center">VAT<br>%</th>
  //           <th style="text-align:center">VAT Amount</th>
  //           <th style="text-align:center">Total Amount</th>
  //       </tr>
  //      <tbody>
  //   ${pageItems
  //         .map((item, index) => {
  //           // Check if this is the last row of the page
  //           let isLastRow = index === pageItems.length - 1;
  //           let borderStyle ='';
  //           if(isLastPage)
  //           {
  //              borderStyle = "1px solid transparent";
  //           }
  //           else {
  //             borderStyle = isLastRow ? "1px solid black" : "1px solid transparent";
  //           }
  //           //
  //           sumOfTax += item.tax_rate;
  //           return `
  //         <tr>
  //           <td style="border-bottom:${borderStyle}">${i + index + 1 }</td>
  //           <td style="border-bottom:${borderStyle}">${item.item_no}</td>
  //           <td style="border-bottom:${borderStyle};width:200px; max-width:200px;white-space: pre-wrap;word-wrap:break-word;">${item.item_name}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${item.quantity.toFixed(3)}</td>
  //           <td style="border-bottom:${borderStyle}">${item.uom_name}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${item.unit_price.toFixed(3)}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${(item.footer_discount !== null && item.footer_discount !== undefined) ? item.footer_discount.toFixed(3) : "0.000"}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${item.total.toFixed(3)}</td>
  //           <td style="border-bottom:${borderStyle};text-align:center;">${item.tax_rate}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${item.tax_amount.toFixed(3)}</td>
  //           <td style="border-bottom:${borderStyle};text-align:right;">${(item.total + item.tax_amount).toFixed(3)}</td>
  //         </tr>`;
  //         })
  //         .join('')}


  // </tbody>

  //   `;

  //     // Ensure the first and last pages have the correct minimum number of rows
  //     let requiredRows = isFirstPage ? minRowsFirstPage : isLastPage ? itemsPerLastPage : 0;
  //     let remainingRows = requiredRows - pageItems.length;

  //     if (remainingRows > 0) {
  //       for (let j = 0; j < remainingRows; j++) {
  //         let isLastRow = j === remainingRows - 1; // Check if it's the last row
  //         let borderStyle = isLastRow ? "1px solid black" : "1px solid transparent";

  //         paginatedContent += `
  //         <tr>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //             <td style="border-bottom:${borderStyle}">&nbsp;</td>
  //         </tr>`;
  //       }
  //     }


  //     // Add footer only on the last page
  //     if (isLastPage) {
  //       paginatedContent += footerContent;
  //     }

  //     // Move to the next set of items
  //     i += pageLimit;

  //     // Add a page break if there are more items
  //     if (i < totalItems) {
  //       let total_tax = pageItems.reduce((sum, item) => sum + item.tax_rate, 0);
  //       let sumOfpageTax = total_tax / pageItems.length;
  //     let sumofpageQuantity = pageItems.reduce((sum, item) => sum + item.quantity, 0);
  //     let sumOfpageTaxableValue = pageItems.reduce((sum, item) => sum + item.total, 0);
  //     let sumOfpageTaxAmount =  pageItems.reduce((sum, item) => sum + item.tax_amount, 0);
  //     let sumOfpageTotalAmount =  pageItems.reduce((sum, item) => sum + item?.total + item?.tax_amount, 0);
  //     let sumOfpageDiscount = pageItems.reduce((sum, item) => sum + item.footer_discount, 0);
  //       paginatedContent += `<tr>
  //                             <td colspan="3" class="text-right" style="border-bottom: 1px solid black !important;">Total
  //                             </td>
  //                             <td class="text-center"
  //                                 style="border-bottom: 1px solid black !important;text-align: right;">${
  //                                 sumofpageQuantity.toFixed(3)}</td>
  //                             <td class="text-center" style="border-bottom: 1px solid black !important;"> </td>
  //                             <td class="text-center" style="border-bottom: 1px solid black !important;"> </td>
  //                             <td class="text-center" style="border-bottom: 1px solid black !important;">${
  //                                 sumOfpageDiscount.toFixed(3)} </td>
  //                             <td class="text-center"
  //                                 style="border-bottom: 1px solid black !important;text-align: right;"> ${
  //                                 sumOfpageTaxableValue.toFixed(3)}</td>
  //                             <td class="text-center"
  //                                 style="border-bottom: 1px solid black !important;text-align: center;">${
  //                                 sumOfpageTax }</td>
  //                             <td class="text-center"
  //                                 style="border-bottom: 1px solid black !important;text-align: right;">${
  //                                 sumOfpageTaxAmount.toFixed(3) } </td>
  //                             <td class="text-right" style="border-bottom: 1px solid black !important;text-align: right;">
  //                                 ${
  //                                 sumOfpageTotalAmount.toFixed(3) }</td>
  //                         </tr>`;
  //       paginatedContent += `</tbody></table></div><div class="new-page" ></div>`;
  //     }
  //   }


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
                font-size: 11px;
                margin: 0;
                padding: 0;
            }
            .content {
                margin: 30px 20px;
            }
            .new-page {
                page-break-before: always;
                
                min-height: 10mm;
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
    font-size: 10px;
   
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
    padding: 4px;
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
            ${paginatedContent}
            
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

  // Generate PDF
  pdf.create(html, options).toBuffer((err, buffer) => {
    if (err) {
      return res.status(500).send('Failed to generate PDF');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=purchase_order.pdf');
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  });
}


function estimateRowHeight(text, charPerLine = 30, baseHeight = 20) {
  let lineCount = Math.ceil(text.length / charPerLine);
  return lineCount * baseHeight;
}
function calculateRowHeight(text, maxWidth = 200, fontSize = 14) {
  const canvas = createCanvas(500, 1000); // Create a virtual canvas
  const ctx = canvas.getContext("2d");
  ctx.font = `${fontSize}px Arial`; // Set font size and style

  let words = text.split(" ");
  let line = "";
  let lineHeight = fontSize * 1.2; // Approximate line height
  let height = lineHeight; // Start with a single-line height

  words.forEach((word) => {
    let testLine = line + word + " ";
    let testWidth = ctx.measureText(testLine).width;

    if (testWidth > maxWidth) {
      height += lineHeight; // Add another line
      line = word + " ";
    } else {
      line = testLine;
    }
  });

  return height;
}

function paginateItems(items) {
  const itemsPerFirstPage = 20; // Initial guess
  const minRowsFirstPage = 15;
  const itemsPerMiddlePages = 25;
  const itemsPerLastPage = 18;
  const rowHeightThreshold = 50; // Approximate row height in pixels

  let totalItems = items.length;
  let pages = [];
  let i = 0;
  let currentPageRows = 0;
  let currentPageItems = [];

  function addPage(isLastPage = false) {
    let emptyRows = 0;
    if (isLastPage && currentPageRows < itemsPerLastPage) {
      emptyRows = itemsPerLastPage - currentPageRows;
    }
    pages.push({ items: currentPageItems, emptyRows, isLastPage });
    currentPageItems = [];
    currentPageRows = 0;
  }

  while (i < totalItems) {
    let item = items[i];
    let item_name = item.item_name;
    //item_name += item.item_name + item.item_name ;
    //item_name += item.item_name + item.item_name + item.item_name + item.item_name;
    //  item_name += item.item_name + item.item_name + item.item_name + item.item_name;
    //  item_name += item.item_name + item.item_name + item.item_name + item.item_name;
    //  item_name += item.item_name + item.item_name + item.item_name + item.item_name;
    item.item_name = item_name;
    let estimatedRowHeight = calculateRowHeight(item.item_name);
    //let estimatedRowHeight = estimateRowHeight(item.item_name, 200, 14);
    let estimatedRowSpan = Math.ceil(estimatedRowHeight / rowHeightThreshold);

    if (currentPageRows + estimatedRowSpan >= itemsPerMiddlePages) {
      addPage();
    }

    currentPageItems.push(item);
    currentPageRows += estimatedRowSpan;
    i++;
  }

  // Add last page
  if (currentPageItems.length > 0) {
    addPage(true);
  }

  return pages;
}


// function paginateItems(items) {
//   const itemsPerFirstPage = 25;
//   const minRowsFirstPage = 20; 
//   const itemsPerMiddlePages = 30;
//   const itemsPerLastPage = 20;

//   let totalItems = items.length;
//   let pages = [];
//   let i = 0;

//   if (totalItems < minRowsFirstPage) {
//     // Single page case with at least minRowsFirstPage rows
//     let emptyRows = Math.max(minRowsFirstPage - totalItems, 0);
//     pages.push({ items, emptyRows, isLastPage: true });
// } else {
//     // First Page
//     let firstPageItems = items.slice(i, i + itemsPerFirstPage);
//     pages.push({ items: firstPageItems, isLastPage: false });
//     i += itemsPerFirstPage;

//     // Middle Pages (if needed)
//     while (i + itemsPerMiddlePages < totalItems) {
//         let middlePageItems = items.slice(i, i + itemsPerMiddlePages);
//         pages.push({ items: middlePageItems, isLastPage: false });
//         i += itemsPerMiddlePages;
//     }

//     // Last Page
//     let remainingItems = totalItems - i;
//     let lastPageItems = items.slice(i, i + itemsPerLastPage);
//     let emptyRows = Math.max(itemsPerLastPage - remainingItems, 0);
//     pages.push({ items: lastPageItems, emptyRows, isLastPage: true });
// }

//   return pages;
// }

// function paginateItems(items) {
//   const itemsPerFirstPage = 25;
//   const minRowsFirstPage = 20; 
//   const itemsPerMiddlePages = 30;
//   const itemsPerLastPage = 20;

//   let totalItems = items.length;
//   let pages = [];
//   let i = 0;
//   let isSinglePage = totalItems <= itemsPerFirstPage; // Corrected condition

//   while (i < totalItems || (isSinglePage && i === 0)) {
//       let pageLimit;
//       let isLastPage = false;
//       let isFirstPage = i === 0;

//       if (isSinglePage) {
//           pageLimit = Math.max(minRowsFirstPage, totalItems); 
//           isLastPage = true; 
//       } else if (isFirstPage) {
//           pageLimit = Math.max(minRowsFirstPage, Math.min(itemsPerFirstPage, totalItems));
//       } else if (i + itemsPerMiddlePages < totalItems) {
//           pageLimit = itemsPerMiddlePages;
//       } else {
//           pageLimit = itemsPerLastPage;
//           isLastPage = true;
//       }

//       let pageItems = items.slice(i, i + pageLimit);
//       let requiredRows = isFirstPage ? minRowsFirstPage : isLastPage ? itemsPerLastPage : 0;
//       let emptyRows = requiredRows - pageItems.length;

//       pages.push({
//           items: pageItems,
//           emptyRows: emptyRows > 0 ? emptyRows : 0,
//           isLastPage: isLastPage
//       });

//       i += pageLimit;
//   }

//   return pages;
// }

module.exports = {
  generatePOPDF,
  getDropdownData,
  generatePDF,
  generateCompanyPDF,
  approvalDocument
};
