//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/purchaseorder.controller');


module.exports = function (app) {
    app.get("/api/purchaseorder", controller.getAll);
    app.get('/api/purchaseorder/getNextItem', controller.getNextItem)
    app.get('/api/purchaseorder/getDropdownData', controller.getDropdownData)
    app.get('/api/purchaseorder/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/purchaseorder", controller.getBySelectedId);
    app.get("/api/purchaseorder/:id", controller.getById);
    app.post("/api/purchaseorder/add", controller.create);
    app.post("/api/purchaseorder/update/:id", controller.update);
    app.get("/api/purchaseorder/delete/:id", controller.deleteP);
    app.get("/api/purchaseorder/deleteItem/:id", controller.deleteItem);
    app.post("/api/purchaseorder/generate", controller.generateOrder);
    app.post("/api/purchaseorder/generateOrderByCompareQuote", controller.generateOrderByCompareQuote);
    app.post("/api/purchaseorder/search", controller.search);
    app.post("/api/purchaseorder/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/purchaseorder/logs/:id", controller.getLogByParentId)
    app.get("/api/purchaseorder/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/purchaseorder/cancelPOEntry/:id", controller.cancelEntry);
    app.post("/api/purchaseorder/closePOEntry/:id", controller.closeEntry);
    app.post('/api/purchaseorder/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
    app.post("/api/purchaseorder/getCostcenterValueByProject", controller.getCostcenterValueByProject);
    app.get("/api/purchaseorder/getPurchaseorderAdvancePayment/:id", controller.getAdvancePayment)
    app.get("/api/purchaseorder/getHistory/:id", controller.getHistory)
};
