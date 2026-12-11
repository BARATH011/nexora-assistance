const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const PMChecklist = require('../models/PMChecklist');
const PMChecklistItems = require('../models/PMChecklistItems');
const VehicleCategory = require('../models/VehicleCategory');

// Create a new PMChecklist
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingData = await PMChecklist.checkDuplicate(data, req);
        if (existingData) {
          return res.status(201).json({
            status: 'error',
            message: `PMChecklist with name '${data.name}' and code '${data.checklist_no}'   already exists.`
          });
        }
 
      // Create the new shift
      const id = await PMChecklist.insertOrUpdate(data, user_id, req);
      console.log("id:",id);
      if (id) {
        await PMChecklistItems.insertOrUpdateMultiple(id, data.items, user_id, req);
      }
      const activity = await getAllDetails(req);

      // Send the response
      res.status(201).json({ status: 'success', id, message: 'PMChecklist created successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllDetails = async (req, res) => {
  const activity = await PMChecklist.getAll( req);
  for (let index = 0; index < activity.length; index++) {
    const element = activity[index];
    const category = await VehicleCategory.getById(element.category_id, req);
    element.category = category;
    const activities = await PMChecklistItems.getByParentId(element.id, req);
    element.activities = activities;
  }
  return activity;
}
// Get all PMChecklists
const getAll = async (req, res) => {
  try {
    // const activity = await PMChecklist.getAll();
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

// Get PMChecklist by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await PMChecklist.getById(id, req);
    if (shift) {
      const items = await PMChecklistItems.getByParentId(shift.id, req);
      shift.items = items;
      const authorisedBy = await Employee.getById(shift.authorised_by, req);
      shift.authorisedBy = authorisedBy;
      const preparedBy = await Employee.getById(shift.prepared_by, req);
      shift.preparedBy = preparedBy;
      // const supplier = await BusinessPartner.getById(shift.supplier_id);
      // shift.supplier = supplier;
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'PMChecklist not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a PMChecklist by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingData = await PMChecklist.checkDuplicate(data, req);
      if (existingData) {
        return res.status(201).json({
          status: 'error',
          message: `PMChecklist with name '${data.name}' and code '${data.checklist_no}'   already exists.`
        });
      }


      await PMChecklist.insertOrUpdate(data, user_id, req);
      if (data.id) {
        await PMChecklistItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
      }
      //const activity = await PMChecklist.getAll();
      const activity = await getAllDetails(req);

      res.status(201).json({ status: 'success', message: 'PMChecklist updated successfully', data: activity });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a PMChecklist by ID
const deletePMChecklist = async (req, res) => {
  try {
    const { id } = req.params;
    await PMChecklistItems.delete(id, req);
    res.status(200).json({ status: 'success', message: 'PMChecklist deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await PMChecklist.getLastItem(req);
      let nextItem = 1;
      if (salesOrder) {
        nextItem = parseInt(salesOrder.checklist_no) + 1;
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
  deletePMChecklist,
  getNextItem
};
