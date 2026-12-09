//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/menusettings.controller');


module.exports = function (app) {
    app.get("/api/menusettings/getAll", controller.getAll);
    app.get("/api/menusettings/getByParentId/:id", controller.getByParentId);
    //app.get('/api/location/getDropdownData', controller.getDropdownData)
    app.get("/api/menusettings", controller.getAllTree);
    app.post("/api/menusettings/trees", controller.getTreeById);

    app.get("/api/menusettings/parentBylevel/:id", controller.getByLevelId);
    app.get("/api/menusettings/getBySerialNo", controller.getBySerialNo);
    app.get("/api/menusettings/getMenuSettings", controller.getMenuSettings);
    app.get("/api/menusettings/:id", controller.getById);
    app.post("/api/menusettings/add", controller.addNew);
    app.post("/api/menusettings/update/:id", controller.update);
    app.post("/api/menusettings/updateSortOrder/:id", controller.updateSortOrder);


};
