//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/accounttype.controller');


module.exports = function(app) {
    app.get("/api/accounttype",  controller.getAll);


};
 