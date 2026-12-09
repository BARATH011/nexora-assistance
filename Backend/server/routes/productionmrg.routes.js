//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/productionmrg.controller');


module.exports = function(app) {
    app.get("/api/productionmrg",  controller.getAll);
    app.get('/api/productionmrg/getNextItem', controller.getNextItem)
   // app.get('/api/productionmrg/getDropdownData', controller.getDropdownData)
   // app.get('/api/productionmrg/getByCustId/:id', controller.getByCustomerId)
  //  app.post("/api/productionmrg",  controller.getBySelectedId);
    app.get("/api/productionmrg/:id",  controller.getById);
    app.post("/api/productionmrg/add", controller.create);
    app.post("/api/productionmrg/update/:id", controller.update);

    app.get("/api/productionmrg/getGeneralIndentDetails/:id/:wo_id", controller.getGeneralIndentDetails);
    
    app.post("/api/productionmrg/search", controller.search);
  //  app.post("/api/productionmrg/searchDocumentNo", controller.searchDocumentNo);
   // app.get("/api/productionmrg/getByItemId/:id",  controller.getByItemId);
};
 