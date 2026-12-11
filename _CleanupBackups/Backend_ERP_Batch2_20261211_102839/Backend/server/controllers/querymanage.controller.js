const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const QueryManage = require('../models/QueryManage');
const User = require('../models/User');

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const queryManageData = req.body;
            queryManageData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await QueryManage.insert(queryManageData, req);
            const result1 = await QueryManage.getAll( req);
            res.status(201).json({ status: 'success', message: 'Query Manage created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating Query Manage:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const QueryManage = await QueryManage.getById(id, req);
        if (!QueryManage) {
            return res.status(404).json({ status: 'error', message: 'Query Manage not found' });
        }
        res.status(200).json({ status: 'success', data: QueryManage });
    } catch (error) {
        console.error('Error fetching Query Manage by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        const queryManages = await QueryManage.getAll( req);
        res.status(200).json({ status: 'success', data: queryManages });
    } catch (error) {
        console.error('Error fetching all Query Manages:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const queryManageData = req.body;
            queryManageData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await QueryManage.update(id, queryManageData, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Query Manage not found or no changes made' });
            }
            res.status(200).json({ status: 'success', message: 'Query Manage updated successfully' });
        });
    } catch (error) {
        console.error('Error updating Query Manage:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteQuery = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await QueryManage.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Query Manage not found' });
        }
        res.status(200).json({ status: 'success', message: 'Query Manage deleted successfully' });
    } catch (error) {
        console.error('Error deleting Query Manage:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


module.exports = {
    create,

    getAll,
    getById,
    update,
    deleteQuery
  
  };
