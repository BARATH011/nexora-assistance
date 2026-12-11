// controllers/location.controller.js
const Location = require('../models/Location');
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
        const locations = await Location.getAll(req);
        res.status(200).json({ status: 'success', data: locations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    const locationId = req.params.id;
    // const userId = req.user.id;
    try {
        const location = await Location.getById(locationId, req);
        if (!location) {
            return res.status(404).json({ status: 'error', message: 'Location not found' });
        }
        res.status(200).json({ status: 'success', data: location });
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
            const { name } = req.body;
            const userId = req.user.id;
            const data = req.body;

            const existingDepartment = await Location.checkDuplicate(data, req);
            if (existingDepartment) {
                return res.status(201).json({
                    status: 'error',
                    message: `Location with name '${data.name}' already exists.`
                });
            }

            const result = await Location.insert(data, userId, req);
            const locations = await Location.getAll(req);
            res.status(201).json({ status: 'success', message: 'Location created successfully', data: locations });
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
            const { name, is_active } = req.body;
            console.log(req.user);
            const userId = req.user.id;
            const data = req.body;
            const oldData = await Location.getById(locationId, req);
            const existingDepartment = await Location.checkDuplicate(data, req);
            if (existingDepartment) {
                return res.status(201).json({
                    status: 'error',
                    message: `Location with name '${data.name}' already exists.`
                });
            }

            const result = await Location.update(locationId,  data, userId, req);
            const changes = [];

            const compareFields = [
                ['name', 'Name'],
                ['street_po_box', 'Street / PO Box'],
                ['street_no', 'Street No'],
                ['block', 'Block'],
                ['buliding_floor', 'Building / Floor'],
                ['zip_code', 'Zip Code'],
                ['city', 'City'],
                ['county', 'County'],
                ['country_id', 'Country'],
                ['state_id', 'State'],
                ['gst_type', 'GST Type'],
                ['gst_no', 'GST No'],
                ['is_active', 'Status']
            ];

            for (const [field, label] of compareFields) {
                const oldValue = oldData?.[field] ?? '';
                const newValue = data?.[field] ?? '';

                if (String(oldValue) !== String(newValue)) {
                    let oldDisplay = oldValue;
                    let newDisplay = newValue;

                    if (field === 'is_active') {
                        oldDisplay = oldValue ? 'Active' : 'Inactive';
                        newDisplay = newValue ? 'Active' : 'Inactive';
                    }

                    changes.push(
                        `${label} changed from ${oldDisplay || 'empty'} to ${newDisplay || 'empty'}`
                    );
                }
            }

            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();


                const User = require('../models/User');
                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), 'Location');
                request.input('document_no', sql.NVarChar(100), String(locationId));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, userId);
                request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

                await request.query(`
                    INSERT INTO document_edit_log
                    (
                        document_type,
                        document_no,
                        updated_date,
                        updated_time,
                        updated_by,
                        user_id,
                        change_message
                    )
                    VALUES
                    (
                        @document_type,
                        @document_no,
                        @updated_date,
                        @updated_time,
                        @updated_by,
                        @user_id,
                        @change_message
                    )
                `);
            }

            const locations = await Location.getAll(req);
            res.status(200).json({ status: 'success', message: 'Location updated successfully', data: locations });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update
};
