//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/machine.controller');


module.exports = function (app) {
    app.get("/api/machine", controller.getAll);
   
    app.get('/api/machine/getNextItem', controller.getNextItem)
    app.get("/api/machine/:id", controller.getById);
    app.post("/api/machine/add", controller.create);
    app.post("/api/machine/update/:id", controller.update);
    app.post("/api/machine/getToolListOnly", controller.getToolListOnly);
    app.get("/api/machine/deleteTechItem/:id", controller.deleteTechItem);
    app.get("/api/machine/deleteSpareItem/:id", controller.deleteSpareItem);
};
