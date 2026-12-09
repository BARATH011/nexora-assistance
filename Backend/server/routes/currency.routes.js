//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/currency.controller');


module.exports = function(app) {
    app.get("/api/currency",  controller.getAll);
    app.get('/api/currency/getDropdownData', controller.getDropdownData)
    app.get("/api/currency/:id",  controller.getById);
    app.post("/api/currency/add", controller.create);
    app.post("/api/currency/update/:id", controller.update);

};
 