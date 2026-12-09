//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/purchaserequest.controller');


module.exports = function(app) {
    app.get("/api/purchaserequest",  controller.getAll);
    app.get('/api/purchaserequest/getNextItem', controller.getNextItem)
    app.get('/api/purchaserequest/getDropdownData', controller.getDropdownData)
    //app.get('/api/purchaserequest/getByCustId/:id', controller.getByCustomerId)
    // app.post("/api/purchaserequest",  controller.getBySelectedId);
    app.get("/api/purchaserequest/:id",  controller.getById);
    app.post("/api/purchaserequest/add", controller.create);
    app.post("/api/purchaserequest/update/:id", controller.update);
    app.get("/api/purchaserequest/delete/:id",  controller.deleteP);
    app.get("/api/purchaserequest/deleteItem/:id",  controller.deleteItem);
    app.post("/api/purchaserequest/search", controller.search);
    app.post("/api/purchaserequest/searchDocumentNo", controller.searchDocumentNo);
     app.get("/api/purchaserequest/cancelEntry/:id",  controller.cancelEntry);
     app.post('/api/purchaserequest/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
 