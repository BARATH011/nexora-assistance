const controller = require('../controllers/serviceExecution.controller');

module.exports = function(app) {
    app.get("/api/service-execution", controller.getAll);
    app.get('/api/service-execution/getNextItem', controller.getNextItem);
    app.get('/api/service-execution/getDropdownData', controller.getDropdownData);
    app.get('/api/service-execution/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-execution/getByServiceCallNum/:service_call_num', controller.getByServiceCallNum);
    app.get('/api/service-execution/getByJobCardNum/:job_card_num', controller.getByJobCardNum);
    app.post("/api/service-execution", controller.getBySelectedId);
    app.get("/api/service-execution/:id", controller.getById);
    app.post("/api/service-execution/add", controller.create);
    app.post("/api/service-execution/update/:id", controller.update);
    app.get("/api/service-execution/delete/:id", controller.deleteExecution);
    app.get("/api/service-execution/deleteSpare/:id", controller.deleteSpare);
    app.post("/api/service-execution/search", controller.search);
    app.post("/api/service-execution/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-execution/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-execution/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-execution/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-execution/closeEntry/:id", controller.closeEntry);
    app.post("/api/service-execution/complete/:id", controller.completeExecution);
};