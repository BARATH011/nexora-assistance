//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/billmaterials.controller');


module.exports = function(app) {
    app.get("/api/billmaterials",  controller.getAll);
    app.get('/api/billmaterials/getNextItem', controller.getNextItem)
    app.get('/api/billmaterials/findAll', controller.findAll)
    app.get('/api/billmaterials/get_Bom_List/:id', controller.get_Bom_List)
    app.get("/api/billmaterials/:id",  controller.getById);
    app.post("/api/billmaterials/add", controller.create);
    app.post("/api/billmaterials/update/:id", controller.update);
    app.post("/api/billmaterials/findItems", controller.findItems);
    app.post("/api/billmaterials/getByBomType", controller.getByBomType); // ✅ Correct mapping
    app.post("/api/billmaterials/getByCRMType", controller.getByCRMType); // ✅ Correct mapping
    app.post("/api/billmaterials", controller.getBySelectedId);

};
