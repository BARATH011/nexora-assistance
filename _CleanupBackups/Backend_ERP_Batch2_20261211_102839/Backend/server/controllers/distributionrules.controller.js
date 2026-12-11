const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const DistributionRule = require('../models/DistributionRule');
const User = require('../models/User');
const CostCenterType = require('../models/CostCenterType');
const CostcenterCategory = require('../models/CostcenterCategory');
const SalesDelivery = require('../models/SalesDelivery');
const SalesOrder = require('../models/SalesOrder');
const DistributionRuleItems = require('../models/DistributionRulesItems');


exports.create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const costCenterData = req.body;
            costCenterData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            let userId = req.user.id
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            const existingData = await DistributionRule.checkDuplicate(costCenterData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `DistributionRule with name '${costCenterData.name}' and code '${costCenterData.cost_center}'   already exists.`
                });
            }
            const id = await DistributionRule.create(costCenterData, req, transaction);
            if (costCenterData.items && costCenterData.items.length > 0) {
                await DistributionRuleItems.insertOrUpdateMultiple(id, costCenterData.items, userId, req, transaction);
            }
            await transaction.commit();
            console.log('Transaction committed successfully.');

            const result1 = await DistributionRule.getAll(req);
            res.status(201).json({ status: 'success', message: 'Cost center created successfully', data: result1 });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Transaction rolled back due to error.');
        }
        console.error('Error creating cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const costCenter = await DistributionRule.getById(id, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        costCenter.items = await DistributionRuleItems.getByParentId(id, req);
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getDistributionRuleByType = async (req, res) => {
    try {
        const { type } = req.params;
        const costCenter = await DistributionRule.getDistributionRuleByType(type, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getAll = async (req, res) => {
    try {
        const costCenters = await DistributionRule.getAll(req);
        res.status(200).json({ status: 'success', data: costCenters });
    } catch (error) {
        console.error('Error fetching all cost centers:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const costCenterData = req.body;
            costCenterData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            let userId = req.user.id;
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            const existingData = await DistributionRule.checkDuplicate(costCenterData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `DistributionRule with name '${costCenterData.name}' and code '${costCenterData.cost_center}'   already exists.`
                });
            }
            const result = await DistributionRule.update(id, costCenterData, req, transaction);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Cost center not found or no changes made' });
            }

            if (costCenterData.items && costCenterData.items.length > 0) {
                await DistributionRuleItems.insertOrUpdateMultiple(id, costCenterData.items, userId, req, transaction);
            }
            await transaction.commit();
            console.log('Transaction committed successfully.');
            const costCenters = await DistributionRule.getAll(req);
            res.status(200).json({ status: 'success', message: 'Cost center updated successfully', data: costCenters });
        });
    } catch (error) {
        console.error('Error updating cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await DistributionRule.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', message: 'Cost center deleted successfully' });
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
            const costcenter_type_list = await DistributionRuleType.getAllDropDown(req);
            const costcenter_category_list = await CostcenterCategory.getAllDropDown(req);
            var data = {
                costcenter_category_list,
                user_list: user_list,
                costcenter_type_list: costcenter_type_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}


exports.getByCostHead = async (req, res) => {
    try {
        const { id } = req.params;
        const costCenter = await DistributionRule.getByCostHead(id, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};