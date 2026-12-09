//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/productionmaterialissue.controller');


module.exports = function(app) {
    app.get("/api/productionmaterialissue",  controller.getAll);
    app.get('/api/productionmaterialissue/getNextItem', controller.getNextItem)
   // app.get('/api/productionmaterialissue/getDropdownData', controller.getDropdownData)
   // app.get('/api/productionmaterialissue/getByCustId/:id', controller.getByCustomerId)
  //  app.post("/api/productionmaterialissue",  controller.getBySelectedId);
    app.get("/api/productionmaterialissue/:id",  controller.getById);
    app.post("/api/productionmaterialissue/add", controller.create);
    app.post("/api/productionmaterialissue/update/:id", controller.update);
    app.post("/api/productionmaterialissue/search", controller.search);
  //  app.post("/api/productionmaterialissue/searchDocumentNo", controller.searchDocumentNo);
   // app.get("/api/productionmaterialissue/getByItemId/:id",  controller.getByItemId);
};
 