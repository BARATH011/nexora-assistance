//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/maintenancecarriedout.controller');


module.exports = function (app) {
    app.get("/api/maintenancecarriedout", controller.getAll);
    app.get("/api/maintenancecarriedout/getByStatusOpen",  controller.getByStatusOpen);
    app.get("/api/maintenancecarriedout/getOpenExcludePIndent",  controller.getOpenExcludePIndent);
    app.get('/api/maintenancecarriedout/getNextItem', controller.getNextItem)
    app.get("/api/maintenancecarriedout/:id", controller.getById);
    app.post("/api/maintenancecarriedout", controller.getBySelectedId);
    app.post("/api/maintenancecarriedout/add", controller.create);
    app.post("/api/maintenancecarriedout/update/:id", controller.update);
    app.post("/api/maintenancecarriedout/search", controller.search);
    app.get("/api/maintenancecarriedout/deleteItem/:id", controller.deleteItem);
    app.get("/api/maintenancecarriedout/deleteActivity/:id", controller.deleteActivity);
    app.get("/api/maintenancecarriedout/deleteManhours/:id", controller.deleteManhours);
    app.post("/api/maintenancecarriedout/searchDocumentNo", controller.searchDocumentNo);
};
