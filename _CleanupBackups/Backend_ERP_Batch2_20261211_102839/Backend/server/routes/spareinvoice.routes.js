const controller = require('../controllers/spareinvoice.controller');

module.exports = function (app) {
    app.get('/api/spareinvoice', controller.getAll);
    app.get('/api/spareinvoice/getNextItem', controller.getNextItem);
    app.get('/api/spareinvoice/getDropdownData', controller.getDropdownData);
    app.get('/api/spareinvoice/:id', controller.getById);
    app.post('/api/spareinvoice', controller.getBySelectedId);
    app.post('/api/spareinvoice/add', controller.create);
    app.post('/api/spareinvoice/update/:id', controller.update);
    app.post('/api/spareinvoice/search', controller.search);
    app.post('/api/spareinvoice/searchDocumentNo', controller.searchDocumentNo);
    app.get('/api/spareinvoice/getByCustId/:id', controller.getByCustomerId);
    app.post('/api/spareinvoice/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
    app.get('/api/spareinvoice/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/spareinvoice/cancelEntry/:id', controller.cancelEntry);
    app.post('/api/spareinvoice/closeEntry/:id', controller.closeEntry);
    app.get('/api/spareinvoice/logs/:id', controller.getLogByParentId);
};