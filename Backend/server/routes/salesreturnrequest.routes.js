//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/salesreturnrequest.controller');


module.exports = function (app) {
  app.get("/api/salesreturnrequest", controller.getAll);
  app.post("/api/salesreturnrequest", controller.getBySelectedId);
  app.get('/api/salesreturnrequest/getNextItem', controller.getNextItem)
  app.get('/api/salesreturnrequest/getDropdownData', controller.getDropdownData)
  app.get("/api/salesreturnrequest/:id", controller.getById);
  app.post("/api/salesreturnrequest/add", controller.create);
  app.post("/api/salesreturnrequest/update/:id", controller.update);
  app.post("/api/salesreturnrequest/search", controller.search);
  app.post("/api/salesreturnrequest/searchDocumentNo", controller.searchDocumentNo);
  app.get('/api/salesreturnrequest/getByCustId/:id', controller.getByCustomerId)
  app.post('/api/salesreturnrequest/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

  app.get("/api/salesreturnrequest/cancel/:id", controller.cancelEntry);
  app.get("/api/salesreturnrequest/close/:id", controller.closeEntry);
};
