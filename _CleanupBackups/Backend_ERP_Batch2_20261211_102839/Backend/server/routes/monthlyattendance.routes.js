//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/monthlyattendance.controller');


module.exports = function (app) {
    app.get("/api/monthlyattendance", controller.getAll);
    app.get('/api/monthlyattendance/getNextItem', controller.getNextItem)
    //app.get('/api/monthlyattendance/findAll', controller.findAll)
    app.get("/api/monthlyattendance/:id", controller.getById);
    app.put("/api/monthlyattendance/add", controller.create);
    app.post("/api/monthlyattendance/update/:id", controller.update);
    //app.post("/api/monthlyattendance/findItems", controller.findItems);
    app.get("/api/monthlyattendance/getByEmpid/:id", controller.getByEmpid);
    app.post("/api/monthlyattendance/search", controller.search);
    //app.post("/api/monthlyattendance/searchDocumentNo", controller.searchDocumentNo);
    app.post("/api/monthlyattendance/getEmployeeListByType", controller.getEmployeeListByType);
    app.post('/api/monthlyattendance/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
