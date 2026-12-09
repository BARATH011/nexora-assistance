const controller = require('../controllers/joborder.controller');

module.exports = function (app) {
    app.post("/api/joborder/add", controller.create);
    app.post("/api/joborder/update/:id", controller.update);
    app.get("/api/joborder/list", controller.getAll);
    app.get("/api/joborder/get_pendinglist", controller.getPendingList);
    app.post("/api/joborder/search", controller.search);
    app.get("/api/joborder/:id", controller.getById);
    app.post("/api/joborder/items", controller.getBySelectedId);
    app.get("/api/joborder/details/:id", controller.getById);
    app.get("/api/joborder/deleteItem/:id", controller.deleteItem);
    app.get("/api/joborder/operations/:id", controller.getOperationsByOrderId);
    app.get("/api/joborder/bom/:id", controller.getBomByOrderId);
}