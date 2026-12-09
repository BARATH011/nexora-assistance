const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');

const DailyPlan = require('../models/DailyPlan');
const DailyPlanItem = require('../models/DailyPlanItems');
const Employee = require('../models/Employee');
const Operations = require('../models/Operations');
const Warehouse = require('../models/Warehouse');


exports.create = async (req, res) => {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await verifyToken(req, res, async () => {
            const dpData = req.body;
            let userId = req.user.id;
            dpData.created_by = userId;

            await transaction.begin();
            const request = new sql.Request(transaction);

            const id = await DailyPlan.create(dpData, req, request);
            if (dpData.items && dpData.items.length > 0) {
                await DailyPlanItem.insertOrUpdateMultiple(id, dpData.items, userId, req, transaction);
            }

            await transaction.commit();
            const allPlans = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Daily Plan created successfully',
                data: allPlans
            });
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Transaction error (DailyPlan):', error);
        res.status(500).json({
            status: 'error',
            message: 'Transaction failed',
            details: error.message
        });
    }
};


exports.getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const plan = await DailyPlan.getById(id, req);
            
            if (!plan) {
                return res.status(404).json({ status: 'error', message: 'Daily Plan not found' });
            }
       
            const items = await DailyPlanItem.getByDailyPlanId(id, req);
            
            plan.operations = await Operations.getById(plan.operation_id, req);
            
            const work_center = await Warehouse.getById(plan.work_center_id, req);
            plan.work_center_data = work_center;

            const prepared_by = await Employee.getById(plan.prepared_by, req);
            plan.preparedBy = prepared_by;

            plan.items = items;

            res.status(200).json({ status: 'success', data: plan });
        });
    } catch (error) {
        console.error('Error fetching DailyPlan by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const plans = await DailyPlan.getAll(req);
            res.status(200).json({ status: 'success', data: plans });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastDoc = await DailyPlan.getLastItem(req);
            let nextItem = lastDoc ? parseInt(lastDoc) + 1 : 1;

            res.status(200).json({ status: 'success', data: nextItem.toString() });
        });
    } catch (error) {
        console.error('Error fetching next DailyPlan item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const dpData = req.body;
            dpData.updated_by = req.user.id;

            await DailyPlan.update(id, dpData, req);
                 
            if (dpData.items && dpData.items.length > 0) {
            
                await DailyPlanItem.insertOrUpdateMultiple(id, dpData.items, req.user.id, req);
            }


            const updatedPlans = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Daily Plan updated successfully',
                data: updatedPlans
            });
        });
    } catch (error) {
        console.error('Error updating DailyPlan:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.delete = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const result = await DailyPlan.delete(id, req);
            if (!result) {
                return res.status(404).json({ status: 'error', message: 'Daily Plan not found' });
            }
            res.status(200).json({ status: 'success', message: 'Daily Plan deleted successfully' });
        });
    } catch (error) {
        console.error('Error deleting DailyPlan:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await DailyPlan.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                element.operations = await Operations.getById(element.operation_id, req);
                
                const work_center = await Warehouse.getById(element.work_center_id, req);
                element.work_center_data = work_center;

                const prepared_by = await Employee.getById(element.prepared_by, req);
                element.preparedBy = prepared_by;
            }

            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllSearchDetails = async (req, res) => {
    const now = new Date();
    now.setDate(now.getDate() - 7); 
    const startDate = now.toISOString().slice(0, 10);

    let dataFilter = {
        search_based_on: '',
        search: '',
        startDate: startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: 'All',
        currentPage: 1,
        totalPage: 1
    };

    const data = await DailyPlan.getAllSearch(dataFilter, req);
    return data;
}