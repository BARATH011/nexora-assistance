//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchasecreditmemo.controller');


module.exports = function(app) {
    app.get("/api/purchasecredit",  controller.getAll);
    app.get('/api/purchasecredit/getNextItem', controller.getNextItem)
    app.get('/api/purchasecredit/getDropdownData', controller.getDropdownData)
    app.get("/api/purchasecredit/:id",  controller.getById);
    app.post("/api/purchasecredit/add", controller.create);
    app.post("/api/purchasecredit/update/:id", controller.update);
    app.get("/api/purchasecredit/delete/:id",  controller.deleteP);
    app.get("/api/purchasecredit/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchasecredit/search", controller.search);
    app.post("/api/purchasecredit/searchDocumentNo", controller.searchDocumentNo);
     app.get("/api/purchasecredit/cancelEntry/:id",  controller.cancelEntry);
     app.post('/api/purchasecredit/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

      app.get("/api/purchasecredit/cancel/:id", controller.cancelEntry);
      app.get("/api/purchasecredit/close/:id", controller.closeEntry);


};
 