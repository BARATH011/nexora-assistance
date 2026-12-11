const controller = require('../controllers/installAssign.controller');

module.exports = function(app) {
    app.get("/api/install-assign", controller.getAll);
    app.get('/api/install-assign/getNextItem', controller.getNextItem);
    app.get('/api/install-assign/getDropdownData', controller.getDropdownData);
    app.get('/api/install-assign/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/install-assign/getByInstallReqId/:id', controller.getByInstallReqId);
    app.get('/api/install-assign/getByEngineerId/:id', controller.getByEngineerId);
    app.post("/api/install-assign", controller.getBySelectedId);
    app.get("/api/install-assign/:id", controller.getById);
    app.post("/api/install-assign/add", controller.create);
    app.post("/api/install-assign/update/:id", controller.update);
    app.get("/api/install-assign/delete/:id", controller.deleteAssignment);
    app.get("/api/install-assign/deleteItem/:id", controller.deleteItem);
    app.post("/api/install-assign/search", controller.search);
    app.post("/api/install-assign/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/install-assign/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/install-assign/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/install-assign/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/install-assign/closeEntry/:id", controller.closeEntry);
    app.post("/api/install-assign/completeEntry/:id", controller.completeEntry);
    app.get("/api/install-assign/getByStatus/:status", controller.getByStatus);
};