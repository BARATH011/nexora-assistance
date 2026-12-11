//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/bpContactPerson.controller');


module.exports = function(app) {
    app.get("/api/bpcontact",  controller.getAll);
    //app.get('/api/bpcontact/getDropdownData', controller.getDropdownData)
    app.get("/api/bpcontact/:id",  controller.getById);
    app.post("/api/bpcontact/add", controller.create);
    app.post("/api/bpcontact/update/:id", controller.update);

};
 