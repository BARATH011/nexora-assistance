const controller = require('../controllers/serviceinvoice.controller');

module.exports = function (app) {
    app.get('/api/serviceinvoice', controller.getAll);
    app.get('/api/serviceinvoice/getNextItem', controller.getNextItem);
    app.get('/api/serviceinvoice/:id', controller.getById);
    app.post('/api/serviceinvoice/add', controller.create);
    app.post('/api/serviceinvoice/update/:id', controller.update);
    app.post('/api/serviceinvoice/search', controller.search);
    app.post('/api/serviceinvoice/searchDocumentNo', controller.searchDocumentNo);
    app.get('/api/serviceinvoice/getByCustomerId/:id', controller.getByCustomerId);
    app.post('/api/serviceinvoice/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.get('/api/serviceinvoice/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/serviceinvoice/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/serviceinvoice/closeEntry/:id', controller.closeEntry);
    app.get('/api/serviceinvoice/logs/:id', controller.getLogByParentId);
};