//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/jobcosting.controller');


module.exports = function(app) {
    app.get("/api/jobcosting",  controller.getAll);
    app.get('/api/jobcosting/getNextItem', controller.getNextItem)
    app.get("/api/jobcosting/:id",  controller.getById);
    app.post("/api/jobcosting/add", controller.create);
    app.post("/api/jobcosting/update/:id", controller.update);
    app.post("/api/jobcosting/search", controller.search);
    app.get("/api/jobcosting/deleteIndirectItem/:id", controller.deleteIndirectItem);
    app.get("/api/jobcosting/deleteDirectItem/:id", controller.deleteDirectItem);
    app.post("/api/jobcosting/searchDocumentNo", controller.searchDocumentNo);
    app.post("/api/jobcosting/getRevisionByJobcostId", controller.getRevisionByJobcostId);
    app.post("/api/jobcosting/getJobcostingRevisionData", controller.getJobcostingRevisionId);
    app.post('/api/jobcosting/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
 