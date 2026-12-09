//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/vehiclecategory.controller');


module.exports = function(app) {
    app.get("/api/vehiclecategory",  controller.getAll);
    app.get('/api/vehiclecategory/getNextItem', controller.getNextItem)
    app.get("/api/vehiclecategory/:id",  controller.getById);
    app.post("/api/vehiclecategory/add", controller.create);
    app.post("/api/vehiclecategory/update/:id", controller.update);

};
 