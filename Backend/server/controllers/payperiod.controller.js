const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PayPeriod = require('../models/PayPeriod');
const User = require('../models/User');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const PayPeriodData = req.body;
            PayPeriodData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            try {
                const result = await PayPeriod.create(PayPeriodData, req);
                const result1 = await PayPeriod.getAll(req);
                res.status(201).json({ status: 'success', message: 'PayPeriod created successfully', data: result1 });
            }
            catch (error) {
                if (error.message.includes('same code or name already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({ status: 'error', message: error.message });
                } else {
                    throw error;
                }
            }
        });
    } catch (error) {
        console.error('Error creating PayPeriod:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const payPeriod = await PayPeriod.getById(id, req);
        if (!payPeriod) {
            return res.status(404).json({ status: 'error', message: 'PayPeriod not found' });
        }
        res.status(200).json({ status: 'success', data: payPeriod });
    } catch (error) {
        console.error('Error fetching PayPeriod by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const payPeriod = await PayPeriod.getAll(req);
        res.status(200).json({ status: 'success', data: payPeriod });
    } catch (error) {
        console.error('Error fetching all PayPeriods:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const PayPeriodData = req.body;
            PayPeriodData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            try {
                const result = await PayPeriod.update(id, PayPeriodData, req);
                if (result.rowsAffected[0] === 0) {
                    return res.status(404).json({ status: 'error', message: 'PayPeriod not found or no changes made' });
                }
                const payPeriod = await PayPeriod.getAll(req);
                res.status(200).json({ status: 'success', message: 'PayPeriod updated successfully', data: payPeriod });
            }
            catch (error) {
                if (error.message.includes('same code or name already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({ status: 'error', message: error.message });
                } else {
                    throw error;
                }
            }
        });
    } catch (error) {
        console.error('Error updating PayPeriod:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await PayPeriod.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'PayPeriod not found' });
        }
        res.status(200).json({ status: 'success', message: 'PayPeriod deleted successfully' });
    } catch (error) {
        console.error('Error deleting PayPeriod:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

