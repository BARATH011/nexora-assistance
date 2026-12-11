const { verifyToken } = require('../middleware/authJwt');
const TechnicalSpecification = require('../models/TechnicalSpecification');

// Create a new TechnicalSpecification
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      data.created_by = req.user.id; // Assuming you have user authentication middleware
      const existingShift = await TechnicalSpecification.getByCode(data.code, req);
      if (existingShift) {
         return res.status(201).json({
          status: 'error',
          message: `Technical Specification with No '${data.code}' already exists.`
        });
      }
      const id = await TechnicalSpecification.create(data, req);
      const technicalSpecifications = await TechnicalSpecification.getAll(req);
      res.status(201).json({ status: 'success', id, message: 'Technical Specification created successfully', data: technicalSpecifications });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all TechnicalSpecifications
const getAll = async (req, res) => {
  try {
    const technicalSpecifications = await TechnicalSpecification.getAll(req);
    res.status(200).json({ status: 'success', data: technicalSpecifications });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get TechnicalSpecification by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const technicalSpecification = await TechnicalSpecification.getById(id, req);
    if (technicalSpecification) {
      res.status(200).json({ status: 'success', data: technicalSpecification });
    } else {
      res.status(404).json({ status: 'error', message: 'Technical Specification not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a TechnicalSpecification by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware
      const existingShift = await TechnicalSpecification.getByCode(data.code, req);
      if (existingShift && existingShift.id !== parseInt(id)) {
         return res.status(201).json({
          status: 'error',
          message: `Technical Specification with No '${data.code}' already exists.`
        });
      }
      await TechnicalSpecification.update(id, data, req);
      const technicalSpecifications = await TechnicalSpecification.getAll(req);
      res.status(201).json({ status: 'success', message: 'Technical Specification updated successfully', data: technicalSpecifications });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a TechnicalSpecification by ID
const deleteTechnicalSpecification = async (req, res) => {
  try {
    const { id } = req.params;
    await TechnicalSpecification.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Technical Specification deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const nextItem = await TechnicalSpecification.getLastItem(req);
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
  deleteTechnicalSpecification,
  getNextItem
};
