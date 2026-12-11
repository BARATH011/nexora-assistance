//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/incomingpayments.controller');


module.exports = function (app) {
app.post("/api/incomingpayments/check-cheque/:cheque_no/:method_type", controller.checkChequeExists);

    app.get("/api/incomingpayments", controller.getAll);
    app.get('/api/incomingpayments/getNextItem', controller.getNextItem)
    app.get('/api/incomingpayments/getDropdownData', controller.getDropdownData)
    app.get('/api/incomingpayments/getInvoiceByVendor/:id', controller.getInvoiceByVendor)
    app.get('/api/incomingpayments/getPurchaseCreditByVendor/:id', controller.getPurchaseCreditByVendor)
    app.get('/api/incomingpayments/getServiceInvoiceByVendor/:id', controller.getServiceInvoiceByVendor)
    app.get('/api/incomingpayments/getSpareInvoiceByVendor/:id', controller.getSpareInvoiceByVendor)
    app.get('/api/incomingpayments/getServiceAmcByVendor/:id', controller.getServiceAmcByVendor)
    
    app.post("/api/incomingpayments/cancelEntry/:id", controller.cancelEntry);
    app.get("/api/incomingpayments/:id", controller.getById);
    app.post("/api/incomingpayments/add", controller.create);
    app.post("/api/incomingpayments/update/:id", controller.update);
    app.post("/api/incomingpayments/updateBranchSalesEmp/:id", controller.updateBranchSalesEmp);
    app.post("/api/incomingpayments/search", controller.search);
    app.post("/api/incomingpayments/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/incomingpayments/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);


     app.get("/api/incomingpayments/cancel/:id", controller.cancelEntry);
          app.get("/api/incomingpayments/close/:id", controller.closeEntry);
    
    
};
