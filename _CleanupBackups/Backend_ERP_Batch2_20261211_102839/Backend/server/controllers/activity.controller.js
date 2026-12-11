const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Activity = require('../models/Activity');
const VehicleCategory = require('../models/VehicleCategory');

// Create a new Activity
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingData = await Activity.checkDuplicate(data, req);
      if (existingData) {
        return res.status(201).json({
          status: 'error',
          message: `Activity with name '${data.name}'   already exists.`
        });
      }


      // Create the new shift
      const id = await Activity.insertOrUpdate(data, user_id, req);
      const activity = await getAllDetails(req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'Activity created successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const activity = await Activity.getAll(req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    const category = await VehicleCategory.getById(element.category_id, req);
    element.category = category;

  }
  return activity;
}
// Get all Activitys
const getAll = async (req, res) => {
  try {
    // const activity = await Activity.getAll();
    // for (let index = 0; index < activity.length; index++) {
    //     const element = activity[index];
    //     const itemgroups = await ItemGroups.getById(element.item_group_id);
    //     element.itemgroups = itemgroups;
    //     const items = await Items.getById(element.vehicle_id);
    //     element.items = items;
    // }
    const activity = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: activity });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Activity by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await Activity.getById(id, req);
    if (shift) {
      // const items = await Items.getById(shift.vehicle_id);
      // shift.vehicle = items;
      // const supplier = await BusinessPartner.getById(shift.supplier_id);
      // shift.supplier = supplier;
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'Activity not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Activity by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingData = await Activity.checkDuplicate(data, req);
      if (existingData) {
        return res.status(201).json({
          status: 'error',
          message: `Activity with name '${data.name}'   already exists.`
        });
      }


      await Activity.insertOrUpdate(data, user_id, req);
      //const activity = await Activity.getAll();
      const activity = await getAllDetails(req);

      res.status(201).json({ status: 'success', message: 'Activity updated successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Activity by ID
const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    await Activity.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await Activity.getLastItem(req);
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
  deleteActivity,
  getNextItem
};
