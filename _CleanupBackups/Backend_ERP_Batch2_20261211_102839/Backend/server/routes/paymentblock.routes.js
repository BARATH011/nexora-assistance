//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/paymentblock.controller');


module.exports = function(app) {
    app.get("/api/paymentblock",  controller.getAll);
    //app.get('/api/paymentblock/getDropdownData', controller.getDropdownData)
    app.get("/api/paymentblock/:id",  controller.getById);
    app.post("/api/paymentblock/add", controller.addNew);
    app.post("/api/paymentblock/update/:id", controller.update);

};
 