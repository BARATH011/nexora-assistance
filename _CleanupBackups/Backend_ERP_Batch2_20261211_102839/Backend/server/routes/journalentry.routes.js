//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/journalentry.controller');


module.exports = function (app) {
    app.get("/api/journalentry", controller.getAll);
    app.get('/api/journalentry/getNextItem', controller.getNextItem);




    app.get("/api/journalentry/:id", controller.getById);
    app.post("/api/journalentry/add", controller.create);
    app.post("/api/journalentry/update/:id", controller.update);
    app.post("/api/journalentry/search", controller.search);
    // app.get("/api/journalentry/delete/:id",  controller.deleteP);
    // app.get("/api/journalentry/deleteItem/:id",  controller.deleteItem);
    app.get("/api/journalentry/ledger/:account_id", controller.getLedgerByAccount);
    app.get("/api/journalentry/cancelEntry/:id", controller.cancelEntry);
    app.post("/api/journalentry/cancelEntry/:id", controller.cancelEntry);
};
