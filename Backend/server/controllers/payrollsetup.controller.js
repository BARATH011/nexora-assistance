const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PayrollSetup = require('../models/PayrollSetup');
const User = require('../models/User');
const moment = require('moment-timezone');
const PayrollSetupAccount = require('../models/PayrollSetupAccount');

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const PayrollSetupData = req.body;
            let user_id = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await PayrollSetup.create(PayrollSetupData, user_id, req);
            const result1 = await PayrollSetup.getAll(req);
            res.status(201).json({ status: 'success', message: 'PayrollSetup created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating PayrollSetup:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const payPeriod = await PayrollSetup.getById(id, req);
        if (!payPeriod) {
            return res.status(404).json({ status: 'error', message: 'PayrollSetup not found' });
        }
        const accounts = await PayrollSetupAccount.getByParentId(id, req);
        const accounts_list = accounts.reduce((acc, item) => {
            const key = item.type;
            if (!acc[key]) acc[key] = [];
            acc[key].push(item);
            return acc;
        }, {});
        additional_account = accounts_list['Additions'];
        deduction_account = accounts_list['Deductions'];
        payPeriod.additional_account = additional_account;
        payPeriod.deduction_account = deduction_account;
        res.status(200).json({ status: 'success', data: payPeriod });
    } catch (error) {
        console.error('Error fetching PayrollSetup by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const payPeriod = await PayrollSetup.getAll(req);
        payPeriod.start_time = convertUTCTOLocal(payPeriod.start_time);
        payPeriod.end_time = convertUTCTOLocal(payPeriod.end_time);
        payPeriod.lunch_start_time = convertUTCTOLocal(payPeriod.lunch_start_time);
        payPeriod.lunch_end_time = convertUTCTOLocal(payPeriod.lunch_end_time);
        payPeriod.grace_time = convertUTCTOLocalHM(payPeriod.grace_time);
        payPeriod.gratutity = [];
        const accounts = await PayrollSetupAccount.getByParentId(payPeriod.id, req);
        const accounts_list = accounts.reduce((acc, item) => {
            const key = item.type;
            if (!acc[key]) acc[key] = [];
            acc[key].push(item);
            return acc;
        }, {});
        additional_account = accounts_list['Additions'];
        deduction_account = accounts_list['Deductions'];
        payPeriod.additional_account = additional_account;
        payPeriod.deduction_account = deduction_account;
        res.status(200).json({ status: 'success', data: payPeriod });
    } catch (error) {
        console.error('Error fetching all PayrollSetups:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const PayrollSetupData = req.body;
            let user_id = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await PayrollSetup.update(id, PayrollSetupData, user_id, req);
            if (id) {
                let setupAccount = [...PayrollSetupData.additional_account, ...PayrollSetupData.deduction_account];
                console.log("setupAccount:", setupAccount);
                await PayrollSetupAccount.insertOrUpdateMultiple(id, setupAccount, user_id, req);
            }

            //  // Check if rowsAffected is defined and has a value greater than 0
            //  if (!result || !result.rowsAffected || result.rowsAffected[0] === 0) {
            //     return res.status(202).json({ status: 'error', message: 'PayrollSetup not found or no changes made' });
            // }
            const payPeriod = await PayrollSetup.getAll(req);
            res.status(200).json({ status: 'success', message: 'PayrollSetup updated successfully', data: payPeriod });
        });
    } catch (error) {
        console.error('Error updating PayrollSetup:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await PayrollSetup.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'PayrollSetup not found' });
        }
        res.status(200).json({ status: 'success', message: 'PayrollSetup deleted successfully' });
    } catch (error) {
        console.error('Error deleting PayrollSetup:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

function convertUTCTOLocal(utctimeString) {
    // Parse the UTC time
    const utcTime = moment.utc(utctimeString);

    // Convert to local time in the specified timezone
    const localTime = utcTime.tz(process.env.TZ).format('HH:mm:ss');
    return localTime;

}
function convertUTCTOLocalHM(utctimeString) {
    // Parse the UTC time
    const utcTime = moment.utc(utctimeString);

    // Convert to local time in the specified timezone
    const localTime = utcTime.tz(process.env.TZ).format('HH:mm');
    return localTime;

}