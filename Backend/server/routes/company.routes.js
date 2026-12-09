//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/companydetails.controller');
const {dbMiddleware} = require('../middleware/dbMiddleware');
const  {authenticate}  = require('../middleware/authJwt');
module.exports = function(app) {
    app.get("/api/company", authenticate, controller.getAll);
   // app.get('/api/country/getDropdownData', controller.getDropdownData)
    app.get("/api/company/:id", authenticate, controller.getById);
    app.post("/api/company/add", authenticate, controller.addNew);
    app.post("/api/company/updatePDFSetting", authenticate, controller.updatePDFSetting);

    app.post("/api/company/update/:id", authenticate, controller.update);

};
 