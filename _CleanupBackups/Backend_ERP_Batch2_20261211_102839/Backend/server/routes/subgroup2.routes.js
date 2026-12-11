const controller = require('../controllers/subgroup2.controller');

module.exports = function(app) {
    app.get('/api/subgroup2',                                    controller.getAll);
    app.get('/api/subgroup2/:id',                                controller.getId);
    app.get('/api/subgroup2/bysubgroup1/:sub_group_1_id',        controller.getBySubGroup1);
    app.post('/api/subgroup2/add',                               controller.addNew);
    app.post('/api/subgroup2/update/:id',                        controller.update);
};