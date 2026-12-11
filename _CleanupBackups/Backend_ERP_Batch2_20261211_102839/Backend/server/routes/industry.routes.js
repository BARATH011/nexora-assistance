//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/industry.controller');


module.exports = function(app) {
    app.get("/api/industry",  controller.getAll);
   // app.get('/api/industry/getDropdownData', controller.getDropdownData)
    app.get("/api/industry/:id",  controller.getById);
    app.post("/api/industry/add", controller.addNew);
    app.post("/api/industry/update/:id", controller.update);

};
 