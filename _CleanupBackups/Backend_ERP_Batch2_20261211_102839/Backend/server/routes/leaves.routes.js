//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/leaves.controller');


module.exports = function(app) {
    app.get("/api/leaves",  controller.getAll);
    //app.get('/api/leaves/getDropdownData', controller.getDropdownData)
    app.get("/api/leaves/:id",  controller.getById);
    app.post("/api/leaves/add", controller.create);
    app.post("/api/leaves/update/:id", controller.update);

};
 