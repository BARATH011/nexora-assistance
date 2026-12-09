const controller = require('../controllers/serviceCompletion.controller');

module.exports = function(app) {
    app.get("/api/service-completion", controller.getAll);
    app.get('/api/service-completion/getNextItem', controller.getNextItem);
    app.get('/api/service-completion/getDropdownData', controller.getDropdownData);
    app.get('/api/service-completion/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-completion/getByServiceCallId/:service_call_id', controller.getByServiceCallId);
    app.get('/api/service-completion/getByJobCardId/:job_card_id', controller.getByJobCardId);
    app.get('/api/service-completion/getByServiceCallNum/:service_call_num', controller.getByServiceCallNum);
    app.get('/api/service-completion/getByJobCardNum/:job_card_num', controller.getByJobCardNum);
    app.post("/api/service-completion", controller.getBySelectedId);
    app.get("/api/service-completion/:id", controller.getById);
    app.post("/api/service-completion/add", controller.create);
    app.post("/api/service-completion/update/:id", controller.update);
    app.get("/api/service-completion/delete/:id", controller.deleteCompletion);
    app.post("/api/service-completion/search", controller.search);
    app.post("/api/service-completion/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-completion/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-completion/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-completion/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-completion/closeEntry/:id", controller.closeEntry);
    app.post("/api/service-completion/verify/:id", controller.verifyCompletion);
};