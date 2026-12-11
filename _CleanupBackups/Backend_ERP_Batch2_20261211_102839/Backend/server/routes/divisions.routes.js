//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/divisions.controller');


module.exports = function(app) {
    app.get("/api/divisions",  controller.getAll);
    app.get("/api/divisions/:id",  controller.getById);
    app.post("/api/divisions/add", controller.addNew);
    app.post("/api/divisions/update/:id", controller.update);

};
 