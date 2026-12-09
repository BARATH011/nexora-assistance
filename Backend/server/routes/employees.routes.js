//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/employees.controller');


module.exports = function(app) {
     app.get('/api/employees/telecallers', controller.getAllTeleCallers)
    app.get("/api/employees",  controller.getAll);
    app.get("/api/employees/HOD",  controller.getHOD);
    app.get("/api/employees/Engineers",  controller.getEngineers);
    app.get('/api/employees/getUsers', controller.getAllUser)
    app.get('/api/employees/getDropdownData', controller.getDropdownData)
    app.get("/api/employees/:id",  controller.getById);
    app.post("/api/employees/add", controller.addNew);
    app.post("/api/employees/update/:id", controller.update);
    app.post("/api/employees/getEmployeeListByType", controller.getEmployeeListByType);
    app.post("/api/employees/getLeaveBalanceByEmpIdLeaveId", controller.getLeaveBalanceByEmpIdLeaveId);

    
};
 