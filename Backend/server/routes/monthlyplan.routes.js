//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/monthlyplan.controller');


module.exports = function(app) {
    app.get("/api/monthlyplan",  controller.getAll);
    app.get('/api/monthlyplan/getNextItem', controller.getNextItem)
  
    
    //app.post("/api/monthlyplan"getByWoReleased,  controller.getBySelectedId);
    // app.get('/api/monthlyplan/findAll', controller.findAll)
    app.get("/api/monthlyplan/:id",  controller.getById);
    app.post("/api/monthlyplan/add", controller.create);
    app.post("/api/monthlyplan/update/:id", controller.update);
    // app.get("/api/monthlyplan/delete/:id",  controller.deleteP);
   // app.get("/api/monthlyplan/deleteItem/:id",  controller.deleteItem);
    //app.post("/api/monthlyplan/generate",  controller.generateOrder);
    app.post("/api/monthlyplan/search", controller.search);
    // app.post("/api/monthlyplan/searchDocumentNo", controller.searchDocumentNo);
    // app.get("/api/monthlyplan/getByOperationId/:id",  controller.getByOperationId);
    // app.get("/api/monthlyplan/getByWoReleased/:id/:opp_id", controller.getByWoReleased);

    // app.post("/api/monthlyplan/findItems", controller.findItems);
    // app.post("/api/monthlyplan/getItemDetails", controller.getItemDetails);
    // app.get("/api/monthlyplan/getByWorkorderId_new/:wo_id/:opp_id", controller.getByWorkorderId_new);

    // app.get('/api/monthlyplan/getByWorkorderId/:id', controller.getByWorkorderId);
    // app.post('/api/monthlyplan/getByWorkOrderIndentDetails', controller.getByWorkOrderIndentDetails);

  //  app.get("/api/workorder/logs/:id", controller.getLogByParentId)
};
 