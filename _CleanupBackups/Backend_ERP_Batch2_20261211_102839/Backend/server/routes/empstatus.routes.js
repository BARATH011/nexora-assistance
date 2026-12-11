//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/empstatus.controller');


module.exports = function(app) {
    app.get("/api/empstatus",  controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    app.get("/api/empstatus/:id",  controller.getById);
    app.post("/api/empstatus/add", controller.addNew);
    app.post("/api/empstatus/update/:id", controller.update);

};
 