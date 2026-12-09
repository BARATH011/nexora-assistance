//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/itemgroup.controller');


module.exports = function(app) {
    app.get("/api/itemgroup",  controller.getAll);
    app.get("/api/itemgroup/:id",  controller.getId);
    app.post("/api/itemgroup/add", controller.addNew);
    app.post("/api/itemgroup/update/:id", controller.update);
    app.post("/api/itemgroup/getGroupAccountDetails", controller.getGroupAccountDetails);
    

    
   app.get("/api/itemgroup/accounting/inventory-list", controller.getItemGroupAccouting);


    app.post("/api/itemgroup/accounting/remove", controller.removeAccountMapping);
};
 