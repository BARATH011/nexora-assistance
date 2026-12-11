//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/chartaccount.controller');


module.exports = function (app) {
    app.get("/api/caccount", controller.getAll);
    app.get('/api/caccount/getAllActive', controller.getAllActive)
    app.get("/api/caccount/trees", controller.getAllTree);
    app.post("/api/caccount/trees", controller.getTreeById);

    app.get("/api/caccount/parentBylevel/:id", controller.getByLevelId);
    app.get("/api/caccount/:id", controller.getById);

    app.post("/api/caccount/add", controller.addNew);
    
    app.post("/api/caccount/update/:id", controller.update);
    app.get("/api/caccount/expense/account", controller.getExpenseAcc);


};
