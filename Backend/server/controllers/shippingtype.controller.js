const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const ShippingType = require('../models/ShippingType');

// Create a new ShippingType
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const data = req.body;
        const user_id = req.user.id; // Assuming you have user authentication middleware
  
        
        const existingShippingType = await ShippingType.checkDuplicate(data, req);
        // console.log("existingShippingType:",existingShippingType);
        if (existingShippingType) {
          return res.status(201).json({
            status: 'error',
            message: `ShippingType with name '${data.name}' already exists.`
          });
        }
        // Create the new shift
        const id = await ShippingType.insertOrUpdate(data, user_id, req);
        const vehicles = await ShippingType.getAll(req);
        
        // Send the response
        res.status(201).json({ status: 'success', id, message: 'ShippingType created successfully', data: vehicles });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  
const getAllDetails = async (req, res) =>{
    const vehicles = await ShippingType.getAll(req);
    
    return vehicles;
}
// Get all ShippingTypes
const getAll = async (req, res) => {
  try {
    
    const vehicles = await getAllDetails(req);
    res.status(200).json({ status: 'success', data: vehicles });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get ShippingType by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await ShippingType.getById(id, req);
    if (shift) {
        
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'ShippingType not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a ShippingType by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id; // Assuming you have user authentication middleware

      const existingShippingType = await ShippingType.checkDuplicate(data, req);
      if (existingShippingType) {
        return res.status(201).json({
          status: 'error',
          message: `ShippingType with name '${data.name}' already exists.`
        });
      }

      await ShippingType.insertOrUpdate(data, user_id, req);
      //const vehicles = await ShippingType.getAll();
      const vehicles = await getAllDetails(req);
      res.status(201).json({ status: 'success', message: 'ShippingType updated successfully', data: vehicles });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a ShippingType by ID
const deleteShippingType = async (req, res) => {
  try {
    const { id } = req.params;
    await ShippingType.delete(id, req);
    res.status(200).json({ status: 'success', message: 'ShippingType deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await ShippingType.getLastItem(req);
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
  deleteShippingType,
  //getNextItem
};
