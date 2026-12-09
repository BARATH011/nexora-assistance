// controllers/holidays.controller.js

const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const Holiday = require('../models/Holiday');
const HolidayItem = require('../models/HolidayItem');

const getAll = async (req, res) => {
    try {
        const holidays = await Holiday.getAll(req);
        res.status(200).json({ status: 'success', data: holidays });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    const holidayId = req.params.id;
    // const userId = req.user.id;
    try {
        const holiday = await Holiday.getById(holidayId, req);
        if (!holiday) {
            return res.status(404).json({ status: 'error', message: 'Holiday not found' });
        }
        holiday.items = await HolidayItem.getByHolidayId(holidayId, req);
        res.status(200).json({ status: 'success', data: holiday });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const addNew = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            // If authentication is successful, continue with the controller logic
            // Access user information from req.user
            const { name } = req.body;
            const userId = req.user.id;

            const result = await Holiday.insert({ name, userId }, req);
            console.log("result", result);
            
             if (req.body.items) {
                await HolidayItem.insertOrUpdateMultiple(result.insertedId, req.body.items, userId, req);
            }
            const holidays = await Holiday.getAll( req);
            res.status(201).json({ status: 'success', message: 'Holiday created successfully', data: holidays });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const update = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            // If authentication is successful, continue with the controller logic
            // Access user information from req.user
            const holidayId = req.params.id;
            const { name } = req.body;
            console.log(req.user);
            const userId = req.user.id;
            const data = req.body;

            const result = await Holiday.update(holidayId, { name, userId }, req);
            if (data.items) {
                await HolidayItem.insertOrUpdateMultiple(holidayId, data.items, userId, req);
            }
            const holidays = await Holiday.getAll(req);
            res.status(200).json({ status: 'success', message: 'Holiday updated successfully', data: holidays });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update
};
