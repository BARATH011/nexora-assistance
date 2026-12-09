//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/bankreconciliation.controller');


module.exports = function(app) {
    app.get("/api/bankreconciliation",  controller.getAll);
    app.get('/api/bankreconciliation/getNextItem', controller.getNextItem)
    app.get('/api/bankreconciliation/getDropdownData', controller.getDropdownData)
    app.post('/api/bankreconciliation/getCreditDebitByAccount', controller.getCreditDebitByAccount)
    app.get('/api/bankreconciliation/getPurchaseCreditByVendor/:id', controller.getPurchaseCreditByVendor)
    
    app.get("/api/bankreconciliation/:id",  controller.getById);
    app.post("/api/bankreconciliation/add", controller.create);
    app.post("/api/bankreconciliation/update/:id", controller.update);
    app.post("/api/bankreconciliation/search", controller.search);
    app.post("/api/bankreconciliation/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/bankreconciliation/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
 