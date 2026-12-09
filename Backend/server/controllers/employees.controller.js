const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Employee = require('../models/Employee');
const Position = require('../models/Position');
const Country = require('../models/Country');
const State = require('../models/State');
const City = require('../models/City');
const Department = require('../models/Department');
const Branch = require('../models/Branch');
const EmpStatus = require('../models/EmpStatus');
const TerminationReason = require('../models/TerminationReason');
const CostCenter = require('../models/CostCenter');
const User = require('../models/User');
const SalesEmployee = require('../models/SalesEmployee');
const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');
const EmployeeType = require('../models/EmployeeType');
const LeaveApplication = require('../models/LeaveApplication');
const { calculateCurrentLeaveBalance } = require('../services/leaveService');
const EmployeePayElements = require('../models/EmployeePayElements');
const EmployeeLeaveDetails = require('../models/EmployeeLeaveDetails');
const EmployeeDependants = require('../models/EmployeeDependants');
const EmployeeTrainings = require('../models/EmployeeTrainings');
const EmployeeOtherCards = require('../models/EmployeeOtherCards');
const EmployeeIncrementDetails = require('../models/EmployeeIncrementDetails');
const ChartAccount = require('../models/ChartAccount');
const Bank = require('../models/Bank');
const EmployeeLeaveBalance = require('../models/EmployeeLeaveBalance');
const WareHouse = require('../models/WareHouse');


const getAll = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
        const employees = await Employee.getAll(req);
        // for (let index = 0; index < employees.length; index++) {
        //     const element = employees[index];
        //     element.last_leave = await LeaveApplication.getLastLeaveDetailsByEmpid(element.id, req);

        //     // const lastCheckDate = '2023-10-15'; // Last balance check date (ISO format)
        //     // const previousBalance = 0; // Last known balance in days

        //     // const currentBalance = await calculateCurrentLeaveBalance(lastCheckDate, previousBalance);
        //     // console.log('Current Leave Balance:', currentBalance);
        //     // element.balance_leave = currentBalance;
        // }
        res.status(200).json({ status: 'success', data: employees });
        });
    } catch (error) {
       console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
};

const getEngineers = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
        const employees = await Employee.getEngineers(req);
        res.status(200).json({ status: 'success', data: employees });
        });
    } catch (error) {
       console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
};

const getHOD = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
        const employees = await Employee.getHOD(req);
        res.status(200).json({ status: 'success', data: employees });
        });
    } catch (error) {
       console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
};



// const getAllUser = async (req, res) => {
//     try {
//         // Call the verifyToken middleware to authenticate the request
//         await verifyToken(req, res, async () => {
//         const employees = await Employee.getAllUser(req);
//         for (let index = 0; index < employees.length; index++) {
//             const element = employees[index];
//             const leaveBalance = await EmployeeLeaveBalance.getByEmpId(element.id, req);
//             console.log("leaveBalance:",leaveBalance);
//             const balance_leave = parseFloat(leaveBalance?.actual_annual_leave) + parseFloat(element.annual_leave_open_balance);
//             element.balance_leave = balance_leave;
//             element.last_leave = await LeaveApplication.getLastLeaveDetailsByEmpid(element.id, req);
//             // const lastCheckDate = '2023-10-15'; // Last balance check date (ISO format)
//             // const previousBalance = 0; // Last known balance in days
//             // const currentBalance = await calculateCurrentLeaveBalance(lastCheckDate, previousBalance);
//             // console.log('Current Leave Balance:', currentBalance);
//             // element.balance_leave = currentBalance;
//         }
//         res.status(200).json({ status: 'success', data: employees });
//         });
//     } catch (error) {
//        console.error(error);
//         return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
//     }
// };

const getAllUser = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const employees = await Employee.getAllUser(req);
            for (let index = 0; index < employees.length; index++) {
                const element = employees[index];
                try {
                    const leaveBalance = await EmployeeLeaveBalance.getByEmpId(element.id, req);
                    const actual = parseFloat(leaveBalance?.actual_annual_leave) || 0;
                    const open = parseFloat(element.annual_leave_open_balance) || 0;
                    element.balance_leave = actual + open;
                    element.last_leave = await LeaveApplication.getLastLeaveDetailsByEmpid(element.id, req);
                } catch (innerError) {
                    // Don't let one employee's missing data break the whole list
                    console.error(`Error processing employee ${element.id}:`, innerError.message);
                    element.balance_leave = 0;
                    element.last_leave = null;
                }
            }
            // Force no caching so browser always gets fresh data
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.status(200).json({ status: 'success', data: employees });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

// const getById = async (req, res) => {
//     try {
//          // Call the verifyToken middleware to authenticate the request
//          await verifyToken(req, res, async () => {
//         const { id } = req.params;
//         const employee = await Employee.getById(id, req);
//         if (!employee) {
//             return res.status(404).json({ error: 'Employee not found' });
//         }
//         let linked_vendor_id = employee.linked_vendor_id;
//         let linked_vendor = {};
//         if(linked_vendor_id != "" )
//         {
//             //const result3 = await (await getConnection()).request().query(`SELECT id, code,name FROM businesspartners WHERE id = '${linked_vendor_id}'`);
//             linked_vendor = await BusinessPartner.getById(linked_vendor_id, req);
//         }
        
//         employee.linked_vendor = linked_vendor;
//         //console.log("employee.cost_center_id:",employee.cost_center_id);
//         employee.cost_center = await CostCenter.getById(employee.cost_center_id, req);
//         employee.manager = await Employee.getById(employee.manager_id, req);
//         const pay_elements = await EmployeePayElements.getByEmpId(employee.id, req);
        
//         employee.pay_elements = pay_elements;
//         // const result2 = await (await getConnection())
//         // .request()
//         // .query(
//         //   `SELECT * from employee_attachments as a where emp_id='${id}'`
//         // );
//         // const attachments_list = result2.recordset;
//         const attachments_list = await Files.getByParentId('employees', id, req);
//         employee.attachments_list = attachments_list;
         
//         employee.leave_details = [];
//         res.status(200).json({ status: 'success', data: employee });
//         });
//     } catch (error) {
//         //res.status(500).json({ error: error.message });
//         return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
//     }
// };


const getById = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log("id:",id);
            const employee = await Employee.getById(id, req);
            console.log("employee:",employee);
            if (!employee) {
                return res.status(404).json({ error: 'Employee not found' });
            }
            
            let linked_vendor_id = employee.linked_vendor_id;
            let linked_vendor = {};
            if(linked_vendor_id != "" ) {
                linked_vendor = await BusinessPartner.getById(linked_vendor_id, req);
            }
            const leaveBalance = await EmployeeLeaveBalance.getByEmpId(id, req);  
            console.log("leaveBalance:",leaveBalance);
            employee.actual_annual_leave = parseFloat(leaveBalance?.actual_annual_leave);
            
            employee.linked_vendor = linked_vendor;
            employee.cost_center = await CostCenter.getById(employee.cost_center_id, req);
            employee.manager = await Employee.getById(employee.manager_id, req);
            
          
            const pay_elements = await EmployeePayElements.getByEmpId(employee.id, req);
            employee.pay_elements = pay_elements;
            
           
            const leave_details = await EmployeeLeaveDetails.getByEmpId(employee.id, req);
            employee.leave_details = leave_details;
            
            
            const dependants = await EmployeeDependants.getByEmpId(employee.id, req);
            employee.dependants = dependants;
            
          
            const trainings = await EmployeeTrainings.getByEmpId(employee.id, req);
            employee.trainings = trainings;
            
          
            const other_cards = await EmployeeOtherCards.getByEmpId(employee.id, req);
            employee.other_cards = other_cards;
            
          
            const increment_details = await EmployeeIncrementDetails.getByEmpId(employee.id, req);
            employee.increment_details = increment_details;
            
           
            const attachments_list = await Files.getByParentId('employees', id, req);
            employee.attachments_list = attachments_list;
            
            res.status(200).json({ status: 'success', data: employee });
        });
    } catch (error) {
        return res.status(401).json({ 
            status: 'error', 
            message: "Unauthorized", 
            error: error.message 
        });
    }
};


// const addNew = async (req, res) => {
//     try {
//           // Call the verifyToken middleware to authenticate the request
//           await verifyToken(req, res, async () => {
//         const createdBy = req.user.id; // Assuming you have user authentication middleware
//         const employeeData = req.body;
//         const employee_id = await Employee.create(employeeData, createdBy, req);
//         if(employeeData.pay_elements)
//         {
//             const result1 = await EmployeePayElements.insertOrUpdateMultiple(employee_id, employeeData.pay_elements, createdBy, req);
//         }
//         const employees = await Employee.getAll(req);
//         res.status(201).json({ status: 'success', message:"Employee added successfully.", data: employees });
//           });
//     } catch (error) {
//          //res.status(500).json({ error: error.message });
//          return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
//     }
// };

// const update = async (req, res) => {
//     try {
//           // Call the verifyToken middleware to authenticate the request
//           await verifyToken(req, res, async () => {
//         const updatedBy = req.user.id; // Assuming you have user authentication middleware
//         const { id } = req.params;
//         const employeeData = req.body;
//         employeeData.id = id; // Ensure the employee ID is included in the data
//         const result = await Employee.update(employeeData, updatedBy, req);
//         if(employeeData.pay_elements)
//         {
//             const result1 = await EmployeePayElements.insertOrUpdateMultiple(id, employeeData.pay_elements, updatedBy, req);
//         }
//         const employees = await Employee.getAll(req);
//         res.status(201).json({ status: 'success', message:"Employee updated successfully.", data: employees });
        
//           });
//     } catch (error) {
//         //res.status(500).json({ error: error.message });
//         return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
//     }
// };

const addNew = async (req, res) => {
    try {
        
        await verifyToken(req, res, async () => {
            const createdBy = req.user.id; 
            const employeeData = req.body;
            
         
            const employee_id = await Employee.create(employeeData, createdBy, req);
            
           console.log("employee_id:",employee_id);
            if (employeeData.pay_elements) {
                await EmployeePayElements.insertOrUpdateMultiple(employee_id, employeeData.pay_elements, createdBy, req);
            }
            
            
            if (employeeData.leave_details) {
                await EmployeeLeaveDetails.insertOrUpdateMultiple(employee_id, employeeData.leave_details, createdBy, req);
            }
            
            
            if (employeeData.dependants) {
                await EmployeeDependants.insertOrUpdateMultiple(employee_id, employeeData.dependants, createdBy, req);
            }
            
         
            if (employeeData.trainings) {
                await EmployeeTrainings.insertOrUpdateMultiple(employee_id, employeeData.trainings, createdBy, req);
            }
            
           
            if (employeeData.other_cards) {
                await EmployeeOtherCards.insertOrUpdateMultiple(employee_id, employeeData.other_cards, createdBy, req);
            }
            
      
            if (employeeData.increment_details) {
                await EmployeeIncrementDetails.insertOrUpdateMultiple(employee_id, employeeData.increment_details, createdBy, req);
            }
            
        
            const employees = await Employee.getAll(req);
            
            res.status(201).json({ 
                status: 'success', 
                message: "Employee added successfully.", 
                data: employees 
            });
        });
    } catch (error) {
        return res.status(401).json({ 
            status: 'error', 
            message: "Unauthorized", 
            error: error.message 
        });
    }
};

const update = async (req, res) => {
    try {
      
        await verifyToken(req, res, async () => {
            const updatedBy = req.user.id;
            const { id } = req.params;
            const employeeData = req.body;
            employeeData.id = id;
            const oldData = await Employee.getById(id, req);

           
            const result = await Employee.update(employeeData, updatedBy, req);

            const changes = [];

            const compareFields = [
                { field: 'first_name', label: 'First Name' },
                { field: 'middle_name', label: 'Middle Name' },
                { field: 'last_name', label: 'Last Name' },
                { field: 'emp_no', label: 'Employee No' },
                { field: 'emp_code', label: 'Employee Code' },
                { field: 'ex_emp_no', label: 'Ex Employee No' },
                { field: 'emp_type_id', label: 'Employee Type' },
                { field: 'job_title', label: 'Job Title' },
                { field: 'position_id', label: 'Position' },
                { field: 'department_id', label: 'Department' },
                { field: 'branch_id', label: 'Branch' },
                { field: 'company_branch_id', label: 'Company Branch' },
                { field: 'warehouse_id', label: 'Warehouse' },
                { field: 'manager_id', label: 'Manager' },
                { field: 'user_code_id', label: 'User Code' },
                { field: 'sales_emp_id', label: 'Sales Employee' },
                { field: 'cost_center_id', label: 'Cost Center' },
                { field: 'off_phone', label: 'Office Phone' },
                { field: 'mobile_no', label: 'Mobile No' },
                { field: 'email_id', label: 'Email' },
                { field: 'linked_vendor_id', label: 'Linked Vendor' },
                { field: 'start_date', label: 'Start Date' },
                { field: 'status', label: 'Status' },
                { field: 'termination_date', label: 'Termination Date' },
                { field: 'termination_reason_id', label: 'Termination Reason' },
                { field: 'gender', label: 'Gender' },
                { field: 'dob', label: 'Date of Birth' },
                { field: 'marital_status', label: 'Marital Status' },
                { field: 'no_of_child', label: 'No of Children' },
                { field: 'id_no', label: 'ID No' },
                { field: 'citizenship_id', label: 'Citizenship' },
                { field: 'passport_no', label: 'Passport No' },
                { field: 'passport_exp_date', label: 'Passport Expiry Date' },
                { field: 'visa_no', label: 'Visa No' },
                { field: 'visa_date', label: 'Visa Date' },
                { field: 'visa_expire_date', label: 'Visa Expiry Date' },
                { field: 'salary', label: 'Salary' },
                { field: 'salary_type', label: 'Salary Type' },
                { field: 'emp_costs', label: 'Employee Costs' },
                { field: 'emp_costs_type', label: 'Employee Costs Type' },
                { field: 'bank_id', label: 'Bank' },
                { field: 'bank_account_no', label: 'Bank Account No' },
                { field: 'bank_branch', label: 'Bank Branch' },
                { field: 'remarks', label: 'Remarks' },
                { field: 'is_active', label: 'Status' },
                { field: 'annual_leave_open_balance', label: 'Annual Leave Open Balance' }
            ];

            compareFields.forEach(({ field, label }) => {
                const oldValue = oldData?.[field] ?? '';
                const newValue = employeeData?.[field] ?? '';

                if (String(oldValue) !== String(newValue)) {
                    changes.push(
                        `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
                    );
                }
            });
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(updatedBy, req);

                request.input('document_type', sql.NVarChar(100), 'Employee');
                request.input('document_no', sql.NVarChar(100), String(id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, updatedBy);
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
           
            if (employeeData.pay_elements) {
                await EmployeePayElements.insertOrUpdateMultiple(id, employeeData.pay_elements, updatedBy, req);
            }

           
            if (employeeData.leave_details) {
                await EmployeeLeaveDetails.insertOrUpdateMultiple(id, employeeData.leave_details, updatedBy, req);
            }

      
            if (employeeData.dependants) {
                await EmployeeDependants.insertOrUpdateMultiple(id, employeeData.dependants, updatedBy, req);
            }

        
            if (employeeData.trainings) {
                await EmployeeTrainings.insertOrUpdateMultiple(id, employeeData.trainings, updatedBy, req);
            }

           
            if (employeeData.other_cards) {
                await EmployeeOtherCards.insertOrUpdateMultiple(id, employeeData.other_cards, updatedBy, req);
            }

           
            if (employeeData.increment_details) {
                await EmployeeIncrementDetails.insertOrUpdateMultiple(id, employeeData.increment_details, updatedBy, req);
            }

        
            const employees = await Employee.getAll(req);
            
            res.status(201).json({ 
                status: 'success', 
                message: "Employee updated successfully.", 
                data: employees 
            });
        });
    } catch (error) {
        return res.status(401).json({ 
            status: 'error', 
            message: "Unauthorized", 
            error: error.message 
        });
    }
};

const getDropdownData = async (req, res) => {  
    try {
      // Call the verifyToken middleware to authenticate the request
      await verifyToken(req, res, async () => {
       const position_list = await Position.getAllDropDown(req);
       let country_list = await Country.getAllDropDown(req);
        
       for (let country of country_list) {
            const statesResult = await State.getByCountryId(country.id, req);
            
            for (let state of statesResult) {
                const citiesResult = await City.getByStateId(state.id, req);
                state.city_list = citiesResult;
            }

            country.state_list = statesResult;
        }
        const department_list = await Department.getAllDropDown(req);
        const branch_list = await Branch.getAllDropDown(req);
        const users_list = await User.getAllDropDown(req);
        const manager_list = await Employee.getAllDropDown(req);
        const empstatus_list = await EmpStatus.getAllDropDown(req);
        const termination_reason_list = await TerminationReason.getAllDropDown(req);
        const sales_emp_list = await SalesEmployee.getAllDropDown(req);
        const emp_type_list = await EmployeeType.getAllDropDown(req);
        const warehouse_list = await WareHouse.getAllDropDown(req);
        let chartAccountData = [6, 7];
        let chartAccounts = await ChartAccount.getTreeById(chartAccountData, req);
        const bank_list = await Bank.getAllDropDown(req);
        chartAccounts = await Promise.all(chartAccounts.map(async item => {
            await assignLevels(item, 1, req); // Start with level 1 for the root nodes
            return item;
          }));
          let gl_accounts_list = chartAccounts;
        var data = {
            bank_list,
            emp_type_list:emp_type_list,
            position_list : position_list,
            country_list : country_list,
            department_list : department_list,
            branch_list : branch_list,
            users_list : users_list,
            manager_list : manager_list,
            empstatus_list : empstatus_list,
            termination_reason_list : termination_reason_list,
            sales_emp_list : sales_emp_list,
            gl_accounts_list: gl_accounts_list,
            warehouse_list,
        }
        res.status(200).json({ status: 'success',   data : data });
      });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
}

// Recursively assign levels to chart accounts and their children
const assignLevels = async (node, level, req) => {
    node.level = level;
    const children = await ChartAccount.getByParentId(node.id, req);
    if (children.length > 0) {
      await Promise.all(children.map(async child => {
        await assignLevels(child, level + 1, req); // Increment level for children
  
        return child;
      }));
      node.children = children;
    }
  };

const getEmployeeListByType = async (req, res) => {
    try {
         // Call the verifyToken middleware to authenticate the request
         await verifyToken(req, res, async () => {
        const { emp_type_id } = req.body;
        const employee = await Employee.getEmployeeListByType(emp_type_id, req);
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }
       
        res.status(200).json({ status: 'success', data: employee });
        });
    } catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
};



const getLeaveBalanceByEmpIdLeaveId = async (req, res) => {
    try {
         // Call the verifyToken middleware to authenticate the request
         await verifyToken(req, res, async () => {
        const { employee_id, leave_id } = req.body;
        const employee = await Employee.getLeaveBalanceByEmpIdLeaveId(employee_id, leave_id, req);
      
        res.status(200).json({ status: 'success', data: employee });
        });
    } catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error:error.message });
    }
};

const getAllTeleCallers = async (req, res) => {
    try {
       
        await verifyToken(req, res, async () => {
            const employees = await Employee.getTeleCallers(req);
            res.status(200).json({ status: 'success', data: employees });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    getDropdownData,
    getEmployeeListByType,
    getAllUser,
    getLeaveBalanceByEmpIdLeaveId,
    getAllTeleCallers,
    getEngineers,
    getHOD
};
