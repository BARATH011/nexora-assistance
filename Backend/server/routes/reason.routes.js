//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/reason.controller');


module.exports = function(app) {
    app.get("/api/reason",  controller.getAll);
    app.get('/api/reason/getNextItem', controller.getNextItem)
    app.get("/api/reason/:id",  controller.getById);
    app.post("/api/reason/add", controller.create);
    app.post("/api/reason/update/:id", controller.update);

};
 