//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/materialissue.controller');


module.exports = function (app) {
    app.get("/api/materialissue", controller.getAll);
    app.get('/api/materialissue/getNextItem', controller.getNextItem)
    app.get('/api/materialissue/getDropdownData', controller.getDropdownData)
    app.get("/api/materialissue/:id", controller.getById);
    app.post("/api/materialissue/add", controller.create);
    app.post("/api/materialissue/update/:id", controller.update);
    app.get("/api/materialissue/delete/:id", controller.deleteP);
    app.get("/api/materialissue/deleteItem/:id", controller.deleteItem);
    app.post("/api/materialissue/search", controller.search);
    app.post("/api/materialissue/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/materialissue/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)

        //14-07-2026

    app.get("/api/materialissue/cancelEntry/:id", controller.cancelEntry);


};