//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/payrollprocess.controller');


module.exports = function (app) {
    app.get("/api/payrollprocess", controller.getAll);
    app.get('/api/payrollprocess/getNextItem', controller.getNextItem)
    //app.get('/api/payrollprocess/findAll', controller.findAll)
    app.get("/api/payrollprocess/:id", controller.getById);
    app.post("/api/payrollprocess/add", controller.create);
    app.post("/api/payrollprocess/update/:id", controller.update);
    //app.post("/api/payrollprocess/findItems", controller.findItems);
    app.get("/api/payrollprocess/getByEmpid/:id", controller.getByEmpid);
    app.post("/api/payrollprocess/search", controller.search);
    app.post("/api/payrollprocess/searchDocumentNo", controller.searchDocumentNo);
    app.post("/api/payrollprocess/getEmployeeListByType", controller.getEmployeeListByType);
    app.post("/api/payrollprocess/getEmployeeSalaryDetails", controller.getEmployeeSalaryDetails);

    app.post('/api/payrollprocess/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);
};
