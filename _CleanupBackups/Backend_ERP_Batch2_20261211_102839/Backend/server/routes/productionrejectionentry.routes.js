const controller =  require('../controllers/productionrejectionentry.controller');


module.exports = function(app) {
    app.get("/api/productionrejectionentry",  controller.getAll);
        app.get('/api/productionrejectionentry/getNextItem', controller.getNextItem);

        app.get("/api/productionrejectionentry/:id",  controller.getById);

   // app.get('/api/productionindent/getDropdownData', controller.getDropdownData)
   // app.get('/api/productionrejectionentry/getByIndentId/:id', controller.getByIndentId)
    app.get('/api/productionrejectionentry/findAll', controller.findAll)

    
   
  //  app.post("/api/productionindent",  controller.getBySelectedId);
    app.post("/api/productionrejectionentry/add", controller.create);
    app.post("/api/productionrejectionentry/update/:id", controller.update);
    app.post("/api/productionrejectionentry/search", controller.search);
    app.post("/api/productionrejectionentry/findItems", controller.findItems);
    app.post("/api/productionrejectionentry/getItemDetails", controller.getItemDetails);

    };