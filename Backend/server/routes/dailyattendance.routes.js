//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/dailyattendance.controller');


module.exports = function (app) {
    app.get("/api/dailyattendance", controller.getAll);
    app.get('/api/dailyattendance/getNextItem', controller.getNextItem)
    //app.get('/api/dailyattendance/findAll', controller.findAll)
    app.get("/api/dailyattendance/:id", controller.getById);
    app.post("/api/dailyattendance/add", controller.create);
    app.post("/api/dailyattendance/update/:id", controller.update);
    //app.post("/api/dailyattendance/findItems", controller.findItems);
    app.get("/api/dailyattendance/getByEmpid/:id", controller.getByEmpid);
    app.post("/api/dailyattendance/search", controller.search);
    app.post("/api/dailyattendance/getEmployeeListByType", controller.getEmployeeListByType);
    
};
