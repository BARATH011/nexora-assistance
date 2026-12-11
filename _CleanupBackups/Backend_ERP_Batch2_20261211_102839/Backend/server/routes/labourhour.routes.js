//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/labourhour.controller');


module.exports = function(app) {
    app.get("/api/labourhour",  controller.getAll);
    //app.get('/api/labourhour/getDropdownData', controller.getDropdownData)
    app.get("/api/labourhour/:id",  controller.getById);
    app.post("/api/labourhour/add", controller.create);
    app.post("/api/labourhour/update/:id", controller.update);

};
 