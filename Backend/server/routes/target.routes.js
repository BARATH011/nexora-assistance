const controller = require('../controllers/target.controller');

module.exports = function(app) {
    app.get('/api/target', controller.getAll);
    app.get('/api/target/dropdown-data', controller.getDropdownData);
    app.get('/api/target/financial-years', controller.getFinancialYears);
    app.post('/api/target/financial-years', controller.saveFinancialYear);
    app.post('/api/target/carry-forward', controller.carryForward);
    app.post('/api/target/report', controller.getTargetReport);
    app.get('/api/target/:id', controller.getById);
    app.post('/api/target/add', controller.addNew);
    app.post('/api/target/update/:id', controller.update);
    app.post('/api/target/delete/:id', controller.delete);
    app.delete('/api/target/:id', controller.delete);
};
