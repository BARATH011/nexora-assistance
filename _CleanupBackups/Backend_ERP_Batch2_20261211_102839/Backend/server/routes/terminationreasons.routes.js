//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/terminationreason.controller');


module.exports = function(app) {
    app.get("/api/terminationreasons",  controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    app.get("/api/terminationreasons/:id",  controller.getById);
    app.post("/api/terminationreasons/add", controller.addNew);
    app.post("/api/terminationreasons/update/:id", controller.update);

};
 