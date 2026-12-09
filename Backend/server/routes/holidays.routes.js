//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/holidays.controller');


module.exports = function(app) {
    app.get("/api/holidays",  controller.getAll);
    //app.get('/api/holidays/getDropdownData', controller.getDropdownData)
    app.get("/api/holidays/:id",  controller.getById);
    app.post("/api/holidays/add", controller.addNew);
    app.post("/api/holidays/update/:id", controller.update);

};
 