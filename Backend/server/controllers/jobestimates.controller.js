const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
 
const Location = require('../models/Location');
   
const JobEstimates = require('../models/JobEstimates');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const JobTransmittal = require('../models/JobTransmittal');
const JobEstimatesDirect = require('../models/JobEstimatesDirect');
const JobEstimatesIndirect = require('../models/JobEstimatesIndirect');
const CostCenter = require('../models/CostCenter');




// Create a new JobEstimates
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      // Create the new shift
      const id = await JobEstimates.insertOrUpdate(data, user_id, req);
      if (id) {
        await JobEstimatesIndirect.insertOrUpdateMultiple(id, data.indirect_cost, user_id, req);
        await JobEstimatesDirect.insertOrUpdateMultiple(id, data.direct_cost, user_id, req);
       
      }
      const activity = await getAllDetails(req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Job Costing created successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const activity = await JobEstimates.getAll(req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    // const category = await VehicleCategory.getById(element.category_id);
    // element.category = category;
    const location = await Location.getById(element.location_id, req);
    element.location = location;

  }
  return activity;
}
// Get all JobEstimatess
const getAll = async (req, res) => {
  try {

    const activity = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get JobEstimates by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await JobEstimates.getById(id, req);
    if (shift) {
       
        const customer = await BusinessPartner.getById(shift.customer_id, req);
        shift.customer_code = customer?.code;
        shift.customer_name = customer?.name;
        const bp_project = await BpProject.getById(shift.project_id, req);
         
        shift.project = bp_project;
        shift.project_name = bp_project?.name;
        shift.project_code = bp_project?.code;

      

        const estimatedBy = await Employee.getById(shift.estimated_by, req);
        
        shift.estimatedBy = estimatedBy;
        shift.estimatedby_name = estimatedBy?.name;
        const project_manager = await Employee.getById(shift.project_manager_id, req);
        shift.project_manager = project_manager;
        shift.project_manager_name = project_manager?.name;
     
        shift.direct_cost = await JobEstimatesDirect.getByJobEstimateId(shift.id, req);
       shift.indirect_cost =  await JobEstimatesIndirect.getByJobEstimateId(shift.id, req);
      
   
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'JobEstimates not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a JobEstimates by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware


      await JobEstimates.insertOrUpdate(data, user_id, req);
      if (data.id) {
        await JobEstimatesIndirect.insertOrUpdateMultiple(data.id, data.indirect_cost, user_id, req);
         await JobEstimatesDirect.insertOrUpdateMultiple(data.id, data.direct_cost, user_id, req);
        
      }
    
      const activity = await getAllDetails(req);

      res.status(201).json({ status: 'success', message: 'Job Costing updated successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a JobEstimates by ID
const deleteJobEstimates = async (req, res) => {
  try {
    const { id } = req.params;
    await JobEstimates.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Job Costing deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteDirectItem = async (req, res) => {
  try {
    const { id } = req.params;
    await JobEstimatesDirect.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Job Costing Direct cost deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteIndirectItem = async (req, res) => {
    try {
      const { id } = req.params;
      await JobEstimatesIndirect.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Job Costing In-direct cost deleted successfully' });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  

 

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await JobEstimates.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.jobestimate_no) + 1;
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
      const data = await JobEstimates.getAllSearch(dataFilter, req);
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
      const shift = await JobEstimates.getSearchDocumentNo(document_no, req);
      if (shift) {
        // let vehicles = { registration_no: '' };
        // if (shift.type_id == 3) {
        //   vehicles = await Vehicles.getById(shift.vehicle_id);
        // }
        // else if (shift.type_id != 3) {
        //   vehicles = await Machine.getById(shift.vehicle_id);
        //   let machine_no = '';
        //   if (vehicles) {
        //     machine_no = vehicles.machine_no || '';
        //   }
        //   vehicles.registration_no = machine_no;
        // }
        // shift.vehicles = vehicles;
        // const technician = await Employee.getById(shift.technician_id);
        // if (technician) {
        //   technician.name = technician.last_name + " " + technician.first_name;
        // }
        // shift.technician = technician;
        // const mplan = await MaintenancePlan.getById(shift.mplan_id)
        // shift.mplan = mplan;
        // const pmchecklist = await PMChecklist.getById(shift.checklist_id)
        // shift.checklist = pmchecklist;
        // const project = await BpProject.getById(shift.project_id);
        // shift.project = project;
        // const activities = await JobEstimatesActivity.getByParentId(shift.id);
        // shift.activities = activities;
  
        // const items = await JobEstimatesItems.getByParentId(shift.id);
        // shift.items = items;
        // const manhours_cost = await JobEstimatesManHours.getByParentId(shift.id);
        // shift.manhours_cost = manhours_cost;
        
      }

      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteJobEstimates,
  getNextItem,
  search,
  deleteIndirectItem,
  deleteDirectItem,
  searchDocumentNo
};
