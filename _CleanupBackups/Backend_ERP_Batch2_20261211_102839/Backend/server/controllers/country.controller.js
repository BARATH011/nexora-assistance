// controllers/countryController.js
const Country = require('../models/Country');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const getConnection = require('../server');
// Controller to get all countries
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const countries = await Country.getAll(req);
            res.status(200).json({ status: 'success', data: countries });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch countries' });
    }
};

// Controller to add a new country
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { name } = req.body;
            if (!name) {
                return res.status(400).json({ status: 'error', message: 'Country name is required' });
            }
            const countryData = req.body;
            countryData.created_by = req.user.id;
            const existingData = await Country.checkDuplicate(countryData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Country with name '${countryData.name}'   already exists.`
                });
            }

            const result = await Country.insert(countryData, req);
            const result2 = await Country.getAll(req);
            res.status(201).json({ status: 'success', message: 'Country added successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to add country' });
    }
};

// Controller to update a country
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const { name } = req.body;
            if (!name) {
                return res.status(400).json({ status: 'error', message: 'Country name is required' });
            }
            const countryData = req.body;
            countryData.updated_by = req.user.id;
            const oldData = await Country.getById(id, req);
            const existingData = await Country.checkDuplicate(countryData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Country with name '${countryData.name}'   already exists.`
                });
            }
            const result = await Country.update(id, countryData, req);
            const changes = [];

            if ((oldData?.name || '') !== (countryData?.name || '')) {
                changes.push(
                    `Name changed from ${oldData?.name || 'empty'} to ${countryData?.name || 'empty'}`
                );
            }

            if (Boolean(oldData?.is_active) !== Boolean(countryData?.is_active)) {
                changes.push(
                    `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${countryData?.is_active ? 'Active' : 'Inactive'}`
                );
            }
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();


                const User = require('../models/User');
                const updatedByUser = await User.getById(req.user.id, req);

                request.input('document_type', sql.NVarChar(100), 'Country');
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

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Country not found' });
            }
            const result2 = await Country.getAll(req);
            res.status(200).json({ status: 'success', message: 'Country updated successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update country' });
    }
};

module.exports = { getAll, addNew, update };
