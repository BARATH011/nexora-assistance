const controller = require('../controllers/servicepms.controller');

module.exports = function(app) {
    app.get("/api/service-pms", controller.getAll);
    app.get('/api/service-pms/getNextItem', controller.getNextItem);
    app.get('/api/service-pms/getDropdownData', controller.getDropdownData);
    app.get('/api/service-pms/getByCustomerId/:id', controller.getByCustomerId);
    app.get('/api/service-pms/getByPmsNo/:pms_no', controller.getByPmsNo);
    app.post("/api/service-pms", controller.getBySelectedId);
    app.get("/api/service-pms/:id", controller.getById);
    app.post("/api/service-pms/add", controller.create);
    app.post("/api/service-pms/update/:id", controller.update);
    app.get("/api/service-pms/delete/:id", controller.deletePMS);
    app.post("/api/service-pms/search", controller.search);
    app.post("/api/service-pms/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/service-pms/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/service-pms/cancelEntry/:id", controller.cancelEntry);
    app.post('/api/service-pms/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.post("/api/service-pms/closeEntry/:id", controller.closeEntry);
    app.post("/api/service-pms/renew/:id", controller.renewPMS);
    app.get('/api/service-pms/getByPmsId/:pmsId', controller.getByPmsId);
    app.get('/api/service-pms/logs/:id', controller.getLogByParentId);
};