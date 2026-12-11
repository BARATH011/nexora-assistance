const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const RejectionEntry = require('../models/RejectionEntry');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const WorkOrder = require('../models/WorkOrder');
const Operations = require('../models/Operations');
const Items = require('../models/Items');
const Shift = require('../models/Shift');

// Create a new RejectionEntry
exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const rejectionData = req.body;
            rejectionData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await RejectionEntry.create(rejectionData, req);
            const allRejectionEntrys = await RejectionEntry.getAll(req);
            res.status(201).json({ status: 'success', message: 'Work InProgress created successfully', data: allRejectionEntrys });
        });
    } catch (error) {
        console.error('Error creating RejectionEntry:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get a RejectionEntry by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const rejection = await RejectionEntry.getById(id, req);
        if (!rejection) {
            return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
        }
        // const workorder = await WorkOrder.getById(rejection.wo_id);
        // rejection.workorder = workorder;
        // const operations = await Operations.getById(rejection.operation_id);
        // rejection.operations = operations;
        // const product = await Items.getById(rejection.product_id);
        // rejection.product = product;
        // const project = await BpProject.getById(rejection.project_id);
        // rejection.project = project;
        // const shift = await Shift.getById(rejection.shift_id);
        // rejection.shift = shift;
        const prepared_by = await Employee.getById(rejection.prepared_by, req);
        if (prepared_by) {
            prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
        }
        rejection.items = [];

        rejection.preparedBy = prepared_by;
        res.status(200).json({ status: 'success', data: rejection });
    } catch (error) {
        console.error('Error fetching RejectionEntry by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all RejectionEntrys
exports.getAll = async (req, res) => {
    try {
        const rejection = await RejectionEntry.getAll(req);
        for (let index = 0; index < rejection.length; index++) {
            const element = rejection[index];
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
        res.status(200).json({ status: 'success', data: rejection });
    } catch (error) {
        console.error('Error fetching all RejectionEntrys:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const rejection = await RejectionEntry.getLastItem(req);
            let nextItem = 1;
            if (rejection) {
                nextItem = parseInt(rejection.rejection_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next RejectionEntry item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a RejectionEntry by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const rejectionData = req.body;
            rejectionData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await RejectionEntry.update(id, rejectionData, req);
            //const result1 = await Employee.updateLeaveBalance(rejectionData);
            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Work InProgress not found or no changes made' });
            // }
            const updatedRejectionEntrys = await RejectionEntry.getAll(req);
            res.status(200).json({ status: 'success', message: 'Work InProgress updated successfully', data: updatedRejectionEntrys });
        });
    } catch (error) {
        console.error('Error updating RejectionEntry:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a RejectionEntry by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await RejectionEntry.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
        }
        res.status(200).json({ status: 'success', message: 'Work InProgress deleted successfully' });
    } catch (error) {
        console.error('Error deleting RejectionEntry:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await RejectionEntry.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const workorder = await WorkOrder.getById(element.wo_id, req);
                element.workorder = workorder;
                const operations = await Operations.getById(element.operation_id, req);
                element.operations = operations;
                
                const prepared_by = await Employee.getById(element.prepared_by, req);
                if (prepared_by) {
                    prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
                }

                element.preparedBy = prepared_by;

            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

// Get all RejectionEntrys
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const rejection = await RejectionEntry.getByEmpid(id, req);
            for (let index = 0; index < rejection.length; index++) {
                const element = rejection[index];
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
            res.status(200).json({ status: 'success', data: rejection });
        });
    } catch (error) {
        console.error('Error fetching all RejectionEntrys:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
