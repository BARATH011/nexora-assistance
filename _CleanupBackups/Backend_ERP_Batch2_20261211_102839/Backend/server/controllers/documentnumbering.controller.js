// controllers/location.controller.js
const DocumentNumbering = require('../models/DocumentNumbering');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');


const getAll = async (req, res) => {
    try {
        const locations = await DocumentNumbering.getAll(req);
        res.status(200).json({ status: 'success', data: locations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {

    try {
        await verifyToken(req, res, async () => {
            const locationId = req.params.id;
            const userId = req.user.id;
            const location = await DocumentNumbering.getById(locationId, req);
            if (!location) {
                return res.status(404).json({ status: 'error', message: 'DocumentNumbering not found' });
            }
            res.status(200).json({ status: 'success', data: location });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const addNew = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            // If authentication is successful, continue with the controller logic
            // Access user information from req.user
            const data = req.body;
            const userId = req.user.id;

            const result1 = await DocumentNumbering.updateStatus(data.document_id, data.partner_type, req);
            const result = await DocumentNumbering.create(data, userId, req);
            const locations = await DocumentNumbering.getAll(req);
            res.status(201).json({ status: 'success', message: 'DocumentNumbering created successfully', data: locations });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const update = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            // If authentication is successful, continue with the controller logic
            // Access user information from req.user
            const locationId = req.params.id;
            const data = req.body;

            const userId = req.user.id;
            data.updated_by = userId;
            const result = await DocumentNumbering.update(locationId, data, req);
            const locations = await DocumentNumbering.getAll(req);
            res.status(200).json({ status: 'success', message: 'DocumentNumbering updated successfully', data: locations });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getByDocumentId = async (req, res) => {

    try {
        await verifyToken(req, res, async () => {
            const document_id = req.params.id;
            const userId = req.user.id;
            const location = await DocumentNumbering.getByDocumentId(document_id, req);
            if (!location) {
                return res.status(404).json({ status: 'error', message: 'DocumentNumbering not found' });
            }
            res.status(200).json({ status: 'success', data: location });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            //const  code_type  = req.params.id;
            let code_type = req.body.code_type;
            const document_id = req.body.menu_id;
            const documentIdList = [35,36, 37, 39, 40, 41];
            if (documentIdList.includes(document_id)) {
                code_type = '';
            }

            const nextItem = await DocumentNumbering.getByDocIdType(document_id, code_type, req);

            res.status(200).json({ status: 'success', data: nextItem });

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    getByDocumentId,
    getNextItem
};
