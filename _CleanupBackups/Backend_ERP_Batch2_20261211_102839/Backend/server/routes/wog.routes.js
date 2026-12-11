//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/wog.controller');


module.exports = function(app) {
    app.get("/api/wog",  controller.getAll);
    app.get('/api/wog/getNextItem', controller.getNextItem)
    app.get("/api/wog/:id",  controller.getById);
    app.post("/api/wog/add", controller.create);
    app.post("/api/wog/update/:id", controller.update);
   app.post("/api/wog/search", controller.search); 

};
 