const controller = require('../controllers/bp-opening.controller');

module.exports = function (app) {
    app.get("/api/bp-opening", controller.getAll);
    app.get('/api/bp-opening/getNextDocumentNo', controller.getNextDocumentNo);
    app.get("/api/bp-opening/:id", controller.getById);
    app.post("/api/bp-opening/add", controller.create);
    app.post("/api/bp-opening/update/:id", controller.update);
    app.post("/api/bp-opening/search", controller.search);
    app.get("/api/bp-opening/delete/:id", controller.deleteP);
    app.post("/api/bp-opening/fixHistoricalOpeningBalanceSigns", controller.fixHistoricalOpeningBalanceSigns);
};