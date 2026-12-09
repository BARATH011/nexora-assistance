//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/customerreceipt.controller');


module.exports = function(app) {
    app.get("/api/customerreceipt",  controller.getAll);
    app.get('/api/customerreceipt/getNextItem', controller.getNextItem)
    app.get('/api/customerreceipt/getDropdownData', controller.getDropdownData)
    app.get("/api/customerreceipt/:id",  controller.getById);
    app.post("/api/customerreceipt/add", controller.create);
    app.post("/api/customerreceipt/update/:id", controller.update);
    app.get("/api/customerreceipt/delete/:id",  controller.deleteP);
    app.get("/api/customerreceipt/deleteItem/:id",  controller.deleteItem);
    app.post("/api/customerreceipt/search", controller.search);
    app.post("/api/customerreceipt/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/customerreceipt/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
 