const controller = require('../controllers/correctiveAction.controller');

module.exports = function(app) {
    app.get("/api/corrective-action", controller.getAll);
    app.get('/api/corrective-action/getNextItem', controller.getNextItem);
    app.get('/api/corrective-action/getDropdownData', controller.getDropdownData);
    app.get('/api/corrective-action/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/corrective-action/getByComplaintId/:complaint_id', controller.getByComplaintId);
    app.get('/api/corrective-action/getByComplaintNum/:complaint_num', controller.getByComplaintNum);
    app.get('/api/corrective-action/getByContractRef/:contract_reference', controller.getByContractRef);
    app.post("/api/corrective-action", controller.getBySelectedId);
    app.get("/api/corrective-action/:id", controller.getById);
    app.post("/api/corrective-action/add", controller.create);
    app.post("/api/corrective-action/update/:id", controller.update);
    app.get("/api/corrective-action/delete/:id", controller.deleteAction);
    app.post("/api/corrective-action/search", controller.search);
    app.post("/api/corrective-action/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/corrective-action/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/corrective-action/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/corrective-action/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/corrective-action/closeEntry/:id", controller.closeEntry);
    app.post("/api/corrective-action/complete/:id", controller.completeAction);
    app.post("/api/corrective-action/assign/:id", controller.assignAction);
};