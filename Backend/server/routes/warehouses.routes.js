const controller = require('../controllers/warehouses.controller');

module.exports = function(app) {
    app.get("/api/warehouses", controller.getAll);
    app.get('/api/warehouses/getDropdownData', controller.getDropdownData);

    // ⚠️ Specific routes MUST come before /:id
    app.get("/api/warehouses/accounting/inventory-list", controller.getWarehouseAccounting);
    app.post("/api/warehouses/accounting/remove", controller.removeAccountMapping);
    app.post("/api/warehouses/add", controller.addNew);
    app.post("/api/warehouses/update/:id", controller.update);
    app.get("/api/warehouses/getByLocationId/:id", controller.getByLocationId);

    // /:id must be LAST among GET routes
    app.get("/api/warehouses/:id", controller.getById);

    app.get("/api/warehouses/stock/:warehouse_id/:item_id", controller.getStockByWarehouseAndItem);
app.post("/api/warehouses/bulk-stock", controller.getBulkStockByWarehouse);
};