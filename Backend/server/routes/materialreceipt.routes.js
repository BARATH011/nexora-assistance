//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/materialreceipt.controller');


module.exports = function(app) {
    app.get("/api/materialreceipt",  controller.getAll);
    app.get('/api/materialreceipt/getNextItem', controller.getNextItem)
    app.get('/api/materialreceipt/getDropdownData', controller.getDropdownData)
    app.get("/api/materialreceipt/:id",  controller.getById);
    app.post("/api/materialreceipt/add", controller.create);
    app.post("/api/materialreceipt/update/:id", controller.update);
    app.get("/api/materialreceipt/delete/:id",  controller.deleteP);
    app.get("/api/materialreceipt/deleteItem/:id",  controller.deleteItem);
    app.post("/api/materialreceipt/search", controller.search);
    app.post("/api/materialreceipt/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/materialreceipt/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)


    

    //14-07-2026

    app.get("/api/materialreceipt/cancelEntry/:id", controller.cancelEntry);


    
};
 