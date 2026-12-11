//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/materialtransferrequest.controller');


module.exports = function (app) {
    app.get("/api/materialtransferrequest", controller.getAll);
    app.post("/api/materialtransferrequest", controller.getBySelectedId);
    app.get('/api/materialtransferrequest/getNextItem', controller.getNextItem)
    app.get('/api/materialtransferrequest/getDropdownData', controller.getDropdownData)
    app.get("/api/materialtransferrequest/:id", controller.getById);
    app.post("/api/materialtransferrequest/add", controller.create);
    app.post("/api/materialtransferrequest/update/:id", controller.update);
    app.get("/api/materialtransferrequest/delete/:id", controller.deleteP);
    app.get("/api/materialtransferrequest/deleteItem/:id", controller.deleteItem);
    app.post("/api/materialtransferrequest/search", controller.search);
    app.post("/api/materialtransferrequest/searchDocumentNo", controller.searchDocumentNo);
    app.post('/api/materialtransferrequest/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
