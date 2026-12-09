const controller = require('../controllers/serviceFeedback.controller');

module.exports = function(app) {
    app.get("/api/service-feedback", controller.getAll);
    app.get('/api/service-feedback/getNextItem', controller.getNextItem);
    app.get('/api/service-feedback/getDropdownData', controller.getDropdownData);
    app.get('/api/service-feedback/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-feedback/getByServiceCallNum/:service_call_num', controller.getByServiceCallNum);
    app.get('/api/service-feedback/getByServiceCompletionNum/:service_completion_num', controller.getByServiceCompletionNum);
    app.post("/api/service-feedback", controller.getBySelectedId);
    app.get("/api/service-feedback/:id", controller.getById);
    app.post("/api/service-feedback/add", controller.create);
    app.post("/api/service-feedback/update/:id", controller.update);
    app.get("/api/service-feedback/delete/:id", controller.deleteFeedback);
    app.post("/api/service-feedback/search", controller.search);
    app.post("/api/service-feedback/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-feedback/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-feedback/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-feedback/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-feedback/closeEntry/:id", controller.closeEntry);
};