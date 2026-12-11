const controller = require('../controllers/employee-type.controller');

module.exports = function(app) {
    app.get("/api/employeetype", controller.getAll);
    app.get("/api/employeetype/:id", controller.getById);
    app.post("/api/employeetype/add", controller.create);
    app.post("/api/employeetype/update/:id", controller.update);
};