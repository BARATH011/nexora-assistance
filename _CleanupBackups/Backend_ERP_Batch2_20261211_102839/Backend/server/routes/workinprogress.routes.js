//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/workinprogress.controller');


module.exports = function(app) {
    app.get("/api/workinprogress",  controller.getAll);
    app.get('/api/workinprogress/getNextItem', controller.getNextItem)
    //app.get('/api/workinprogress/findAll', controller.findAll)
    app.get("/api/workinprogress/:id",  controller.getById);
    app.post("/api/workinprogress/add", controller.create);
    app.post("/api/workinprogress/update/:id", controller.update);
    //app.post("/api/workinprogress/findItems", controller.findItems);
    app.get("/api/workinprogress/getByEmpid/:id", controller.getByEmpid);
   app.post("/api/workinprogress/search", controller.search);

};
 