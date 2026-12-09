//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchaseenquiry.controller');


module.exports = function(app) {
    app.get("/api/purchaseenquiry",  controller.getAll);
    app.get('/api/purchaseenquiry/getNextItem', controller.getNextItem)
    app.get('/api/purchaseenquiry/getDropdownData', controller.getDropdownData)
    app.get('/api/purchaseenquiry/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/purchaseenquiry",  controller.getBySelectedId);
    app.get("/api/purchaseenquiry/:id",  controller.getById);
    app.post("/api/purchaseenquiry/add", controller.create);
    app.post("/api/purchaseenquiry/update/:id", controller.update);
    app.get("/api/purchaseenquiry/delete/:id",  controller.deleteEnquiry);
    app.get("/api/purchaseenquiry/deleteItem/:id",  controller.deleteItem);
    app.get("/api/purchaseenquiry/deleteSupplier/:id",  controller.deleteSupplier);
    app.post("/api/purchaseenquiry/search", controller.search);
    app.post("/api/purchaseenquiry/searchDocumentNo", controller.searchDocumentNo);
     app.get("/api/purchaseenquiry/cancelEntry/:id",  controller.cancelEntry);
     app.post('/api/purchaseenquiry/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

      app.get("/api/purchaseenquiry/cancelEntry/:id", controller.cancelEntry);
                     app.post("/api/purchaseenquiry/closeEntry/:id", controller.closeEntry);

};
 