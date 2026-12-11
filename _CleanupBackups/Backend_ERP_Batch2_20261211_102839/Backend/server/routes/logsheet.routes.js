//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/logsheet.controller');


module.exports = function(app) {
    app.get("/api/logsheet",  controller.getAll);
    app.get('/api/logsheet/getNextItem', controller.getNextItem)
    app.get("/api/logsheet/:id",  controller.getById);
    app.post("/api/logsheet/add", controller.create);
    app.post("/api/logsheet/update/:id", controller.update);
    app.post("/api/logsheet/search", controller.search);
    app.post("/api/logsheet/searchDocumentNo", controller.searchDocumentNo);
    app.get("/api/logsheet/deleteItem/:id", controller.deleteItem);
   
};
 