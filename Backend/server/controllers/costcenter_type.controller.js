const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const CostCenterType = require('../models/CostCenterType');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const data = req.body;
        data.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
        const result = await CostCenterType.create(data, req);
        const result1 = await CostCenterType.getAll(req);
        res.status(201).json({ status: 'success', message: 'Cost center type created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating cost center type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const costCenterType = await CostCenterType.getById(id, req);
        if (!costCenterType) {
            return res.status(404).json({ status: 'error', message: 'Cost center type not found' });
        }
        res.status(200).json({ status: 'success', data: costCenterType });
    } catch (error) {
        console.error('Error fetching cost center type by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const costCenterTypes = await CostCenterType.getAll(req);
        res.status(200).json({ status: 'success', data: costCenterTypes });
    } catch (error) {
        console.error('Error fetching all cost center types:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            data.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await CostCenterType.update(id, data, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Cost center type not found or no changes made' });
            }
            const result1 = await CostCenterType.getAll(req);
            res.status(200).json({ status: 'success', message: 'Cost center type updated successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error updating cost center type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await CostCenterType.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Cost center type not found' });
        }
        res.status(200).json({ status: 'success', message: 'Cost center type deleted successfully' });
    } catch (error) {
        console.error('Error deleting cost center type:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
