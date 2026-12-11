//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesquotation.controller');


module.exports = function (app) {
    app.get("/api/salesquotation", controller.getAll);
    app.get('/api/salesquotation/getNextItem', controller.getNextItem)
    app.get('/api/salesquotation/getDropdownData', controller.getDropdownData)
    app.get('/api/salesquotation/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/salesquotation", controller.getBySelectedId);
    app.get("/api/salesquotation/:id", controller.getById);
    app.post("/api/salesquotation/add", controller.create);
    app.post("/api/salesquotation/update/:id", controller.update);
    app.post("/api/salesquotation/search", controller.search);
    app.post("/api/salesquotation/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/salesquotation/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

    app.get("/api/salesquotation/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/salesquotation/closeEntry/:id", controller.closeEntry);

    app.post("/api/salesquotation/getRevisionByDocumentId", controller.getRevisionByDocumentId);
    app.post("/api/salesquotation/getRevisionData", controller.getRevisionData);
    app.post("/api/salesquotation/getSalesQuotationByClientIdRevisionId", controller.getSalesQuotationByClientIdRevisionId);

};
