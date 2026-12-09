//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/maintenanceplan.controller');


module.exports = function(app) {
    app.get("/api/maintenanceplan",  controller.getAll);
    app.get('/api/maintenanceplan/getNextItem', controller.getNextItem)
    app.get("/api/maintenanceplan/getByVehicleId/:id",  controller.getByVehicleId);
    app.get("/api/maintenanceplan/:id",  controller.getById);
    app.post("/api/maintenanceplan/add", controller.create);
    app.post("/api/maintenanceplan/update/:id", controller.update);
    app.post("/api/maintenanceplan/search", controller.search);
    app.get("/api/maintenanceplan/deleteItem/:id", controller.deleteItem);
    app.get("/api/maintenanceplan/deleteActivity/:id", controller.deleteActivity);
    app.post("/api/maintenanceplan/searchDocumentNo", controller.searchDocumentNo);
    
};
 