//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/jobcard.controller');


module.exports = function(app) {
    app.get("/api/jobcard",  controller.getAll);
    app.get("/api/jobcard/getByStatusOpen",  controller.getByStatusOpen);
    app.get("/api/jobcard/getOpenExcludePIndent",  controller.getOpenExcludePIndent);
    app.get('/api/jobcard/getNextItem', controller.getNextItem)
    app.get("/api/jobcard/:id",  controller.getById);
    app.post("/api/jobcard", controller.getBySelectedId);
    app.post("/api/jobcard/add", controller.create);
    app.post("/api/jobcard/update/:id", controller.update);
    app.post("/api/jobcard/search", controller.search);
    app.get("/api/jobcard/deleteItem/:id", controller.deleteItem);
    app.get("/api/jobcard/deleteActivity/:id", controller.deleteActivity);
    app.get("/api/jobcard/deleteManhours/:id", controller.deleteManhours);
    app.post("/api/jobcard/searchDocumentNo", controller.searchDocumentNo);
};
 