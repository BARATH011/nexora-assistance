const controller = require('../controllers/preInstallCheck.controller');

module.exports = function(app) {
    app.get("/api/pre-install-check", controller.getAll);
    app.get('/api/pre-install-check/getNextItem', controller.getNextItem);
    app.get('/api/pre-install-check/getDropdownData', controller.getDropdownData);
    app.get('/api/pre-install-check/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/pre-install-check/getByAssignmentId/:id', controller.getByAssignmentId);
    app.get('/api/pre-install-check/getByInspectorId/:id', controller.getByInspectorId);
    app.post("/api/pre-install-check", controller.getBySelectedId);
    app.get("/api/pre-install-check/:id", controller.getById);
    app.post("/api/pre-install-check/add", controller.create);
    app.post("/api/pre-install-check/update/:id", controller.update);
    app.get("/api/pre-install-check/delete/:id", controller.deletePreInstallCheck);
    app.get("/api/pre-install-check/deleteChecklist/:type/:id", controller.deleteChecklist);
    app.post("/api/pre-install-check/search", controller.search);
    app.post("/api/pre-install-check/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/pre-install-check/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/pre-install-check/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/pre-install-check/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/pre-install-check/closeEntry/:id", controller.closeEntry);
    app.post("/api/pre-install-check/approveEntry/:id", controller.approveEntry);
    app.get("/api/pre-install-check/getByStatus/:status", controller.getByStatus);
};