const controller = require('../controllers/subgroup1.controller');

module.exports = function(app) {
    app.get('/api/subgroup1',                                  controller.getAll);
    app.get('/api/subgroup1/:id',                              controller.getId);
    app.get('/api/subgroup1/byitemgroup/:item_group_id',       controller.getByItemGroup);
    app.post('/api/subgroup1/add',                             controller.addNew);
    app.post('/api/subgroup1/update/:id',                      controller.update);
};