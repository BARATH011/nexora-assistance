//const { verifySignUp } = require("../middleware");
 
const controller =  require('../controllers/notification.controller');


module.exports = function(app) {

    // Get unread notifications for a user
//     app.get('/notifications/:user_id', async (req, res) => {
//     try {
//       const user_id = parseInt(req.params.user_id);
//       const notifications = await notificationController.getUnreadNotifications(user_id);
//       res.status(200).json(notifications);
//     } catch (error) {
//       res.status(500).send('Error retrieving notifications');
//     }
//   });
app.post("/api/notifications/send",  controller.notifyUser);
    app.post("/api/notifications/add",  controller.createNotification);
    //app.get('/api/alertsetup/getDropdownData', controller.getDropdownData)
    //app.post('/api/alertsetup/getItemPriceByParentId', controller.getItemPriceByParentId)
    //app.get('/api/alertsetup/getAllQueries', controller.getAllQueries)
    app.get("/api/notifications",  controller.getUnreadNotifications);
    app.get("/api/notifications/read",  controller.markNotificationsAsRead);
    app.post("/api/notifications/new",  controller.getNewNotifications);
    // app.post("/api/alertsetup/add", controller.addNew);
    // app.post("/api/alertsetup/update/:id", controller.update);
    // app.post("/api/alertsetup/search", controller.search);
};
 