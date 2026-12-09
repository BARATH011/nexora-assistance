
const controller = require('../controllers/advpayment.controller');


module.exports = function (app) {
    app.get("/api/advancepayment", controller.getAll);
    app.get('/api/advancepayment/getNextItem', controller.getNextItem)
    app.get("/api/advancepayment/:id", controller.getById);
    app.post("/api/advancepayment", controller.getBySelectedId);
    app.post("/api/advancepayment/add", controller.create);
    app.post("/api/advancepayment/update/:id", controller.update);
    app.post("/api/advancepayment/search", controller.search);
    app.post("/api/advancepayment/searchDocumentNo", controller.searchDocumentNo);
    app.get('/api/advancepayment/getByCustId/:id', controller.getByCustomerId)
    app.post('/api/advancepayment/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

      app.get('/api/advancepayment/cancel/:id', controller.cancelAdvance);
      app.get('/api/advancepayment/close/:id', controller.closeAdvance);


};
