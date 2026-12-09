//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/freightsetup.controller');


module.exports = function(app) {
    app.get("/api/freightsetup",  controller.getAll);
    app.get('/api/freightsetup/getDropdownData', controller.getDropdownData)
    app.get("/api/freightsetup/:id",  controller.getById);
    app.post("/api/freightsetup/add", controller.create);
    app.post("/api/freightsetup/update/:id", controller.update);

};
 