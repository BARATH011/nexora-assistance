const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PayrollProcess = require('../models/PayrollProcess');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const LeaveApplication = require('../models/LeaveApplication');
const EmployeeType = require('../models/EmployeeType');
const PayrollProcessItems = require('../models/PayrollProcessItems');

// Create a new PayrollProcess
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const leaveData = req.body;
            leaveData.created_by = req.user.id;
            try {
                const attendanceId = await PayrollProcess.create(leaveData, req);

                // Insert or update PayrollProcessItems if items are provided
                if (leaveData.items) {
                    await PayrollProcessItems.insertOrUpdateMultiple(attendanceId, leaveData.items, leaveData.created_by, req);
                }

                // Fetch all PayrollProcess records after insertion
                const allPayrollProcesss = await PayrollProcess.getAll(req);
                res.status(201).json({
                    status: 'success',
                    message: 'Payroll Process created successfully',
                    data: allPayrollProcesss
                });
            } catch (error) {
                if (error.message.includes('Payroll Process record already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Payroll Process record for date  and employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
            // Create the main PayrollProcess record

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};



// Get a PayrollProcess by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const monthlyAttend = await PayrollProcess.getById(id, req);
        if (!monthlyAttend) {
            return res.status(404).json({ status: 'error', message: 'Payroll Process not found' });
        }
        // const employee = await Employee.getById(monthlyAttend.employee_id);
        // if (employee) {
        //     employee.name = employee.last_name + " " + employee.first_name;
        // }
        // monthlyAttend.employee = employee;
        const pay_period = await PayPeriod.getById(monthlyAttend.pay_period_id, req);
        monthlyAttend.pay_period = pay_period;
        const items = await PayrollProcessItems.getByParentId(id, req);
        monthlyAttend.items = items;
        // const prepared_by = await Employee.getById(monthlyAttend.prepared_by);
        // if (prepared_by) {
        //     prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
        // }
        // monthlyAttend.preparedBy = prepared_by;
        // const bp_project = await BpProject.getById(monthlyAttend.bp_project_id);
        // monthlyAttend.bp_project = bp_project;
        // const recommended_by = await Employee.getById(monthlyAttend.recommended_by);
        // if (recommended_by) {
        //     recommended_by.name = recommended_by.last_name + " " + recommended_by.first_name;
        // }
        // monthlyAttend.recommendedBy = recommended_by;
        res.status(200).json({ status: 'success', data: monthlyAttend });
    } catch (error) {
        console.error('Error fetching PayrollProcess by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all PayrollProcesss
const getAll = async (req, res) => {
    try {
        const monthlyAttends = await PayrollProcess.getAll(req);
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
        console.error('Error fetching all PayrollProcesss:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const leaveApp = await PayrollProcess.getLastItem(req);
            let nextItem = 1;
            if (leaveApp) {
                nextItem = parseInt(leaveApp.process_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next PayrollProcess item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a PayrollProcess by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const leaveData = req.body;
            const user_id = req.user.id;
            leaveData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            try {
                const result = await PayrollProcess.update(id, leaveData, req);
                if (leaveData.items) {
                    const result1 = await PayrollProcessItems.insertOrUpdateMultiple(id, leaveData.items, user_id, req);
                }
                const updatedPayrollProcesss = await PayrollProcess.getAll(req);
                res.status(200).json({ status: 'success', message: 'Payroll Process updated successfully', data: updatedPayrollProcesss });
            }
            catch (error) {
                if (error.message.includes('Payroll Process record already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Payroll Process record for date  and employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
        });
    } catch (error) {
        console.error('Error updating PayrollProcess:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a PayrollProcess by ID
const deletePP = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await PayrollProcess.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Payroll Process not found' });
        }
        res.status(200).json({ status: 'success', message: 'Payroll Process deleted successfully' });
    } catch (error) {
        console.error('Error deleting PayrollProcess:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await PayrollProcess.getAllSearch(dataFilter, req);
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
};

// Get all PayrollProcesss
const getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const monthlyAttends = await PayrollProcess.getByEmpid(id, req);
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
        console.error('Error fetching all PayrollProcesss:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getEmployeeListByType = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { emp_type_id, start_date, end_date } = req.body;
            const employee = await PayrollProcessItems.getEmployeeListByType(emp_type_id, start_date, end_date, req);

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

const getEmployeeSalaryDetails = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { employee_ids, pay_period_id } = req.body;
            const salaryDetails = await PayrollProcessItems.getEmployeeSalaryDetail(employee_ids, pay_period_id, req);
            res.status(200).json({ status: 'success', data: salaryDetails });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            
            //   const document_no = req.body.document_no;
            //   const incomingPayment = await IncomingPayments.getSearchDocumentNo(document_no, req);
            //   if (incomingPayment) {
            //     const vendor = await BusinessPartner.getById(incomingPayment.vendor_id, req);

            //     const contactPersons = await BPContactPerson.getByBpId(incomingPayment.vendor_id, req);
            //     vendor.contactPersons = contactPersons;
            //     const bp_project = await BpProject.getById(incomingPayment.bp_project_id, req);
            //     incomingPayment.vendor = vendor;
            //     incomingPayment.bp_project = bp_project;

            //     // Fetch related incoming payment items
            //     const items = await IncomingPaymentsItems.getByParentId(incomingPayment.id, req);
            //     incomingPayment.items = items;

            //     const payment_means = await PaymentMeans.getByBaseId("incoming_payments", incomingPayment.id, req);
            //     if (payment_means) {
            //       payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
            //       payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
            //       payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
            //       payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
            //       payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
            //     }
            //     incomingPayment.payment_means = payment_means;
            //   }

            //   res.status(200).json({ status: 'success', data: incomingPayment });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const salesOrder = await PayrollProcess.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: salesOrder });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getNextItem,
    update,
    deletePP,
    getByEmpid,
    search,
    getEmployeeListByType,getEmployeeSalaryDetails,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo
};

