const controller = require('../controllers/inventory-counting.controller');

module.exports = function (app) {
    app.get("/api/inventory-counting", controller.getAll);
    app.get('/api/inventory-counting/getNextDocumentNo', controller.getNextDocumentNo)
    app.get("/api/inventory-counting/:id", controller.getById);
    app.post("/api/inventory-counting/add", controller.create);
    app.post("/api/inventory-counting/update/:id", controller.update);
    app.post("/api/inventory-counting/search", controller.search);
    app.get("/api/inventory-counting/delete/:id", controller.deleteP);
};