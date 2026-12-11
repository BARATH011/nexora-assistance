const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const WorkInProgress = require('../models/WorkInProgress');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const WorkOrder = require('../models/WorkOrder');
const Operations = require('../models/Operations');
const Items = require('../models/Items');
const Shift = require('../models/Shift');
const WorkInProgressItems = require('../models/WorkInProgressItems');
const WorkInProgressOperation = require('../models/WorkInProgressOperation');
const WorkInProgressScrap = require('../models/WorkInProgressScrap');
const WorkInProgressByproduct = require('../models/WorkInProgressByproduct');
const WorkOrderItem = require('../models/WorkOrderItem');

// Create a new WorkInProgress
exports.create = async (req, res) => {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await verifyToken(req, res, async () => {
            const wipData = req.body;
            let userId = req.user.id;
            wipData.created_by = req.user.id;

            await transaction.begin();
            const request = new sql.Request(transaction);

            console.log("WIP Data:", wipData);

            const id = await WorkInProgress.create(wipData, req, request);

            if (id) {

                await WorkInProgressItems.insertOrUpdateMultiple(id, wipData.items, userId, req, request);
                await WorkInProgressOperation.insertOrUpdateMultiple(id, wipData.routings, userId, req, request);
                await WorkInProgressScrap.insertOrUpdateMultiple(id, wipData.scrap, userId, req, request);
                await WorkInProgressByproduct.insertOrUpdateMultiple(id, wipData.byproduct, userId, req, request);
                // Example: If WIP has any child data like items, routings etc.
                // await WorkInProgressItem.insertOrUpdateMultiple(id, wipData.items, req.user.id, req, request);
                // Add similar lines here if needed
            }

            await transaction.commit();

            const allWIP = await WorkInProgress.getAll(req);
            res.status(201).json({
                status: 'success',
                message: 'Work In Progress created successfully',
                data: allWIP
            });
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Transaction error (WIP):', error);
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
            const wip = await WorkInProgress.getById(id, req);
            if (!wip) {
                return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
            }

            wip.workorder = await WorkOrder.getById(wip.wo_id, req);
            wip.operations = await Operations.getById(wip.operation_id, req);
            //wip.product = await Items.getById(wip.product_id, req);
            wip.project = await BpProject.getById(wip.project_id, req);
            wip.shift = await Shift.getById(wip.shift_id, req);

            const prepared_by = await Employee.getById(wip.prepared_by, req);

            wip.preparedBy = prepared_by;

            wip.items = await WorkInProgressItems.getByWipId(wip.id, req);
            wip.routings = await WorkInProgressOperation.getByWipId(wip.id, req);

            wip.scrap = await WorkInProgressScrap.getByWipId(wip.id, req);
            wip.byproduct = await WorkInProgressByproduct.getByWipId(wip.id, req,);

            res.status(200).json({ status: 'success', data: wip });
        });
    } catch (error) {
        console.error('Error fetching WorkInProgress by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// // Get a WorkInProgress by ID
// exports.getById = async (req, res) => {
//     try {
//         const { id } = req.params;
//         const wip = await WorkInProgress.getById(id, req);
//         if (!wip) {
//             return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
//         }
//         const workorder = await WorkOrder.getById(wip.wo_id, req);
//         wip.workorder = workorder;
//         const operations = await Operations.getById(wip.operation_id, req);
//         wip.operations = operations;
//         const product = await Items.getById(wip.product_id, req);
//         wip.product = product;
//         const project = await BpProject.getById(wip.project_id, req);
//         wip.project = project;
//         const shift = await Shift.getById(wip.shift_id, req);
//         wip.shift = shift;
//         const prepared_by = await Employee.getById(wip.prepared_by, req);
//         if (prepared_by) {
//             prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
//         }
//         const items = await WorkInProgressItems.getByWipId(wip.id, req);
//         console.log(wip.id);
//         wip.items = items;

//         const routings = await WorkInProgressOperation.getByWipId(wip.id, req);
//         console.log(wip.id);
//         wip.routings = routings;


//         wip.preparedBy = prepared_by;
//         res.status(200).json({ status: 'success', data: wip });
//     } catch (error) {
//         console.error('Error fetching WorkInProgress by ID:', error);
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };

// Get all WorkInProgresss


exports.getAll = async (req, res) => {

    try {
        await verifyToken(req, res, async () => {
            const salesEnquiries = await WorkInProgress.getAll(req);
            res.status(200).json({ status: 'success', data: salesEnquiries });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }

    // try {
    //     const wip = await WorkInProgress.getAll(req);
    //     for (let index = 0; index < wip.length; index++) {
    //         const element = wip[index];
    //         const employee = await Employee.getById(element.employee_id, req);
    //         if (employee) {
    //             employee.name = employee.last_name + " " + employee.first_name;
    //         }

    //         element.employee = employee;
    //         const leave = await Leave.getById(element.leave_id, req);
    //         element.leave = leave;
    //         const prepared_by = await Employee.getById(element.prepared_by, req);
    //         if (prepared_by) {
    //             prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
    //         }

    //         element.preparedBy = prepared_by;

    //     }
    //     res.status(200).json({ status: 'success', data: wip });
    // } catch (error) {
    //     console.error('Error fetching all WorkInProgresss:', error);
    //     res.status(500).json({ status: 'error', message: error.message });
    // }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const wip = await WorkInProgress.getLastItem(req);
            let nextItem = 1;
            if (wip) {
                nextItem = parseInt(wip.wip_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next WorkInProgress item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a WorkInProgress by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const wipData = req.body;
            let userId = req.user.id;
            wipData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await WorkInProgress.update(id, wipData, req);
            if (id) {

                const result2 = await WorkInProgressItems.insertOrUpdateMultiple(id, wipData.items, userId, req);

                //  const result3 = await WorkOrderItem.updateWorkOrderRoutingQty(wipData.items, user_id);
            }
            //const result1 = await Employee.updateLeaveBalance(wipData);
            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Work InProgress not found or no changes made' });
            // }
            const updatedWorkInProgresss = await WorkInProgress.getAll(req);
            res.status(200).json({ status: 'success', message: 'Work InProgress updated successfully', data: updatedWorkInProgresss });
        });
    } catch (error) {
        console.error('Error updating WorkInProgress:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a WorkInProgress by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await WorkInProgress.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
        }
        res.status(200).json({ status: 'success', message: 'Work InProgress deleted successfully' });
    } catch (error) {
        console.error('Error deleting WorkInProgress:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await WorkInProgress.getAllSearch(dataFilter, req);
            // for (let index = 0; index < data.records.length; index++) {
            //     const element = data.records[index];
            //     const workorder = await WorkOrder.getById(element.wo_id, req);
            //     element.workorder = workorder;
            //     const operations = await Operations.getById(element.operation_id, req);
            //     element.operations = operations;

            //     const prepared_by = await Employee.getById(element.prepared_by, req);
            //     if (prepared_by) {
            //         prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
            //     }

            //     element.preparedBy = prepared_by;

            // }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

// Get all WorkInProgresss
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const wip = await WorkInProgress.getByEmpid(id, req);
            for (let index = 0; index < wip.length; index++) {
                const element = wip[index];
                const employee = await Employee.getById(element.employee_id, req);
                if (employee) {
                    employee.name = employee.last_name + " " + employee.first_name;
                }

                element.employee = employee;
                const leave = await Leave.getById(element.leave_id, req);
                element.leave = leave;
                const prepared_by = await Employee.getById(element.prepared_by, req);
                if (prepared_by) {
                    prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
                }

                element.preparedBy = prepared_by;

            }
            res.status(200).json({ status: 'success', data: wip });
        });
    } catch (error) {
        console.error('Error fetching all WorkInProgresss:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
