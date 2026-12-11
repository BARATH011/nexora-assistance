//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/materialtransfer.controller');


module.exports = function (app) {
    app.get("/api/materialtransfer", controller.getAll);
    app.get('/api/materialtransfer/getNextItem', controller.getNextItem)
    app.get('/api/materialtransfer/getDropdownData', controller.getDropdownData)
    app.get("/api/materialtransfer/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/materialtransfer/closeEntry/:id", controller.closeEntry);
    app.get("/api/materialtransfer/:id", controller.getById);
    app.post("/api/materialtransfer/add", controller.create);
    app.post("/api/materialtransfer/update/:id", controller.update);
    app.get("/api/materialtransfer/delete/:id", controller.deleteP);
    app.get("/api/materialtransfer/deleteItem/:id", controller.deleteItem);
    app.post("/api/materialtransfer/search", controller.search);
    app.post("/api/materialtransfer/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/materialtransfer/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
