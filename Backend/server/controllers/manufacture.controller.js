// controllers/Manufacture.controller.js
const Manufacture = require('../models/Manufacture');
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
        const locations = await Manufacture.getAll(req);
        res.status(200).json({ status: 'success', data: locations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    const locationId = req.params.id;
    const userId = req.user.id;
    try {
        const Manufacture = await Manufacture.getById(locationId, req);
        if (!Manufacture) {
            return res.status(404).json({ status: 'error', message: 'Manufacture not found' });
        }
        res.status(200).json({ status: 'success', data: Manufacture });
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
            data.userId = userId;
            const existingData = await Manufacture.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Manufacture with name '${data.name}'   already exists.`
                });
            }
            const result = await Manufacture.insert(data, req);
            const locations = await Manufacture.getAll(req);
            res.status(201).json({ status: 'success', message: 'Manufacture created successfully', data: locations });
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
            const { name } = req.body;
            console.log(req.user);
            const userId = req.user.id;
            const data = req.body;
            data.userId = userId;
            const oldData = await Manufacture.getById(locationId, req);
            const existingData = await Manufacture.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Manufacture with name '${data.name}'   already exists.`
                });
            }
            const result = await Manufacture.update(locationId, data, req);
            const changes = [];
            if ((oldData?.name || '') !== (data?.name || '')) {
                changes.push(
                    `Name changed from ${oldData?.name || 'empty'} to ${data?.name || 'empty'}`
                );
            }

            if (Boolean(oldData?.is_active) !== Boolean(data?.is_active)) {
                changes.push(
                    `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${data?.is_active ? 'Active' : 'Inactive'}`
                );
            }
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const User = require('../models/User');
                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), 'Manufacture');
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


            const locations = await Manufacture.getAll(req);
            res.status(200).json({ status: 'success', message: 'Manufacture updated successfully', data: locations });
        });
    } catch (error) {
        // Handle any errors from the verifyToken middleware
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const deleteManufacture = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const manufactureId = req.params.id;
            const userId = req.user.id;

            const existingManufacture = await Manufacture.getById(manufactureId, req);
            if (!existingManufacture) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Manufacture not found'
                });
            }

            const isUsed = await Manufacture.checkIfUsed(manufactureId, req);
            if (isUsed) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Cannot delete manufacture as it is being used by items'
                });
            }

         
            await Manufacture.hardDelete(manufactureId, req);
   
            const manufacturers = await Manufacture.getAll(req);
            
            res.status(200).json({ 
                status: 'success', 
                message: 'Manufacture deleted successfully', 
                data: manufacturers 
            });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};
module.exports = {
    getAll,
    getById,
    addNew,
    update,
    delete: deleteManufacture
};
