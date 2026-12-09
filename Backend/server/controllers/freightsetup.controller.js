const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const FreightSetup = require('../models/FreightSetup');
const User = require('../models/User');
const ChartAccount = require('../models/ChartAccount');
const BpProject = require('../models/BpProject');

// Adds account details and company-wise revenue accounts to each freight setup row
async function attachAccounts(setups, req) {
    for (const element of setups) {
        element.revenue_account = await ChartAccount.getById(element.revenue_account_id, req);
        element.expense_account = await ChartAccount.getById(element.expense_account_id, req);
        element.bp_project = await BpProject.getById(element.bp_project_id, req);
        try {
            const rows = await FreightSetup.getCompanyAccounts(element.id, req);
            for (const row of rows) {
                row.revenue_account = row.revenue_account_id
                    ? await ChartAccount.getById(row.revenue_account_id, req)
                    : null;
                row.expense_account = row.expense_account_id
                    ? await ChartAccount.getById(row.expense_account_id, req)
                    : null;
            }
            element.company_accounts = rows;
        } catch (e) {
            console.error('Company accounts list skipped:', e.message);
            element.company_accounts = [];
        }
    }
    return setups;
}

exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const setupData = req.body;
        setupData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
        const result = await FreightSetup.create(setupData, req);
        if (result && Array.isArray(setupData.company_accounts)) {
            try {
                await FreightSetup.saveCompanyAccounts(result, setupData.company_accounts, req);
            } catch (e) {
                console.error('Company accounts save skipped:', e.message);
            }
        }
        const result1 = await attachAccounts(await FreightSetup.getAll(req), req);
        res.status(201).json({ status: 'success', message: 'Freight Setup created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        if (String(id) === '0') {
            // Add New: list the companies with empty account slots
            const blankRows = await FreightSetup.getCompanyAccounts(0, req);
            return res.status(200).json({ status: 'success', data: { company_accounts: blankRows } });
        }
        const setup = await FreightSetup.getById(id, req);
        setup.revenue_account = await ChartAccount.getById(setup.revenue_account_id, req);
        setup.expense_account = await ChartAccount.getById(setup.expense_account_id, req);
        setup.bp_project = await BpProject.getById(setup.bp_project_id, req);
        try {
            const companyRows = await FreightSetup.getCompanyAccounts(id, req);
            for (const row of companyRows) {
                row.revenue_account = row.revenue_account_id
                    ? await ChartAccount.getById(row.revenue_account_id, req)
                    : null;
                row.expense_account = row.expense_account_id
                    ? await ChartAccount.getById(row.expense_account_id, req)
                    : null;
            }
            setup.company_accounts = companyRows;
        } catch (e) {
            console.error('Company accounts load skipped:', e.message);
            setup.company_accounts = [];
        }
        if (!setup) {
            return res.status(404).json({ status: 'error', message: 'Freight Setup not found' });
        }
        res.status(200).json({ status: 'success', data: setup });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const setups = await FreightSetup.getAll(req);
        await attachAccounts(setups, req);
        res.status(200).json({ status: 'success', data: setups });
    } catch (error) {
        console.error('Error fetching all cost centers:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const { id } = req.params;
        const setupData = req.body;
        const oldData = await FreightSetup.getById(id, req);
        setupData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
        const results = await FreightSetup.update(id, setupData, req);
        if (Array.isArray(setupData.company_accounts)) {
            try {
                await FreightSetup.saveCompanyAccounts(id, setupData.company_accounts, req);
            } catch (e) {
                console.error('Company accounts save skipped:', e.message);
            }
        }
        const changes = [];

        if ((oldData?.name || '') !== (setupData?.name || '')) {
            changes.push(
                `Name changed from ${oldData?.name || 'empty'} to ${setupData?.name || 'empty'}`
            );
        }

        if (Number(oldData?.revenue_account_id || 0) !== Number(setupData?.revenue_account_id || 0)) {
            changes.push(
                `Revenue Account changed from ${oldData?.revenue_account_id || 'empty'} to ${setupData?.revenue_account_id || 'empty'}`
            );
        }

        if (Number(oldData?.expense_account_id || 0) !== Number(setupData?.expense_account_id || 0)) {
            changes.push(
                `Expense Account changed from ${oldData?.expense_account_id || 'empty'} to ${setupData?.expense_account_id || 'empty'}`
            );
        }

        if (Number(oldData?.output_taxgroup_id || 0) !== Number(setupData?.output_taxgroup_id || 0)) {
            changes.push(
                `Output Tax Group changed from ${oldData?.output_taxgroup_id || 'empty'} to ${setupData?.output_taxgroup_id || 'empty'}`
            );
        }

        if (Number(oldData?.input_taxgroup_id || 0) !== Number(setupData?.input_taxgroup_id || 0)) {
            changes.push(
                `Input Tax Group changed from ${oldData?.input_taxgroup_id || 'empty'} to ${setupData?.input_taxgroup_id || 'empty'}`
            );
        }

        if (Number(oldData?.bp_project_id || 0) !== Number(setupData?.bp_project_id || 0)) {
            changes.push(
                `BP Project changed from ${oldData?.bp_project_id || 'empty'} to ${setupData?.bp_project_id || 'empty'}`
            );
        }

        if (Boolean(oldData?.is_active) !== Boolean(setupData?.is_active)) {
            changes.push(
                `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${setupData?.is_active ? 'Active' : 'Inactive'}`
            );
        }

        if (results === 0) {
            return res.status(404).json({ status: 'error', message: 'Freight Setup not found or no changes made' });
        }
        if (changes.length > 0) {
            const pool = await getConnection(req);
            const request = pool.request();

             const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

            const updatedByUser = await User.getById(req.user.id, req);

            request.input('document_type', sql.NVarChar(100), 'Freight Setup');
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
        const data = await attachAccounts(await FreightSetup.getAll(req), req);
        res.status(200).json({ status: 'success', message: 'Freight Setup updated successfully', data:data });
    });
    } catch (error) {   
        console.error('Error updating cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await FreightSetup.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Freight Setup not found' });
        }
        res.status(200).json({ status: 'success', message: 'Freight Setup deleted successfully' });
    } catch (error) {
        console.error('Error deleting cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getDropdownData = async (req, res) => {  
    try {
      // Call the verifyToken middleware to authenticate the request
      await verifyToken(req, res, async () => {
       const user_list = await User.getAllDropDown(req);
       const costcenter_type_list = await FreightSetupType.getAllDropDown();
        var data = {
            
            user_list : user_list,
            costcenter_type_list: costcenter_type_list,
        }
        res.status(200).json({ status: 'success',   data : data });
      });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
}