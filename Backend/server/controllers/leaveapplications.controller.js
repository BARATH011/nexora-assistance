const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const LeaveApplication = require('../models/LeaveApplication');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');

// Create a new LeaveApplication
exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const leaveData = req.body;
            leaveData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await LeaveApplication.create(leaveData, req);

            const allLeaveApplications = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Leave application created successfully', data: allLeaveApplications });
        });
    } catch (error) {
        console.error('Error creating LeaveApplication:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get a LeaveApplication by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const leaveApplication = await LeaveApplication.getById(id, req);
        if (!leaveApplication) {
            return res.status(404).json({ status: 'error', message: 'Leave application not found' });
        }
        const employee = await Employee.getById(leaveApplication.employee_id, req);
        if (employee) {
            employee.name = employee.last_name + " " + employee.first_name;
        }
        leaveApplication.employee = employee;
        const pay_period = await PayPeriod.getById(leaveApplication.pay_period_id, req);
        leaveApplication.pay_period = pay_period;
        const leave = await Leave.getById(leaveApplication.leave_id, req);
        leaveApplication.leave = leave;
        const prepared_by = await Employee.getById(leaveApplication.prepared_by, req);
        if (prepared_by) {
            prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
        }
        leaveApplication.preparedBy = prepared_by;
        const bp_project = await BpProject.getById(leaveApplication.bp_project_id, req);
        leaveApplication.bp_project = bp_project;
        const recommended_by = await Employee.getById(leaveApplication.recommended_by, req);
        if (recommended_by) {
            recommended_by.name = recommended_by.last_name + " " + recommended_by.first_name;
        }
        leaveApplication.recommendedBy = recommended_by;
        res.status(200).json({ status: 'success', data: leaveApplication });
    } catch (error) {
        console.error('Error fetching LeaveApplication by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getAllSearchDetails = async (req, res) => {
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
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
    const data = await LeaveApplication.getAllSearch(dataFilter, req);
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const employee = await Employee.getById(element.employee_id, req);
        element.employee = employee;
        const leave = await Leave.getById(element.leave_id, req);
        element.leave = leave;
        const prepared_by = await Employee.getById(element.prepared_by, req);
        element.preparedBy = prepared_by;

    }
    console.log("data:", data);
    return data;
}

// Get all LeaveApplications
exports.getAll = async (req, res) => {
    try {
        const leaveApplications = await LeaveApplication.getAll(req);
        for (let index = 0; index < leaveApplications.length; index++) {
            const element = leaveApplications[index];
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
        res.status(200).json({ status: 'success', data: leaveApplications });
    } catch (error) {
        console.error('Error fetching all LeaveApplications:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const leaveApp = await LeaveApplication.getLastItem(req);
            let nextItem = 1;
            if (leaveApp) {
                nextItem = parseInt(leaveApp.application_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next LeaveApplication item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a LeaveApplication by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const leaveData = req.body;
            leaveData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await LeaveApplication.update(id, leaveData, req);
            const result1 = await Employee.updateLeaveBalance(leaveData, leaveData.updated_by, req);
            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Leave application not found or no changes made' });
            // }

            const updatedLeaveApplications = await getAllSearchDetails(req);
            res.status(200).json({ status: 'success', message: 'Leave application updated successfully', data: updatedLeaveApplications });
        });
    } catch (error) {
        console.error('Error updating LeaveApplication:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a LeaveApplication by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await LeaveApplication.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Leave application not found' });
        }
        res.status(200).json({ status: 'success', message: 'Leave application deleted successfully' });
    } catch (error) {
        console.error('Error deleting LeaveApplication:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await LeaveApplication.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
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
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

// Get all LeaveApplications
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const leaveApplications = await LeaveApplication.getByEmpid(id, req);
            for (let index = 0; index < leaveApplications.length; index++) {
                const element = leaveApplications[index];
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
            res.status(200).json({ status: 'success', data: leaveApplications });
        });
    } catch (error) {
        console.error('Error fetching all LeaveApplications:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
