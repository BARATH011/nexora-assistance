//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/messages.controller');


module.exports = function(app) {
    app.get("/api/messages",  controller.getAll);
    //app.get('/api/approvalinbox/getDropdownData', controller.getDropdownData)
    app.get('/api/messages/openMessage/:id', controller.openMessage)
    
    app.get("/api/messages/:id",  controller.getById);
    app.post("/api/messages/add", controller.addNew);
    app.post("/api/messages/updateApprovalItem/:id", controller.updateStatus);
    app.post("/api/messages/search", controller.search);
};
 