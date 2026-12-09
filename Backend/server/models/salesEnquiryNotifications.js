const cron = require('node-cron');
const SalesEnquiryNotificationService = require('./SalesEnquiryNotificationService');

class SalesEnquiryNotificationScheduler {
 
    static createMockRequest() {
        return {
            headers: {
                'x-database': 'efs_live_db', 
                'Content-Type': 'application/json'
            },
            user: { 
                id: 1,  
                name: 'System'
            }
        };
    }
    
    static start() {
      
        //  '0 9 * * *' for 9 
        const dailyCheckTime = '0 8 * * *';
        
        console.log('🚀 Starting Sales Enquiry Notification Scheduler');
        console.log('📅 Database: efs_live_db');
        console.log('⏰ Daily check scheduled at: 8:00 AM');
        
        // Schedule daily check
        cron.schedule(dailyCheckTime, async () => {
            console.log(`\n📅 [${new Date().toISOString()}] Running daily notification check...`);
            const req = this.createMockRequest();
            
            try {
                await SalesEnquiryNotificationService.checkAndSendNotifications(req);
                console.log(`✅ Daily notification check completed successfully`);
            } catch (error) {
                console.error(`❌ Error in daily notification check:`, error.message);
            }
        });
        
        console.log('✅ Scheduler started successfully\n');
    }
}

module.exports = SalesEnquiryNotificationScheduler;