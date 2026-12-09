//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/department.controller');


module.exports = function(app) {
    app.get("/api/department",  controller.getAll);
    app.get("/api/department/:id",  controller.getById);
    app.post("/api/department/add", controller.create);
    app.post("/api/department/update/:id", controller.update);

};
 