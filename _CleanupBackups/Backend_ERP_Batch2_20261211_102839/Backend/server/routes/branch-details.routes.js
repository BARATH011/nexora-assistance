//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/branch-details.controller');


module.exports = function (app) {
    app.get("/api/branch-details", controller.getBranches);
    app.get('/api/branch-details/getDropdownData', controller.getDropdownData)
    app.get("/api/branch-details/:id", controller.getBranch);
    app.post("/api/branch-details/add", controller.addBranch);
    app.post("/api/branch-details/update/:id", controller.updateBranch);

};
