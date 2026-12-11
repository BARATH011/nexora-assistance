const controller = require('../controllers/serviceContract.controller');

module.exports = function(app) {
    app.get("/api/service-contract", controller.getAll);
    app.get('/api/service-contract/getNextItem', controller.getNextItem);
    app.get('/api/service-contract/getDropdownData', controller.getDropdownData);
    app.get('/api/service-contract/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-contract/getByContractNo/:contract_no', controller.getByContractNo);
    app.post("/api/service-contract", controller.getBySelectedId);
    app.get("/api/service-contract/:id", controller.getById);
    app.post("/api/service-contract/add", controller.create);
    app.post("/api/service-contract/update/:id", controller.update);
    app.get("/api/service-contract/delete/:id", controller.deleteContract);
    app.post("/api/service-contract/search", controller.search);
    app.post("/api/service-contract/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-contract/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-contract/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-contract/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-contract/closeEntry/:id", controller.closeEntry);
    app.post("/api/service-contract/renew/:id", controller.renewContract);
};