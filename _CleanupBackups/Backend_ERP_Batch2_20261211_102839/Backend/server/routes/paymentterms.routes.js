//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/paymentterms.controller');


module.exports = function(app) {
    app.get("/api/paymentterms",  controller.getAll);
    app.get("/api/paymentterms/:id",  controller.getId);
    app.post("/api/paymentterms/add", controller.addNew);
    app.post("/api/paymentterms/update/:id", controller.update);

};
 