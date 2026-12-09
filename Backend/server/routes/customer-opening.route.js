const controller = require('../controllers/customer-opening.controller');

module.exports = function (app) {
    app.get("/api/customer-opening", controller.getAll);
    app.get('/api/customer-opening/getNextDocumentNo', controller.getNextDocumentNo)
    app.get("/api/customer-opening/:id", controller.getById);
    app.post("/api/customer-opening/add", controller.create);
    app.post("/api/customer-opening/update/:id", controller.update);
    app.post("/api/customer-opening/search", controller.search);
    app.get("/api/customer-opening/delete/:id", controller.deleteP);
};