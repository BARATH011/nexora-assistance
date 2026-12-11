//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/periodindicator.controller');


module.exports = function(app) {
    app.get("/api/periodindicator",  controller.getAll);
    //app.get('/api/periodindicator/getDropdownData', controller.getDropdownData)
    app.get("/api/periodindicator/:id",  controller.getById);
    app.post("/api/periodindicator/add", controller.addNew);
    app.post("/api/periodindicator/update/:id", controller.update);

};
 