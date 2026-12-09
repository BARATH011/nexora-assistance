const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Source = require('../models/Source');
const User = require('../models/User');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const SourceData = req.body;
            SourceData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            
            // Check for duplicate source_code or source name
            const existingData = await Source.checkDuplicate(SourceData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Source with code '${SourceData.source_code}' or name '${SourceData.source}' already exists.`
                });
            }
            
            const result = await Source.insert(SourceData, req);
            const result1 = await Source.getAll(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Source created successfully', 
                data: result1 
            });
        });
    } catch (error) {
        console.error('Error creating Source:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const source = await Source.getById(id, req);
        if (!source) {
            return res.status(404).json({ status: 'error', message: 'Source not found' });
        }
        res.status(200).json({ status: 'success', data: source });
    } catch (error) {
        console.error('Error fetching Source by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const sources = await Source.getAll(req);
        res.status(200).json({ status: 'success', data: sources });
    } catch (error) {
        console.error('Error fetching all sources:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const SourceData = req.body;
            const oldData = await Source.getById(id, req);
            
            // Make sure id is properly set in the data object for duplicate check
            SourceData.id = id; // Add this line to ensure id is in the data object
            SourceData.updated_by = req.user.id;

            console.log('Update request - ID:', id);
            console.log('Update request - Data:', SourceData);

            // Check for duplicate source_code or source name (excluding current record)
            const existingData = await Source.checkDuplicate(SourceData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Source with code '${SourceData.source_code}' or name '${SourceData.source}' already exists.`
                });
            }

            const result = await Source.update(id, SourceData, req);
            const changes = [];

            if ((oldData?.source_code || '') !== (SourceData?.source_code || '')) {
                changes.push(
                    `Source Code changed from ${oldData?.source_code || 'empty'} to ${SourceData?.source_code || 'empty'}`
                );
            }

            if ((oldData?.source || '') !== (SourceData?.source || '')) {
                changes.push(
                    `Source changed from ${oldData?.source || 'empty'} to ${SourceData?.source || 'empty'}`
                );
            }

            if (Boolean(oldData?.is_active) !== Boolean(SourceData?.is_active)) {
                changes.push(
                    `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${SourceData?.is_active ? 'Active' : 'Inactive'}`
                );
            }
            if (result.rowsAffected && result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Source not found or no changes made' });
            }

            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(req.user.id, req);

                request.input('document_type', sql.NVarChar(100), 'Source');
                request.input('document_no', sql.NVarChar(100), String(id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, req.user.id);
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
            
            const sources = await Source.getAll(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Source updated successfully', 
                data: sources 
            });
        });
    } catch (error) {
        console.error('Error updating Source:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await Source.delete(id, req);
        if (result.rowsAffected && result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Source not found' });
        }
        res.status(200).json({ status: 'success', message: 'Source deleted successfully' });
    } catch (error) {
        console.error('Error deleting Source:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const user_list = await User.getAllDropDown(req);
            const source_list = await Source.getAllDropDown(req);
            var data = {
                user_list: user_list,
                source_list: source_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}