//const { verifySignUp } = require("../middleware");

//const { verifySignUp } = require("../middleware");
const controller = require('../controllers/gl-opening.controller');

module.exports = function (app) {
    app.get("/api/gl-opening", controller.getAll);
    // app.get("/api/glaccountdetermination_yearbased", controller.getYear);
    // app.get('/api/gl-opening/getNextItem', controller.getNextItem)
    app.get('/api/gl-opening/getNextDocumentNo', controller.getNextDocumentNo);
    app.get('/api/gl-opening/previewGlOpeningCustomerMismatches', controller.previewGlOpeningCustomerMismatches);
    app.get('/api/gl-opening/previewOldBpOpeningGlAccountRows', controller.previewOldBpOpeningGlAccountRows);
    app.get("/api/gl-opening/:id", controller.getById);
    app.post("/api/gl-opening/add", controller.create);
    app.post("/api/gl-opening/update/:id", controller.update);
    app.post("/api/gl-opening/search", controller.search);
    app.get("/api/gl-opening/delete/:id", controller.deleteP);
    // app.get("/api/gl-opening/deleteItem/:id", controller.deleteItem);
};