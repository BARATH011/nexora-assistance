const controller =  require('../controllers/jobworkmaterialreturn.controller');


module.exports = function(app) {
    app.get("/api/jobworkmaterialreturn",  controller.getAll);
    app.get('/api/jobworkmaterialreturn/getNextItem', controller.getNextItem)
    app.post("/api/jobworkmaterialreturn/search", controller.search);

    app.get("/api/jobworkmaterialreturn/:id",  controller.getById);
    app.post("/api/jobworkmaterialreturn/add", controller.create);
    app.post("/api/jobworkmaterialreturn/update/:id", controller.update);
   
};