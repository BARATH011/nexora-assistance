const controller = require('../controllers/inwardinspection.controller');

module.exports = function (app) {
    app.post("/api/inward-inspection/add", controller.create);
    app.post("/api/inward-inspection/update/:id", controller.update);
    app.get("/api/inward-inspection/list", controller.getAll);
    app.post("/api/inward-inspection/search", controller.search);
    app.get("/api/inward-inspection/:id", controller.getById);
    // app.post("/api/inward-inspection", controller.getBySelectedId);
    app.get("/api/inward-inspection/delete/:id", controller.deleteInspec);
}