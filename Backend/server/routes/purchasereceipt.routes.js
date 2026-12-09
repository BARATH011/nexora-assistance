//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchasereceipt.controller');


module.exports = function(app) {
    app.get("/api/purchasereceipt",  controller.getAll);
    app.get('/api/purchasereceipt/getNextItem', controller.getNextItem)
    app.get('/api/purchasereceipt/getByCustId/:id', controller.getByCustomerId)
    app.get('/api/purchasereceipt/getDropdownData', controller.getDropdownData)
    app.get("/api/purchasereceipt/:id",  controller.getById);
    app.post("/api/purchasereceipt/add", controller.create);
    app.post("/api/purchasereceipt/update/:id", controller.update);
    app.get("/api/purchasereceipt/delete/:id",  controller.deleteP);
    app.get("/api/purchasereceipt/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchasereceipt/search", controller.search);
    app.post("/api/purchasereceipt",  controller.getBySelectedId);
    app.post("/api/purchasereceipt/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/purchasereceipt/cancelEntry/:id",  controller.cancelEntry);
    app.post('/api/purchasereceipt/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
    app.get("/api/purchasereceipt/getPurchasereceiptAdvancePayment/:id", controller.getAdvancePayment)
};
 