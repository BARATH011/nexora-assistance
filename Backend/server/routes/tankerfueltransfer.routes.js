//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/tankerfueltransfer.controller');


module.exports = function (app) {
    app.get("/api/tankerfueltransfer", controller.getAll);
    app.get('/api/tankerfueltransfer/getNextItem', controller.getNextItem)
    app.get("/api/tankerfueltransfer/:id", controller.getById);
    app.post("/api/tankerfueltransfer/add", controller.create);
    app.post("/api/tankerfueltransfer/update/:id", controller.update);
    app.post("/api/tankerfueltransfer/search", controller.search);
    app.get("/api/tankerfueltransfer/deleteItem/:id", controller.deleteItem);
    app.post("/api/tankerfueltransfer/searchDocumentNo", controller.searchDocumentNo);
};
