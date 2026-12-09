const controller = require('../controllers/joborderdc.controller');

module.exports = function (app) {
    app.post("/api/joborderdc/add", controller.create);
    app.post("/api/joborderdc/update/:id", controller.update);
    app.get("/api/job-order-dc/list", controller.getAll);
    app.post("/api/joborderdc/search", controller.search);
    app.get("/api/joborderdc/:id", controller.getById);
    app.post("/api/joborderdc", controller.getBySelectedId);
    app.get("/api/joborderdc/details/:id", controller.getById);
    app.get("/api/joborderdc/deleteItem/:id", controller.deleteItem); 
}