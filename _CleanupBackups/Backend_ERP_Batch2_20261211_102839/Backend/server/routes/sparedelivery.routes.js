const controller = require('../controllers/sparedelivery.controller');

module.exports = function (app) {
    app.get('/api/sparedelivery', controller.getAll);
    app.get('/api/sparedelivery/getNextItem', controller.getNextItem);
    app.get('/api/sparedelivery/getDropdownData', controller.getDropdownData);
    app.get('/api/sparedelivery/:id', controller.getById);
    app.post('/api/sparedelivery', controller.getBySelectedId);
    app.post('/api/sparedelivery/add', controller.create);
    app.post('/api/sparedelivery/update/:id', controller.update);
    app.post('/api/sparedelivery/search', controller.search);
    app.post('/api/sparedelivery/searchDocumentNo', controller.searchDocumentNo);
    app.get('/api/sparedelivery/getByCustId/:id', controller.getByCustomerId);
    app.get('/api/sparedelivery/remaining/:id', controller.getRemainingForServiceCall);
    app.get('/api/sparedelivery/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/sparedelivery/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/sparedelivery/closeEntry/:id', controller.closeEntry);
    app.get('/api/sparedelivery/logs/:id', controller.getLogByParentId);
};
