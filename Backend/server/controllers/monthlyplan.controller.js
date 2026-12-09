const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');

const MonthlyPlan = require('../models/MonthlyPlan');
const MonthlyPlanItem = require('../models/MonthlyPlanItems');
const Employee = require('../models/Employee');
const Operations = require('../models/Operations');
const BpProject = require('../models/BpProject');


exports.create = async (req, res) => {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await verifyToken(req, res, async () => {
            const mpData = req.body;
            let userId = req.user.id;
            mpData.created_by = userId;

            await transaction.begin();
            const request = new sql.Request(transaction);

            const id = await MonthlyPlan.create(mpData, req, request);
              if (mpData.items && mpData.items.length > 0) {
                await MonthlyPlanItem.insertOrUpdateMultiple(id, mpData.items, userId, req, transaction);
            }

            await transaction.commit();
            const allPlans = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Monthly Plan created successfully',
                data: allPlans
            });
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Transaction error (MonthlyPlan):', error);
        res.status(500).json({
            status: 'error',
            message: 'Transaction failed',
            details: error.message
        });
    }
};


// exports.getById = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             const plan = await MonthlyPlan.getById(id, req);
//             if (!plan) {
//                 return res.status(404).json({ status: 'error', message: 'Monthly Plan not found' });
//             }

//             // join related entities
//             plan.operations = await Operations.getById(plan.operation_id, req);
//             plan.project = await BpProject.getById(plan.project_id, req);

//             const last_modifiedBy = await Employee.getById(plan.last_modified_by, req);
           
//             plan.last_modifiedBy = last_modifiedBy;


//             const prepared_by = await Employee.getById(plan.prepared_by, req);
           
//             plan.preparedBy = prepared_by;

//             const approved_by = await Employee.getById(plan.approved_by, req);
          
//             plan.approvedBy = approved_by;

//             res.status(200).json({ status: 'success', data: plan });
//         });
//     } catch (error) {
//         console.error('Error fetching MonthlyPlan by ID:', error);
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };

// ✅ Get by ID
exports.getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const plan = await MonthlyPlan.getById(id, req);
            
            if (!plan) {
                return res.status(404).json({ status: 'error', message: 'Monthly Plan not found' });
            }
       
            const items = await MonthlyPlanItem.getByMonthlyPlanId(id, req);
            
            
            plan.operations = await Operations.getById(plan.operation_id, req);
            plan.project = await BpProject.getById(plan.project_id, req);

            const last_modifiedBy = await Employee.getById(plan.last_modified_by, req);
            plan.last_modifiedBy = last_modifiedBy;

            const prepared_by = await Employee.getById(plan.prepared_by, req);
            plan.preparedBy = prepared_by;

            const approved_by = await Employee.getById(plan.approved_by, req);
            plan.approvedBy = approved_by;

           
            plan.items = items;


            res.status(200).json({ status: 'success', data: plan });
        });
    } catch (error) {
        console.error('Error fetching MonthlyPlan by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const plans = await MonthlyPlan.getAll(req);
            res.status(200).json({ status: 'success', data: plans });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastDoc = await MonthlyPlan.getLastItem(req);
            let nextItem = lastDoc ? parseInt(lastDoc) : 1;

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next MonthlyPlan item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const mpData = req.body;
            mpData.updated_by = req.user.id;

            await MonthlyPlan.update(id, mpData, req);
     
            if (mpData.items && mpData.items.length > 0) {
             
                await MonthlyPlanItem.insertOrUpdateMultiple(id, mpData.items, req.user.id, req);
            }

            const updatedPlans = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Monthly Plan updated successfully',
                data: updatedPlans
            });
        });
    } catch (error) {
        console.error('Error updating MonthlyPlan:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.delete = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const result = await MonthlyPlan.delete(id, req);
            if (!result) {
                return res.status(404).json({ status: 'error', message: 'Monthly Plan not found' });
            }
            res.status(200).json({ status: 'success', message: 'Monthly Plan deleted successfully' });
        });
    } catch (error) {
        console.error('Error deleting MonthlyPlan:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// ✅ Search Monthly Plans
exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await MonthlyPlan.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                element.operations = await Operations.getById(element.operation_id, req);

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

    const data = await MonthlyPlan.getAllSearch(dataFilter, req);
    // for (let index = 0; index < data.records.length; index++) {
    //   const element = data.records[index];
    //   element.locations = await Location.getById(element.location_id, req);
    //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
    //   element.company_name = company?.company_name || ''
    // }

    return data;
}

