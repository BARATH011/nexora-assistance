//const { verifySignUp } = require("../middleware");
const controller =  require('../controllers/workorder.controller');

module.exports = function(app) {
    app.get("/api/workorder",  controller.getAll);
    app.get('/api/workorder/getNextItem', controller.getNextItem)
    app.get('/api/workorder/getDropdownData', controller.getDropdownData)
    app.get('/api/workorder/getByCustId/:id', controller.getByCustomerId)
    //app.post("/api/workorder"getByWoReleased,  controller.getBySelectedId);
    app.get('/api/workorder/findAll', controller.findAll)
    app.get("/api/workorder/:id",  controller.getById);
    app.post("/api/workorder/add", controller.create);
    app.post("/api/workorder/update/:id", controller.update);
    app.get("/api/workorder/delete/:id",  controller.deleteP);
   // app.get("/api/workorder/deleteItem/:id",  controller.deleteItem);
    //app.post("/api/workorder/generate",  controller.generateOrder);
    app.post("/api/workorder/details_and_routings", controller.getWorkOrderWithDetailsAndRoutings);

    app.post("/api/workorder/search", controller.search);
    app.post("/api/workorder/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/workorder/getByOperationId/:id",  controller.getByOperationId);
    app.get("/api/workorder/getByWoReleased/:id/:opp_id", controller.getByWoReleased);
    app.get("/api/workorder/getByworkorder_item/:id/:opp_id", controller.getByworkorder_item);
    //app.get("/api/workorder/getBywork_orderdetails_basedItemID/:id/:opp_id", controller.getBywork_orderdetails_basedItemID);

    app.post("/api/workorder/findItems", controller.findItems);
    app.post("/api/workorder/getItemDetails", controller.getItemDetails);
    app.get("/api/workorder/getByWorkorderId_new/:wo_id/:opp_id", controller.getByWorkorderId_new);

    app.get('/api/workorder/getByWorkorderId/:id', controller.getByWorkorderId);
    app.post('/api/workorder/getByWorkOrderIndentDetails', controller.getByWorkOrderIndentDetails);

  //  app.get("/api/workorder/logs/:id", controller.getLogByParentId)
};
 