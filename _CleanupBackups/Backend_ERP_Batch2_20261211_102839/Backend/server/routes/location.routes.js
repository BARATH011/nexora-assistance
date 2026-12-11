//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/location.controller');


module.exports = function(app) {
    app.get("/api/location",  controller.getAll);
    //app.get('/api/location/getDropdownData', controller.getDropdownData)
    app.get("/api/location/:id",  controller.getById);
    app.post("/api/location/add", controller.addNew);
    app.post("/api/location/update/:id", controller.update);

};
 