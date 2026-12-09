const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const DailyAttendance = require('../models/DailyAttendance');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const LeaveApplication = require('../models/LeaveApplication');
const EmployeeType = require('../models/EmployeeType');
const DailyAttendanceItems = require('../models/DailyAttendanceItems');
const HolidayItem = require('../models/HolidayItem');
const PayrollSetup = require('../models/PayrollSetup');

// Create a new DailyAttendance
exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const leaveData = req.body;
            leaveData.created_by = req.user.id;
            try {
                const attendanceId = await DailyAttendance.create(leaveData, req);

                // Insert or update DailyAttendanceItems if items are provided
                if (leaveData.items) {
                    await DailyAttendanceItems.insertOrUpdateMultiple(attendanceId, leaveData.items, leaveData.created_by, req);
                }

                // Fetch all DailyAttendance records after insertion
                const allDailyAttendances = await getAllSearchDetails(req);
                res.status(201).json({
                    status: 'success',
                    message: 'Daily Attendance created successfully',
                    data: allDailyAttendances
                });
            } catch (error) {
                if (error.message.includes('Attendance record already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Attendance record for date  and employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
            // Create the main DailyAttendance record

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};



// Get a DailyAttendance by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const dailyAttend = await DailyAttendance.getById(id, req);
        if (!dailyAttend) {
            return res.status(404).json({ status: 'error', message: 'Daily Attendance not found' });
        }
        // const employee = await Employee.getById(dailyAttend.employee_id);
        // if (employee) {
        //     employee.name = employee.last_name + " " + employee.first_name;
        // }
        // dailyAttend.employee = employee;
        const pay_period = await PayPeriod.getById(dailyAttend.pay_period_id, req);
        dailyAttend.pay_period = pay_period;
        const items = await DailyAttendanceItems.getByAttendId(id, req);
        dailyAttend.items = items;
        const prepared_by = await Employee.getById(dailyAttend.prepared_by, req);
        dailyAttend.preparedBy = prepared_by;
        const approvedBy = await Employee.getById(dailyAttend.approved_by, req);

        dailyAttend.approvedBy = approvedBy;
        res.status(200).json({ status: 'success', data: dailyAttend });
    } catch (error) {
        console.error('Error fetching DailyAttendance by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all DailyAttendances
exports.getAll = async (req, res) => {
    try {
        const dailyAttends = await DailyAttendance.getAll(req);
        for (let index = 0; index < dailyAttends.length; index++) {
            const element = dailyAttends[index];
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
        res.status(200).json({ status: 'success', data: dailyAttends });
    } catch (error) {
        console.error('Error fetching all DailyAttendances:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const leaveApp = await DailyAttendance.getLastItem(req);
            let nextItem = 1;
            if (leaveApp) {
                nextItem = parseInt(leaveApp.attendance_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next DailyAttendance item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a DailyAttendance by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const leaveData = req.body;
            const user_id = req.user.id;
            leaveData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            try {
                const result = await DailyAttendance.update(id, leaveData, req);
                if (leaveData.items) {
                    const result1 = await DailyAttendanceItems.insertOrUpdateMultiple(id, leaveData.items, user_id, req);
                }
                const updatedDailyAttendances = await getAllSearchDetails(req);
                res.status(200).json({ status: 'success', message: 'Daily Attendance updated successfully', data: updatedDailyAttendances });
            }
            catch (error) {
                if (error.message.includes('Attendance record already exists')) {
                    // Handle duplicate errors separately with 409 Conflict status
                    res.status(201).json({
                        status: 'error',
                        message: `Attendance record for date  and employee type already exists.`
                    });
                } else {
                    throw error; // Pass other errors to outer catch block
                }
            }
        });
    } catch (error) {
        console.error('Error updating DailyAttendance:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a DailyAttendance by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await DailyAttendance.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Daily Attendance not found' });
        }
        res.status(200).json({ status: 'success', message: 'Daily Attendance deleted successfully' });
    } catch (error) {
        console.error('Error deleting DailyAttendance:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await DailyAttendance.getAllSearch(dataFilter, req);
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

// Get all DailyAttendances
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const dailyAttends = await DailyAttendance.getByEmpid(id, req);
            for (let index = 0; index < dailyAttends.length; index++) {
                const element = dailyAttends[index];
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
            res.status(200).json({ status: 'success', data: dailyAttends });
        });
    } catch (error) {
        console.error('Error fetching all DailyAttendances:', error);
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
        totalPage: 1,
        perPage:50
    };
    const data = await DailyAttendance.getAllSearch(dataFilter, req);
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const employee_type = await EmployeeType.getById(element.emp_type_id, req);

        element.employee_type = employee_type;


    }
    console.log("data:", data);
    return data;
}

exports.getEmployeeListByType = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { emp_type_id, attendance_date } = req.body;
            const employee = await Employee.getEmployeeListByType(emp_type_id, req);
            if (!employee) {
                return res.status(404).json({ error: 'Employee not found' });
            }
            const attendanceDate = new Date(attendance_date);
            const payroll_setup = await PayrollSetup.getAll(req);
            const holiday_list = await HolidayItem.getAll(req);
            const isHoliday = holiday_list.find(item => {
                const startDate = new Date(item.start_date);
                const endDate = new Date(item.end_date);
                return startDate <= attendanceDate && attendanceDate <= endDate;
            });

            const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const dayName = days[attendanceDate.getDay()];
            // const week_end = payroll_setup.week_end;
            // week_end_days = week_end.split(",").map(String);
            // const weekEnd = week_end_days.includes(dayName);
             const week_end = payroll_setup?.week_end;
            let weekEnd = false;
            
            if (week_end) {
                const week_end_days = week_end.split(",").map(String);
                weekEnd = week_end_days.includes(dayName);
            }
            // console.log("weekEnd:", weekEnd); // Output: Monday


            const approvedLeave = await LeaveApplication.getLeaveDetailsByDate(attendance_date, req)
            console.log("approvedLeave:", approvedLeave)
            //             employee.forEach(item => {

            //                 approvedLeave.filter(leave=> leave.employee_id == item.employee_id).find(l=>l.type)
            //                 item.holiday = !!isHoliday || weekEnd;
            //                 item.hours_worked = (isHoliday || weekEnd) ? 0 : payroll_setup?.no_of_hours_per_day;

            //                 // Set the attendance to 'Present' only if it's not a holiday
            //                 item.attendance = (isHoliday || weekEnd) ? 'Holiday' : 'Present';
            //             });

            employee.forEach(item => {
                const employeeLeave = approvedLeave.find(leave =>
                    leave.employee_id === item.employee_id &&
                    attendance_date >= leave.leave_applied_from_date &&
                    attendance_date <= leave.leave_applied_to_date
                );

                const isOnLeave = !!employeeLeave;
                item.holiday = !!isHoliday || weekEnd;
                item.hours_worked = (isHoliday || weekEnd || isOnLeave) ? 0 : payroll_setup?.no_of_hours_per_day;

                if (isHoliday || weekEnd) {
                    item.attendance = 'Holiday';
                } else if (isOnLeave) {
                    item.attendance = employeeLeave.leave_code; // 'EL' or 'CL' or 'AL' or 'SL'
                } else {
                    item.attendance = 'Present';
                }
            });


            res.status(200).json({ status: 'success', data: employee });
        });
    } catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

