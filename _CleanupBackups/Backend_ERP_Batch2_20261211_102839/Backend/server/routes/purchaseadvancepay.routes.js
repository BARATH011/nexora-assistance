//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchaseadvancepay.controller');


module.exports = function(app) {
    app.get("/api/purchaseadvancepay",  controller.getAll);
    app.get('/api/purchaseadvancepay/getNextItem', controller.getNextItem)
    app.get('/api/purchaseadvancepay/getDropdownData', controller.getDropdownData)
    app.get('/api/purchaseadvancepay/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/purchaseadvancepay",  controller.getBySelectedId);
    app.get("/api/purchaseadvancepay/:id",  controller.getById);
    app.post("/api/purchaseadvancepay/add", controller.create);
    app.post("/api/purchaseadvancepay/update/:id", controller.update);
    app.get("/api/purchaseadvancepay/delete/:id",  controller.deleteP);
    app.get("/api/purchaseadvancepay/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchaseadvancepay/search", controller.search);
    app.post("/api/purchaseadvancepay/searchDocumentNo", controller.searchDocumentNo);
     app.get("/api/purchaseadvancepay/cancelEntry/:id",  controller.cancelEntry);
     app.post('/api/purchaseadvancepay/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

       app.get('/api/purchaseadvancepay/cancel/:id', controller.cancelAdvance);
           app.get('/api/purchaseadvancepay/close/:id', controller.closeAdvance);
}