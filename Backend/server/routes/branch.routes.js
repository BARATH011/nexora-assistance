//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/branch.controller');


module.exports = function (app) {
    app.get("/api/branch", controller.getBranches);
    app.get('/api/branch/getDropdownData', controller.getDropdownData)
    app.get("/api/branch/:id", controller.getBranch);
    app.post("/api/branch/add", controller.addBranch);
    app.post("/api/branch/update/:id", controller.updateBranch);

};
