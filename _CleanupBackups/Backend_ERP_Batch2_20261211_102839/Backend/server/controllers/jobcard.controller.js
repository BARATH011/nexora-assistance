const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Location = require('../models/Location');

const JobcardActivity = require('../models/JobcardActivity');
const JobcardItems = require('../models/JobcardItems');
const JobcardManHours = require('../models/JobcardManHours');
const MaintenancePlan = require('../models/MaintenancePlan');
const PMChecklist = require('../models/PMChecklist');
//
//const JobcardItems = require('../models/JobcardItems');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const Jobcard = require('../models/Jobcard');
const BpProject = require('../models/BpProject');
const Machine = require('../models/Machine');
const Files = require('../models/Files');
const materialissueController = require('../controllers/materialissue.controller');
const MaterialIssue = require('../models/MaterialIssue');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const Branch = require('../models/Branch');
const CompanyDetails = require('../models/CompanyDetails');
const UsersBranch = require('../models/UsersBranch');
const MachineCategory = require('../models/MachineCategory');
const Stocks = require('../models/Stocks');


// Create a new Jobcard
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      // Create the new shift
      const id = await Jobcard.insertOrUpdate(data, user_id, req);
      if (id) {
        console.log("data.activitie:", id);
        await JobcardActivity.insertOrUpdateMultiple(id, data.activities, user_id, req);
        if (data.items) await JobcardItems.insertOrUpdateMultiple(id, data.items, user_id, req);
        if (data.manhours_cost) await JobcardManHours.insertOrUpdateMultiple(id, data.manhours_cost, user_id, req);

        if (data.type_id == 3) {
          await Vehicles.updateStatus(data.vehicle_id, 3, user_id, req); //{id:1, name:'Active'}, {id:2, name:'In-Active'},{ id:3, name:'Under Maintenance'}
        }
        else {
          await Machine.updateStatus(data.vehicle_id, 3, user_id, req);
        }


        if (data.attachments_list) {
          const attachments = data.attachments_list;
          const attachmentIds = attachments.map(attachment => attachment.id);
          const result4 = await Files.updateParentId('job_card', id, attachmentIds, req);
        }
      }
      const activity = await getAllDetails('All', req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Job Card created successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (stat, req) => {
  const activity = await Jobcard.getAll(stat, req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    const category = await VehicleCategory.getById(element.category_id, req);
    element.category = category;
    const location = await Location.getById(element.location_id, req);
    element.location = location;

  }
  return activity;
}
// Get all Jobcards
const getAll = async (req, res) => {
  try {

    const activity = await getAllDetails('All', req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all Jobcards
const getByStatusOpen = async (req, res) => {
  try {

    const activity = await getAllDetails('Open', req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getOpenExcludePIndent = async (req, res) => {
  try {

    const activity = await Jobcard.getOpenExcludePIndent(req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Jobcard by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await Jobcard.getById(id, req);
    if (shift) {
      let vehicles = { registration_no: '' };
      var item_id;
      if (shift.type_id == 3) {
        vehicles = await Vehicles.getById(shift.vehicle_id, req);
        item_id = vehicles.vehicle_id;
      }
      else if (shift.type_id != 3) {
        vehicles = await Machine.getById(shift.vehicle_id, req);
        let machine_no = '';
        if (vehicles) {
          machine_no = vehicles.machine_no || '';
        }
        vehicles.registration_no = machine_no;
        item_id = vehicles.item_id;
      }
      if (vehicles) {
        const vitems = await Items.getById(item_id, req);
        vehicles.item_no = vitems.item_no;
      }
      shift.vehicles = vehicles;
      const technician = await Employee.getById(shift.technician_id, req);
      if (technician) {
        technician.name = technician.last_name + " " + technician.first_name;
      }
      shift.technician = technician;
      const mplan = await MaintenancePlan.getById(shift.mplan_id, req)
      shift.mplan = mplan;
      const pmchecklist = await PMChecklist.getById(shift.checklist_id, req)
      shift.checklist = pmchecklist;
      const project = await BpProject.getById(shift.project_id, req);
      shift.project = project;
      const activities = await JobcardActivity.getByParentId(shift.id, req);
      shift.activities = activities;

      const items = await JobcardItems.getByParentId(shift.id, req);
      if (items) {
        for (let index = 0; index < items.length; index++) {
          const elementitems = items[index];

          const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(elementitems.item_group_id, 4, req);
          elementitems.inventory_account_id = itemgroupAccount?.ca_account_id || '';

        }
      }
      shift.items = items;
      const manhours_cost = await JobcardManHours.getByParentId(shift.id, req);
      shift.manhours_cost = manhours_cost;
      const approvedBy = await Employee.getById(shift.approved_by, req);
      shift.approvedBy = approvedBy;
      const preparedBy = await Employee.getById(shift.prepared_by, req);
      shift.preparedBy = preparedBy;

      const material_issue = await MaterialIssue.getById(shift.material_issue_id, req);
      if (material_issue) {
        shift.material_issue_no = material_issue.issue_no;
      }

      const branch_details = await Branch.getById(shift.branch_id, req);
      let company_details = {};
      if (branch_details) {
        company_details = await CompanyDetails.getById(branch_details.company_id, req);
      }
      shift.company = company_details;

      // const supplier = await BusinessPartner.getById(shift.supplier_id);
      // shift.supplier = supplier;
      shift.attachments_list = await Files.getByParentId('job_card', shift.id, req);
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'Jobcard not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Jobcard by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware
      if (data.items) {
        const itemIds = data.items.map(item => item.item_id);
        if (itemIds.length > 0) {
          const warehouseIds = data.items.map(item => item.warehouse_id);
          const stockItems = await Stocks.getStockByItemIds(itemIds, warehouseIds, req);
           const notavailable_stock = stockItems.filter(item => item.stock_available <= 0);
          //let notavailable_stock = [{ item_name: 'test1', item_no: 'test123' }, { item_name: 'test2', item_no: 'test124' }];
          if (notavailable_stock.length > 0) {
            // Create a list of unavailable items
            const unavailableItems = notavailable_stock.map(item =>
              `'${item.item_name}' (Code: ${item.item_no})`
            ).join(', ');

            return res.status(201).json({
              status: 'error',
              message: `Stock not available for: ${unavailableItems}`
            });
          }
        }
      }
      let materialIssueData = {}
      await Jobcard.insertOrUpdate(data, user_id, req);
      if (data.id) {
        console.log("data.activitie:", data.id);
        await JobcardActivity.insertOrUpdateMultiple(data.id, data.activities, user_id, req);
        if (data.items) await JobcardItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
        if (data.manhours_cost) await JobcardManHours.insertOrUpdateMultiple(data.id, data.manhours_cost, user_id, req);
        if (data.status != 'Open') {
          if (data.type_id == 3) {
            await Vehicles.updateStatus(data.vehicle_id, 1, user_id, req); //{id:1, name:'Active'}, {id:2, name:'In-Active'},{ id:3, name:'Under Maintenance'}
          }
          else {
            await Machine.updateStatus(data.vehicle_id, 1, user_id, req);
          }
        }
        const filteredItems = data.items.filter(element => element.item_id !== "");

        if (filteredItems.length > 0) {
          if (data.approved_status == "Yes" && data.stock_posting_flg == 1) {
            const materialIssue = await MaterialIssue.getLastItem(req);
            let issue_no = 1;
            if (materialIssue) {
              issue_no = materialIssue.issue_no + 1;
            }
            materialIssueData = {
              'issue_no': issue_no,
              'status': 'Open',
              'issue_date': data.document_date,
              'issue_type': 'Jobcard',
              'document_id': data.id,
              'posting_date': data.document_date,
              'document_date': data.document_date,
              'name': '',
              'price_list_id': '',
              'ref1': '',
              'ref2': '',
              'sub_total': data.total_item_cost,
              'total': data.total_item_cost,
              'remarks': 'Automatically material issue in Job Card',
              'journal_remark': 'Automatically material issue in Job Card',
              'is_active': 1,
              'created_by': user_id,
              'bp_project_id': data.bp_project_id,
              'items': []
            }
            const stockItems = data.items.filter(item => item.item_type === 'Stock');
            if (stockItems.length > 0) {
              materialIssueData.items = stockItems;
              const material_issue = await materialissueController.autocreate(materialIssueData, user_id, req);
              console.log("material_issue:", material_issue)
              if (material_issue) {
                console.log("material_issue:", material_issue)
                await Jobcard.updateMaterialIssueNo(data.id, material_issue.material_issue_id, req)
              }
            }
          }
        }
      }
      //const activity = await Jobcard.getAll();
      const activity = await getAllDetails('All', req);

      res.status(201).json({ status: 'success', message: 'Job Card updated successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Jobcard by ID
const deleteJobcard = async (req, res) => {
  try {
    const { id } = req.params;
    await Jobcard.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Jobcard deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    await JobcardItems.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Jobcard Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a MaintenancePlan by ID
const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    await JobcardActivity.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Jobcard Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteManhours = async (req, res) => {
  try {
    const { id } = req.params;
    await JobcardManHours.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Jobcard Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await Jobcard.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.jobcard_no) + 1;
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
      const data = await Jobcard.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const location = await Location.getById(element.location_id, req);
        element.location = location;
        let category;
        let vehicles = { registration_no: '' };
        var item_id;
        if (element.type_id == 3) {
          vehicles = await Vehicles.getById(element.vehicle_id, req);
          item_id = vehicles.vehicle_id;
          category = await VehicleCategory.getById(vehicles.category_id, req);
        }
        else if (element.type_id != 3) {
          vehicles = await Machine.getById(element.vehicle_id, req);
          let machine_no = '';
          if (vehicles) {
            machine_no = vehicles.machine_no || '';
          }
          vehicles.registration_no = machine_no;
          item_id = vehicles.item_id;
          category = await MachineCategory.getById(vehicles.machine_category_id, req);
        }
        if (vehicles) {
          const vitems = await Items.getById(item_id, req);
          vehicles.item_no = vitems.item_no;
        }
        element.vehicles = vehicles;

        element.category = category;

        const technician = await Employee.getById(element.technician_id, req);
        if (technician) {
          technician.name = technician.last_name + " " + technician.first_name;
        }
        element.technician = technician;

        const branch_details = await Branch.getById(element.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        element.company_name = company_details?.company_name || '';

        // const company = await UsersBranch.getByBranchId(element.branch_id);
        // element.company_name = company?.company_name || ''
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
      const shift = await Jobcard.getSearchDocumentNo(document_no, req);
      if (shift) {
        let vehicles = { registration_no: '' };
        var item_id;
        if (shift.type_id == 3) {
          vehicles = await Vehicles.getById(shift.vehicle_id, req);
          item_id = vehicles.vehicle_id;
        }
        else if (shift.type_id != 3) {
          vehicles = await Machine.getById(shift.vehicle_id, req);
          let machine_no = '';
          if (vehicles) {
            machine_no = vehicles.machine_no || '';
          }
          vehicles.registration_no = machine_no;
          item_id = vehicles.item_id;
        }
        if (vehicles) {
          const vitems = await Items.getById(item_id, req);
          vehicles.item_no = vitems.item_no;
        }
        shift.vehicles = vehicles;
        const technician = await Employee.getById(shift.technician_id, req);
        if (technician) {
          technician.name = technician.last_name + " " + technician.first_name;
        }
        shift.technician = technician;
        const mplan = await MaintenancePlan.getById(shift.mplan_id, req)
        shift.mplan = mplan;
        const pmchecklist = await PMChecklist.getById(shift.checklist_id, req)
        shift.checklist = pmchecklist;
        const project = await BpProject.getById(shift.project_id, req);
        shift.project = project;
        const activities = await JobcardActivity.getByParentId(shift.id, req);
        shift.activities = activities;

        const items = await JobcardItems.getByParentId(shift.id, req);
        shift.items = items;
        const manhours_cost = await JobcardManHours.getByParentId(shift.id, req);
        shift.manhours_cost = manhours_cost;
        const approvedBy = await Employee.getById(shift.approved_by, req);
        shift.approvedBy = approvedBy;
        const preparedBy = await Employee.getById(shift.prepared_by, req);
        shift.preparedBy = preparedBy;

        const material_issue = await MaterialIssue.getById(shift.material_issue_id, req);
        if (material_issue) {
          shift.material_issue_no = material_issue.issue_no;
        }
      }

      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body;
      console.log(orderIds);

      const items = await JobcardItems.getBySelectedId(orderIds, req);


      if (items) {
        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
      }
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
  deleteJobcard,
  getNextItem,
  search,
  deleteItem,
  deleteActivity,
  deleteManhours,
  searchDocumentNo,
  getBySelectedId,
  getByStatusOpen,
  getOpenExcludePIndent
};
