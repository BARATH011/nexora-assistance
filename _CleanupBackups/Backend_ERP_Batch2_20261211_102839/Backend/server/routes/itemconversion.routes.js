//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/itemconversion.controller');


module.exports = function(app) {
    app.get("/api/itemconversion",  controller.getAll);
    app.get('/api/itemconversion/getNextItem', controller.getNextItem)
    //app.get('/api/itemconversion/findAll', controller.findAll)
    app.get("/api/itemconversion/:id",  controller.getById);
    app.post("/api/itemconversion/add", controller.create);
    app.post("/api/itemconversion/update/:id", controller.update);
    //app.post("/api/itemconversion/findItems", controller.findItems);
    app.get("/api/itemconversion/getByEmpid/:id", controller.getByEmpid);
   app.post("/api/itemconversion/search", controller.search);

};
 