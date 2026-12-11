//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/querymanage.controller');


module.exports = function(app) {
    app.get("/api/querymanage",  controller.getAll);
    //app.get('/api/alertsetup/getDropdownData', controller.getDropdownData)
    //app.post('/api/alertsetup/getItemPriceByParentId', controller.getItemPriceByParentId)
 //   app.get('/api/querymanage/getAllQueries', controller.getAllQueries)
    app.get("/api/querymanage/:id",  controller.getById);
    app.post("/api/querymanage/add", controller.create);
    app.post("/api/querymanage/update/:id", controller.update);
 //   app.post("/api/querymanage/search", controller.search);
};
 