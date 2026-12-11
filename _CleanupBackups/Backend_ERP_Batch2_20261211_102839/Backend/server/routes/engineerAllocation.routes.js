const controller = require('../controllers/engineerAllocation.controller');

module.exports = function(app) {
    app.get("/api/engineer-allocation", controller.getAll);
    app.get('/api/engineer-allocation/getNextItem', controller.getNextItem);
    app.get('/api/engineer-allocation/getDropdownData', controller.getDropdownData);
    app.get('/api/engineer-allocation/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/engineer-allocation/getByServiceCallId/:id', controller.getByServiceCallId);
    app.get('/api/engineer-allocation/getByEngineerId/:id', controller.getByEngineerId);
    app.post("/api/engineer-allocation", controller.getBySelectedId);
    app.get("/api/engineer-allocation/:id", controller.getById);
    app.post("/api/engineer-allocation/add", controller.create);
    app.post("/api/engineer-allocation/update/:id", controller.update);
    app.get("/api/engineer-allocation/delete/:id", controller.deleteAllocation);
    app.post("/api/engineer-allocation/search", controller.search);
    app.post("/api/engineer-allocation/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/engineer-allocation/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/engineer-allocation/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/engineer-allocation/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/engineer-allocation/closeEntry/:id", controller.closeEntry);
    app.post("/api/engineer-allocation/reallocate/:id", controller.reallocate);
};