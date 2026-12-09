const controller = require('../controllers/internalreconciliation.controller');

module.exports = function(app) {
    app.get("/api/internal-reconciliation", controller.getAll);
    app.get('/api/internal-reconciliation/getNextItem', controller.getNextItem);
    app.get("/api/internal-reconciliation/:id", controller.getById);
    app.post("/api/internal-reconciliation/add", controller.create);
    app.post("/api/internal-reconciliation/update/:id", controller.update);
    app.post("/api/internal-reconciliation/search", controller.search);
    app.get("/api/internal-reconciliation/transactions/:bp_type/:bp_id", controller.getTransactionsByBP);
    app.post("/api/internal-reconciliation/cancelEntry/:id", controller.cancelEntry);
    app.get("/api/internal-reconciliation/cancelEntry/:id", controller.cancelEntry);
};
