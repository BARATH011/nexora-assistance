//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/businesspartner.controller');


module.exports = function(app) {
    app.get("/api/businesspartner",  controller.getAll);
    app.get('/api/businesspartner/getDropdownData', controller.getDropdownData)
    app.get('/api/businesspartner/getByPartnertype/:id', controller.getByPartnertype)
    app.get('/api/businesspartner/searchByPartnertypePaged/:id', controller.searchByPartnertypePaged)
    app.post('/api/businesspartner/getNextItem', controller.getNextItem);
    app.get('/api/businesspartner/auditAllBalances', controller.auditAllBalances);
    app.get("/api/businesspartner/:id",  controller.getId);
    app.post("/api/businesspartner/add", controller.addNew);
    app.post("/api/businesspartner/update/:id", controller.update);
    app.post("/api/businesspartner/deleteAddress", controller.deleteAddress);
    app.post("/api/businesspartner/uploadexcel", controller.uploadexcel);
    app.post("/api/businesspartner/deleteContactperson", controller.deleteContactperson);
    app.get('/api/businesspartner/getHistory/:id', controller.getHistory);    
};
 