const controller = require('../controllers/source.controller');

module.exports = function(app) {
    app.get("/api/source", controller.getAll);
    app.get('/api/source/getDropdownData', controller.getDropdownData);
    app.get("/api/source/:id", controller.getById);
    app.post("/api/source/add", controller.create);
    app.post("/api/source/update/:id", controller.update);
};