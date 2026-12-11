// controllers/stateController.js
const SalesEmployee = require('../models/SalesEmployee');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');

const positionController = {
    getAll: async (req, res) => {
        try {
            const states = await SalesEmployee.getAll(req);
            res.status(200).json({ status: 'success', data: states });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const stateId = req.params.id;
        try {
            const state = await SalesEmployee.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'Sales employee not found' });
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
        const data = req.body;
        const userId = req.user.id;
        data.created_by = userId; 
        console.log('createdBy:', userId)
            const result = await SalesEmployee.create(data, req);
            const state = await SalesEmployee.getAll(req);
            res.status(201).json({ status: 'success', message: 'Sales Employee created successfully', data: state });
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
              const { id } = req.params;
              const data = req.body;
              data.updated_by = req.user.id;
               
            const result = await SalesEmployee.update( id, data, req);
            const state = await SalesEmployee.getAll( req);
            res.status(200).json({ status: 'success', message: 'Sales Employee updated successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = positionController;
