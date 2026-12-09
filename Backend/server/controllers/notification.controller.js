const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const Notification = require('../models/Notification');


// Create a new notification
const createNotification = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            console.log("req.body:", req.body);
            console.log("req.userId:", req.user.id);
            const { message } = req.body;
            let userId = req.user.id;
            const result1 = await Notification.create(userId, message, req);
            res.status(201).json({ status: 'success', message: 'Notification created successfully', data: result1 });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

// Retrieve unread notifications for a user
const getUnreadNotifications = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            // const message = req.body.message;
            let userId = req.user.id;
            // const notifications = await Notification.getUnread(userId,req);
            // const notifyCount = await Notification.getNewNotificationCount(userId,req);
            const [notifications, notifyCount] = await Promise.all([
                Notification.getUnread(userId, req).catch(() => []),
                Notification.getNewNotificationCount(userId, req).catch(() => 0)
            ]);
            const data = {
                notifications,
                notifyCount
            };
            res.status(201).json({ status: 'success', data: data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

// Mark notifications as read
const markNotificationsAsRead = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            //  const message = req.body.message;
            let userId = req.user.id;
            const result1 = await Notification.markAsRead(userId, req);
            res.status(201).json({ status: 'success', data: result1 });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getNewNotifications = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id; // Assuming user ID is available from token
            const lastChecked = req.body.lastChecked; // Timestamp of the last check
            req.headers['x-database'] = "efs_live_db";
            // req.headers['x-database'] = "energy_live_db";
            console.log(`NotitfiationCreqe: ${req.body}`);
            console.log(`NotitfiationConnecting to database: ${req?.headers['x-database']}`);
            // Query to get new notifications since lastChecked
            const notifications = await Notification.getNewNotifications(userId, lastChecked, req);
            const notifyCount = await Notification.getNewNotificationCount(userId, req);
            const data = {
                notifications,
                notifyCount
            };
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const notifyUser = async (req, res) => {
    try {
        const { user_id, title, body } = req.body;
        ///  const userId = "fDrV5k6qd08GlnPYTTXrXg:APA91bH3DLrpTKRazGKrroQ3RVkSCh2GZA_Nw3iMg2JjnnuTRnsEpNfguYv4xd52vsHVAb3drPRfYC4CP2DWPGJ4zucsBeHoyawGjuhNHXwsd2SJDyorrY6T07o99cB0buDKAOjGd6V5";
        //const userId = "ct2VD_5chYKvSl9wBOJODN:APA91bGjxT9xTlavfhlHUGrbhbePvpUpB79Zvy-Qg5otHbJuA19ksXcpirNPljiWzOiaVEbXiGhcx6iXfK4mCv7biOldeJYnzgpf1fnBHoRC_gtCe9ZBjei69uoTS2lFtugKrdZSdyWj";

        //const result = await Notification.sendNotification(user_id, { title, body });
        const result = await Notification.sendMultiNotification(user_id, { title, body }, req);
        if (result) {
            res.status(200).json({ message: 'Notification sent successfully' });
        }
        else {
            res.status(500).json({ message: 'Error sending notification' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error sending notification' });
    }
};

module.exports = {
    createNotification,
    getUnreadNotifications,
    markNotificationsAsRead,
    getNewNotifications,
    notifyUser,

};
