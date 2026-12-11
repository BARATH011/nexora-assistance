//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/salesemp.controller');


module.exports = function(app) {
    app.get("/api/salesemp",  controller.getAll);
   // app.get('/api/salesemp/getDropdownData', controller.getDropdownData)
    app.get("/api/salesemp/:id",  controller.getById);
    app.post("/api/salesemp/add", controller.addNew);
    app.post("/api/salesemp/update/:id", controller.update);

};
 