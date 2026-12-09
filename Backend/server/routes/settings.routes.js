//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/settings.controller');


module.exports = function (app) {
    app.get("/api/settings", controller.getAll);
    app.get('/api/settings/getDropdownData', controller.getDropdownData)
    //app.get("/api/settings/:id",  controller.getById);
    app.post("/api/settings/add", controller.addNew);
    app.post("/api/settings/update/:id", controller.update);
    app.post("/api/settings/updateGeneral", controller.updateGeneral);
    app.post("/api/settings/updatePDFSetting", controller.updatePDFSetting);
    app.get("/api/settings/getlist", controller.getTableList);
    app.post("/api/settings/getTable/:Tableid", controller.getTable);
    app.post("/api/settings/getTableData", controller.getTableData);
    app.post("/api/settings/getdatalist", controller.getdatalist);
    app.post("/api/settings/savequery", controller.savequery);
    app.get("/api/settings/getquerylist", controller.getquerylist);
    app.post("/api/settings/uploadexcel", controller.uploadexcel);
    app.post("/api/settings/uploadexcelnew", controller.uploadexcelNew);
    app.post("/api/settings/downloadsample", controller.downloadSample);

    app.post("/api/settings/updateThemeSettings", controller.updateThemeSettings);

    app.get('/api/settings/getDefaultGLAccount', controller.getDefaultGLAccount);


app.get("/api/themesettings", controller.getThemesettings);



};
