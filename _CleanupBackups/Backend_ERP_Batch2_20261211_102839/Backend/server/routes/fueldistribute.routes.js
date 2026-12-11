//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/fueldistribute.controller');


module.exports = function (app) {
    app.get("/api/fueldistribution", controller.getAll);
    app.get('/api/fueldistribution/getNextItem', controller.getNextItem)
    app.get("/api/fueldistribution/:id", controller.getById);
    app.post("/api/fueldistribution/add", controller.create);
    app.post("/api/fueldistribution/update/:id", controller.update);
    app.post("/api/fueldistribution/search", controller.search);
    app.get("/api/fueldistribution/deleteItem/:id", controller.deleteItem);
    app.post("/api/fueldistribution/searchDocumentNo", controller.searchDocumentNo);
};
