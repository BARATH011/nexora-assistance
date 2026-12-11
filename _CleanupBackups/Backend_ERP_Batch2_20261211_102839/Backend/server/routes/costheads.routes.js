//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/costheads.controller');


module.exports = function (app) {
    app.get("/api/costheads", controller.getAll);
    app.get("/api/costheads/:id", controller.getById);
    app.post("/api/costheads/add", controller.addNew);
    app.post("/api/costheads/update/:id", controller.update);
    app.post("/api/costheads/updateAll", controller.updateAll);
    app.get("/api/costheads/getByCostType/:ctype", controller.getByCostType);

};
