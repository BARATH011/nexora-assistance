//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/outgoingpayments.controller');


module.exports = function (app) {

app.post("/api/outgoingpayments/check-cheque/:cheque_no/:method_type", controller.checkChequeExists);

    app.get("/api/outgoingpayments", controller.getAll);
    app.get('/api/outgoingpayments/getNextItem', controller.getNextItem)
    app.get('/api/outgoingpayments/getDropdownData', controller.getDropdownData)
    app.get('/api/outgoingpayments/getInvoiceByVendor/:id', controller.getInvoiceByVendor)
    app.get('/api/outgoingpayments/getSalesCreditByVendor/:id', controller.getSalesCreditByVendor)
    app.post('/api/outgoingpayments/cancelEntry/:id', controller.cancelEntry);
    app.get("/api/outgoingpayments/:id", controller.getById);
    app.post("/api/outgoingpayments/add", controller.create);
    app.post("/api/outgoingpayments/update/:id", controller.update);
    app.post("/api/outgoingpayments/search", controller.search);
    app.post("/api/outgoingpayments/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/outgoingpayments/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);


     app.get("/api/outgoingpayments/cancel/:id", controller.cancelEntry);
     app.get("/api/outgoingpayments/close/:id", controller.closeEntry);

};
