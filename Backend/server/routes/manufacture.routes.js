//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/manufacture.controller');


module.exports = function(app) {
    app.get("/api/manufacture",  controller.getAll);
    //app.get('/api/manufacture/getDropdownData', controller.getDropdownData)
    app.get("/api/manufacture/:id",  controller.getById);
    app.post("/api/manufacture/add", controller.addNew);
    app.post("/api/manufacture/update/:id", controller.update);
     app.delete("/api/manufacture/delete/:id", controller.delete);

};
 