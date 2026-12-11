//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/jobestimates.controller');


module.exports = function(app) {
    app.get("/api/jobestimates",  controller.getAll);
    app.get('/api/jobestimates/getNextItem', controller.getNextItem)
    app.get("/api/jobestimates/:id",  controller.getById);
    app.post("/api/jobestimates/add", controller.create);
    app.post("/api/jobestimates/update/:id", controller.update);
    app.post("/api/jobestimates/search", controller.search);
    app.get("/api/jobestimates/deleteIndirectItem/:id", controller.deleteIndirectItem);
    app.get("/api/jobestimates/deleteDirectItem/:id", controller.deleteDirectItem);
    app.post("/api/jobestimates/searchDocumentNo", controller.searchDocumentNo);
};
 