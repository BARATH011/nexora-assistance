//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/finalsettlement.controller');


module.exports = function (app) {
    app.get("/api/finalsettlement", controller.getAll);
    app.get('/api/finalsettlement/getNextItem', controller.getNextItem)
    //app.get('/api/finalsettlement/findAll', controller.findAll)
    app.get("/api/finalsettlement/:id", controller.getById);
    app.put("/api/finalsettlement/add", controller.create);
    app.post("/api/finalsettlement/update/:id", controller.update);
    //app.post("/api/finalsettlement/findItems", controller.findItems);
    app.get("/api/finalsettlement/getByEmpid/:id", controller.getByEmpid);
    app.post("/api/finalsettlement/search", controller.search);
    //app.post("/api/finalsettlement/searchDocumentNo", controller.searchDocumentNo);
    app.post("/api/finalsettlement/getEmployeeListByType", controller.getEmployeeListByType);
    app.post('/api/finalsettlement/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
};
