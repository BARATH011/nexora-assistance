const { verifyToken } = require('../middleware/authJwt');
const Reason = require('../models/Reason');

// Create a new Reason
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      data.created_by = req.user.id; // Assuming you have user authentication middleware
      const existingReason = await Reason.getByCode(data.code, req);
      if (existingReason) {
        return res.status(201).json({
          status: 'error',
          message: `Reason with code '${data.code}' already exists.`
        });
      }
      const id = await Reason.create(data, req);
      const reasons = await Reason.getAll( req);
      res.status(201).json({ status: 'success', id, message: 'Reason created successfully', data: reasons });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all Reasons
const getAll = async (req, res) => {
  try {
    const reasons = await Reason.getAll( req);
    res.status(200).json({ status: 'success', data: reasons });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Reason by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = await Reason.getById(id, req);
    if (reason) {
      res.status(200).json({ status: 'success', data: reason });
    } else {
      res.status(404).json({ status: 'error', message: 'Reason not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Reason by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

      const existingReason = await Reason.getByCode(data.code, req);
      if (existingReason && existingReason.id !== parseInt(id)) {
        return res.status(201).json({
          status: 'error',
          message: `Reason with code '${data.code}' already exists.`
        });
      }
 
      await Reason.update(id, data, req);
      const reasons = await Reason.getAll( req);
      res.status(201).json({ status: 'success', message: 'Reason updated successfully', data: reasons });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Reason by ID
const deleteReason = async (req, res) => {
  try {
    const { id } = req.params;
    await Reason.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Reason deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const nextItem = await Reason.getLastItem(req);
      // let nextItem = 1;
      // if (salesOrder) {
      //   nextItem = salesOrder.order_no + 1;
      // }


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
  deleteReason,
  getNextItem
};
