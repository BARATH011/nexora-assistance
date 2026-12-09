//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/usersmenuaccess.controller');


module.exports = function(app) {
    app.get("/api/usersmenuaccess",  controller.getAll);
    app.get("/api/usersmenuaccess/menuSortingAccess/:id",controller.getMenuSortingAccess);
    app.post("/api/usersmenuaccess/menuSortingAccess/:id",controller.insertOrUpdateMenuSortingAccess);
    app.post("/api/usersmenuaccess/Sapre-List/:id",controller.insertOrUpdateMenuSortingAccess);
    app.get("/api/usersmenuaccess/:id",  controller.getByUserId);
    app.post("/api/usersmenuaccess/saveUserAccess/:id", controller.insertOrUpdateMultiple);
    app.get("/api/usersmenuaccess/userMenuSortOrder/:id/:parentId",controller.getUserMenuSortOrder);
    app.post("/api/usersmenuaccess/userMenuSortOrder/:id",controller.saveUserMenuSortOrder);
    app.get("/api/usersmenuaccess/userMenuSortOrders/:id",controller.getAllUserMenuSortOrder);
   // app.get('/api/usersmenuaccess/getDropdownData', controller.getDropdownData)
   // app.post("/api/usersmenuaccess/add", controller.insertOrUpdateMultiple);
   // app.post("/api/usersmenuaccess/update/:id", controller.insertOrUpdateMultiple);
};
 