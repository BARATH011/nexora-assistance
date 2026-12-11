//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/payrollsetup.controller');


module.exports = function(app) {
    app.get("/api/payrollsetup",  controller.getAll);
    //app.get('/api/payrollsetup/getDropdownData', controller.getDropdownData)
    app.get("/api/payrollsetup/:id",  controller.getById);
    app.post("/api/payrollsetup/add", controller.create);
    app.post("/api/payrollsetup/update/:id", controller.update);

};
 