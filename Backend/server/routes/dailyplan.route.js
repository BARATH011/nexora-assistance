const { verifySignUp } = require("../middleware");
const controller = require('../controllers/dailyplan.controller');

module.exports = function(app) {
    app.get("/api/dailyplan", controller.getAll);
    app.get('/api/dailyplan/getNextItem', controller.getNextItem);
    app.get("/api/dailyplan/:id", controller.getById);
    app.post("/api/dailyplan/add", controller.create);
    app.post("/api/dailyplan/update/:id", controller.update);
    app.post("/api/dailyplan/search", controller.search);
};