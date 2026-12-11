//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/shippingtype.controller');


module.exports = function(app) {
    app.get("/api/shippingtype",  controller.getAll);
    app.get("/api/shippingtype/:id",  controller.getById);
    app.post("/api/shippingtype/add", controller.create);
    app.post("/api/shippingtype/update/:id", controller.update);

};
 