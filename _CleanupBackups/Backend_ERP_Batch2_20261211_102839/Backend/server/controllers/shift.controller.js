const { verifyToken } = require('../middleware/authJwt');
const Shift = require('../models/Shift');

// Create a new Shift
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const data = req.body;
        data.created_by = req.user.id; // Assuming you have user authentication middleware
  
        // Convert start_time to total minutes
        if (data.start_time) {
          const [shours, sminutes] = data.start_time.split(':').map(Number);
          data.start_time = (shours * 60) + sminutes;
        }
  
        // Convert end_time to total minutes
        if (data.end_time) {
          const [ehours, eminutes] = data.end_time.split(':').map(Number);
          data.end_time = (ehours * 60) + eminutes;
        }
  
        // Convert lunch_time to total minutes (optional)
        if (data.lunch_time) {
          const [lhours, lminutes] = data.lunch_time.split(':').map(Number);
          data.lunch_time = (lhours * 60) + lminutes;
        }
  
        const existingShift = await Shift.getByCode(data.code, req);
        if (existingShift) {
          return res.status(201).json({
            status: 'error',
            message: `Shift with code '${data.code}' already exists.`
          });
        }
        // Create the new shift
        const id = await Shift.create(data, req);
        const shifts = await Shift.getAll(req);
        
        // Send the response
        res.status(201).json({ status: 'success', id, message: 'Shift created successfully', data: shifts });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  

// Get all Shifts
const getAll = async (req, res) => {
  try {
    const shifts = await Shift.getAll(req);
    res.status(200).json({ status: 'success', data: shifts });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Shift by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const shift = await Shift.getById(id, req);
    if (shift) {
      res.status(200).json({ status: 'success', data: shift });
    } else {
      res.status(404).json({ status: 'error', message: 'Shift not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Shift by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

       // Convert start_time to total minutes
       if (data.start_time) {
        const [shours, sminutes] = data.start_time.split(':').map(Number);
        data.start_time = (shours * 60) + sminutes;
      }

      // Convert end_time to total minutes
      if (data.end_time) {
        const [ehours, eminutes] = data.end_time.split(':').map(Number);
        data.end_time = (ehours * 60) + eminutes;
      }

      // Convert lunch_time to total minutes (optional)
      if (data.lunch_time) {
        const [lhours, lminutes] = data.lunch_time.split(':').map(Number);
        data.lunch_time = (lhours * 60) + lminutes;
      }
      // Check if a shift with the same code already exists (excluding current shift)
      const existingShift = await Shift.getByCode(data.code, req);
      if (existingShift && existingShift.id !== parseInt(id)) {
         return res.status(201).json({
          status: 'error',
          message: `Shift with code '${data.code}' already exists.`
        });
      }


      await Shift.update(id, data, req);
      const shifts = await Shift.getAll(req);
      res.status(201).json({ status: 'success', message: 'Shift updated successfully', data: shifts });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Shift by ID
const deleteShift = async (req, res) => {
  try {
    const { id } = req.params;
    await Shift.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Shift deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const nextItem = await Shift.getLastItem(req);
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
  deleteShift,
  getNextItem
};
