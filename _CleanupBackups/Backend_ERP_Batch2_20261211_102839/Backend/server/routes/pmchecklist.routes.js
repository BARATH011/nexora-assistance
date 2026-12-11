//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/pmchecklist.controller');


module.exports = function (app) {
    app.get("/api/pmchecklist", controller.getAll);
    app.get('/api/pmchecklist/getNextItem', controller.getNextItem)
    app.get("/api/pmchecklist/:id", controller.getById);
    app.post("/api/pmchecklist/add", controller.create);
    app.post("/api/pmchecklist/update/:id", controller.update);
    app.get("/api/pmchecklist/deleteItem/:id", controller.deletePMChecklist);

};
