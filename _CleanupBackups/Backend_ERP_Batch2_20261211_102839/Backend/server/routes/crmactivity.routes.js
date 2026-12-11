const controller = require('../controllers/crmactivity.controller');

module.exports = function (app) {
    app.post("/api/crmactivity/add", controller.create);
    app.post("/api/crmactivity/update/:id", controller.update);
    app.get("/api/crmactivity/list", controller.getAll);
    app.post("/api/crmactivity/search", controller.search);
    app.get("/api/crmactivity/:id", controller.getById);
    app.get("/api/crmactivity/delete/:id", controller.deleteActivity);
}