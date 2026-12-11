const { verifyToken } = require('../middleware/authJwt');
const Wog = require('../models/Wog');
const Items = require('../models/Items');
// Create a new Wog
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      data.created_by = req.user.id; // Assuming you have user authentication middleware
    //   const existingWog = await Wog.getByWogNo(data.wog_no);
    //   if (existingWog) {
    //     return res.status(400).json({
    //       status: 'error',
    //       message: `Wog with number '${data.wog_no}' already exists.`
    //     });
    //   }
      const id = await Wog.create(data, req);
      const wogs = await Wog.getAll(req);
      res.status(201).json({ status: 'success', id, message: 'Wog created successfully', data: wogs });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all Wogs
const getAll = async (req, res) => {
  try {
    const wogs = await Wog.getAll(req);
    res.status(200).json({ status: 'success', data: wogs });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

////Search
const search = async (req, res) => {
  try {
      await verifyToken(req, res, async () => {
          const dataFilter = req.body;
          const data = await Wog.getAllSearch(dataFilter, req);

       
          for (let index = 0; index < data.records.length; index++) {
              const element = data.records[index];
              const item_details = await Items.getById(element.item_id, req);
              element.item_description = item_details?.name || null;
          }

          res.status(200).json({ status: 'success', data });
      });
  } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
  }
};
// Get Wog by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const wog = await Wog.getById(id, req);
    if (wog) {
      res.status(200).json({ status: 'success', data: wog });
    } else {
      res.status(404).json({ status: 'error', message: 'Wog not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Wog by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

      const existingWog = await Wog.getByWogNo(data.wog_no, req);
      if (existingWog && existingWog.id !== parseInt(id)) {
        return res.status(400).json({
          status: 'error',
          message: `Wog with number '${data.wog_no}' already exists.`
        });
      }

      await Wog.update(id, data, req);
      const wogs = await Wog.getAll(req);
      res.status(200).json({ status: 'success', message: 'Wog updated successfully', data: wogs });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Wog by ID
const deleteWog = async (req, res) => {
  try {
    const { id } = req.params;
    await Wog.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Wog deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get the next Wog number (or last item)
const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const nextItem = await Wog.getLastItem(req);
      res.status(200).json({ status: 'success', data: nextItem });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  search,
  getById,
  update,
  deleteWog,
  getNextItem
};
