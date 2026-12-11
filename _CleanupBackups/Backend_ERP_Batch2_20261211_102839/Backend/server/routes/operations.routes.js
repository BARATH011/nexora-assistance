//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/operations.controller');


module.exports = function(app) {
    app.get("/api/operations",  controller.getAll);
    app.get('/api/operations/getNextItem', controller.getNextItem)
    app.get("/api/operations/:id",  controller.getById);
    app.post("/api/operations/add", controller.create);
    app.post("/api/operations/update/:id", controller.update);
    app.post('/api/operations/getMachines', controller.getMachinesByParentId)
    app.get('/api/operations/getByWoId/:id', controller.getByWoId)
};
 