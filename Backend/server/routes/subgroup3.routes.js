// subgroup3.routes.js
const controller = require('../controllers/subgroup3.controller');

module.exports = function(app) {
    app.get('/api/subgroup3',                                    controller.getAll);
    app.get('/api/subgroup3/:id',                                controller.getId);
    app.get('/api/subgroup3/bysubgroup2/:sub_group_2_id',        controller.getBySubGroup2);
    app.post('/api/subgroup3/add',                               controller.addNew);
    app.post('/api/subgroup3/update/:id',                        controller.update);
};