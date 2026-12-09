//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/common.controller');
const pdfcontroller = require('../controllers/pdf.controller');
const metcopdfcontroller = require('../controllers/metcopdf.controller');
const jobcostingcontroller = require('../controllers/jobcostingPDF.controller');
const popdfcontroller = require('../controllers/purchaseorderpdf.controller');
const purchasepdfcontroller = require('../controllers/purchasepdf.controller');
const comparequotepdfcontroller = require('../controllers/comparequotationpdf.controller');
const salespdfcontroller = require('../controllers/salespdf.controller');
const financepdfcontroller = require('../controllers/financepdf.controller');

const materialmanagementpdfcontroller = require('../controllers/materialmanagementpdf.controller');
const servicepdfcontroller = require('../controllers/servicepdf.controller');


module.exports = function (app) {

    app.get('/api/common/getDropdownData', controller.getDropdownData)
    app.get('/api/common/generatePDF', controller.generatePDF)
    app.post('/api/common/generatePDF', controller.generatePDF)
    app.post('/api/common/generateCompanyPDF', controller.generateCompanyPDF)
    app.post('/api/common/approvalDocument', controller.approvalDocument)
    app.post('/api/common/generatePOPDF', controller.generatePOPDF)
    //app.put('/api/common/generatePDF', pdfcontroller.generatePurchaseOrderPDF)
    app.post('/api/common/generateReturnPDF', pdfcontroller.generateReturnPDF)
    //app.post('/api/common/generateSalesInvoicePDF', pdfcontroller.generateSalesInvoicePDF)

    // in pdf.controller.js 
    app.post('/api/common/generateSalesOrderPDF', pdfcontroller.generateSalesOrderPDF)
    
    
    //app.post('/api/common/generateSalesDeliveryPDF', pdfcontroller.generateSalesDeliveryPDF)
    app.post('/api/common/generatePurchaseInvoicePDF', pdfcontroller.generatePurchaseInvoicePDF)

    // app.post('/api/common/generatePurchaseIndentPDF', metcopdfcontroller.generatePurchaseIndentPDF)
    app.post('/api/common/generatePurchaseIndentPDF', purchasepdfcontroller.generatePurchaseIndentPDF)
    app.post('/api/common/generatePurchaseAdvancePaymentPDF', purchasepdfcontroller.generatePurchaseAdvancePaymentPDF)
    app.post('/api/common/generatePurchasequotePDF', purchasepdfcontroller.generatePurchasequotePDF)
    app.post('/api/common/generatePurchasecreditmemoPDF', purchasepdfcontroller.generatePurchasecreditmemoPDF)
    //app.post('/api/common/generatePurchaseEnquiryPDF', metcopdfcontroller.generatePurchaseEnquiryPDF)
    app.post('/api/common/generatePurchaseEnquiryPDF', popdfcontroller.generatePurchaseEnquiryPDF)
  // app.post('/api/common/generatePurchaseOrderPDF', metcopdfcontroller.generatePurchaseOrderPDF)
    app.post('/api/common/generatePurchaseOrderPDF', popdfcontroller.generatePurchaseOrderPDF)
    app.post('/api/common/generatePurchaseReturnPDF', pdfcontroller.generateReturnPDF)

    // app.post('/api/common/generatePurchaseReceiptPDF', metcopdfcontroller.generatePurchaseReceiptPDF)
    app.post('/api/common/generatePurchaseReceiptPDF', purchasepdfcontroller.generatePurchaseReceiptPDF_new)
    //app.post('/api/common/generatePurchaseCompareQuotationPDF', metcopdfcontroller.generatePurchaseCompareQuotationPDF)
    app.post('/api/common/generatePurchaseCompareQuotationPDF', comparequotepdfcontroller.generatePurchaseCompareQuotationPDF)
    app.get('/api/common/generateSamplePagePDF', pdfcontroller.generateSamplePagePDF)


    ////////PURCHASE ADVANCE PAY PDF///////////////
    app.post('/api/common/generatePurchaseAdvancePDF', purchasepdfcontroller.generatePurchaseAdvancePDF)

    //PROJECT MANAGEMENT PDF CONTROLLER
    app.post('/api/common/generateJobCastingPDF', jobcostingcontroller.generateJobCastingPDF)
    app.post('/api/common/generateJobTransmittalPDF', jobcostingcontroller.generateJobTransmittalPDF)

    //SALES PDF CONTROLLER
    app.post('/api/common/generateSalesEnquiryPDF', salespdfcontroller.generateSalesEnquiryPDF)
    app.post('/api/common/generateSalesQuotationPDF', salespdfcontroller.generateSalesQuotationPDF)
    // app.post('/api/common/generateSalesOrderPDF', salespdfcontroller.generateSalesOrderPDF)
    app.post('/api/common/generateSalesDeliveryPDF', salespdfcontroller.generateSalesDeliveryPDF_new)
    app.post('/api/common/generateSalesReturnPDF', salespdfcontroller.generateSalesReturnPDF)
    app.post('/api/common/generateSalesInvoicePDF', salespdfcontroller.generateSalesInvoicePDF_new)
    app.post('/api/common/generateSalesCreditMemoPDF', salespdfcontroller.generateSalesCreditMemoPDF)

    //SERVICE PDF CONTROLLER
    app.post('/api/common/generateSpareItemsPDF', servicepdfcontroller.generateSpareItemsPDF)
    app.post('/api/common/generateSpareDeliveryNotificationPDF', servicepdfcontroller.generateSpareDeliveryPDF)
    app.post('/api/common/generateServiceInvoicePDF', servicepdfcontroller.generateServiceInvoicePDF)
    app.post('/api/common/generateSpareInvoicePDF', servicepdfcontroller.generateSpareInvoicePDF)



   ///////////////MATERIAL ISSUE PDF////////////////////////////
  app.post('/api/common/generateMaterialIssuePdf', materialmanagementpdfcontroller.generateMaterialIssuePDF_new)

  
   ///////////////MATERIAL RECEIPT PDF////////////////////////////
  app.post('/api/common/generateMaterialReceiptPdf', materialmanagementpdfcontroller.generateMaterialReceiptPDF_new)
   
  ///////////////MATERIAL TRANSFER PDF////////////////////////////
  app.post('/api/common/generateMaterialTransferPdf', materialmanagementpdfcontroller.generateMaterialTransferPDF_new)

   ///MULTIPLE PO PDF
   app.post('/api/common/generatePOPdfFiles', popdfcontroller.generatePOPdfFiles)

   ///MULTIPLE PO Quotation PDF
   app.post('/api/common/generatePQPdfFiles', popdfcontroller.generatePOPdfFiles)

    ///MULTIPLE PO Compare Quotation PDF
   app.post('/api/common/generateCQPdfFiles', comparequotepdfcontroller.generateCompareQuotationMultiplePdfFiles)


   ////OUTGOING PAYMENT PDF//////////////////
   app.post('/api/common/generateOutgoingPaymentPDF', financepdfcontroller.generateOutgoingPaymentPDF)

   //// INCOMING PAYMENT PDF ///////////////
app.post('/api/common/generateIncomingPaymentPDF', financepdfcontroller.generateIncomingPaymentPDF)
 

 app.post('/api/common/generateSalesAdvancePDF', salespdfcontroller.generateSalesAdvancePDF)

};
