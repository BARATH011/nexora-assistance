//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/state.controller');


module.exports = function(app) {
    app.get("/api/states",  controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    app.get("/api/states/:id",  controller.getById);
    app.get("/api/states/country/:id",  controller.getByCountryId);
    
    app.post("/api/states/add", controller.addNew);
    app.post("/api/states/update/:id", controller.update);

};
 