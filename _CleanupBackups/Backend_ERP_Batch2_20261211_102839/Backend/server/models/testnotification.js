require('dotenv').config();
const moment = require('moment');
const SalesEnquiryNotificationService = require('./SalesEnquiryNotificationService');

const mockReq = {
    headers: {
        'x-database': 'efs_live_db',
        'Content-Type': 'application/json'
    },
    user: {
        id: 1,
        name: 'System'
    }
};

(async () => {
    try {
        console.log('Manually triggering low-stock notification check...');
        await SalesEnquiryNotificationService.sendLowStockNotifications(moment().format('YYYY-MM-DD'), mockReq);
        console.log('Done.');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
})();