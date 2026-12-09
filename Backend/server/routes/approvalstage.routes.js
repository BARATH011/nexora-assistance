//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/approvalstage.controller');


module.exports = function (app) {
    app.get("/api/approvalstage", controller.getAll);
    //app.get('/api/approvalstage/getDropdownData', controller.getDropdownData)
    //app.post('/api/approvalstage/getItemPriceByParentId', controller.getItemPriceByParentId)

    app.get("/api/approvalstage/:id", controller.getById);
    app.post("/api/approvalstage/add", controller.addNew);
    app.post("/api/approvalstage/update/:id", controller.update);
    app.post("/api/approvalstage/search", controller.search);
    app.get("/api/approvalstage/deleteItem/:id", controller.deleteItem);
};
