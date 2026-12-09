const controller = require('../controllers/faq.controller');

module.exports = function (app) {
    app.get("/api/faq", controller.getAll);
    app.post("/api/faq/save", controller.save);
    app.post("/api/faq/delete/:id", controller.remove);
};