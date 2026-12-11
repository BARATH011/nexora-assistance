const controller = require('../controllers/inspection.controller');

module.exports = function (app) {
    app.post("/api/inspection/add", controller.create);
    app.post("/api/inspection/update/:id", controller.update);
    app.get("/api/inspections", controller.getAll);
    app.post("/api/inspection/search", controller.search);
    app.get("/api/inspection/:id", controller.getById);
    app.post("/api/inspection", controller.getById);
    app.get("/api/inspection/delete/:id", controller.deleteInspection);
}
