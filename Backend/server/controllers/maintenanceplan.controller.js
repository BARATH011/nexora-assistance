const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const Items = require('../models/Items');
const ItemWarehouse = require('../models/ItemWarehouse');
const Location = require('../models/Location');
const Machine = require('../models/Machine');
const MaintenancePlan = require('../models/MaintenancePlan');
const MaintenancePlanActivity = require('../models/MaintenancePlanActivity');
const MaintenancePlanItems = require('../models/MaintenancePlanItems');
const PMChecklist = require('../models/PMChecklist');
const Stocks = require('../models/Stocks');
const Types = require('../models/Types');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const WareHouse = require('../models/WareHouse');

// Create a new MaintenancePlan
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      // Create the new shift
      const id = await MaintenancePlan.insertOrUpdate(data, user_id, req);
      if (id) {
        await MaintenancePlanActivity.insertOrUpdateMultiple(id, data.activities, user_id, req);
        await MaintenancePlanItems.insertOrUpdateMultiple(id, data.items, user_id, req);
      }
      const activity = await getAllDetails(req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Maintenance Plan created successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const activity = await MaintenancePlan.getAll(req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    const category = await VehicleCategory.getById(element.category_id, req);
    element.category = category;

    const vehiclesData = await Vehicles.getById(element.vehicle_id, req);
    element.vehicles = vehiclesData;

    const location = await Location.getById(element.location_id, req);
    element.location = location;

    const checklist = await PMChecklist.getById(element.checklist_id, req);
    element.checklist = checklist;

    const activities = await MaintenancePlanActivity.getByParentId(element.id, req);
    element.activities = activities;



  }
  return activity;
}
// Get all MaintenancePlans
const getAll = async (req, res) => {
  try {

    const activity = await getAllDetails( req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get MaintenancePlan by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await MaintenancePlan.getById(id, req);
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
      const activities = await MaintenancePlanActivity.getByParentId(shift.id, req);
      shift.activities = activities;
      const items = await MaintenancePlanItems.getByParentId(shift.id, req);
      shift.items = items;
      const checklist = await PMChecklist.getById(shift.checklist_id, req);
      shift.checklist = checklist;
      const approvedBy = await Employee.getById(shift.approved_by, req);
      shift.approvedBy = approvedBy;
      const preparedBy = await Employee.getById(shift.prepared_by, req);
      shift.preparedBy = preparedBy;
      // const supplier = await BusinessPartner.getById(shift.supplier_id);
      // shift.supplier = supplier;
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'MaintenancePlan not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a MaintenancePlan by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware


      await MaintenancePlan.insertOrUpdate(data, user_id, req);
      if (data.id) {
        await MaintenancePlanActivity.insertOrUpdateMultiple(data.id, data.activities, user_id, req);
        await MaintenancePlanItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
      }
      //const activity = await MaintenancePlan.getAll();
      const activity = await getAllDetails(req);

      res.status(201).json({ status: 'success', message: 'MaintenancePlan updated successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a MaintenancePlan by ID
const deleteMaintenancePlan = async (req, res) => {
  try {
    const { id } = req.params;
    await MaintenancePlan.delete(id, req);
    res.status(200).json({ status: 'success', message: 'MaintenancePlan deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a MaintenancePlan by ID
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    await MaintenancePlanItems.delete(id, req);
    res.status(200).json({ status: 'success', message: 'MaintenancePlan Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a MaintenancePlan by ID
const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    await MaintenancePlanActivity.delete(id, req);
    res.status(200).json({ status: 'success', message: 'MaintenancePlan Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await MaintenancePlan.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.plan_no) + 1;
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
      const data = await MaintenancePlan.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const location = await Location.getById(element.location_id, req);
        element.location = location;
        const category = await VehicleCategory.getById(element.category_id, req);
        element.category = category;
        typeData = await Types.getById(element.type_id, req);
        element.types = typeData;
        let vehiclesData;
        if (element.type_id == 3) {
          vehiclesData = await Vehicles.getById(element.vehicle_id, req);

        }
        else {
          vehiclesData = await Machine.getById(element.vehicle_id, req);
          vehiclesData.registration_no = vehiclesData.machine_no;
        }

        element.vehicles = vehiclesData;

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

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const shift = await MaintenancePlan.getSearchDocumentNo(document_no, req);
      if (shift) {
        let vehicles = { registration_no: '' };
        if (shift.type_id == 3) {
          vehicles = await Vehicles.getById(shift.vehicle_id, req);
        }
        else if (shift.type_id != 3) {
          vehicles = await Machine.getById(shift.vehicle_id, req);
          let machine_no = '';
          if (vehicles) {
            machine_no = vehicles.machine_no || '';
          }
          vehicles.registration_no = machine_no;
        }
        shift.vehicles = vehicles;
        const activities = await MaintenancePlanActivity.getByParentId(shift.id, req);
        shift.activities = activities;
        const items = await MaintenancePlanItems.getByParentId(shift.id, req);
        shift.items = items;
        const checklist = await PMChecklist.getById(shift.checklist_id, req);
        shift.checklist = checklist;
      }
      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getByVehicleId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = await MaintenancePlan.getByVehicleId(id, req);
      for (let index = 0; index < data.length; index++) {
        const element = data[index];
        const location = await Location.getById(element.location_id, req);
        element.location = location;
        const category = await VehicleCategory.getById(element.category_id, req);
        element.category = category;
        typeData = await Types.getById(element.type_id, req);
        element.types = typeData;
        let vehiclesData;
        if (element.type_id == 3) {
          vehiclesData = await Vehicles.getById(element.vehicle_id, req);

        }
        else {
          vehiclesData = await Machine.getById(element.vehicle_id, req);
          vehiclesData.registration_no = vehiclesData.machine_no;
        }

        element.vehicles = vehiclesData;

        const checklist = await PMChecklist.getById(element.checklist_id, req);
        element.checklist = checklist;

        const activities = await MaintenancePlanActivity.getByParentId(element.id, req);
        element.activities = activities;

        const items = await MaintenancePlanItems.getByParentId(element.id, req);
        if (items) {
          for (let index = 0; index < items.length; index++) {
            const elementitems = items[index];

            // const defaultwarehouse = await ItemWarehouse.getDefaultWhseByItemId(elementitems.id);
            // // element.warehouse = warehouse;
            // let warehouse_id = defaultwarehouse?.warehouse_id;
            // console.log("warehouse_id:", warehouse_id);
            // console.log("element.id:", element.id);
            // elementitems.warehouse_id = warehouse_id;
            // elementitems.warehouse = await WareHouse.getById(warehouse_id);
            // if (warehouse_id != "" && warehouse_id != undefined) {
            //   const stock_details = await Stocks.getStockById(elementitems.id, warehouse_id);
            //   console.log("stock_details:", stock_details)
            //   elementitems.stock_available = stock_details?.stock_available;
            //   elementitems.item_cost = stock_details?.item_cost;
            // }
            const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(elementitems.item_group_id, 4, req);
            elementitems.inventory_account_id = itemgroupAccount?.ca_account_id || '';

          }
        }
        element.items = items;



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

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteMaintenancePlan,
  getNextItem,
  search,
  deleteItem,
  deleteActivity,
  searchDocumentNo,
  getByVehicleId,
};
