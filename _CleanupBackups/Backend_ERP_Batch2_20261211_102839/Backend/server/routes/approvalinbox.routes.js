//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/approvalinbox.controller');


module.exports = function(app) {
    app.get("/api/approvalinbox",  controller.getAll);
    //app.get('/api/approvalinbox/getDropdownData', controller.getDropdownData)
    //app.post('/api/approvalinbox/getItemPriceByParentId', controller.getItemPriceByParentId)
    
    app.get("/api/approvalinbox/:id",  controller.getById);
    app.post("/api/approvalinbox/add", controller.addNew);
    app.post("/api/approvalinbox/updateApprovalItem/:id", controller.updateStatus);
    app.post("/api/approvalinbox/search", controller.search);
    app.post("/api/approvalinbox/getAuthorizerDetails", controller.getAuthorizerDetails);
};
 