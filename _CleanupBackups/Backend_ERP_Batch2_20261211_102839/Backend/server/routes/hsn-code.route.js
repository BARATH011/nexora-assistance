const { verifySignUp } = require("../middleware");
const controller = require('../controllers/hsn-code.controller');

module.exports = function(app) {
    app.get("/api/hsn-code/active", controller.getActiveHsnCodes);
    
    // Protected routes
    app.get("/api/hsn-code", controller.getAll);
    app.get("/api/hsn-code/search", controller.searchHsnCodes);
    app.get("/api/hsn-code/getNextItem", controller.getNextItem);
    app.get("/api/hsn-code/:id", controller.getById);
    app.post("/api/hsn-code/add", controller.create);
    app.post("/api/hsn-code/update/:id", controller.update);
    app.delete("/api/hsn-code/delete/:id", controller.deleteHsnCode);
};