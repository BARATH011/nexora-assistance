//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesinvoice.controller');


module.exports = function (app) {
    app.get("/api/salesinvoice", controller.getAll);
    app.get('/api/salesinvoice/getNextItem', controller.getNextItem)
    app.get('/api/salesinvoice/getDropdownData', controller.getDropdownData)
    app.get("/api/salesinvoice/:id", controller.getById);
    app.post("/api/salesinvoice", controller.getBySelectedId);
    app.post("/api/salesinvoice/add", controller.create);
    app.post("/api/salesinvoice/update/:id", controller.update);
    app.post("/api/salesinvoice/search", controller.search);
    app.post("/api/salesinvoice/searchDocumentNo", controller.searchDocumentNo);
    app.get('/api/salesinvoice/getByCustId/:id', controller.getByCustomerId)
    app.post('/api/salesinvoice/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
    app.get("/api/salesinvoice/cancelEntry/:id", controller.cancelEntry);
    app.get("/api/salesinvoice/getCancelJournal/:id", controller.getCancelJournal);
    app.post("/api/salesinvoice/closeEntry/:id", controller.closeEntry);
    app.get('/api/salesinvoice/getByCustId/install_req/:id', controller.getByCustomerId_Install_req)
    app.post("/api/reports/getSalesInvoiceRegisterReport", controller.getInvoiceRegisterReport);
    app.post("/api/salesinvoice/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/salesinvoice/closeEntry/:id", controller.closeEntry);
    app.post('/api/reports/getSalesCreditMemoRegisterReport', controller.getCreditMemoRegisterReport);
    app.post('/api/reports/getSalesCreditMemoDocwiseReport', controller.getCreditMemoDocwiseReport);
};
