// controllers/location.controller.js
const PeriodIndicator = require('../models/PeriodIndicator');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');

const getAll = async (req, res) => {
    try {
        const locations = await PeriodIndicator.getAll(req);
        res.status(200).json({ status: 'success', data: locations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    const locationId = req.params.id;
    const userId = req.user.id;
    try {
        const location = await PeriodIndicator.getById(locationId, req);
        if (!location) {
            return res.status(404).json({ status: 'error', message: 'PeriodIndicator not found' });
        }
        res.status(200).json({ status: 'success', data: location });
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
    
        const result = await PeriodIndicator.insert({ name, userId }, req);
        const locations = await PeriodIndicator.getAll(req);
        res.status(201).json({ status: 'success', message: 'PeriodIndicator created successfully', data: locations });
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
    const locationId = req.params.id;
    const { name } = req.body;
    console.log(req.user);
    const userId = req.user.id;
 
        const result = await PeriodIndicator.update(locationId, { name, userId }, req);
        const locations = await PeriodIndicator.getAll(req);
        res.status(200).json({ status: 'success', message: 'PeriodIndicator updated successfully', data: locations });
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
