const controller = require('../controllers/serviceType.controller');

module.exports = function(app) {
    app.get("/api/service-type", controller.getAll);
    app.post("/api/service-type", controller.getAll);
    app.get('/api/service-type/getDropdownData', controller.getDropdownData);
    app.get("/api/service-type/:id", controller.getById);
    app.post("/api/service-type/add", controller.create);
    app.post("/api/service-type/update/:id", controller.update);
    app.get("/api/service-type/delete/:id", controller.delete);
};