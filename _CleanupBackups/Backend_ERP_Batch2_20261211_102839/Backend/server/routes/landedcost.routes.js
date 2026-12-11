const controller = require('../controllers/landedcost.controller');

module.exports = function (app) {
  // ── List / Search ───────────────────────────────────────────────────────────
  app.get('/api/landedcost', controller.getAll);
    app.get('/api/landedcost/landed_costs', controller.getlanded_costs);

  app.post('/api/landedcost/search', controller.search);
  app.post('/api/landedcost/searchDocumentNo', controller.searchDocumentNo);

  // ── Document navigation ──────────────────────────────────────────────────────
  app.get('/api/landedcost/getNextItem', controller.getNextItem);
  app.post('/api/landedcost/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo);

  // ── Dropdown data ────────────────────────────────────────────────────────────
  app.get('/api/landedcost/getDropdownData', controller.getDropdownData);

  // ── By vendor ────────────────────────────────────────────────────────────────
  app.get('/api/landedcost/getByVendorId/:id', controller.getByVendorId);

  // ── Get by ID  (must come after named routes to avoid /:id swallowing them) ──
  app.get('/api/landedcost/:id', controller.getById);

  // ── CRUD ─────────────────────────────────────────────────────────────────────
  app.post('/api/landedcost/add', controller.create);
  app.post('/api/landedcost/update/:id', controller.update);

  // ── Delete ───────────────────────────────────────────────────────────────────
  app.get('/api/landedcost/delete/:id', controller.deleteP);
  app.get('/api/landedcost/deleteItem/:id', controller.deleteItem);

  // ── Cancel ───────────────────────────────────────────────────────────────────
  app.get('/api/landedcost/cancelEntry/:id', controller.cancelEntry);

  // ── Multi-select ─────────────────────────────────────────────────────────────
  app.post('/api/landedcost', controller.getBySelectedId);
};