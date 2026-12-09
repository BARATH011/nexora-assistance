

const controller =  require('../controllers/dashboard.controller');


module.exports = function(app) {
    app.post("/api/dashboardData", controller.getDashboardData);
    app.post("/api/dashboardCardDetails", controller.getDashboardCardDetails);
};