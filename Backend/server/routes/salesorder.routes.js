//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesorder.controller');


module.exports = function (app) {
  app.get("/api/salesorder", controller.getAll);
  app.get("/api/salesorder_open", controller.getAll_Open);
  app.get('/api/salesorder/getNextItem', controller.getNextItem)
  app.get('/api/salesorder/getDropdownData', controller.getDropdownData)
  app.get('/api/salesorder/getByCustId/:id', controller.getByCustomerId)
  app.get('/api/salesorder/getBySalesTypeCustId/:id', controller.getBySalesTypeCustId)
  app.get('/api/salesorder/restriction/warehouse', controller.getWarehouseRestriction)
    app.get('/api/salesorder/restriction/allowed-warehouses', controller.getAllowedWarehouses)
  app.post("/api/salesorder", controller.getBySelectedId);
  app.get("/api/salesorder/:id", controller.getById);
  app.post("/api/salesorder/add", controller.create);
  app.post("/api/salesorder/update/:id", controller.update);
  app.post("/api/salesorder/search", controller.search);
  app.post("/api/salesorder/searchDocumentNo", controller.searchDocumentNo);
  app.get("/api/salesorder/getByItemId/:id", controller.getByItemId);
  app.post('/api/salesorder/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
  app.post("/api/salesorder/getRevisionByDocumentId", controller.getRevisionByDocumentId);
  app.post("/api/salesorder/getRevisionData", controller.getRevisionData);
  app.post("/api/salesorder/getSalesOrderByClientIdRevisionId", controller.getSalesOrderByClientIdRevisionId);

  app.get("/api/salesorder/cancelEntry/:id", controller.cancelEntry);
  app.post("/api/salesorder/closeEntry/:id", controller.closeEntry);
  app.post("/api/salesorder/getForDelivery", controller.getForDelivery);
  //  app.post("/api/salesorder/getSalesorderAdvancePayment/:id", controller.closeEntry);
};
