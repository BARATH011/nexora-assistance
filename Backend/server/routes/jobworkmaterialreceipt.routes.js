const controller =  require('../controllers/jobworkmaterialreceipt.controller');


module.exports = function(app) {
    app.get("/api/jobworkmaterialreceipt",  controller.getAll);
    app.get("/api/jobworkmaterialreceipt/getNextItem", controller.getNextItem);
    app.post("/api/jobworkmaterialreceipt/search", controller.search);

    app.get("/api/jobworkmaterialreceipt/:id",  controller.getById);
    app.post("/api/jobworkmaterialreceipt/add", controller.create);
    app.post("/api/jobworkmaterialreceipt/update/:id", controller.update);
   
};