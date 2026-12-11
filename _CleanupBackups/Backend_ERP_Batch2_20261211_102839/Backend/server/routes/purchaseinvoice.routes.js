//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchaseinvoice.controller');


module.exports = function(app) {
    app.get("/api/purchaseinvoice",  controller.getAll);
    app.get('/api/purchaseinvoice/getNextItem', controller.getNextItem)
    app.get('/api/purchaseinvoice/getDropdownData', controller.getDropdownData)
    app.get('/api/purchaseinvoice/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/purchaseinvoice",  controller.getBySelectedId);
    app.get("/api/purchaseinvoice/:id",  controller.getById);
    app.post("/api/purchaseinvoice/add", controller.create);
    app.post("/api/purchaseinvoice/update/:id", controller.update);
    app.get("/api/purchaseinvoice/delete/:id",  controller.deleteP);
    app.get("/api/purchaseinvoice/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchaseinvoice/search", controller.search);
    app.post("/api/purchaseinvoice/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/purchaseinvoice/cancelEntry/:id",  controller.cancelEntry);
    app.post('/api/purchaseinvoice/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.get("/api/purchaseinvoice/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/purchaseinvoice/closeEntry/:id", controller.closeEntry);
    app.post("/api/purchaseinvoice/fixHistoricalPurchaseInvoiceGlAccountId", controller.fixHistoricalPurchaseInvoiceGlAccountId);

};
 