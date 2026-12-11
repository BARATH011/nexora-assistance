const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const VehicleCategory = require('../models/VehicleCategory');

// Create a new VehicleCategory
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const data = req.body;
        const user_id = req.user.id; // Assuming you have user authentication middleware
  
       
  
        const existingVehicleCategory = await VehicleCategory.checkDuplicate(data);
        if (existingVehicleCategory) {
          return res.status(201).json({
            status: 'error',
            message: `VehicleCategory with name '${data.name}' already exists.`
          });
        }
        // Create the new shift
        const id = await VehicleCategory.insertOrUpdate(data, user_id, req);
        const vehicles = await VehicleCategory.getAll(req);
        
        // Send the response
        res.status(201).json({ status: 'success', id, message: 'VehicleCategory created successfully', data: vehicles });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  
const getAllDetails = async (req, res) =>{
    const vehicles = await VehicleCategory.getAll(req);
    for (let index = 0; index < vehicles.length; index++) {
        const element = vehicles[index];
        const itemgroups = await ItemGroups.getById(element.item_group_id, req);
        element.itemgroups = itemgroups;
        const items = await Items.getById(element.vehicle_id, req);
        element.items = items;
    }
    return vehicles;
}
// Get all VehicleCategorys
const getAll = async (req, res) => {
  try {
    // const vehicles = await VehicleCategory.getAll();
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

// Get VehicleCategory by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await VehicleCategory.getById(id, req);
    if (shift) {
        // const items = await Items.getById(shift.vehicle_id);
        // shift.vehicle = items;
        // const supplier = await BusinessPartner.getById(shift.supplier_id);
        // shift.supplier = supplier;
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'VehicleCategory not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a VehicleCategory by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingVehicleCategory = await VehicleCategory.checkDuplicate(data, req);
      if (existingVehicleCategory) {
        return res.status(201).json({
          status: 'error',
          message: `VehicleCategory with name '${data.name}' already exists.`
        });
      }

      await VehicleCategory.insertOrUpdate(data, user_id, req);
      //const vehicles = await VehicleCategory.getAll();
      const vehicles = await getAllDetails(req);
      res.status(201).json({ status: 'success', message: 'VehicleCategory updated successfully', data: vehicles });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a VehicleCategory by ID
const deleteVehicleCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await VehicleCategory.delete(id, req);
    res.status(200).json({ status: 'success', message: 'VehicleCategory deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await VehicleCategory.getLastItem(req);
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

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteVehicleCategory,
  getNextItem
};
