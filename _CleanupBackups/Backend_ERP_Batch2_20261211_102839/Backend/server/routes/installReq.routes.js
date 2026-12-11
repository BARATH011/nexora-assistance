const controller = require('../controllers/installReq.controller');

module.exports = function(app) {
    app.get("/api/install-req", controller.getAll);
    app.get('/api/install-req/getNextItem', controller.getNextItem);
    app.get('/api/install-req/getDropdownData', controller.getDropdownData);
    app.get('/api/install-req/getByCustomerId/:id', controller.getByCustomerId);
    app.post("/api/install-req", controller.getBySelectedId);
    app.get("/api/install-req/:id", controller.getById);
    app.post("/api/install-req/add", controller.create);
    app.post("/api/install-req/update/:id", controller.update);
    app.get("/api/install-req/delete/:id", controller.deleteInstallReq);
    app.get("/api/install-req/deleteItem/:id", controller.deleteItem);
    app.get("/api/install-req/deleteEngg/:id", controller.deleteEngineer);
    app.post("/api/install-req/search", controller.search);
    app.post("/api/install-req/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/install-req/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/install-req/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/install-req/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

}; 