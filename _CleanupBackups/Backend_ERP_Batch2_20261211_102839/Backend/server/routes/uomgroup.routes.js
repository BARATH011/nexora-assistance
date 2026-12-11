//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/uomgroup.controller');


module.exports = function(app) {
    app.get("/api/uomgroup",  controller.getAll);
    app.get("/api/uomgroup/:id",  controller.getId);
    app.post("/api/uomgroup/add", controller.addNew);
    app.post("/api/uomgroup/update/:id", controller.update);

};
 