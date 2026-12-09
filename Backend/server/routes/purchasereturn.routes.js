//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchasereturn.controller');


module.exports = function(app) {
    app.get("/api/purchasereturn",  controller.getAll);
    app.get('/api/purchasereturn/getNextItem', controller.getNextItem)
    app.get('/api/purchasereturn/getDropdownData', controller.getDropdownData)
    app.get("/api/purchasereturn/:id",  controller.getById);
    app.post("/api/purchasereturn/add", controller.create);
    app.post("/api/purchasereturn/update/:id", controller.update);
    app.get("/api/purchasereturn/delete/:id",  controller.deleteP);
    app.get("/api/purchasereturn/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchasereturn/search", controller.search);
    app.post("/api/purchasereturn/searchDocumentNo", controller.searchDocumentNo);
     app.get("/api/purchasereturn/cancelEntry/:id",  controller.cancelEntry);
     app.post('/api/purchasereturn/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)


        app.get('/api/purchasereturn/cancel/:id', controller.cancelAdvance);
                app.get('/api/purchasereturn/close/:id', controller.closeAdvance);
};
 