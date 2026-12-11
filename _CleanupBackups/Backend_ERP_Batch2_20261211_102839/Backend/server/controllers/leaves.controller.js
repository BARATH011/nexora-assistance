const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Leave = require('../models/Leave');

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            data.created_by = req.user.id; // Assuming you have user authentication middleware

            // Try to create a Leave entry and catch any validation or duplicate errors
            try {
                const id = await Leave.create(data, req);
                const leaves = await Leave.getAll(req);
                res.status(201).json({ status: 'success', id, message: 'Leave created successfully', data: leaves });
            } catch (error) {
                if (error.message.includes('same code or name already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({ status: 'error', message: error.message });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        const leaves = await Leave.getAll(req);
        res.status(200).json({ status: 'success', data: leaves });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const leaves = await Leave.getById(id, req);
        if (leaves) {
            res.status(200).json({ status: 'success', data: leaves });
        } else {
            res.status(404).json({ status: 'error', message: 'Leave not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            data.updated_by = req.user.id; // Assuming you have user authentication middleware

            // Try to update the Leave entry and catch any validation or duplicate errors
            try {
                await Leave.update(id, data, req);
                const leaves = await Leave.getAll(req);
                res.status(201).json({ status: 'success', message: 'Leave updated successfully', data: leaves });
            } catch (error) {
                if (error.message.includes('same code or name already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({ status: 'error', message: error.message });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteBp = async (req, res) => {
    try {
        const { id } = req.params;
        await Leave.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Leave deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteBp
};
