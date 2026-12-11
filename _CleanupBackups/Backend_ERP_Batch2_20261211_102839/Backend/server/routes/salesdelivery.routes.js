//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesdelivery.controller');
module.exports = function (app) {
  app.get("/api/salesdelivery", controller.getAll);
  app.get('/api/salesdelivery/getNextItem', controller.getNextItem)
  app.get('/api/salesdelivery/getDropdownData', controller.getDropdownData)
  app.get('/api/salesdelivery/getByCustId/:id', controller.getByCustomerId)
  app.post("/api/salesdelivery", controller.getBySelectedId);
  app.get("/api/salesdelivery/:id", controller.getById);
  app.post("/api/salesdelivery/add", controller.create);
  app.post("/api/salesdelivery/update/:id", controller.update);
  app.post("/api/salesdelivery/search", controller.search);
  app.post("/api/salesdelivery/searchDocumentNo", controller.searchDocumentNo);
  app.post('/api/salesdelivery/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
  app.get("/api/salesdelivery/cancelEntry/:id", controller.cancelEntry);
  app.post("/api/salesdelivery/cancelEntry/:id", controller.cancelEntry);
  app.get("/api/salesdelivery/getCancelJournal/:id", controller.getCancelJournal);
  app.post("/api/salesdelivery/closeEntry/:id", controller.closeEntry);
  app.get("/api/salesdelivery/getSalesdeliveryAdvancePayment/:id", controller.getAdvancePayment)
  app.get("/api/salesdelivery/report/:id", controller.getDeliveryReport);
  app.post("/api/reports/getSalesDeliveryRegisterReport", controller.getDeliveryRegisterReport);
  app.get("/api/salesdelivery/:id", controller.getById);
  app.post("/api/salesdelivery/getRevisionByDocumentId", controller.getRevisionByDocumentId);
  app.post("/api/salesdelivery/getRevisionData", controller.getRevisionData);
  app.post("/api/salesdelivery/check-order-tax", controller.checkOrderTax);
};
