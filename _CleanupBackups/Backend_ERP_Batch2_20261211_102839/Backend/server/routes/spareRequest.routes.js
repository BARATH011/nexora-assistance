const controller = require('../controllers/spareRequest.controller');

module.exports = function(app) {
    app.get("/api/spare-request", controller.getAll);
    app.get('/api/spare-request/getNextItem', controller.getNextItem);
    app.get('/api/spare-request/getDropdownData', controller.getDropdownData);
    app.get('/api/spare-request/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/spare-request/getByServiceCallNo/:service_call_no', controller.getByServiceCallNo);
    app.get('/api/spare-request/getByJobCardNo/:job_card_no', controller.getByJobCardNo);
    app.post("/api/spare-request", controller.getBySelectedId);
    app.get("/api/spare-request/:id", controller.getById);
    app.post("/api/spare-request/add", controller.create);
    app.post("/api/spare-request/update/:id", controller.update);
    app.get("/api/spare-request/delete/:id", controller.deleteRequest);
    app.get("/api/spare-request/deleteSpare/:id", controller.deleteSpare);
    app.post("/api/spare-request/search", controller.search);
    app.post("/api/spare-request/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/spare-request/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/spare-request/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/spare-request/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/spare-request/closeEntry/:id", controller.closeEntry);
    app.post("/api/spare-request/approve/:id", controller.approveRequest);
    app.post("/api/spare-request/reject/:id", controller.rejectRequest);
};