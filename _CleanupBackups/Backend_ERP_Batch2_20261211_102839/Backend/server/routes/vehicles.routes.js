//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/vehicles.controller');


module.exports = function(app) {
    app.get("/api/vehicles",  controller.getAll);
    app.get('/api/vehicles/getNextItem', controller.getNextItem)
    app.get('/api/vehicles/getFueltankerVehicle', controller.getFueltankerVehicle)
    app.get("/api/vehicles/:id",  controller.getById);
    app.post("/api/vehicles/add", controller.create);
    app.post("/api/vehicles/update/:id", controller.update);
    app.get("/api/vehicles/findVehicleByStatus/:status_id",  controller.findVehicleByStatus);
    app.post("/api/vehicles/getFueltankerVehicleWithStock", controller.getFueltankerVehicleWithStock);
    
};
 