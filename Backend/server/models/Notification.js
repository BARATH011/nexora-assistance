// models/Position.js
const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
const admin = require('../config/firebaseService');
const UserDeviceToken = require('./UserDeviceToken');
class Notification {
    static tablename = 'messages';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }



    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching position by ID: ${error.message}`);
        }
    }

    static async getUnread(user_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, user_id)
                .query(`
                SELECT Top 5 A.*, B.name AS from_user_name
                FROM ${this.tablename} AS A LEFT JOIN users AS B ON A.from_id=B.id
                WHERE A.to_id = @user_id AND A.is_read = 0
                ORDER BY A.created_at DESC;
              `);
            return result.recordset;

        } catch (error) {
            throw new Error(`Error fetching position by ID: ${error.message}`);
        }
    }

    // Mark notifications as read
    static async markAsRead(user_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, user_id)
                .query(`
                UPDATE ${this.tablename}
                SET is_read = 1
                WHERE to_id = @user_id AND is_read = 0;
            `);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error creating branch: ${error.message}`);
        }
    }

    static async create(user_id, message, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, user_id)
                .input('message', sql.NVarChar, message)
                .query(`
                INSERT INTO ${this.tablename} (user_id, message)
                VALUES (@user_id, @message);
                `);

            return result;
        } catch (error) {
            throw new Error(`Error creating Notification: ${error.message}`);
        }
    }

    static async update(positionData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, positionData.id)
                .input('branch_name', sql.NVarChar, positionData.branch_name)
                .input('branch_code', sql.NVarChar, positionData.branch_code)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('updated_by', sql.Int, positionData.userId)
                .query(`
                    UPDATE ${this.tablename}
                    SET branch_name = @branch_name, branch_code = @branch_code, 
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating branch: ${error.message}`);
        }
    }


    static async getNewNotifications(userId, lastChecked, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('userId', sql.Int, userId)
                .input('lastChecked', sql.DateTime, lastChecked)
                .query(`
               SELECT Top 5 A.*, B.name AS from_user_name
                FROM ${this.tablename} AS A LEFT JOIN users AS B ON A.from_id=B.id
                WHERE A.to_id = @userId AND A.is_read = 0
                ORDER BY A.created_at DESC;
              
            `);
            //  AND created_at > @lastChecked
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching new notifications: ${error.message}`);
        }
    }

    static async getNewNotificationCount(userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('userId', sql.Int, userId)

                .query(`
              SELECT COUNT(*) as newNotificationCount
              FROM ${this.tablename}
              WHERE to_id = @userId
              AND is_read = 0
            
            `);
            return result.recordset[0].newNotificationCount;
        } catch (error) {
            throw new Error(`Error fetching new notifications: ${error.message}`);
        }
    }


    // Function to get user FCM tokens from the database
    static getUserFcmToken = async (userId) => {
        // Replace with your actual database call
        const user = await UserDeviceToken.getByUserId(userId);
        // return user.fcmToken;

        // Dummy example
        return user.fcm_token;
    };

    // Function to send notification
    static sendNotification = async (userId, message) => {
        try {
            const tokens = await this.getUserFcmToken(userId);
            //const registrationToken = userId;
           // console.log(tokens);
            //   let tokens =  [
            //     "fDrV5k6qd08GlnPYTTXrXg:APA91bE8FCP9hNqhAEyT2oqcDsNjHHtDV0kJv9Uh0I_B77056NXrGZ_eVV0j2STXop6KSAMFoYg6XR6la86WGxW5SrvCza0KJfW0sQhUKnxR_xQQ7zygyi8oTRrMPsu8YZZM6Bw5fXB5",

            //  "ct2VD_5chYKvSl9wBOJODN:APA91bGjxT9xTlavfhlHUGrbhbePvpUpB79Zvy-Qg5otHbJuA19ksXcpirNPljiWzOiaVEbXiGhcx6iXfK4mCv7biOldeJYnzgpf1fnBHoRC_gtCe9ZBjei69uoTS2lFtugKrdZSdyWj"
            //   ];
            // let tokens = "fDrV5k6qd08GlnPYTTXrXg:APA91bE8FCP9hNqhAEyT2oqcDsNjHHtDV0kJv9Uh0I_B77056NXrGZ_eVV0j2STXop6KSAMFoYg6XR6la86WGxW5SrvCza0KJfW0sQhUKnxR_xQQ7zygyi8oTRrMPsu8YZZM6Bw5fXB5";

            if (userId) {
                const response = await admin.messaging().send({
                    // token: registrationToken,
                    "token": tokens,
                    //  "topic" : "news",
                    notification: {
                        title: message.title,
                        body: message.body,
                    },
                });

                console.log('Successfully sent message', response);
                return response;
            }
        } catch (error) {
            console.error('Error sending message:', error);
        }
    };


    // static sendMultiNotification = async (userIds, message, req) => {
    //     try {
    //         const user = await UserDeviceToken.getByUserIds(userIds, req);
    //         const tokens = user.map(obj => obj.fcm_token);

    //         // Ensure tokens is a non-empty array
    //         if (!Array.isArray(tokens) || tokens.length === 0) {
    //             throw new Error('Tokens array must be a non-empty array');
    //         }

    //         // Prepare the message payloads for each token
    //         // const messages = tokens.map(token => ({
    //         //     token: token,
    //         //     notification: {
    //         //         title: message.title,
    //         //         body: message.body,
    //         //     },
    //         // }));
    //         // console.log("messages:",messages)

    //         // Use sendMulticast to send notifications to multiple tokens
    //         // const response = await admin.messaging().sendMulticast({
    //         //     tokens: tokens,
    //         //     notification: {
    //         //         title: message.title,
    //         //         body: message.body,
    //         //     },
    //         // });
            
    //             let response;
    //             // Sending notifications one by one
    //             for (const token of tokens) {
    //               response = await admin.messaging().send({
    //                 token : token,
    //                 notification: {
    //                   title: message.title,
    //                   body: message.body,
    //                 },
    //               });

    //             }
    //         // response.responses.forEach((res, index) => {
    //         //     if (!res.success) {
    //         //         console.error(`Error sending to token ${tokens[index]}:`, res.error);
    //         //     }
    //         // });
    //         console.log('Successfully sent message', response);
    //         return response;

    //     } catch (error) {
    //         console.error('Error sending message:', error);
    //     }
    // };
static sendMultiNotification = async (userIds, message, req) => {
    try {
        const users = await UserDeviceToken.getByUserIds(userIds, req);
        const tokens = users.map(obj => obj.fcm_token).filter(Boolean);

        if (tokens.length === 0) {
            console.warn(`No FCM tokens found for userIds: ${JSON.stringify(userIds)}. Skipping notification.`);
            return null;
        }

        const results = await Promise.allSettled(
            tokens.map(token =>
                admin.messaging().send({
                    token,
                    notification: {
                        title: message.title,
                        body: message.body,
                    },
                })
            )
        );

        const summary = results.reduce(
            (acc, result, index) => {
                if (result.status === 'fulfilled') {
                    acc.successCount++;
                } else {
                    acc.failureCount++;
                    console.error(`Failed to send to token ${tokens[index]}:`, result.reason);
                }
                return acc;
            },
            { successCount: 0, failureCount: 0 }
        );

        console.log(`Notifications sent — Success: ${summary.successCount}, Failed: ${summary.failureCount}`);
        return summary;

    } catch (error) {
        console.error('Error sending notifications:', error);
        throw error;
    }
};

}

module.exports = Notification;
