//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/payperiod.controller');


module.exports = function(app) {
    app.get("/api/payperiod",  controller.getAll);
    //app.get('/api/payperiod/getDropdownData', controller.getDropdownData)
    app.get("/api/payperiod/:id",  controller.getById);
    app.post("/api/payperiod/add", controller.create);
    app.post("/api/payperiod/update/:id", controller.update);

};
 