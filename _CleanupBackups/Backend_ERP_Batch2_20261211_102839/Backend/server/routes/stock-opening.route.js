const controller = require('../controllers/stock-opening.controller');

module.exports = function (app) {
    app.get("/api/stock-opening", controller.getAll);
    app.get('/api/stock-opening/getNextDocumentNo', controller.getNextDocumentNo)
    app.get("/api/stock-opening/:id", controller.getById);
    app.post("/api/stock-opening/add", controller.create);
    app.post("/api/stock-opening/update/:id", controller.update);
    app.post("/api/stock-opening/search", controller.search);
    app.get("/api/stock-opening/delete/:id", controller.deleteP);
};