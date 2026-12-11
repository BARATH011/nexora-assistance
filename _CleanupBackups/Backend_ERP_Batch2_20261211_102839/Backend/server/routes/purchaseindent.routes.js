//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/purchaseindent.controller');


module.exports = function (app) {
    app.get("/api/purchaseindent", controller.getAll);
    app.post("/api/purchaseindent", controller.getBySelectedId);
    app.get("/api/purchaseindent/getByStatusOpen", controller.getByStatusOpen);
    app.get('/api/purchaseindent/getNextItem', controller.getNextItem)
    app.get('/api/purchaseindent/getDropdownData', controller.getDropdownData)
    app.get("/api/purchaseindent/:id", controller.getById);
    app.post("/api/purchaseindent/add", controller.create);
    app.post("/api/purchaseindent/update/:id", controller.update);
    app.get('/api/purchaseindent/getByIntentType/:type', controller.getByIntentType)
    app.get("/api/purchaseindent/delete/:id", controller.deleteP);
    app.get("/api/purchaseindent/deleteItem/:id", controller.deleteItem);
    app.post("/api/purchaseindent/search", controller.search);
    app.post("/api/purchaseindent/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/purchaseindent/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/purchaseindent/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

    app.get("/api/purchaseindent/cancelEntry/:id", controller.cancelEntry);
                app.post("/api/purchaseindent/closeEntry/:id", controller.closeEntry);
};
