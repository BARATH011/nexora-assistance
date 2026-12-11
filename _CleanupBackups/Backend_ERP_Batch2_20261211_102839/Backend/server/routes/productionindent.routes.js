//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/productionindent.controller');


module.exports = function(app) {
    app.get("/api/productionindent",  controller.getAll);
    app.get('/api/productionindent/getNextItem', controller.getNextItem)
   // app.get('/api/productionindent/getDropdownData', controller.getDropdownData)
    app.get('/api/productionindent/getByIndentId/:id', controller.getByIndentId)
    app.get('/api/productionindent/findAll', controller.findAll)

    
    app.get("/api/productionindent/getPIndentDetails/:id/:wo_id", controller.getPIndentDetails)
  //  app.post("/api/productionindent",  controller.getBySelectedId);
    app.get("/api/productionindent/:id",  controller.getById);
    app.post("/api/productionindent/add", controller.create);
    app.post("/api/productionindent/update/:id", controller.update);
    app.post("/api/productionindent/search", controller.search);
    app.post("/api/productionindent/findItems", controller.findItems);
    app.post("/api/productionindent/getItemDetails", controller.getItemDetails);

  //  app.post("/api/productionindent/searchDocumentNo", controller.searchDocumentNo);
   // app.get("/api/productionindent/getByItemId/:id",  controller.getByItemId);
};
 