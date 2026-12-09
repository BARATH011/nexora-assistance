const schedule = require('node-schedule');
const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path to your database connection module
const AlertSetup = require('../models/AlertSetup');
const Message = require('../models/Message');
const AlertSetupUser = require('../models/AlertSetupUser');
const Notification = require('../models/Notification');

const tablename = 'query_manage';
const activeJobs = {}; // Store active jobs here

// Function to execute the query
async function executeQuery(task_id, queryId, req) {
    let pool;
    try {
        pool = await getConnection(req);
        const result = await pool.request()
            .input('queryId', sql.Int, queryId)
            .query(`SELECT [query], document_type FROM ${tablename} WHERE [id] = @queryId`); // Adjust the query to fetch the query text
        const queryText = result.recordset[0]?.query;
        const document_type = result.recordset[0]?.document_type;
        if (queryText) {
            const resultSet = await pool.request().query(queryText);
            //console.log(`Query result for queryId ${queryId}:`, resultSet.recordset);

            const document_ids = resultSet.recordset.map(record => record.id);
            console.log("document_ids:", document_ids)
            const document_details = resultSet.recordset;
            const documentJson = JSON.stringify(document_details);

            if (document_details.length != 0) {
                const schedules = await AlertSetup.getById(task_id, req);
                const user = await AlertSetupUser.getByTaskId(task_id, req);
                for (let index = 0; index < user.length; index++) {
                    const element = user[index];
                    if (element.is_internal) {
                        const messageData = {
                            from_id: '1',
                            to_id: element.user_id,
                            subject: schedules.name + " Report",
                            message: schedules.description,

                            sender_type: 'System',
                            message_type: 'Alert',
                            alert_id: task_id,
                            document_ids: document_ids.toString(),
                            document_type: document_type,
                            document_details: documentJson || null
                        }


                        await Message.insert(messageData, req)
                        // await Notification.sendNotification(element.user_id,
                        //     {
                        //         title:schedules.name+" Report",
                        //         body: schedules.description
                        //     })
                    }
                }
            }

        } else {
            console.error(`Query text not found for queryId ${queryId}`);
        }
    } catch (error) {
        console.error('Error executing query:', error.message);
    }
}

// Schedule tasks based on the alert_setup data
const setupSchedules = async () => {
    try {
        // 1️⃣ Fetch both Live and Demo database names
        const databaseList = ['live', 'demo'];
        if (!databaseList.length) {
            console.warn("⚠️ No active databases found.");
            return;
        }

        console.log(`🔄 Found ${databaseList.length} databases. Setting up schedules...`);

        // 2️⃣ Process each database separately
        for (const dbName of databaseList) {
            await processSchedulesForDatabase(dbName);
        }

        console.log("✅ Scheduling setup completed for all databases.");

    } catch (error) {
        console.error("❌ Error setting up schedules:", error.message);
    }
};
const processSchedulesForDatabase = async (dbName) => {
    try {
        console.log(`📡 Connecting to database: ${dbName}`);
        const req = { headers: { 'x-database': dbName }};
        console.log(`📡 Connecting to database: ${req?.headers['x-database']}`);
        const schedules = await AlertSetup.getAllActiveSchedules(dbName);


        // Remove old jobs that are no longer active
        Object.keys(activeJobs).forEach(jobId => {
            if (!schedules.find(schedule => schedule.id === parseInt(jobId))) {
                console.log(`Removing schedule ${jobId}`);
                activeJobs[jobId].cancel();
                delete activeJobs[jobId];
            }
        });

        schedules.forEach(scheduleData => {
            let cronExpression = '* * * * *'; // Default to every minute if no specific schedule
            let timeParts;

            // Validate scheduleData fields
            if (!scheduleData.frequency) {
                console.warn(`Skipping schedule ${scheduleData.id} due to missing frequency`);
                return;
            }

            switch (scheduleData.frequency) {
                case 'Minutes':
                    const minutesInterval = scheduleData.no_of_frequency;
                    cronExpression = `*/${minutesInterval} * * * *`;
                    break;
                case 'Hours':
                    cronExpression = `0 ${scheduleData.no_of_frequency} * * *`;
                    break;
                case 'Days':
                    if (scheduleData.frequency_time) {
                        timeParts = new Date(scheduleData.frequency_time).toTimeString().split(':');
                        if (timeParts.length < 2) {
                            console.error('Invalid frequency_time format');
                            return;
                        }
                        cronExpression = `0 ${timeParts[1]} ${timeParts[0]} * *`;
                    } else {
                        console.error('frequency_time is null or undefined');
                    }
                    break;
                case 'Weeks':
                    if (scheduleData.frequency_time) {
                        timeParts = new Date(scheduleData.frequency_time).toTimeString().split(':');
                        if (timeParts.length < 2) {
                            console.error('Invalid frequency_time format');
                            return;
                        }
                        const dayOfWeek = scheduleData.frequency_day || '*';
                        cronExpression = `0 ${timeParts[1]} ${timeParts[0]} * ${dayOfWeek}`;
                    } else {
                        console.error('frequency_time is null or undefined');
                    }
                    break;
                case 'Month':
                    if (scheduleData.frequency_time) {
                        timeParts = new Date(scheduleData.frequency_time).toTimeString().split(':');
                        if (timeParts.length < 2) {
                            console.error('Invalid frequency_time format');
                            return;
                        }
                        const dayOfMonth = scheduleData.frequency_day || '*';
                        cronExpression = `0 ${timeParts[1]} ${timeParts[0]} ${dayOfMonth} *`;
                    } else {
                        console.error('frequency_time is null or undefined');
                    }
                    break;
                default:
                    console.log(`Unknown frequency ${scheduleData.frequency} for schedule ${scheduleData.id}`);
            }

            console.log(`Scheduling task ${scheduleData.id} with expression: ${cronExpression}`);
            try {
                const job = schedule.scheduleJob(cronExpression, () => {
                    console.log(`Executing task ${scheduleData.id}`);
                    executeQuery(scheduleData.id, scheduleData.query_id, {headers:{'x-database' : dbName}});
                });
                activeJobs[scheduleData.id] = job; // Track the job
            } catch (jobError) {
                console.error(`Error scheduling task ${scheduleData.id}:`, jobError);
            }
        });
    } catch (error) {
        console.error('Error setting up schedules:', error);
    }
};
// async function setupSchedules() {
//     try {
//         const schedules = await AlertSetup.getAllActiveSchedules();

//           // Remove old jobs that are no longer active
//           Object.keys(activeJobs).forEach(jobId => {
//             if (!schedules.find(schedule => schedule.id === parseInt(jobId))) {
//                 console.log(`Removing schedule ${jobId}`);
//                 activeJobs[jobId].cancel();
//                 delete activeJobs[jobId];
//             }
//         });

//         schedules.forEach(scheduleData => {
//             let cronExpression = '* * * * *'; // Default to every minute if no specific schedule
//             let hourOfDay;
//             let timeParts;
//             switch (scheduleData.frequency) {
//                 case 'Minutes':
//                     console.log(scheduleData);
//                     // Schedule every X minutes
//                     const minutesInterval = scheduleData.no_of_frequency; // e.g., '5' for every 5 minutes
//                     cronExpression = `*/${minutesInterval} * * * *`;
//                     break;
//                 case 'Hours':
//                     cronExpression = `0 ${scheduleData.no_of_frequency} * * * *`;
//                     break;
//                 case 'Days':

//                     console.log(scheduleData.frequency_time.toISOString());
//                     if (scheduleData.frequency_time) {
//                         const timeString = new Date(scheduleData.frequency_time).toLocaleTimeString();

//                         console.log(timeString)

//                         timeParts = timeString.split(':');
//                         // Handle your time parts here
//                     } else {
//                         console.error('frequency_time is null or undefined');
//                     }
//                     cronExpression = `0 ${timeParts[1]} ${timeParts[0]} * * *`;
//                     break;

//                 case 'Weeks':

//                     console.log(scheduleData);
//                     if (scheduleData.frequency_time) {
//                         const timeString = new Date(scheduleData.frequency_time).toLocaleTimeString();

//                         console.log(timeString)

//                         timeParts = timeString.split(':');
//                         // Handle your time parts here
//                     } else {
//                         console.error('frequency_time is null or undefined');
//                     }
//                     // Schedule every week on a particular day (e.g., Monday)
//                     const dayOfWeek = scheduleData.frequency_day;

//                     cronExpression = `0 ${timeParts[1]} ${timeParts[0]} * ${dayOfWeek}`;
//                     break;
//                 case 'Month':
//                     if (scheduleData.frequency_time) {
//                         const timeString = new Date(scheduleData.frequency_time).toLocaleTimeString();

//                         console.log(timeString)

//                         timeParts = timeString.split(':');
//                         // Handle your time parts here
//                     } else {
//                         console.error('frequency_time is null or undefined');
//                     }
//                     // Schedule every month on a particular day
//                     const dayOfMonth = scheduleData.frequency_day;

//                     //  cronExpression = `0 ${timeParts[1]} ${timeParts[0]} * ${dayOfWeek}`;
//                     cronExpression = `0 ${timeParts[1]} ${timeParts[0]} ${dayOfMonth} * `;
//                     break;
//                 // Add more cases as needed
//                 default:
//                     console.log(`Unknown frequency ${scheduleData.frequency} for schedule ${scheduleData.id}`);
//             }

//             console.log(`Scheduling task ${scheduleData.id} with expression: ${cronExpression}`);
//             schedule.scheduleJob(cronExpression, () => {
//                 console.log(`Executing task ${scheduleData.id}`);
//                 executeQuery(scheduleData.id, scheduleData.query_id);
//             });
//         });
//     } catch (error) {
//         console.error('Error setting up schedules:', error.message);
//     }
// }

// Schedule tasks
function setupScheduledTasks() {
    // Run every minute
    // schedule.scheduleJob('* * * * *', () => {
    //     console.log('Running task every minute');
    //     executeQuery();
    // });

    // Run every hour
    // schedule.scheduleJob('0 * * * *', () => {
    //     console.log('Running task every hour');
    //     executeQuery();
    // });

    // Run every day at 9 AM
    // schedule.scheduleJob('0 9 * * *', () => {
    //     console.log('Running task every day at 9 AM');
    //     executeQuery();
    // });
}

// Export the function to set up the scheduled tasks
module.exports = {
    // setupScheduledTasks,
    setupSchedules
};
