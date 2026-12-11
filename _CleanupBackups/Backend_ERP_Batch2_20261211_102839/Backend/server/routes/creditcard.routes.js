//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/creditcard.controller');


module.exports = function(app) {
    app.get("/api/creditcard",  controller.getAll);
   // app.get('/api/creditcard/getDropdownData', controller.getDropdownData)
    //app.get("/api/creditcard/:id",  controller.getById);
    app.post("/api/creditcard/add", controller.addNew);
    app.post("/api/creditcard/update/:id", controller.update);

};
 