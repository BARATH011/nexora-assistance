//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/purchasequotation.controller');


module.exports = function (app) {
  app.get("/api/purchasequotation", controller.getAll);
  app.get('/api/purchasequotation/getNextItem', controller.getNextItem)
  app.get('/api/purchasequotation/getDropdownData', controller.getDropdownData)
  app.get('/api/purchasequotation/getByCustId/:id', controller.getByCustomerId)
  app.get('/api/purchasequotation/getByBaseId/:base_type/:base_id', controller.getByBaseId)
  app.post("/api/purchasequotation", controller.getBySelectedId);
  app.get("/api/purchasequotation/:id", controller.getById);
  app.post("/api/purchasequotation/add", controller.create);
  app.post("/api/purchasequotation/update/:id", controller.update);
  app.get("/api/purchasequotation/delete/:id", controller.deleteP);
  app.get("/api/purchasequotation/deleteItem/:id", controller.deleteItem);
  app.post("/api/purchasequotation/search", controller.search);
  app.post("/api/purchasequotation/searchDocumentNo", controller.searchDocumentNo);
  app.get("/api/purchasequotation/cancelEntry/:id", controller.cancelEntry);
  app.post('/api/purchasequotation/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

  app.get("/api/purchasequotation/cancelEntry/:id", controller.cancelEntry);
  app.post("/api/purchasequotation/closeEntry/:id", controller.closeEntry);


};
