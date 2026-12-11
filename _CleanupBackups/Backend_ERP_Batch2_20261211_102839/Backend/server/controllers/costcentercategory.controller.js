// controllers/holidays.controller.js

const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const CostcenterCategory = require('../models/CostcenterCategory');


const getAll = async (req, res) => {
    try {
        const holidays = await CostcenterCategory.getAll(req);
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
        const holiday = await CostcenterCategory.getById(holidayId, req);
        if (!holiday) {
            return res.status(404).json({ status: 'error', message: 'CostcenterCategory not found' });
        }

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
            const data = req.body;
            const userId = req.user.id;


            const existingData = await CostcenterCategory.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Costcenter Category with name '${data.name}' and code '${data.code}'   already exists.`
                });
            }
            const result = await CostcenterCategory.insertOrUpdate(data, userId, req);
            const holidays = await CostcenterCategory.getAll(req);
            res.status(201).json({ status: 'success', message: 'CostcenterCategory created successfully', data: holidays });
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
            const data = req.body;
            console.log(req.user);
            const userId = req.user.id;

            const existingData = await CostcenterCategory.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Payment trem with name '${data.name}' and code '${data.code}'   already exists.`
                });
            }
            const result = await CostcenterCategory.insertOrUpdate(data, userId, req);

            const holidays = await CostcenterCategory.getAll(req);
            res.status(200).json({ status: 'success', message: 'CostcenterCategory updated successfully', data: holidays });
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
