const controller = require('../controllers/customerComplaint.controller');

module.exports = function(app) {
    app.get("/api/customer-complaint", controller.getAll);
    app.get('/api/customer-complaint/getNextItem', controller.getNextItem);
    app.get('/api/customer-complaint/getDropdownData', controller.getDropdownData);
    app.get('/api/customer-complaint/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/customer-complaint/getByServiceCallNum/:service_call_num', controller.getByServiceCallNum);
    app.get('/api/customer-complaint/getByServiceCompletionNum/:service_completion_num', controller.getByServiceCompletionNum);
    app.get('/api/customer-complaint/getByContractRef/:contract_reference', controller.getByContractRef);
    app.post("/api/customer-complaint", controller.getBySelectedId);
    app.get("/api/customer-complaint/:id", controller.getById);
    app.post("/api/customer-complaint/add", controller.create);
    app.post("/api/customer-complaint/update/:id", controller.update);
    app.get("/api/customer-complaint/delete/:id", controller.deleteComplaint);
    app.post("/api/customer-complaint/search", controller.search);
    app.post("/api/customer-complaint/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/customer-complaint/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/customer-complaint/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/customer-complaint/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/customer-complaint/closeEntry/:id", controller.closeEntry);
    app.post("/api/customer-complaint/resolve/:id", controller.resolveComplaint);
    app.post("/api/customer-complaint/assign/:id", controller.assignComplaint);
};