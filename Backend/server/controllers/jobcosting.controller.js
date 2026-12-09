const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');

const Location = require('../models/Location');

const JobCosting = require('../models/JobCosting');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const JobTransmittal = require('../models/JobTransmittal');
const JobCostingDirect = require('../models/JobCostingDirect');
const JobCostingIndirect = require('../models/JobCostingIndirect');
const CostCenter = require('../models/CostCenter');
const RevisionLog = require('../models/RevisionLog');
const User = require('../models/User');
const getConnection = require('../server');
const sql = require('mssql');
const DocumentNumbering = require('../models/DocumentNumbering');
const Branch = require('../models/Branch');
const CompanyDetails = require('../models/CompanyDetails');
//const JobCostingItems = require('../models/JobCostingItems');



// Create a new JobCosting
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(2147, null, req);
      if (nextItem) {
        data.jobcost_no = nextItem;
      }
      // Create the new shift
      const id = await JobCosting.insertOrUpdate(data, user_id, req, transaction);
      if (id) {
        await JobCostingIndirect.insertOrUpdateMultiple(id, data.indirect_cost, user_id, req, transaction);
        await JobCostingDirect.insertOrUpdateMultiple(id, data.direct_cost, user_id, req, transaction);


        await RevisionLog.create({
          record_id: id,
          revision_no: 1,
          table_name: 'job_costing',
          previous_data: null,
          new_data: data,
          operation: 'INSERT',
          changed_by: user_id
        }, req, transaction);
      }

      if (id) {
        //await DocumentNumbering.updateNextNo(38, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(2147, null, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');

      const activity = await getAllDetails(req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Job Costing created successfully', data: activity });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const activity = await JobCosting.getAll(req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    // const category = await VehicleCategory.getById(element.category_id);
    // element.category = category;
    const location = await Location.getById(element.location_id, req);
    element.location = location;

  }
  return activity;
}
// Get all JobCostings
const getAll = async (req, res) => {
  try {

    const activity = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get JobCosting by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await JobCosting.getById(id, req);
    if (shift) {
      const jobtrans = await JobTransmittal.getById(shift.jts_id, req);
      shift.jts_no = jobtrans?.jts_no;

      const customer = await BusinessPartner.getById(shift.customer_id, req);
      shift.customer_code = customer?.code;
      shift.customer_name = customer?.name;
      const bp_project = await BpProject.getById(shift.project_id, req);

      shift.project = bp_project;
      shift.project_name = bp_project?.name;
      shift.project_code = bp_project?.code;



      const proposalBy = await Employee.getById(shift.proposal_by, req);

      shift.proposalBy = proposalBy;
      shift.proposalby_name = proposalBy?.name;
      const project_manager = await Employee.getById(shift.project_manager_id, req);
      shift.project_manager = project_manager;
      shift.project_manager_name = project_manager?.name;
      // shift.job_details = await JobCostingItems.getByParentId(shift.id);
      const direct_cost = await JobCostingDirect.getByJobCostingId(shift.id, req);
      // for (let index = 0; index < direct_cost.length; index++) {
      //     const element = direct_cost[index];
      //     const costcenter = await CostCenter.getById(element.costcenter_id);
      //     element.costcenter = costcenter;
      // }   
      shift.direct_cost = direct_cost
      shift.indirect_cost = await JobCostingIndirect.getByJobCostingId(shift.id, req);


      const preparedBy = await Employee.getById(shift.prepared_by, req);
      shift.preparedBy = preparedBy;


      const approvedBy = await Employee.getById(shift.approved_by, req);
      shift.approvedBy = approvedBy;
      const branch_details = await Branch.getById(shift.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      shift.company = company_details;

      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'JobCosting not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a JobCosting by ID
const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      const oldData = await JobCosting.getById(id, req);
      if (oldData) {
        const jobtrans = await JobTransmittal.getById(oldData.jts_id, req);
        oldData.jts_no = jobtrans?.jts_no;

        const customer = await BusinessPartner.getById(oldData.customer_id, req);
        oldData.customer_code = customer?.code;
        oldData.customer_name = customer?.name;
        const bp_project = await BpProject.getById(oldData.project_id, req);

        oldData.project = bp_project;
        oldData.project_name = bp_project?.name;
        oldData.project_code = bp_project?.code;

        const proposalBy = await Employee.getById(oldData.proposal_by, req);

        oldData.proposalBy = proposalBy;
        oldData.proposalby_name = proposalBy?.name;
        const project_manager = await Employee.getById(oldData.project_manager_id, req);
        oldData.project_manager = project_manager;
        oldData.project_manager_name = project_manager?.name;
        oldData.direct_cost = await JobCostingDirect.getByJobCostingId(oldData.id, req);
        oldData.indirect_cost = await JobCostingIndirect.getByJobCostingId(oldData.id, req);
      }

      await JobCosting.insertOrUpdate(data, user_id, req, transaction);
      if (data.id) {

        data.indirect_cost.forEach(element => {
          let indirect_cost_id = element.id;
          let old_cost_item = oldData.indirect_cost.find(item => item.id === indirect_cost_id);
          if (old_cost_item) {
            element.revised_total_cost = old_cost_item.total_cost; // or whatever the cost property is named
          }
        });

        data.direct_cost.forEach(element => {
          let direct_cost_id = element.id;
          let old_cost_item = oldData.direct_cost.find(item => item.id === direct_cost_id);
          if (old_cost_item) {
            element.revised_total_cost = old_cost_item.total_cost; // or whatever the cost property is named
          }
        });

        await JobCostingIndirect.insertOrUpdateMultiple(data.id, data.indirect_cost, user_id, req, transaction);
        await JobCostingDirect.insertOrUpdateMultiple(data.id, data.direct_cost, user_id, req, transaction);

        const lastItem = await RevisionLog.getNextRevisionId(id, 'job_costing', req);
        const last_revision_no = parseInt(lastItem?.revision_no) || 0;
        if (last_revision_no != data.revision_id) {
          console.log("last_revision_no:", last_revision_no)
          const next_revision_no = last_revision_no + 1;
          console.log("next_revision_no:", next_revision_no)
          await RevisionLog.create({
            record_id: data.id,
            revision_no: next_revision_no,
            table_name: 'job_costing',
            previous_data: oldData,
            new_data: data,
            operation: 'UPDATE',
            changed_by: user_id
          }, req, transaction);
        }
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const activity = await getAllDetails(req);

      res.status(201).json({ status: 'success', message: 'Job Costing updated successfully', data: activity });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a JobCosting by ID
const deleteJobCosting = async (req, res) => {
  try {
    const { id } = req.params;
    await JobCosting.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Job Costing deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteDirectItem = async (req, res) => {
  try {
    const { id } = req.params;
    await JobCostingDirect.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Job Costing Direct cost deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteIndirectItem = async (req, res) => {
  try {
    const { id } = req.params;
    await JobCostingIndirect.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Job Costing In-direct cost deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};




const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await JobCosting.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.jobcost_no) + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobCosting.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const jobtrans = await JobTransmittal.getById(element.jts_id, req);
        element.jts_no = jobtrans?.jts_no;

        const customer = await BusinessPartner.getById(element.customer_id, req);

        element.customer_name = customer?.name;
        const bp_project = await BpProject.getById(element.project_id, req);
        element.project = bp_project;
        element.project_name = bp_project?.name;
        element.project_code = bp_project?.code;


        const proposalBy = await Employee.getById(element.proposal_by, req);

        element.proposalBy = proposalBy;
        element.proposalby_name = proposalBy?.name;
        const project_manager = await Employee.getById(element.project_manager_id, req);
        element.project_manager = project_manager;
        element.project_manager_name = project_manager?.name;

        // const planned_engineer = await Employee.getById(element.planned_engineer_id);
        // element.planned_engineer = planned_engineer;
        // element.planned_engineer_name = planned_engineer.name;

      }
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const shift = await JobCosting.getSearchDocumentNo(document_no, req);
      if (shift) {
        const jobtrans = await JobTransmittal.getById(shift.jts_id, req);
        shift.jts_no = jobtrans?.jts_no;

        const customer = await BusinessPartner.getById(shift.customer_id, req);
        shift.customer_code = customer?.code;
        shift.customer_name = customer?.name;
        const bp_project = await BpProject.getById(shift.project_id, req);

        shift.project = bp_project;
        shift.project_name = bp_project?.name;
        shift.project_code = bp_project?.code;



        const proposalBy = await Employee.getById(shift.proposal_by, req);

        shift.proposalBy = proposalBy;
        shift.proposalby_name = proposalBy?.name;
        const project_manager = await Employee.getById(shift.project_manager_id, req);
        shift.project_manager = project_manager;
        shift.project_manager_name = project_manager?.name;
        // shift.job_details = await JobCostingItems.getByParentId(shift.id);
        const direct_cost = await JobCostingDirect.getByJobCostingId(shift.id, req);
        // for (let index = 0; index < direct_cost.length; index++) {
        //     const element = direct_cost[index];
        //     const costcenter = await CostCenter.getById(element.costcenter_id);
        //     element.costcenter = costcenter;
        // }   
        shift.direct_cost = direct_cost
        shift.indirect_cost = await JobCostingIndirect.getByJobCostingId(shift.id, req);

      }

      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getRevisionByJobcostId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_id = req.body.document_id;
      const shift = await RevisionLog.getByRecord(document_id, 'job_costing', req);
      if (shift) {
        for (let index = 0; index < shift.length; index++) {
          const element = shift[index];
          const changed_by = await User.getById(element.changed_by, req);
          element.changedby_name = changed_by?.name;
        }

      }

      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getJobcostingRevisionId = async (req, res) => {
  try {
    const { document_id, revision_no } = req.body;
    // const shift = await JobCosting.getJobcostingRevisionId(document_id, revision_no, req);
    const job_costing = await RevisionLog.getByRecordRevisionId(document_id, revision_no, 'job_costing', req);
    const shift = JSON.parse(job_costing?.new_data || '{}');
    //console.log("shift:",job_costing)
    if (shift) {

      // const jobtrans = await JobTransmittal.getById(shift.jts_id, req);
      // shift.jts_no = jobtrans?.jts_no;

      // const customer = await BusinessPartner.getById(shift.customer_id, req);
      // shift.customer_code = customer?.code;
      // shift.customer_name = customer?.name;
      // const bp_project = await BpProject.getById(shift.project_id, req);

      // shift.project = bp_project;
      // shift.project_name = bp_project?.name;
      // shift.project_code = bp_project?.code;



      // const proposalBy = await Employee.getById(shift.proposal_by, req);

      // shift.proposalBy = proposalBy;
      // shift.proposalby_name = proposalBy?.name;
      // const project_manager = await Employee.getById(shift.project_manager_id, req);
      // shift.project_manager = project_manager;
      // shift.project_manager_name = project_manager?.name;
      // shift.job_details = await JobCostingItems.getByParentId(shift.id);
      // const direct_cost = await JobCostingDirect.getByJobCostingId(shift.id, req);
      // for (let index = 0; index < direct_cost.length; index++) {
      //     const element = direct_cost[index];
      //     const costcenter = await CostCenter.getById(element.costcenter_id);
      //     element.costcenter = costcenter;
      // }   
      //shift.direct_cost = direct_cost
      //shift.indirect_cost = await JobCostingIndirect.getByJobCostingId(shift.id, req);


      // const preparedBy = await Employee.getById(shift.prepared_by, req);
      // shift.preparedBy = preparedBy;


      // const approvedBy = await Employee.getById(shift.approved_by, req);
      // shift.approvedBy = approvedBy;
      const branch_details = await Branch.getById(shift.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      shift.company = company_details;

      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'JobCosting not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await JobCosting.getFirstLastNextPrevDocumentNo(document_id, req);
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
  update,
  deleteJobCosting,
  getNextItem,
  search,
  deleteIndirectItem,
  deleteDirectItem,
  searchDocumentNo,
  getRevisionByJobcostId,
  getJobcostingRevisionId,
  getFirstLastNextPrevDocumentNo
};
