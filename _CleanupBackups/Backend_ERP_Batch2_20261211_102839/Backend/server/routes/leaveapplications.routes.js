//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/leaveapplications.controller');


module.exports = function (app) {
    app.get("/api/leaveapplications", controller.getAll);
    app.get('/api/leaveapplications/getNextItem', controller.getNextItem)
    //app.get('/api/leaveapplications/findAll', controller.findAll)
    app.get("/api/leaveapplications/:id", controller.getById);
    app.post("/api/leaveapplications/add", controller.create);
    app.post("/api/leaveapplications/update/:id", controller.update);
    //app.post("/api/leaveapplications/findItems", controller.findItems);
    app.get("/api/leaveapplications/getByEmpid/:id", controller.getByEmpid);
    app.post("/api/leaveapplications/search", controller.search);

};
