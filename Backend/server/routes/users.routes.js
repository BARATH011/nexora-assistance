//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/users.controller');


module.exports = function (app) {
    app.get("/api/users", controller.getAll);
    app.get('/api/users/getDropdownData', controller.getDropdownData)
    app.get("/api/users/getprofile", controller.getprofile);
    app.get("/api/users/:id", controller.getById);
    app.post("/api/users/add", controller.create);
    app.post("/api/users/update/:id", controller.update);
    app.post("/api/users/changepassword", controller.changepassword);
    app.post("/api/users/chkpassword", controller.chkpassword);
    app.post("/api/users/uploadimage", controller.uploadimage);
    app.post("/api/users/updateUserCompany", controller.updateUserCompany);
    app.delete("/api/users/deleteUserBranch/:id", controller.deleteUserBranch);
    app.post("/api/users/uploadSignature", controller.uploadSignature);
};
