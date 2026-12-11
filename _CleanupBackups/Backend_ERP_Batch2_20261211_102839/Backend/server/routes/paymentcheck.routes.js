//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/paymentcheck.controller');


module.exports = function (app) {
    app.get("/api/paymentcheck", controller.getAll);
    app.get('/api/paymentcheck/getNextItem', controller.getNextItem)
    app.get("/api/paymentcheck/:id", controller.getById);
    app.post("/api/paymentcheck/add", controller.create);
    app.post("/api/paymentcheck/search", controller.search);
    app.get('/api/paymentcheck/getNextItem', controller.getNextItem)


    app.post("/api/paymentcheck/update/:id", controller.update);
    // app.get("/api/paymentcheck/deleteItem/:id", controller.deletePMChecklist);

};
