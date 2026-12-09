// controllers/stateController.js
const TerminationReason = require('../models/TerminationReason');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');

const TerminationReasonsController = {
    getAll: async (req, res) => {
        try {
            const states = await TerminationReason.getAll(req);
            res.status(200).json({ status: 'success', data: states });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const stateId = req.params.id;
        try {
            const state = await TerminationReason.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'Position not found' });
                return;
            }
            res.status(200).json({ status: 'success', data: state });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },
    getByCountryId: async (req, res) => {
        const country_id = req.params.id;
        try {
            const state = await TerminationReason.getByCountryId(country_id, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'State not found' });
                return;
            }
            res.status(200).json({ status: 'success', data: state });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    addNew: async (req, res) => {
        try {
            // Call the verifyToken middleware to authenticate the request
            await verifyToken(req, res, async () => {
                // If authentication is successful, continue with the controller logic
                // Access user information from req.user
                const { name, description } = req.body;
                const userId = req.user.id;
                console.log('createdBy:', userId)
                const data = req.body;
                data.userId = userId;
                const existingData = await TerminationReason.checkDuplicate(data, req);
                if (existingData) {
                    return res.status(201).json({
                        status: 'error',
                        message: `TerminationReason with name '${data.name}'   already exists.`
                    });
                }
                const result = await TerminationReason.create(data, req);
                const state = await TerminationReason.getAll(req);
                res.status(201).json({ status: 'success', message: 'Termination reason created successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    update: async (req, res) => {
        try {
            // Call the verifyToken middleware to authenticate the request
            await verifyToken(req, res, async () => {
                // If authentication is successful, continue with the controller logic
                // Access user information from req.user
                const id = req.params.id;
                const { name, description, is_active } = req.body;
                const userId = req.user.id;
                const data = req.body;
                data.userId = userId;
                const existingData = await TerminationReason.checkDuplicate(data, req);
                if (existingData) {
                    return res.status(201).json({
                        status: 'error',
                        message: `TerminationReason with name '${data.name}'   already exists.`
                    });
                }
                const result = await TerminationReason.update(id, data, req);
                const state = await TerminationReason.getAll(req);
                res.status(200).json({ status: 'success', message: 'Termination reason updated successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = TerminationReasonsController;
