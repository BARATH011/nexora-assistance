const controller = require('../controllers/controlplan.controller');

module.exports = function (app) {
    app.post("/api/controlplan/add", controller.create);
    app.post("/api/controlplan/update/:id", controller.update);
    app.get("/api/controlplan", controller.getAll);
    app.post("/api/controlplan/search", controller.search);
    app.get("/api/controlplan/:id", controller.getById);
    app.get("/api/controlplan/details/:id", controller.getById);
    app.get("/api/controlplan/delete/:id", controller.deleteItem);
}