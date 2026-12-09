//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/salescredit.controller');


module.exports = function(app) {
    app.get("/api/salescredit",  controller.getAll);
    app.get('/api/salescredit/getNextItem', controller.getNextItem)
    app.get('/api/salescredit/getDropdownData', controller.getDropdownData)
    app.get("/api/salescredit/:id",  controller.getById);
    app.post("/api/salescredit/add", controller.create);
    app.post("/api/salescredit/update/:id", controller.update);
    app.post("/api/salescredit/search", controller.search);
    app.post("/api/salescredit/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/salescredit/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);


      app.get("/api/salescredit/cancel/:id", controller.cancelEntry);
      app.get("/api/salescredit/close/:id", controller.closeEntry);
};
 