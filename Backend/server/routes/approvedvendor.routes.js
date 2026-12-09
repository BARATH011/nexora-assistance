//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/approvedvendor.controller');


module.exports = function(app) {
    app.get("/api/approvedvendor",  controller.getAll);
    app.get('/api/approvedvendor/getNextItem', controller.getNextItem)
    app.get('/api/approvedvendor/getDropdownData', controller.getDropdownData)
    //app.get('/api/approvedvendor/getByCustId/:id', controller.getByCustomerId)
    app.post("/api/approvedvendor",  controller.getBySelectedId);
    app.get("/api/approvedvendor/:id",  controller.getById);
    app.post("/api/approvedvendor/add", controller.create);
    app.post("/api/approvedvendor/update/:id", controller.update);

     app.get("/api/approvedvendor/vendor/:vendorId", controller.getByVendorId);

};
 