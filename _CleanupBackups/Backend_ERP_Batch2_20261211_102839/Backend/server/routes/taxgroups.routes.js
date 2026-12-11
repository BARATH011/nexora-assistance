//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/taxgroups.controller');


module.exports = function(app) {
    app.get("/api/taxgroups",  controller.getAll);
    //app.get('/api/taxgroups/getDropdownData', controller.getDropdownData)
    app.get("/api/taxgroups/:id",  controller.getById);
    app.post("/api/taxgroups/add", controller.addNew);
    app.post("/api/taxgroups/update/:id", controller.update);

};
 