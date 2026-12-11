//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/costcenter_type.controller');


module.exports = function(app) {
    app.get("/api/costcenter_type",  controller.getAll);
    //app.get('/api/costcenter/getDropdownData', controller.getDropdownData)
    app.get("/api/costcenter_type/:id",  controller.getById);
    app.post("/api/costcenter_type/add", controller.create);
    app.post("/api/costcenter_type/update/:id", controller.update);

};

// const express = require('express');
// const router = express.Router();
// const costCenterTypeController = require('../controllers/costcenter_type.controller');
// //const verifyToken = require('../middleware/verifyToken'); // Middleware to verify JWT
// const { verifyToken } = require('../middleware/authJwt');

// router.post('/costcenter_types', verifyToken, costCenterTypeController.create);
// router.get('/costcenter_types/:id', verifyToken, costCenterTypeController.getById);
// router.get('/costcenter_types', verifyToken, costCenterTypeController.getAll);
// router.put('/costcenter_types/:id', verifyToken, costCenterTypeController.update);
// router.delete('/costcenter_types/:id', verifyToken, costCenterTypeController.delete);

// module.exports = router;
 