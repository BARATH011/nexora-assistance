const controller = require('../controllers/jobworkdelivery.controller');

module.exports = function (app) {

    app.post("/api/jobworkdelivery/add", controller.create);
    app.post("/api/jobworkdelivery/update/:id", controller.update);
    app.get("/api/jobworkdelivery/list", controller.getAll);
    app.post("/api/jobworkdelivery/search", controller.search);
    app.get("/api/jobworkdelivery/:id", controller.getById);
    app.post("/api/jobworkdelivery", controller.getBySelectedId);
    app.get("/api/jobworkdelivery/details/:id", controller.getById);
    app.get("/api/jobworkdelivery/deleteItem/:id", controller.deleteItem);
}