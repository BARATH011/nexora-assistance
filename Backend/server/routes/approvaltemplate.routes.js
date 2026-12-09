//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/approvaltemplate.controller');


module.exports = function(app) {
    app.get("/api/approvaltemplate",  controller.getAll);
    //app.get('/api/approvaltemplate/getDropdownData', controller.getDropdownData)
    //app.post('/api/approvaltemplate/getItemPriceByParentId', controller.getItemPriceByParentId)
    
    app.get("/api/approvaltemplate/:id",  controller.getById);
    app.post("/api/approvaltemplate/add", controller.addNew);
    app.post("/api/approvaltemplate/update/:id", controller.update);
    app.post("/api/approvaltemplate/search", controller.search);
    app.get("/api/approvaltemplate/deleteOriginators/:id",  controller.deleteOriginators);
    app.get("/api/approvaltemplate/deleteStage/:id",  controller.deleteStage);
   
};
 