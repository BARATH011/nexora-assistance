//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/assets.controller');


module.exports = function(app) {
    app.get("/api/assets",  controller.getAll);
    app.get('/api/assets/getDropdownData', controller.getDropdownData)
    app.get('/api/assets/getByItemlistId/:id', controller.getByItemlistId)
    app.get("/api/assets/:id",  controller.getId);
    app.post("/api/assets/add", controller.addNew);
    app.post("/api/assets/update/:id", controller.update);
    app.post("/api/assets/getItemCost", controller.getItemCostById)
};
 