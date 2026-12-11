const controller = require('../controllers/serviceamc.controller');

module.exports = function(app) {
    app.get("/api/service-amc", controller.getAll);
    app.get('/api/service-amc/getNextItem', controller.getNextItem);
    app.get('/api/service-amc/getDropdownData', controller.getDropdownData);
    app.get('/api/service-amc/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-amc/getByamcNo/:amc_no', controller.getByamcNo);
    app.get('/api/service-amc/getUsedSourcePmsIds', controller.getUsedSourcePmsIds);
    app.post("/api/service-amc", controller.getBySelectedId);
    app.get("/api/service-amc/:id", controller.getById);
    app.post("/api/service-amc/add", controller.create);
    app.post("/api/service-amc/update/:id", controller.update);
    app.get("/api/service-amc/delete/:id", controller.deleteamc);
    app.post("/api/service-amc/search", controller.search);
    app.post("/api/service-amc/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-amc/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-amc/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-amc/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-amc/closeEntry/:id", controller.closeEntry);
    app.post("/api/service-amc/renew/:id", controller.renewamc);
    app.get('/api/service-amc/getByamcId/:amcId', controller.getByamcId);
    app.get('/api/service-amc/logs/:id', controller.getLogByParentId);
};