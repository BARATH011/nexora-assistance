//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/pricelist.controller');


module.exports = function(app) {
    app.get("/api/pricelist",  controller.getAll);
    //app.get('/api/pricelist/getDropdownData', controller.getDropdownData)
    app.post('/api/pricelist/getItemPriceByParentId', controller.getItemPriceByParentId)
    
    app.get("/api/pricelist/:id",  controller.getById);
    app.post("/api/pricelist/add", controller.addNew);
    app.post("/api/pricelist/update/:id", controller.update);

};
 