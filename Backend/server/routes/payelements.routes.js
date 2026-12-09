//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/payelements.controller');


module.exports = function (app) {
    app.get("/api/payelements", controller.getAll);
    app.get('/api/payelements/getNextItem', controller.getNextItem)
    //app.get('/api/payelements/getDropdownData', controller.getDropdownData)
    app.get("/api/payelements/:id", controller.getById);
    app.post("/api/payelements/add", controller.create);
    app.post("/api/payelements/update/:id", controller.update);


};
