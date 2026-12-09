const controller = require('../controllers/contra.controller');

module.exports = function (app) {
    app.get("/api/contra", controller.getAll);
    app.get('/api/contra/getNextItem', controller.getNextItem)
    app.get("/api/contra/getContraReport", controller.getContraReport); 
    app.get("/api/contra/:id", controller.getById);
    app.post("/api/contra/add", controller.create);
    app.post("/api/contra/update/:id", controller.update);
    app.post("/api/contra/search", controller.search);
    app.get("/api/contra/delete/:id", controller.deleteP);
};