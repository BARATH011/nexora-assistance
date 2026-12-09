// controllers/stateController.js
const TaxGroups = require('../models/TaxGroups');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ChartAccount = require('../models/ChartAccount');

const taxgroupsController = {
    getAll: async (req, res) => {
        try {
            const states = await TaxGroups.getAll(req);
            res.status(200).json({ status: 'success', data: states });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const stateId = req.params.id;
        try {
            const state = await TaxGroups.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'TaxGroups not found' });
                return;
            }
            let tax_group_details = await TaxGroups.getTaxAccountDetailsByTaxGroupId(stateId, req);
            state.tax_group_details = tax_group_details;
            console.log('tax_group_details:', tax_group_details);
            //  state.tax_account_details = [];
            // const input_account = await ChartAccount.getById(state.input_gl_account_id, req);
            // state.input_gl_account_no =  input_account?.account_no;
            // const output_account = await ChartAccount.getById(state.output_gl_account_id, req);
            // state.output_gl_account_no =  output_account?.account_no;
            res.status(200).json({ status: 'success', data: state });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    },
    getByCountryId: async (req, res) => {
        const country_id = req.params.id;
        try {
            const state = await TaxGroups.getByCountryId(country_id, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'State not found' });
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
                const data = req.body;
                const userId = req.user.id;
                console.log('createdBy:', userId)
                const existingItem = await TaxGroups.checkDuplicate(data, req);
                if (existingItem) {
                    return res.status(201).json({
                        status: 'error',
                        message: `TaxGroups with code '${data.code}' and name '${data.name}' already exists.`
                    });
                }

                const result = await TaxGroups.create(data, userId, req);
                const state = await TaxGroups.getAll(req);
                res.status(201).json({ status: 'success', message: 'TaxGroups created successfully', data: state });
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
                const data = req.body;
                const userId = req.user.id;
                const oldData = await TaxGroups.getById(id, req);

                const existingItem = await TaxGroups.checkDuplicate(data, req);
                if (existingItem) {
                    return res.status(201).json({
                        status: 'error',
                        message: `TaxGroups with code '${data.code}' and name '${data.name}' already exists.`
                    });
                }

                const result = await TaxGroups.update(data, userId, req);
                const changes = [];

                const compareFields = [
                    ['code', 'Code'],
                    ['name', 'Name'],
                    ['category', 'Category'],
                    ['triangular_deal_id', 'Triangular Deal'],
                    ['goods_shipment_id', 'Goods Shipment'],
                    ['service_supply_id', 'Service Supply'],
                    ['effective_from', 'Effective From'],
                    ['rate_percentage', 'Rate Percentage'],
                    ['tax_account_id', 'Tax Account'],
                    ['acquaisition_tax_account_id', 'Acquisition Tax Account'],
                    ['deferred_tax_account_id', 'Deferred Tax Account'],
                    ['input_gl_account_id', 'Input GL Account'],
                    ['output_gl_account_id', 'Output GL Account'],
                    ['is_active', 'Status']
                ];

                for (const [field, label] of compareFields) {
                    const oldValue = oldData?.[field] ?? '';
                    const newValue = data?.[field] ?? '';

                    if (String(oldValue) !== String(newValue)) {
                        changes.push(
                            `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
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

                request.input('document_type', sql.NVarChar(100), 'Tax Group');
                request.input('document_no', sql.NVarChar(100), String(id));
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

                const state = await TaxGroups.getAll(req);
                res.status(200).json({ status: 'success', message: 'TaxGroups updated successfully', data: state });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = taxgroupsController;
