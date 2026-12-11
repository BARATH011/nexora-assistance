const { verifyToken } = require('../middleware/authJwt');
const BpProject = require('../models/BpProject');
const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const PMChecklist = require('../models/PMChecklist');
const Stocks = require('../models/Stocks');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const VehiclesCertificate = require('../models/VehiclesCertificate');
const WareHouse = require('../models/WareHouse');

// Create a new Vehicles
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      // Convert start_time to total minutes
      // if (data.start_time) {
      //   const [shours, sminutes] = data.start_time.split(':').map(Number);
      //   data.start_time = (shours * 60) + sminutes;
      // }

      // // Convert end_time to total minutes
      // if (data.end_time) {
      //   const [ehours, eminutes] = data.end_time.split(':').map(Number);
      //   data.end_time = (ehours * 60) + eminutes;
      // }

      // // Convert lunch_time to total minutes (optional)
      // if (data.lunch_time) {
      //   const [lhours, lminutes] = data.lunch_time.split(':').map(Number);
      //   data.lunch_time = (lhours * 60) + lminutes;
      // }

      // const existingVehicles = await Vehicles.getByCode(data.code);
      // if (existingVehicles) {
      //   return res.status(201).json({
      //     status: 'error',
      //     message: `Vehicles with code '${data.code}' already exists.`
      //   });
      // }
      // Create the new shift
      const id = await Vehicles.insertOrUpdate(data, user_id, req);
     if (id) {
        if (data.attachments_list) {
          const attachments = data.attachments_list;
          const attachmentIds = attachments.map(attachment => attachment.id);
          const result4 = await Files.updateParentId('vehicles', id, attachmentIds, req);
        }
        if (data.category_id == 1) {
          const whseData = {  // Properly declare whseData
            'warehouse_code': data.vehicle.item_no,
            'warehouse_name': data.vehicle_name,
            'location_id': data.location_id,
            'created_by' : user_id,
          }
          let warehouse_id = await WareHouse.create(whseData, req);
          if (warehouse_id) {
            await Vehicles.updateWarehouse(id, warehouse_id, user_id, req);
          }

        }
      }
      //const vehicles = await Vehicles.getAll();
      const vehicles = await getAllDetails(req);
      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Vehicles created successfully', data: vehicles });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const vehicles = await Vehicles.getAll( req);
  // for (let index = 0; index < vehicles.length; index++) {
  //   const element = vehicles[index];
  //   const category = await VehicleCategory.getById(element.category_id, req);
  //   element.category = category;
  //   const itemgroups = await ItemGroups.getById(element.item_group_id, req);
  //   element.itemgroups = itemgroups;
  //   const items = await Items.getById(element.vehicle_id, req);
  //   element.items = items;
  // }
  return vehicles;
}
// Get all Vehicless
const getAll = async (req, res) => {
  try {
    // const vehicles = await Vehicles.getAll();
    // for (let index = 0; index < vehicles.length; index++) {
    //     const element = vehicles[index];
    //     const itemgroups = await ItemGroups.getById(element.item_group_id);
    //     element.itemgroups = itemgroups;
    //     const items = await Items.getById(element.vehicle_id);
    //     element.items = items;
    // }
    const vehicles = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: vehicles });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const findVehicleByStatus = async (req, res) => {
  try {
    const { status_id } = req.params;
    const vehicles = await Vehicles.findVehicleByStatus(status_id, req);
    for (let index = 0; index < vehicles.length; index++) {
      const element = vehicles[index];
      const itemgroups = await ItemGroups.getById(element.item_group_id, req);
      element.itemgroups = itemgroups;
      const items = await Items.getById(element.vehicle_id, req);
      element.items = items;

      const project = await BpProject.getById(element.project_id, req);
      element.project = project;
    }

    res.status(200).json({ status: 'success', data: vehicles });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Vehicles by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await Vehicles.getById(id, req);
    if (shift) {
      const items = await Items.getById(shift.vehicle_id, req);
      shift.vehicle = items;
      const project = await BpProject.getById(shift.project_id, req);
      shift.project = project;
      const supplier = await BusinessPartner.getById(shift.supplier_id, req);
      shift.supplier = supplier;
      shift.checklist = await PMChecklist.getById(shift.pm_checklist_id, req);
      shift.certificates = await VehiclesCertificate.getByParentId(shift.id, req);

      shift.attachments_list = await Files.getByParentId('vehicles', shift.id, req);
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'Vehicles not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Vehicles by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      //    // Convert start_time to total minutes
      //    if (data.start_time) {
      //     const [shours, sminutes] = data.start_time.split(':').map(Number);
      //     data.start_time = (shours * 60) + sminutes;
      //   }

      //   // Convert end_time to total minutes
      //   if (data.end_time) {
      //     const [ehours, eminutes] = data.end_time.split(':').map(Number);
      //     data.end_time = (ehours * 60) + eminutes;
      //   }

      //   // Convert lunch_time to total minutes (optional)
      //   if (data.lunch_time) {
      //     const [lhours, lminutes] = data.lunch_time.split(':').map(Number);
      //     data.lunch_time = (lhours * 60) + lminutes;
      //   }
      // Check if a shift with the same code already exists (excluding current shift)
      //   const existingVehicles = await Vehicles.getByCode(data.code);
      //   if (existingVehicles && existingVehicles.id !== parseInt(id)) {
      //      return res.status(201).json({
      //       status: 'error',
      //       message: `Vehicles with code '${data.code}' already exists.`
      //     });
      //   }


      const vehicle_id = await Vehicles.insertOrUpdate(data, user_id, req);
      if(vehicle_id)
      {
        await VehiclesCertificate.insertOrUpdateMultiple(vehicle_id, data.certificates, user_id, req);
      }
      if (data.category_id == 1 && (data.warehouse_id == "" ||data.warehouse_id == null )) {
       const  whseData = { // Properly declare whseData
          'warehouse_code': data.vehicle.item_no,
          'warehouse_name': data.vehicle_name,
          'location_id': data.location_id,
          'created_by' : user_id,
        }
        let warehouse_id = await WareHouse.create(whseData, req);
        if (warehouse_id) {
          await Vehicles.updateWarehouse(id, warehouse_id, user_id, req);
        }

      }
      //const vehicles = await Vehicles.getAll();
      const vehicles = await getAllDetails(req);
      res.status(201).json({ status: 'success', message: 'Vehicles updated successfully', data: vehicles });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Vehicles by ID
const deleteVehicles = async (req, res) => {
  try {
    const { id } = req.params;
    await Vehicles.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Vehicles deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await Vehicles.getLastItem( req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.ref_no) + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getFueltankerVehicle = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
     
      const category = await VehicleCategory.getByName('Fuel Tanker', req);
      if (category) {
        const vehicles = await Vehicles.getVehicleByCategoryId(category.id, req);
        for (let index = 0; index < vehicles.length; index++) {
          const element = vehicles[index];
          const category = await VehicleCategory.getById(element.category_id, req);
          element.category = category;
          const itemgroups = await ItemGroups.getById(element.item_group_id, req);
          element.itemgroups = itemgroups;
          const items = await Items.getById(element.vehicle_id, req);
          element.items = items;
         
        }
        res.status(200).json({ status: 'success', data: vehicles });
      }
      else {
        res.status(200).json({ status: 'error', message: "Please create the vehicle category. (Name : Fuel Tanker)" });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFueltankerVehicleWithStock = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;

      const category = await VehicleCategory.getByName('Fuel Tanker', req);
      if (category) {
        const vehicles = await Vehicles.getVehicleByCategoryId(category.id, req);
        for (let index = 0; index < vehicles.length; index++) {
          const element = vehicles[index];
          const category = await VehicleCategory.getById(element.category_id, req);
          element.category = category;
          const itemgroups = await ItemGroups.getById(element.item_group_id, req);
          element.itemgroups = itemgroups;
          const items = await Items.getById(element.vehicle_id, req);
          element.items = items;
          console.log("item_id:",data.item_id);
          console.log("warehouse_id:", element.warehouse_id);   
          const stock_details = await Stocks.getStockById(data.item_id, element.warehouse_id, req);
          console.log(stock_details);
           element.stock_details = stock_details;
        }
        res.status(200).json({ status: 'success', data: vehicles });
      }
      else {
        res.status(200).json({ status: 'error', message: "Please create the vehicle category. (Name : Fuel Tanker)" });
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
  deleteVehicles,
  getNextItem,
  findVehicleByStatus,
  getFueltankerVehicle,
  getFueltankerVehicleWithStock,
};
