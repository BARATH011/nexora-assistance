//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/incoterms.controller');


module.exports = function (app) {
    app.get("/api/incoterms", controller.getIncoTerms);
    app.get('/api/incoterms/getDropdownData', controller.getDropdownData)
    app.get("/api/incoterms/:id", controller.getIncoTerm);
    app.post("/api/incoterms/add", controller.addIncoTerms);
    app.post("/api/incoterms/update/:id", controller.updateIncoTerms);

};
