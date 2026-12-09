const controller =  require('../controllers/exchangerate.controller');


module.exports = function(app) {
    app.get("/api/exchangerate",  controller.getAll);
    app.get('/api/exchangerate/getDropdownData', controller.getDropdownData)
    app.get('/api/exchangerate/date/:fromDate', controller.getByDate);
    app.post("/api/exchangerate/add", controller.create);
    app.post("/api/exchangerate/update/:id", controller.update);
    app.post("/api/exchangerate/getExchangerate", controller.getByDateAndCurrency);
     app.post("/api/exchangerate/getConvertRate", controller.getConvertRate);
};
 