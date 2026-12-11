//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/shift.controller');


module.exports = function(app) {
    app.get("/api/shift",  controller.getAll);
    app.get('/api/shift/getNextItem', controller.getNextItem)
    app.get("/api/shift/:id",  controller.getById);
    app.post("/api/shift/add", controller.create);
    app.post("/api/shift/update/:id", controller.update);

};
 