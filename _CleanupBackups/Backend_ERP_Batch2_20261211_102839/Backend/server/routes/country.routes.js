//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/country.controller');


module.exports = function(app) {
    app.get("/api/country",  controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    //app.get("/api/country/:id",  controller.getById);
    app.post("/api/country/add", controller.addNew);
    app.post("/api/country/update/:id", controller.update);

};
 