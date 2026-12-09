//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/items.controller');


module.exports = function (app) {
    app.get("/api/items", controller.getAll);
    app.get('/api/items/getDropdownData', controller.getDropdownData)
    app.get('/api/items/getByItemlistId/:id', controller.getByItemlistId)
    app.get('/api/items/GetAllSpareItemDetails/:id', controller.GetAllSpareItemDetails)
    app.get('/api/items/getSalesOrders', controller.getAllSalesOrders)
    app.get('/api/items/getByItemlistId_BOM/:id', controller.getByItemlistId_BOM)
    app.get('/api/items/getByItemlistId_OperationOnly/:id', controller.getByItemlistId_OperationOnly)
    app.get('/api/items/getByItemlistId_BOMOnly/:id', controller.getByItemlistId_BOMOnly)
    app.get('/api/items/GetAllItemDetails/:id', controller.GetAllItemDetails)

    app.get('/api/items/getByItemGroupId/:id', controller.getByItemGroupId)
    app.get('/api/items/getByExculdeItemGroupId', controller.getByExculdeItemGroupId)
    app.get('/api/items/getByMachineExculdeItemGroupId/:id', controller.getByMachineExculdeItemGroupId)
    app.get('/api/items/getByVehcileExculdeItemGroupId/:id', controller.getByVehcileExculdeItemGroupId)
  

    app.get('/api/items/search-list', controller.getSearchList);
  app.get("/api/items/:id", controller.getId);
  app.get('/api/items/getHistory/:id', controller.getHistory);
    app.post("/api/items/add", controller.addNew);
    // app.post("/api/items/update/:id", controller.update);
    app.put("/api/items/update/:id", controller.update);
    app.post("/api/items/getItemCost", controller.getItemCostById)
    app.post("/api/items/getStockByWarehouse", controller.getStockByWarehouse)
    app.post("/api/items/getStockByFuelType", controller.getStockByFuelType)


    app.get('/api/items/getByItemlistIdWithVendor/:item_listed/:vendor_id', controller.getByItemlistIdWithVendor);
    app.post("/api/items/getItemSerialNumber", controller.getItemSerialNumber)
    app.post("/api/items/getItemBatchNumber", controller.getItemBatchNumber)


    app.post('/api/items/getDetailsByItemCodes', controller.getDetailsByItemCodes);

     app.post("/api/items/uploadexcel", controller.uploadexcel);

     app.get('/api/items/:itemId/warehouse-stocks', controller.getWarehouseStocksByItemId);

  app.post("/api/items/upload-image", controller.uploadImage);
};
