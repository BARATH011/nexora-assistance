const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const CostCenterType = require('../models/CostCenterType');
const CostcenterCategory = require('../models/CostcenterCategory');
const SalesDelivery = require('../models/SalesDelivery');
const SalesOrder = require('../models/SalesOrder');


exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const costCenterData = req.body;
            costCenterData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const existingData = await CostProfitCenter.checkDuplicate(costCenterData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `CostProfitCenter with name '${costCenterData.name}' and code '${costCenterData.cost_center}'   already exists.`
                });
            }
            const result = await CostProfitCenter.create(costCenterData, req);
            const result1 = await CostProfitCenter.getAll(req);
            res.status(201).json({ status: 'success', message: 'Cost center created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating cost center:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const costCenter = await CostProfitCenter.getById(id, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getCostProfitCenterByType = async (req, res) => {
    try {
        const { type } = req.params;
        const costCenter = await CostProfitCenter.getCostProfitCenterByType(type, req);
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
        const costCenters = await CostProfitCenter.getAll(req);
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
            const existingData = await CostProfitCenter.checkDuplicate(costCenterData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `CostProfitCenter with name '${costCenterData.name}' and code '${costCenterData.cost_center}'   already exists.`
                });
            }
            const result = await CostProfitCenter.update(id, costCenterData, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'Cost center not found or no changes made' });
            }
            const costCenters = await CostProfitCenter.getAll(req);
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
        const result = await CostProfitCenter.delete(id, req);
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
            const costcenter_type_list = await CostProfitCenterType.getAllDropDown(req);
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

exports.getCostingByCostcenterProjectId = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { cost_center_id, project_id } = req.body;
            let data = await CostProfitCenter.getCostingByCostcenterProjectId(project_id, cost_center_id, req);
            const sales_delivery = await SalesDelivery.getSalesDeiveryByProject(project_id, req);
            const sales_order = await SalesOrder.getSalesOrderByProject(project_id, req);
            //console.log("sales_delivery:", sales_delivery);
            const salesdelivery_qty = parseFloat(sales_delivery?.total_amount) || 0;
            const salesorder_qty = parseFloat(sales_order?.total_amount) || 0;
            //  console.log("salesdelivery_qty:", salesdelivery_qty);
            //  console.log("salesorder_qty:", salesorder_qty);
            // Safely calculate percentage (avoid division by zero)
            let progress_percent = salesorder_qty === 0
                ? 0
                : (salesdelivery_qty) / salesorder_qty;
            // console.log("progress_percent:", progress_percent);


            let message = '';
            if (data == undefined) {
                data = { cost_center_id, project_id, budget_cost: '', cost_center_flg: 0, progress_percent: progress_percent };
                message = "Selected Item Cost center not assigned in the Project Budget Costing";
                res.status(200).json({ status: 'error', data: data, message: message });
            }
            else {
                let budget_cost = data.budget_cost;
                let progress_budget = (budget_cost * progress_percent)  ;

                data.progress_percent = progress_percent;
                data.progress_budget = progress_budget;
                res.status(200).json({ status: 'success', data: data, message: message });
            }

        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}

exports.getCostingByProjectId = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { cost_center_id, project_id } = req.body;
            const data = await CostProfitCenter.getCostingByProjectId(project_id, req);
            const sales_delivery = await SalesDelivery.getSalesDeiveryByProject(project_id, req);
            const sales_order = await SalesOrder.getSalesOrderByProject(project_id, req);
            console.log("data:", data);
            const salesdelivery_qty = parseFloat(sales_delivery?.total_amount) || 0;
            const salesorder_qty = parseFloat(sales_order?.total_amount) || 0;

            //  console.log("salesdelivery_qty:", salesdelivery_qty);
            // console.log("salesorder_qty:", salesorder_qty);
            // Safely calculate percentage (avoid division by zero)
            let progress_percent = salesorder_qty === 0
                ? 0
                : (salesdelivery_qty) / salesorder_qty;


            console.log("progress_percent:", progress_percent);
            data.progress_percent = progress_percent;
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
        const costCenter = await CostProfitCenter.getByCostHead(id, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
 
exports.getAllCostProfitDistribution = async (req, res) => {
    try {
        const { id } = req.params;
        const costCenter = await CostProfitCenter.getAllCostProfitDistribution(id, req);
        if (!costCenter) {
            return res.status(404).json({ status: 'error', message: 'Cost center not found' });
        }
        res.status(200).json({ status: 'success', data: costCenter });
    } catch (error) {
        console.error('Error fetching cost center by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};