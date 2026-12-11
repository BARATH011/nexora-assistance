const BpGroupController = require('../controllers/bp-group.controller');

module.exports = function (app) {
    app.get("/api/bp-group", BpGroupController.getBpGroups);
    app.get("/api/bp-group/:id", BpGroupController.getBpGroup);
    app.post("/api/bp-group/add", BpGroupController.addBpGroup);
    app.post("/api/bp-group/update/:id", BpGroupController.updateBpGroup);
    app.get('/api/bp-group/getDropdownData', BpGroupController.getDropdownData);
};