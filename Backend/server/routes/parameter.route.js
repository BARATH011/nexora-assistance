const controller = require('../controllers/parameter.controller');

module.exports = function(app) {
    app.get("/api/parameter", controller.getAll);
    app.get('/api/parameter/getNextItem', controller.getNextItem);
    app.get("/api/parameter/:id", controller.getById);
    app.post("/api/parameter/add", controller.create);
    app.post("/api/parameter/update/:id", controller.update);
};