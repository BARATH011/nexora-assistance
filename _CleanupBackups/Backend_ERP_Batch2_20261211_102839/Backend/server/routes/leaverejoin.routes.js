//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/leaverejoin.controller');


module.exports = function(app) {
    app.get("/api/leaverejoin",  controller.getAll);
    app.get('/api/leaverejoin/getNextItem', controller.getNextItem)
    //app.get('/api/leaverejoin/findAll', controller.findAll)
    app.get("/api/leaverejoin/:id",  controller.getById);
    app.post("/api/leaverejoin/add", controller.create);
    app.post("/api/leaverejoin/update/:id", controller.update);
    //app.post("/api/leaverejoin/findItems", controller.findItems);
    app.get("/api/leaverejoin/getByEmpid/:id", controller.getByEmpid);
   app.post("/api/leaverejoin/search", controller.search);

};
 