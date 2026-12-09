//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/glaccountdetermination.controller');


module.exports = function (app) {
    app.get("/api/glaccountdetermination", controller.getAll);
    app.get("/api/glaccountdetermination_yearbased", controller.getYear);
    // app.get('/api/glaccountdetermination/getNextItem', controller.getNextItem)

    // app.get("/api/glaccountdetermination/:id", controller.getById);
    app.post("/api/glaccountdetermination/add", controller.create);
    // app.post("/api/glaccountdetermination/update/:id", controller.update);
    // app.post("/api/glaccountdetermination/search", controller.search);
    // app.get("/api/glaccountdetermination/delete/:id",  controller.deleteP);
    // app.get("/api/glaccountdetermination/deleteItem/:id",  controller.deleteItem);
};
