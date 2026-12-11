const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ServiceType = require('../models/ServiceType');
const User = require('../models/User');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const serviceTypeData = req.body;
            serviceTypeData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            
            // Check for duplicate type_code
            const existingData = await ServiceType.checkDuplicate(serviceTypeData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Service Type with code '${serviceTypeData.type_code}' already exists.`
                });
            }
            
            const result = await ServiceType.insert(serviceTypeData, req);
            const result1 = await ServiceType.getAll(req);
            res.status(201).json({ status: 'success', message: 'Service Type created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating Service Type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const serviceType = await ServiceType.getById(id, req);
        if (!serviceType) {
            return res.status(404).json({ status: 'error', message: 'Service Type not found' });
        }
        res.status(200).json({ status: 'success', data: serviceType });
    } catch (error) {
        console.error('Error fetching Service Type by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const serviceTypes = await ServiceType.getAll(req);
        res.status(200).json({ status: 'success', data: serviceTypes });
    } catch (error) {
        console.error('Error fetching all Service Types:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceTypeData = req.body;
            serviceTypeData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user

            // Check for duplicate type_code (excluding current record)
            const existingData = await ServiceType.checkDuplicate(serviceTypeData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Service Type with code '${serviceTypeData.type_code}' already exists.`
                });
            }

            const result = await ServiceType.update(id, serviceTypeData, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Service Type not found or no changes made' });
            }
            const serviceTypes = await ServiceType.getAll(req);
            res.status(200).json({ status: 'success', message: 'Service Type updated successfully', data: serviceTypes });
        });
    } catch (error) {
        console.error('Error updating Service Type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const result = await ServiceType.delete(id, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Service Type not found' });
            }
            const serviceTypes = await ServiceType.getAll(req);
            res.status(200).json({ status: 'success', message: 'Service Type deleted successfully', data: serviceTypes });
        });
    } catch (error) {
        console.error('Error deleting Service Type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const user_list = await User.getAllDropDown(req);
            const service_type_list = await ServiceType.getAllDropDown(req);
            
            var data = {
                user_list: user_list,
                service_type_list: service_type_list,
            };
            
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};