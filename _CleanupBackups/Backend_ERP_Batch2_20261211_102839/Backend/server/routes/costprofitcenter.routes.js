//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/costprofitcenter.controller');


module.exports = function (app) {
    app.get("/api/costprofitcenter", controller.getAll);
    app.get('/api/costprofitcenter/getDropdownData', controller.getDropdownData)
    app.get("/api/costprofitcenter/:id", controller.getById);
    app.post("/api/costprofitcenter/add", controller.create);
    app.post("/api/costprofitcenter/update/:id", controller.update);
   // app.get("/api/costprofitcenter/getCostCenterByType/:type", controller.getCostCenterByType);
    app.post("/api/costprofitcenter/getCostingByCostcenterProjectId", controller.getCostingByCostcenterProjectId)
    app.post("/api/costprofitcenter/getCostingByProjectId", controller.getCostingByProjectId)
    app.get("/api/costprofitcenter/getByCostHead/:id", controller.getByCostHead);
    app.get("/api/costprofitcenter/getAllCostProfitDistribution/:id", controller.getAllCostProfitDistribution);

};
