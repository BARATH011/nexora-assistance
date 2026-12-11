const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const MonthlyAttendance = require('../models/MonthlyAttendance');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const LeaveApplication = require('../models/LeaveApplication');
const EmployeeType = require('../models/EmployeeType');
const MonthlyAttendanceItems = require('../models/MonthlyAttendanceItems');

// Create a new MonthlyAttendance
exports.create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const leaveData = req.body;
            leaveData.created_by = req.user.id;
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();
            try {



                const attendanceId = await MonthlyAttendance.create(leaveData, req, transaction);

                // Insert or update MonthlyAttendanceItems if items are provided
                if (leaveData.items) {
                    await MonthlyAttendanceItems.insertOrUpdateMultiple(attendanceId, leaveData.items, leaveData.created_by, req, transaction);
                }
                // await transaction.rollback();
                await transaction.commit();
                console.log('Transaction committed successfully.');
                // Fetch all MonthlyAttendance records after insertion
                const allMonthlyAttendances = await getAllSearchDetails(req);
                res.status(201).json({
                    status: 'success',
                    message: 'Monthly Attendance created successfully',
                    data: allMonthlyAttendances
                });
            } catch (error) {
                if (error.message.includes('Attendance record already exists')) {
                    await transaction.rollback();
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Attendance record for Payperiod  and Employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
            // Create the main MonthlyAttendance record

        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};



// Get a MonthlyAttendance by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const monthlyAttend = await MonthlyAttendance.getById(id, req);
        if (!monthlyAttend) {
            return res.status(404).json({ status: 'error', message: 'Monthly Attendance not found' });
        }
        // const employee = await Employee.getById(monthlyAttend.employee_id);
        // if (employee) {
        //     employee.name = employee.last_name + " " + employee.first_name;
        // }
        // monthlyAttend.employee = employee;
        const pay_period = await PayPeriod.getById(monthlyAttend.pay_period_id, req);
        monthlyAttend.pay_period = pay_period;
        const items = await MonthlyAttendanceItems.getByParentId(id, req);
        monthlyAttend.items = items;
        const prepared_by = await Employee.getById(monthlyAttend.prepared_by, req);
        monthlyAttend.preparedBy = prepared_by;
        const approvedBy = await Employee.getById(monthlyAttend.approved_by, req);
        monthlyAttend.approvedBy = approvedBy;
        res.status(200).json({ status: 'success', data: monthlyAttend });
    } catch (error) {
        console.error('Error fetching MonthlyAttendance by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all MonthlyAttendances
exports.getAll = async (req, res) => {
    try {
        const monthlyAttends = await MonthlyAttendance.getAll(req);
        for (let index = 0; index < monthlyAttends.length; index++) {
            const element = monthlyAttends[index];
            const employee = await Employee.getById(element.employee_id, req);
            if (employee) {
                employee.name = employee.last_name + " " + employee.first_name;
            }

            element.employee = employee;
            const leave_app = await LeaveApplication.getById(element.leave_app_id, req);
            element.leave_app = leave_app;
            const prepared_by = await Employee.getById(element.prepared_by, req);
            if (prepared_by) {
                prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
            }

            element.preparedBy = prepared_by;

        }
        res.status(200).json({ status: 'success', data: monthlyAttends });
    } catch (error) {
        console.error('Error fetching all MonthlyAttendances:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const leaveApp = await MonthlyAttendance.getLastItem(req);
            let nextItem = 1;
            if (leaveApp) {
                nextItem = parseInt(leaveApp.attendance_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next MonthlyAttendance item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a MonthlyAttendance by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const leaveData = req.body;
            const user_id = req.user.id;
            leaveData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            try {
                const result = await MonthlyAttendance.update(id, leaveData, req);
                if (leaveData.items) {
                    const result1 = await MonthlyAttendanceItems.insertOrUpdateMultiple(id, leaveData.items, user_id, req);
                }
                const updatedMonthlyAttendances = await getAllSearchDetails(req);
                res.status(200).json({ status: 'success', message: 'Monthly Attendance updated successfully', data: updatedMonthlyAttendances });
            }
            catch (error) {
                if (error.message.includes('Attendance record already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Attendance record for Payperiod  and Employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
        });
    } catch (error) {
        console.error('Error updating MonthlyAttendance:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a MonthlyAttendance by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await MonthlyAttendance.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Monthly Attendance not found' });
        }
        res.status(200).json({ status: 'success', message: 'Monthly Attendance deleted successfully' });
    } catch (error) {
        console.error('Error deleting MonthlyAttendance:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await MonthlyAttendance.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const employee_type = await EmployeeType.getById(element.emp_type_id, req);

                element.employee_type = employee_type;
                // const leave_app = await LeaveApplication.getById(element.leave_app_id);
                // element.leave_app = leave_app;
                // const prepared_by = await Employee.getById(element.prepared_by);
                // if (prepared_by) {
                //     prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
                // }

                // element.preparedBy = prepared_by;

            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

// Get all MonthlyAttendances
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const monthlyAttends = await MonthlyAttendance.getByEmpid(id, req);
            for (let index = 0; index < monthlyAttends.length; index++) {
                const element = monthlyAttends[index];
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
            res.status(200).json({ status: 'success', data: monthlyAttends });
        });
    } catch (error) {
        console.error('Error fetching all MonthlyAttendances:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getEmployeeListByType = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { emp_type_id, start_date, end_date } = req.body;
            const employee = await MonthlyAttendanceItems.getEmployeeListByType(emp_type_id, start_date, end_date, req);
            if (!employee) {
                return res.status(404).json({ error: 'Employee not found' });
            }

            res.status(200).json({ status: 'success', data: employee });
        });
    } catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

exports.getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const salesOrder = await MonthlyAttendance.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: salesOrder });
        });
    } catch (error) {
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
    const data = await MonthlyAttendance.getAllSearch(dataFilter, req);
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const employee_type = await EmployeeType.getById(element.emp_type_id, req);

        element.employee_type = employee_type;


    }
    console.log("data:", data);
    return data;
}