//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/costcenter.controller');


module.exports = function (app) {
    app.get("/api/costcenter", controller.getAll);
    app.get('/api/costcenter/getDropdownData', controller.getDropdownData)
    app.get("/api/costcenter/:id", controller.getById);
    app.post("/api/costcenter/add", controller.create);
    app.post("/api/costcenter/update/:id", controller.update);
    app.get("/api/costcenter/getCostCenterByType/:type", controller.getCostCenterByType);
    app.post("/api/costcenter/getCostingByCostcenterProjectId", controller.getCostingByCostcenterProjectId)
    app.post("/api/costcenter/getCostingByProjectId", controller.getCostingByProjectId)

};
