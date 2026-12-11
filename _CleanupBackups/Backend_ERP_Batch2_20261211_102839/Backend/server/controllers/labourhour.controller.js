const { verifyToken } = require('../middleware/authJwt');
const LabourHourRate = require('../models/LabourHourRate');

// Create a new LabourHourRate
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      data.created_by = req.user.id; // Assuming you have user authentication middleware
       
      const existingReason = await LabourHourRate.getByCode(data.labour_type, req);
      if (existingReason) {
        return res.status(201).json({
          status: 'error',
          message: `Labour Hour Rate with code '${data.labour_type}' already exists.`
        });
      }

      const id = await LabourHourRate.create(data, req);
      const labourHourRates = await LabourHourRate.getAll(req);
      res.status(201).json({ status: 'success', id, message: 'Labour Hour Rate created successfully', data: labourHourRates });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all LabourHourRates
const getAll = async (req, res) => {
  try {
    const labourHourRates = await LabourHourRate.getAll(req);
    res.status(200).json({ status: 'success', data: labourHourRates });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get LabourHourRate by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const labourHourRate = await LabourHourRate.getById(id, req);
    if (labourHourRate) {
      res.status(200).json({ status: 'success', data: labourHourRate });
    } else {
      res.status(404).json({ status: 'error', message: 'Labour Hour Rate not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a LabourHourRate by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware
      const existingReason = await LabourHourRate.getByCode(data.labour_type, req);
      if (existingReason && existingReason.id !== parseInt(id)) {
        return res.status(201).json({
          status: 'error',
          message: `Labour Hour Rate with code '${data.labour_type}' already exists.`
        });
      }
      await LabourHourRate.update(id, data, req);
      const labourHourRates = await LabourHourRate.getAll(req);
      res.status(201).json({ status: 'success', message: 'Labour Hour Rate updated successfully', data: labourHourRates });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a LabourHourRate by ID
const deleteLabourHourRate = async (req, res) => {
  try {
    const { id } = req.params;
    await LabourHourRate.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Labour Hour Rate deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteLabourHourRate
};
