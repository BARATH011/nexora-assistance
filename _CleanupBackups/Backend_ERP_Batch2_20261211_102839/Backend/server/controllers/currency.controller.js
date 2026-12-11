const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Currency = require('../models/Currency');
const User = require('../models/User');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const CurrencyData = req.body;
            CurrencyData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const existingData = await Currency.checkDuplicate(CurrencyData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Currency with name '${CurrencyData.name}'    already exists.`
                });
            }
            const result = await Currency.insert(CurrencyData, req);
            const result1 = await Currency.getAll(req);
            res.status(201).json({ status: 'success', message: 'Currency created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating Currency:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const Currency = await Currency.getById(id, req);
        if (!Currency) {
            return res.status(404).json({ status: 'error', message: 'Currency not found' });
        }
        res.status(200).json({ status: 'success', data: Currency });
    } catch (error) {
        console.error('Error fetching Currency by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const Currencys = await Currency.getAll(req);
        res.status(200).json({ status: 'success', data: Currencys });
    } catch (error) {
        console.error('Error fetching all Currencys:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const CurrencyData = req.body;
            CurrencyData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user

            const existingData = await Currency.checkDuplicate(CurrencyData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Currency with name '${CurrencyData.name}'    already exists.`
                });
            }

            const result = await Currency.update(id, CurrencyData, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Currency not found or no changes made' });
            }
            const Currencys = await Currency.getAll(req);
            res.status(200).json({ status: 'success', message: 'Currency updated successfully', data: Currencys });
        });
    } catch (error) {
        console.error('Error updating Currency:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await Currency.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Currency not found' });
        }
        res.status(200).json({ status: 'success', message: 'Currency deleted successfully' });
    } catch (error) {
        console.error('Error deleting Currency:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const user_list = await User.getAllDropDown(req);
            //const Currency_type_list = await CurrencyType.getAllDropDown();
            var data = {

                user_list: user_list,
               // Currency_type_list: Currency_type_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}