//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/assetgroups.controller');


module.exports = function(app) {
    app.get("/api/assetgroups",  controller.getAll);
    app.get("/api/assetgroups/:id",  controller.getId);
    app.post("/api/assetgroups/add", controller.addNew);
    app.post("/api/assetgroups/update/:id", controller.update);
    app.post("/api/assetgroups/getGroupAccountDetails", controller.getGroupAccountDetails);
    
};
 