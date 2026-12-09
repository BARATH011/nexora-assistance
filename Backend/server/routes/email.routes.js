//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/email.controller');


module.exports = function(app) {
    app.post("/api/send-email",  controller.sendEmailController);
   
};
 