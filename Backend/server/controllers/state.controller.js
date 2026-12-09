// controllers/stateController.js
const State = require('../models/State');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');

const stateController = {
    getAll: async (req, res) => {
        try {
            const states = await State.getAll(req);
            res.status(200).json({ status: 'success', data: states });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const stateId = req.params.id;
        try {
            const state = await State.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'State not found' });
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
            const state = await State.getByCountryId(country_id, req);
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
        const { name, code, country_id } = req.body;
        const userId = req.user.id;
            const result = await State.insert({ name, code, country_id, userId }, req);
            const state = await State.getByCountryId(country_id, req);
            res.status(201).json({ status: 'success', message: 'State created successfully', data: state });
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
        const stateId = req.params.id;
        const { name, code, country_id } = req.body;
        const userId = req.user.id;
       
            const result = await State.update(stateId, { name, code, country_id, userId }, req);
            const state = await State.getByCountryId(country_id, req);
            res.status(200).json({ status: 'success', message: 'State updated successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = stateController;
