//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/documentnumbering.controller');


module.exports = function(app) {
    app.get("/api/documentnumbering",  controller.getAll);
    //app.get('/api/documentnumbering/getDropdownData', controller.getDropdownData)
    app.get("/api/documentnumbering/:id",  controller.getById);
    app.post("/api/documentnumbering/add", controller.addNew);
    app.post("/api/documentnumbering/update/:id", controller.update);
    app.get("/api/documentnumbering/getByDocumentId/:id",  controller.getByDocumentId);
    app.post('/api/documentnumbering/getNextItem', controller.getNextItem)
};
 