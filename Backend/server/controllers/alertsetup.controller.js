const AlertSetupUser = require('../models/AlertSetupUser');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');
const AlertSetup = require('../models/AlertSetup');
const QueryManage = require('../models/QueryManage');
const moment = require('moment-timezone');
const { setupSchedules } = require('./schedule.controller'); 

require('dotenv').config();

// Get all alert setup items
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const alertSetup = await AlertSetup.getAll(req);
            res.status(200).json({ status: 'success', data: alertSetup });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};
function convertUTCTOLocal(utctimeString) {
    // Parse the UTC time
    const utcTime = moment.utc(utctimeString);

    // Convert to local time in the specified timezone
    const localTime = utcTime.tz( process.env.TZ).format('HH:mm:ss');
    return localTime;
     
}

// Get alert setup item by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const itemId = req.params.id;
            const alertSetup = await AlertSetup.getById(itemId, req);

            if (!alertSetup) {
                return res.status(404).json({ status: 'error', message: 'Alert setup item not found' });
            }
            alertSetup.frequency_time = convertUTCTOLocal(alertSetup.frequency_time);
            const query = await QueryManage.getById(itemId, req);
            alertSetup.query_name = query.name;
            const item = await AlertSetupUser.getByParentId(itemId, req);
            alertSetup.users = item;
            res.status(200).json({ status: 'success', data: alertSetup });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getUsersById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            
            const alertSetup = {}; 
            alertSetup.priority = "Normal"; 
            alertSetup.no_of_frequency = 1; 
            alertSetup.frequency = "Minutes"; 
            alertSetup.frequency_time = ""; 
            alertSetup.query_name = "";
            const item = await AlertSetupUser.getByParentId('', req);
            alertSetup.users = item;
            res.status(200).json({ status: 'success', data: alertSetup });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Add new alert setup item
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const { id } = await AlertSetup.insert(data, userId, req);
            if (data.users) {
                const result = await AlertSetupUser.insertOrUpdateMultiple(id, data.users, userId, req);
            }

             // Call setupSchedules
             try {
                await setupSchedules();
                console.log('setupSchedules executed successfully');
            } catch (setupSchedulesError) {
                console.error('Error executing setupSchedules:', setupSchedulesError);
                return res.status(500).json({ status: 'error', message: 'Error executing schedules' });
            }
            // Optionally fetch all items to send in the response
            const alertSetup = await AlertSetup.getAll();
            res.status(201).json({ status: 'success', message: 'Alert setup item created successfully', data: alertSetup });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Update alert setup item
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const itemId = req.params.id;
            const data = req.body;
            const userId = req.user.id;
            data.id = itemId;
            data.updated_by = userId;

            const result = await AlertSetup.update(data, userId, req);
            if (data.users) {
                const result1 = await AlertSetupUser.insertOrUpdateMultiple(itemId, data.users, userId, req);
            }
            // Call setupSchedules
            try {
                await setupSchedules(req);
                console.log('setupSchedules executed successfully');
            } catch (setupSchedulesError) {
                console.error('Error executing setupSchedules:', setupSchedulesError);
                return res.status(500).json({ status: 'error', message: 'Error executing schedules' });
            }

            const items = await AlertSetup.getAll();
            res.status(200).json({ status: 'success', message: 'Alert setup item updated successfully', data: items });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Delete alert setup item by ID
const deleteById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const itemId = req.params.id;
            await AlertSetupItems.deleteById(itemId, req);
            res.status(200).json({ status: 'success', message: 'Alert setup item deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Insert or update multiple alert setup items
const insertOrUpdateMultiple = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const items = req.body;
            const userId = req.user.id;
            //await AlertSetup.insertOrUpdateMultiple(items, userId, req);
            const allItems = await AlertSetupItems.getAll(req);
            res.status(200).json({ status: 'success', message: 'Alert setup items inserted or updated successfully', data: allItems });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Get alert setup items for dropdowns
const getAllQueries = async (req, res) => {
    try {
        const items = await QueryManage.getAllByActive(req);
        res.status(200).json({ status: 'success', data: items });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Search alert setup items
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const userId = req.user.id;
            const results = await AlertSetup.getAllSearch(dataFilter, userId, req);

            // Optionally process results here if needed

            res.status(200).json({ status: 'success', data: results });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};



module.exports = {
    getAll,
    getById,
    addNew,
    update,
    deleteById,
    insertOrUpdateMultiple,
    getAllQueries,
    search,
    getUsersById
};
