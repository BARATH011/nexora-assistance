//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/technicalspecification.controller');


module.exports = function(app) {
    app.get("/api/technicalspecification",  controller.getAll);
    app.get('/api/technicalspecification/getNextItem', controller.getNextItem)
    //app.get('/api/technicalspecification/getDropdownData', controller.getDropdownData)
    app.get("/api/technicalspecification/:id",  controller.getById);
    app.post("/api/technicalspecification/add", controller.create);
    app.post("/api/technicalspecification/update/:id", controller.update);
    

};
 