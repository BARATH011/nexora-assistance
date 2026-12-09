//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/jobtransmittal.controller');
const  {authenticate}  = require('../middleware/authJwt');

module.exports = function(app) {
    app.get("/api/jobtransmittal", authenticate, controller.getAll);
    app.get('/api/jobtransmittal/getNextItem',  authenticate, controller.getNextItem)
    app.get('/api/jobtransmittal/getApprovedJTS',  authenticate, controller.getApprovedJTS)
    app.get("/api/jobtransmittal/:id",  authenticate,  controller.getById);
    app.post("/api/jobtransmittal/add",  authenticate, controller.create);
    app.post("/api/jobtransmittal/update/:id",  authenticate, controller.update);
    app.post("/api/jobtransmittal/search",  authenticate, controller.search);
    app.get("/api/jobtransmittal/deleteItem/:id",  authenticate, controller.deleteItem);
    app.post("/api/jobtransmittal/searchDocumentNo",  authenticate, controller.searchDocumentNo);
    app.post('/api/jobtransmittal/getFirstLastNextPrevDocumentNo', controller.getFirstLastNextPrevDocumentNo)
    app.post("/api/jobtransmittal/getRevisionByDocumentId", controller.getRevisionByDocumentId);
      app.post("/api/jobtransmittal/getRevisionData", controller.getRevisionData);
};
 