//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/alertsetup.controller');


module.exports = function(app) {
    app.get("/api/alertsetup",  controller.getAll);
    //app.get('/api/alertsetup/getDropdownData', controller.getDropdownData)
    app.get('/api/alertsetup/getUsersById', controller.getUsersById)
    app.get('/api/alertsetup/getAllQueries', controller.getAllQueries)
    app.get("/api/alertsetup/:id",  controller.getById);
    app.post("/api/alertsetup/add", controller.addNew);
    app.post("/api/alertsetup/update/:id", controller.update);
    app.post("/api/alertsetup/search", controller.search);
};
 