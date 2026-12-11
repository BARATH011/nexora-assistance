// controllers/stateController.js
const EmpStatus = require('../models/EmpStatus');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');

const EmpStatusController = {
    getAll: async (req, res) => {
        try {
            const states = await EmpStatus.getAll(req);
            res.status(200).json({ status: 'success', data: states });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const stateId = req.params.id;
        try {
            const state = await EmpStatus.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'Employee Status not found' });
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
            const result = await EmpStatus.create({ name, description, userId }, req);
            const state = await EmpStatus.getAll(req);
            res.status(201).json({ status: 'success', message: 'Employee Status created successfully', data: state });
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
               
            const result = await EmpStatus.update( {id, name, description,  is_active, userId, req });
            const state = await EmpStatus.getAll(req);
            res.status(200).json({ status: 'success', message: 'Employee Status updated successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = EmpStatusController;
