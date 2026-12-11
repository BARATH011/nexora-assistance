const controller = require('../controllers/jobwork.controller');

module.exports = function (app) {
    // app.get("/api/jobworkorder", controller.getAll);
    app.post("/api/jobworkorder/add", controller.create);
    app.post("/api/jobworkorder/update/:id", controller.update);
    app.get("/api/job-work-order/list", controller.getAll);
    app.post("/api/jobworkorder/search", controller.search);
    app.get("/api/jobworkorder/:id", controller.getById);
    app.post("/api/jobworkorder", controller.getBySelectedId);
    app.get("/api/jobworkorder/details/:id", controller.getById);
    app.get("/api/jobworkorder/deleteItem/:id", controller.deleteItem);
}