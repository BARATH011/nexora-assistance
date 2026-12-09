//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/uomconversion.controller');


module.exports = function (app) {
    app.get("/api/uomconversion", controller.getAll);
     app.get("/api/uomconversion/getByBaseUom", controller.getByBaseUom);
  //  app.get('/api/uomconversion/getDropdownData', controller.getDropdownData)
    app.get("/api/uomconversion/:id", controller.getById);
    app.post("/api/uomconversion/add", controller.create);
    app.post("/api/uomconversion/update/:id", controller.update);

};
