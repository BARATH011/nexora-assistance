//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/mobilization.controller');


module.exports = function(app) {
    app.get("/api/mobilization",  controller.getAll);
    app.get('/api/mobilization/getNextItem', controller.getNextItem)
    app.get("/api/mobilization/:id",  controller.getById);
    app.post("/api/mobilization/add", controller.create);
    app.post("/api/mobilization/update/:id", controller.update);
    app.post("/api/mobilization/search", controller.search);
    app.get("/api/mobilization/deleteItem/:id", controller.deleteItem);
};
 