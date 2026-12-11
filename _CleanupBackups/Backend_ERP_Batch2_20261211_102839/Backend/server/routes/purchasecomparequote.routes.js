const controller = require('../controllers/purchasecomparequote.controller');


module.exports = function (app) {
  app.get("/api/purchasecomparequote", controller.getAll);
  app.get('/api/purchasecomparequote/getNextItem', controller.getNextItem)
  app.get('/api/purchasecomparequote/getDropdownData', controller.getDropdownData)
  app.get("/api/purchasecomparequote/:id", controller.getById);
  app.post("/api/purchasecomparequote/add", controller.create);
  app.post("/api/purchasecomparequote/update/:id", controller.update);
  app.get("/api/purchasecomparequote/delete/:id", controller.deleteP);
  app.post("/api/purchasecomparequote/search", controller.search);
  app.post("/api/purchasecomparequote/searchDocumentNo", controller.searchDocumentNo);
  app.post('/api/purchasecomparequote/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

  app.get("/api/purchasecomparequote/cancelEntry/:id", controller.cancelEntry);
  app.post("/api/purchasecomparequote/closeEntry/:id", controller.closeEntry);

};
