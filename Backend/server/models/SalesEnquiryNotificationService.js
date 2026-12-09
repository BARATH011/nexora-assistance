const sql = require('mssql');
const getConnection = require('../server');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const moment = require('moment');

class SalesEnquiryNotificationService {
    
    // Main function to check and send all due notifications
    static async checkAndSendNotifications(req) {
        try {
            const today = moment().format('YYYY-MM-DD');
            console.log(`Checking notifications for date: ${today}`);
            
            // Check for tele-caller follow-up notifications
            await this.sendTeleCallerFollowUpNotifications(today, req);
            
            // Check for executive due date notifications
            await this.sendExecutiveDueDateNotifications(today, req);

            // Check for the low stock notifications (if applicable)
            await this.sendLowStockNotifications(today, req);
            
            console.log('Notification check completed successfully');
        } catch (error) {
            console.error('Error in checkAndSendNotifications:', error);
            throw error;
        }
    }
    
    // Send notifications to tele-callers when next_followup_date matches today
    // static async sendTeleCallerFollowUpNotifications(today, req) {
    //     const pool = await getConnection(req);
        
    //     try {
    //         // Query to get enquiries where next_followup_date is today
    //         // and tele_caller_id is not null, and status is not cancelled/closed
    //         const query = `
    //             SELECT 
    //                 se.id,
    //                 se.enquiry_no,
    //                 se.name,
    //                 se.next_followup_date,
    //                 se.tele_caller_id,
    //                 se.status,
    //                 se.customer_id,
    //                 bp.name as customer_name,
    //                 e.first_name,
    //                 e.last_name,
    //                 u.id as user_id
    //             FROM sales_enquiry se
    //             LEFT JOIN businesspartners bp ON se.customer_id = bp.id
    //             LEFT JOIN employee e ON se.tele_caller_id = e.id
    //             LEFT JOIN users u ON e.id = u.emp_id
    //             WHERE se.next_followup_date = @today
    //             AND se.tele_caller_id IS NOT NULL
    //             AND se.tele_caller_id > 0
    //             AND se.is_active = 1
    //             AND se.status NOT IN ('Cancelled', 'Closed')
    //             AND (se.tele_caller_notification_sent IS NULL OR se.tele_caller_notification_sent = 0)
    //         `;
            
    //         const result = await pool.request()
    //             .input('today', sql.Date, today)
    //             .query(query);
            
    //         const enquiries = result.recordset;
    //         console.log(`Found ${enquiries.length} enquiries for tele-caller follow-up`);
            
    //         for (const enquiry of enquiries) {
    //             if (enquiry.user_id) {
    //                 await this.sendTeleCallerNotification(enquiry, req);
    //                 await this.markTeleCallerNotificationSent(enquiry.id, req);
    //             }
    //         }
            
    //     } catch (error) {
    //         console.error('Error sending tele-caller notifications:', error);
    //         throw error;
    //     }
    // }

    static async sendTeleCallerFollowUpNotifications(today, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);
    
    try {
        await transaction.begin();

        // Use UPDLOCK + READPAST to prevent duplicate processing
        const query = `
            SELECT 
                se.id,
                se.enquiry_no,
                se.name,
                se.next_followup_date,
                se.tele_caller_id,
                se.status,
                se.customer_id,
                bp.name as customer_name,
                e.first_name,
                e.last_name,
                u.id as user_id
            FROM sales_enquiry se WITH (UPDLOCK, READPAST)
            LEFT JOIN businesspartners bp ON se.customer_id = bp.id
            LEFT JOIN employee e ON se.tele_caller_id = e.id
            LEFT JOIN users u ON e.id = u.emp_id
            WHERE CAST(se.next_followup_date AS DATE) = @today
            AND se.tele_caller_id IS NOT NULL
            AND se.tele_caller_id > 0
            AND se.is_active = 1
            AND se.status NOT IN ('Cancelled', 'Closed')
            AND (se.tele_caller_notification_sent IS NULL OR se.tele_caller_notification_sent = 0)
        `;

        const result = await transaction.request()
            .input('today', sql.Date, today)
            .query(query);

        const enquiries = result.recordset;
        console.log(`Found ${enquiries.length} enquiries for tele-caller follow-up`);

        for (const enquiry of enquiries) {
            if (enquiry.user_id) {
                // Mark as sent FIRST before sending notification
                await transaction.request()
                    .input('enquiryId', sql.Int, enquiry.id)
                    .input('sentAt', sql.DateTime, new Date())
                    .query(`
                        UPDATE sales_enquiry 
                        SET tele_caller_notification_sent = 1,
                            tele_caller_notification_sent_at = @sentAt
                        WHERE id = @enquiryId
                        AND (tele_caller_notification_sent IS NULL OR tele_caller_notification_sent = 0)
                    `);

                await this.sendTeleCallerNotification(enquiry, req);
            }
        }

        await transaction.commit();

    } catch (error) {
        await transaction.rollback();
        console.error('Error sending tele-caller notifications:', error);
        throw error;
    }
}
    
    // Send individual tele-caller notification
    static async sendTeleCallerNotification(enquiry, req) {
        try {
            // Create message record
            const msgData = {
                from_id: 1, // System user
                to_id: enquiry.user_id,
                subject: "Follow-up Required - Sales Enquiry",
                message: `Dear ${enquiry.first_name} ${enquiry.last_name},\n\nThis is a reminder that follow-up is required for enquiry #${enquiry.enquiry_no} (Customer: ${enquiry.customer_name}).\n\nPlease take necessary action.`,
                sender_type: "System",
                message_type: "Reminder",
                document_type: "Sales Enquiry",
                document_ids: enquiry.id.toString(),
                document_details: `Follow-up reminder for enquiry ${enquiry.enquiry_no}`,
                is_read: 0
            };
            
            await Message.insert(msgData, req);
            
            // Send push notification
            const notificationTitle = "Follow-up Required";
            const notificationBody = `Follow-up required for enquiry #${enquiry.enquiry_no} - ${enquiry.customer_name}`;
            
            await Notification.sendMultiNotification(
                [enquiry.user_id],
                {
                    title: notificationTitle,
                    body: notificationBody,
                    data: {
                        type: "enquiry_followup",
                        enquiry_id: enquiry.id.toString(),
                        enquiry_no: enquiry.enquiry_no
                    }
                },
                req
            );
            
            console.log(`Tele-caller notification sent for enquiry ${enquiry.enquiry_no} to user ${enquiry.user_id}`);
            
        } catch (error) {
            console.error(`Error sending tele-caller notification for enquiry ${enquiry.id}:`, error);
        }
    }
    
    // Send notifications to executives when due_date matches today
    // static async sendExecutiveDueDateNotifications(today, req) {
    //     const pool = await getConnection(req);
        
    //     try {
    //         // Query to get enquiries where due_date is today
    //         // and executive_id is not null, and status is not cancelled/closed
    //         const query = `
    //             SELECT 
    //                 se.id,
    //                 se.enquiry_no,
    //                 se.name,
    //                 se.due_date,
    //                 se.executive_id,
    //                 se.status,
    //                 se.customer_id,
    //                 bp.name as customer_name,
    //                 e.first_name,
    //                 e.last_name,
    //                 u.id as user_id
    //             FROM sales_enquiry se
    //             LEFT JOIN businesspartners bp ON se.customer_id = bp.id
    //             LEFT JOIN employee e ON se.executive_id = e.id
    //             LEFT JOIN users u ON e.id = u.emp_id
    //             WHERE se.due_date = @today
    //             AND se.executive_id IS NOT NULL
    //             AND se.executive_id > 0
    //             AND se.is_active = 1
    //             AND se.status NOT IN ('Cancelled', 'Closed')
    //             AND (se.executive_due_date_notification_sent IS NULL OR se.executive_due_date_notification_sent = 0)
    //         `;
            
    //         const result = await pool.request()
    //             .input('today', sql.Date, today)
    //             .query(query);
            
    //         const enquiries = result.recordset;
    //         console.log(`Found ${enquiries.length} enquiries for executive due date notification`);
            
    //         for (const enquiry of enquiries) {
    //             if (enquiry.user_id) {
    //                 await this.sendExecutiveDueDateNotification(enquiry, req);
    //                 await this.markExecutiveDueDateNotificationSent(enquiry.id, req);
    //             }
    //         }
            
    //     } catch (error) {
    //         console.error('Error sending executive due date notifications:', error);
    //         throw error;
    //     }
    // }

    static async sendExecutiveDueDateNotifications(today, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await transaction.begin();

        const query = `
            SELECT 
                se.id,
                se.enquiry_no,
                se.name,
                se.due_date,
                se.executive_id,
                se.status,
                se.customer_id,
                bp.name as customer_name,
                e.first_name,
                e.last_name,
                u.id as user_id
            FROM sales_enquiry se WITH (UPDLOCK, READPAST)
            LEFT JOIN businesspartners bp ON se.customer_id = bp.id
            LEFT JOIN employee e ON se.executive_id = e.id
            LEFT JOIN users u ON e.id = u.emp_id
            WHERE se.due_date = @today
            AND se.executive_id IS NOT NULL
            AND se.executive_id > 0
            AND se.is_active = 1
            AND se.status NOT IN ('Cancelled', 'Closed')
            AND (se.executive_due_date_notification_sent IS NULL OR se.executive_due_date_notification_sent = 0)
        `;

        const result = await transaction.request()
            .input('today', sql.Date, today)
            .query(query);

        const enquiries = result.recordset;

        for (const enquiry of enquiries) {
            if (enquiry.user_id) {
                // Mark FIRST before sending
                await transaction.request()
                    .input('enquiryId', sql.Int, enquiry.id)
                    .input('sentAt', sql.DateTime, new Date())
                    .query(`
                        UPDATE sales_enquiry 
                        SET executive_due_date_notification_sent = 1,
                            executive_due_date_notification_sent_at = @sentAt
                        WHERE id = @enquiryId
                        AND (executive_due_date_notification_sent IS NULL OR executive_due_date_notification_sent = 0)
                    `);

                await this.sendExecutiveDueDateNotification(enquiry, req);
            }
        }

        await transaction.commit();

    } catch (error) {
        await transaction.rollback();
        console.error('Error sending executive due date notifications:', error);
        throw error;
    }
}
    
    // Send individual executive due date notification
    static async sendExecutiveDueDateNotification(enquiry, req) {
        try {
            // Create message record
            const msgData = {
                from_id: 1, // System user
                to_id: enquiry.user_id,
                subject: "Due Date Reached - Sales Enquiry",
                message: `Dear ${enquiry.first_name} ${enquiry.last_name},\n\nThe due date has been reached for enquiry #${enquiry.enquiry_no} (Customer: ${enquiry.customer_name}).\n\nPlease review and take necessary action.`,
                sender_type: "System",
                message_type: "Reminder",
                document_type: "Sales Enquiry",
                document_ids: enquiry.id.toString(),
                document_details: `Due date reminder for enquiry ${enquiry.enquiry_no}`,
                is_read: 0
            };
            
            await Message.insert(msgData, req);
            
            // Send push notification
            const notificationTitle = "Due Date Reached";
            const notificationBody = `Due date reached for enquiry #${enquiry.enquiry_no} - ${enquiry.customer_name}`;
            
            await Notification.sendMultiNotification(
                [enquiry.user_id],
                {
                    title: notificationTitle,
                    body: notificationBody,
                    data: {
                        type: "enquiry_duedate",
                        enquiry_id: enquiry.id.toString(),
                        enquiry_no: enquiry.enquiry_no
                    }
                },
                req
            );
            
            console.log(`Executive due date notification sent for enquiry ${enquiry.enquiry_no} to user ${enquiry.user_id}`);
            
        } catch (error) {
            console.error(`Error sending executive due date notification for enquiry ${enquiry.id}:`, error);
        }
    }
    
    // Mark tele-caller notification as sent
    static async markTeleCallerNotificationSent(enquiryId, req) {
        const pool = await getConnection(req);
        
        try {
            await pool.request()
                .input('enquiryId', sql.Int, enquiryId)
                .input('sentAt', sql.DateTime, new Date())
                .query(`
                    UPDATE sales_enquiry 
                    SET tele_caller_notification_sent = 1,
                        tele_caller_notification_sent_at = @sentAt
                    WHERE id = @enquiryId
                `);
        } catch (error) {
            console.error(`Error marking tele-caller notification sent for enquiry ${enquiryId}:`, error);
        }
    }
    
    // Mark executive due date notification as sent
    static async markExecutiveDueDateNotificationSent(enquiryId, req) {
        const pool = await getConnection(req);
        
        try {
            await pool.request()
                .input('enquiryId', sql.Int, enquiryId)
                .input('sentAt', sql.DateTime, new Date())
                .query(`
                    UPDATE sales_enquiry 
                    SET executive_due_date_notification_sent = 1,
                        executive_due_date_notification_sent_at = @sentAt
                    WHERE id = @enquiryId
                `);
        } catch (error) {
            console.error(`Error marking executive due date notification sent for enquiry ${enquiryId}:`, error);
        }
    }
    
    // Optional: Send reminder for upcoming follow-ups (1 day before)
    static async sendUpcomingReminders(req) {
        const tomorrow = moment().add(1, 'days').format('YYYY-MM-DD');
        const pool = await getConnection(req);
        
        try {
            const query = `
                SELECT 
                    se.id,
                    se.enquiry_no,
                    se.name,
                    se.next_followup_date,
                    se.tele_caller_id,
                    se.customer_id,
                    bp.name as customer_name,
                    e.first_name,
                    e.last_name,
                    u.id as user_id
                FROM sales_enquiry se
                LEFT JOIN businesspartners bp ON se.customer_id = bp.id
                LEFT JOIN employee e ON se.tele_caller_id = e.id
                LEFT JOIN users u ON e.id = u.emp_id
                WHERE se.next_followup_date = @tomorrow
                AND se.tele_caller_id IS NOT NULL
                AND se.tele_caller_id > 0
                AND se.is_active = 1
                AND se.status NOT IN ('Cancelled', 'Closed')
                AND (se.upcoming_reminder_sent IS NULL OR se.upcoming_reminder_sent = 0)
            `;
            
            const result = await pool.request()
                .input('tomorrow', sql.Date, tomorrow)
                .query(query);
            
            const enquiries = result.recordset;
            
            for (const enquiry of enquiries) {
                if (enquiry.user_id) {
                    const msgData = {
                        from_id: 1,
                        to_id: enquiry.user_id,
                        subject: "Upcoming Follow-up Reminder",
                        message: `Dear ${enquiry.first_name} ${enquiry.last_name},\n\nThis is a reminder that follow-up is scheduled for TOMORROW for enquiry #${enquiry.enquiry_no} (Customer: ${enquiry.customer_name}).\n\nPlease prepare accordingly.`,
                        sender_type: "System",
                        message_type: "Reminder",
                        document_type: "Sales Enquiry",
                        document_ids: enquiry.id.toString(),
                        is_read: 0
                    };
                    
                    await Message.insert(msgData, req);
                    
                    await pool.request()
                        .input('enquiryId', sql.Int, enquiry.id)
                        .query(`
                            UPDATE sales_enquiry 
                            SET upcoming_reminder_sent = 1
                            WHERE id = @enquiryId
                        `);
                }
            }
            
        } catch (error) {
            console.error('Error sending upcoming reminders:', error);
        }
    }

        static async sendLowStockNotifications(today, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);
        const LOW_STOCK_THRESHOLD = 5;
        const NOTIFY_USER_IDS = [21, 1];

        try {
            await transaction.begin();

            const query = `
                ;WITH LatestStock AS (
                    SELECT item_id, warehouse_id, stock_available,
                           ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) AS rn
                    FROM stocks
                ),
                CommittedQty AS (
                    SELECT SOI.item_id, SOI.warehouse_id, SUM(SOI.remaining_qty) AS committed_qty
                    FROM sales_orders_items SOI
                    INNER JOIN sales_orders SO ON SO.id = SOI.order_id
                    WHERE SOI.remaining_qty > 0
                      AND SOI.delivery_status = 1
                      AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)
                      AND SO.status NOT IN ('closed', 'cancelled', 'Closed', 'Cancelled')
                      AND SO.is_active = 1
                    GROUP BY SOI.item_id, SOI.warehouse_id
                ),
                ItemAvailable AS (
                    SELECT
                        LS.item_id,
                        SUM(ISNULL(LS.stock_available, 0) - ISNULL(CQ.committed_qty, 0)) AS available
                    FROM LatestStock LS
                    INNER JOIN warehouses W ON W.id = LS.warehouse_id AND W.is_active = 1
                    LEFT JOIN CommittedQty CQ ON CQ.item_id = LS.item_id AND CQ.warehouse_id = LS.warehouse_id
                    WHERE LS.rn = 1
                    GROUP BY LS.item_id
                )
                SELECT
                    IA.item_id,
                    IA.available,
                    I.item_no,
                    I.name AS item_name
                FROM ItemAvailable IA WITH (UPDLOCK, READPAST)
                INNER JOIN items I ON I.id = IA.item_id
                WHERE IA.available < @threshold
                  AND (I.low_stock_notified_date IS NULL
                       OR I.low_stock_notified_date <> CAST(@today AS DATE))
            `;

            const result = await transaction.request()
                .input('threshold', sql.Decimal(18, 2), LOW_STOCK_THRESHOLD)
                .input('today', sql.Date, today)
                .query(query);

            for (const row of result.recordset) {
                await transaction.request()
                    .input('itemId', sql.Int, row.item_id)
                    .input('today', sql.Date, today)
                    .query(`
                        UPDATE items
                        SET low_stock_notified_date = CAST(@today AS DATE)
                        WHERE id = @itemId
                    `);

                await this.sendLowStockNotification(row, NOTIFY_USER_IDS, req);
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            console.error('Error sending low-stock notifications:', error);
            throw error;
        }
    }

    static async sendLowStockNotification(row, userIds, req) {
        try {
            for (const userId of userIds) {
                const msgData = {
                    from_id: 1,
                    to_id: userId,
                    subject: "Low Stock Alert",
                    message: `Low stock alert:\n\nItem No: ${row.item_no}\nAvailable: ${row.available}\n\nPlease review and restock as needed.`,
                    sender_type: "System",
                    message_type: "Reminder",
                    document_type: "Item Warehouse",
                    document_ids: `${row.item_id}`,
                    document_details: `Low stock for item ${row.item_no} - ${row.item_name}`,
                    is_read: 0
                };

                await Message.insert(msgData, req);
            }

            await Notification.sendMultiNotification(
                userIds,
                {
                    title: "Low Stock Alert",
                    body: `"${row.item_no} - ${row.item_name}" available: ${row.available} (threshold: 5)`,
                    data: {
                        type: "low_stock_alert",
                        item_id: row.item_id.toString()
                    }
                },
                req
            );

            console.log(`Low-stock notification sent for item ${row.item_no} - ${row.item_name} to users ${userIds.join(', ')}`);
        } catch (error) {
            console.error(`Error sending low-stock notification for item ${row.item_id}:`, error);
        }
    }

}

module.exports = SalesEnquiryNotificationService;