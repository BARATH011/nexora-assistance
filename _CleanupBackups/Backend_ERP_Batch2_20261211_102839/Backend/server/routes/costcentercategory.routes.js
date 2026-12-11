//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/costcentercategory.controller');


module.exports = function(app) {
    app.get("/api/costcentercategory",  controller.getAll);
    app.get("/api/costcentercategory/:id",  controller.getById);
    app.post("/api/costcentercategory/add", controller.addNew);
    app.post("/api/costcentercategory/update/:id", controller.update);

};
 