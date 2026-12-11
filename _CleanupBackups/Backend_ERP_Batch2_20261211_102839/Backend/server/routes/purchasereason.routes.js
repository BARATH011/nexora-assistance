//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/purchasereason.controller');


module.exports = function (app) {
    app.get("/api/purchasereason", controller.getPurchaseReasons);
    app.get('/api/purchasereason/getDropdownData', controller.getDropdownData)
    app.get("/api/purchasereason/:id", controller.getPurchaseReason);
    app.post("/api/purchasereason/add", controller.addgetPurchaseReasons);
    app.post("/api/purchasereason/update/:id", controller.updatePurchaseReasons);

};
