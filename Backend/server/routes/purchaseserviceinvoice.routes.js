//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchaseserviceinvoice.controller');


module.exports = function(app) {
    app.get("/api/purchaseserviceinvoice",  controller.getAll);
    app.get('/api/purchaseserviceinvoice/getNextItem', controller.getNextItem)
    app.get('/api/purchaseserviceinvoice/getDropdownData', controller.getDropdownData)
    app.get('/api/purchaseserviceinvoice/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/purchaseserviceinvoice",  controller.getBySelectedId);
    app.get("/api/purchaseserviceinvoice/:id",  controller.getById);
    app.post("/api/purchaseserviceinvoice/add", controller.create);
    app.post("/api/purchaseserviceinvoice/update/:id", controller.update);
    app.get("/api/purchaseserviceinvoice/delete/:id",  controller.deleteP);
    app.get("/api/purchaseserviceinvoice/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchaseserviceinvoice/search", controller.search);
    app.post("/api/purchaseserviceinvoice/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/purchaseserviceinvoice/cancelEntry/:id",  controller.cancelEntry);
    app.post('/api/purchaseserviceinvoice/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.get("/api/purchaseserviceinvoice/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/purchaseserviceinvoice/closeEntry/:id", controller.closeEntry);
    app.post("/api/purchaseserviceinvoice/fixHistoricalpurchaseserviceinvoiceGlAccountId", controller.fixHistoricalpurchaseserviceinvoiceGlAccountId);

};
 