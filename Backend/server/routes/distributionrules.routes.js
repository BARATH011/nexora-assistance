//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/distributionrules.controller');


module.exports = function (app) {
    app.get("/api/distributionrules", controller.getAll);
    app.get('/api/distributionrules/getDropdownData', controller.getDropdownData)
    app.get("/api/distributionrules/:id", controller.getById);
    app.post("/api/distributionrules/add", controller.create);
    app.post("/api/distributionrules/update/:id", controller.update);
   // app.get("/api/distributionrules/getCostCenterByType/:type", controller.getCostCenterByType);
   
    // app.get("/api/distributionrules/getByCostHead/:id", controller.getByCostHead);

};
