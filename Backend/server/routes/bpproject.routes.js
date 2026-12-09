//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/bpProject.controller');


module.exports = function (app) {
    app.get("/api/bpproject", controller.getAll);
    app.get('/api/bpproject/getAllProjectWithSaleOrder', controller.getAllProjectWithSaleOrder)

    app.get("/api/bpproject/:id", controller.getById);
    app.post("/api/bpproject/add", controller.create);
    app.post("/api/bpproject/update/:id", controller.update);
    app.post('api/bpproject/getPurchaseValueByProjectId', controller.getPurchaseValueByProjectId)
};
