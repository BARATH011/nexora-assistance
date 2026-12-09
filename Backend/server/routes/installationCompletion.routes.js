const controller = require('../controllers/installationCompletion.controller');

module.exports = function (app) {
    app.get("/api/installation-completion", controller.getAll);
    app.get('/api/installation-completion/getNextItem', controller.getNextItem);
    app.get('/api/installation-completion/getDropdownData', controller.getDropdownData);
    app.get('/api/installation-completion/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/installation-completion/getByCustomerIdforAMC/:id', controller.getByCustomerIdForAMC);
    
    app.get('/api/installation-completion/getByAssignmentId/:id', controller.getByAssignmentId);
    app.get('/api/installation-completion/getByEngineerId/:id', controller.getByEngineerId);
    app.post("/api/installation-completion", controller.getBySelectedId);
    app.get("/api/installation-completion/:id", controller.getById);
    app.post("/api/installation-completion/add", controller.create);
    app.post("/api/installation-completion/update/:id", controller.update);
    app.get("/api/installation-completion/delete/:id", controller.deleteCompletion);
    app.get("/api/installation-completion/deleteItem/:id", controller.deleteItem);
    app.get("/api/installation-completion/deleteChecklist/:type/:id", controller.deleteChecklist);
    app.post("/api/installation-completion/search", controller.search);
    app.post("/api/installation-completion/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/installation-completion/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/installation-completion/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/installation-completion/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/installation-completion/closeEntry/:id", controller.closeEntry);
    app.post("/api/installation-completion/approveEntry/:id", controller.approveEntry);
    app.get("/api/installation-completion/getByStatus/:status", controller.getByStatus);
    app.get("/api/installation-completion/logs/:id", controller.getLogByParentId);
    app.get("/api/install-complete/deleteEngg/:id", controller.deleteEngineer);

};