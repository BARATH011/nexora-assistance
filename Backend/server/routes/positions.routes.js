//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/positions.controller');


module.exports = function(app) {
    app.get("/api/positions",  controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    app.get("/api/positions/:id",  controller.getById);
    app.post("/api/positions/add", controller.addNew);
    app.post("/api/positions/update/:id", controller.update);

};
 