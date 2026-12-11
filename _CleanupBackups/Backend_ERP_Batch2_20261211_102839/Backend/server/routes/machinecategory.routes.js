//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/machinecategory.controller');


module.exports = function(app) {
    app.get("/api/machinecategory",  controller.getAll);
    app.get('/api/machinecategory/getNextItem', controller.getNextItem)
    app.get("/api/machinecategory/:id",  controller.getById);
    app.post("/api/machinecategory/add", controller.create);
    app.post("/api/machinecategory/update/:id", controller.update);

};
 