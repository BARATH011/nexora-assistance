const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Department = require('../models/Department');

// Create a new Department
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const data = req.body;
        const user_id = req.user.id; // Assuming you have user authentication middleware
  
       
  
        const existingDepartment = await Department.checkDuplicate(data, req);
        if (existingDepartment) {
          return res.status(201).json({
            status: 'error',
            message: `Department with name '${data.name}' already exists.`
          });
        }
        // Create the new shift
        const id = await Department.insertOrUpdate(data, user_id, req);
        const vehicles = await Department.getAll(req);
        
        // Send the response
        res.status(201).json({ status: 'success', id, message: 'Department created successfully', data: vehicles });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  
const getAllDetails = async (req, res) =>{
    const vehicles = await Department.getAll(req);
    
    return vehicles;
}
// Get all Departments
const getAll = async (req, res) => {
  try {
    
    const vehicles = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: vehicles });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Department by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await Department.getById(id, req);
    if (shift) {
        
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'Department not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Department by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingDepartment = await Department.checkDuplicate(data, req);
      if (existingDepartment) {
        return res.status(201).json({
          status: 'error',
          message: `Department with name '${data.name}' already exists.`
        });
      }

      await Department.insertOrUpdate(data, user_id, req);
      //const vehicles = await Department.getAll();
      const vehicles = await getAllDetails(req);
      res.status(201).json({ status: 'success', message: 'Department updated successfully', data: vehicles });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Department by ID
const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    await Department.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Department deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await Department.getLastItem(req);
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
  deleteDepartment,
  getNextItem
};
