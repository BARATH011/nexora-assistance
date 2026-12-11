//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesenquiry.controller');


module.exports = function (app) {
    app.get("/api/salesenquiry", controller.getAll);
    app.get('/api/salesenquiry/getNextItem', controller.getNextItem)
    app.get('/api/salesenquiry/getAllOpenEnquiry', controller.getAllOpenEnquiry);
    app.get('/api/salesenquiry/getDropdownData', controller.getDropdownData)
    app.get('/api/salesenquiry/getByCustId/:id', controller.getByCustomerId)
    app.get('/api/salesenquiry/getBidByCustId/:id', controller.getBidByCustId)
    app.get('/api/salesenquiry/getByEnquiryNo', controller.getByEnquiryNo);
    app.post("/api/salesenquiry", controller.getBySelectedId);

    app.get("/api/salesenquiry/:id", controller.getById);
    app.post("/api/salesenquiry/add", controller.create);
    app.post("/api/salesenquiry/update/:id", controller.update);
    app.post("/api/salesenquiry/search", controller.search);
    app.post("/api/salesenquiry/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/salesenquiry/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

    app.get("/api/salesenquiry/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/salesenquiry/closeEntry/:id", controller.closeEntry);


     app.post("/api/salesenquiry/excelupload", controller.excelupload);

};
