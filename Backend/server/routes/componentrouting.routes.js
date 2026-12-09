//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/componentrouting.controller');


module.exports = function(app) {
    app.get("/api/componentrouting",  controller.getAll);
    app.get('/api/componentrouting/getNextItem', controller.getNextItem)
    //app.get('/api/componentrouting/getDropdownData', controller.getDropdownData)
    app.get("/api/componentrouting/:id",  controller.getById);
    app.post("/api/componentrouting/add", controller.create);
    app.post("/api/componentrouting/update/:id", controller.update);
    app.get("/api/componentrouting/deleteItem/:id", controller.deleteItem);
    app.get("/api/componentrouting/deleteMachine/:id", controller.deleteMachine);
    app.get("/api/componentrouting/deleteTool/:id", controller.deleteTool);
    app.get("/api/componentrouting/deleteBOM/:id", controller.deleteBOM);
    

};
 