//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/activity.controller');


module.exports = function(app) {
    app.get("/api/activity",  controller.getAll);
    app.get('/api/activity/getNextItem', controller.getNextItem)
    app.get("/api/activity/:id",  controller.getById);
    app.post("/api/activity/add", controller.create);
    app.post("/api/activity/update/:id", controller.update);

};
 