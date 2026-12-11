//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/rejectionentry.controller');


module.exports = function(app) {
    app.get("/api/rejectionentry",  controller.getAll);
    app.get('/api/rejectionentry/getNextItem', controller.getNextItem)
    //app.get('/api/rejectionentry/findAll', controller.findAll)
    app.get("/api/rejectionentry/:id",  controller.getById);
    app.post("/api/rejectionentry/add", controller.create);
    app.post("/api/rejectionentry/update/:id", controller.update);
    //app.post("/api/rejectionentry/findItems", controller.findItems);
    app.get("/api/rejectionentry/getByEmpid/:id", controller.getByEmpid);
   app.post("/api/rejectionentry/search", controller.search);

};
 