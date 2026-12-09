const controller = require('../controllers/joborderamendment.controller');

module.exports = function (app) {
    app.post("/api/joborderamendment/add", controller.create);
    app.post("/api/joborderamendment/update/:id", controller.update);
    app.get("/api/job-order-amendment/list", controller.getAll);
    app.post("/api/joborderamendment/search", controller.search);
    app.get("/api/joborderamendment/:id", controller.getById);
    app.post("/api/joborderamendment", controller.getBySelectedId);
    app.get("/api/joborderamendment/details/:id", controller.getById);
    app.get("/api/joborderamendment/deleteItem/:id", controller.deleteItem);
}
