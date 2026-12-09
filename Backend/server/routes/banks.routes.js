//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/bank.controller');


module.exports = function(app) {
    app.get("/api/banks",  controller.getAll);
   // app.get('/api/banks/getDropdownData', controller.getDropdownData)
    //app.get("/api/banks/:id",  controller.getById);
    app.post("/api/banks/add", controller.addNew);
    app.post("/api/banks/update/:id", controller.update);

};
 