const { verifyToken } = require('../middleware/authJwt');
const Files = require('../models/Files');
const Operations = require('../models/Operations');
const OperationsMachine = require('../models/OperationsMachine');

// Create a new Operations
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const data = req.body;
        let user_id = req.user.id; // Assuming you have user authentication middleware
        data.created_by = user_id;
        
  
        // const existingOperations = await Operations.getByCode(data.code);
        // if (existingOperations) {
        //   return res.status(201).json({
        //     status: 'error',
        //     message: `Operations with code '${data.code}' already exists.`
        //   });
        // }
        // Create the new operations
        const id = await Operations.create(data, req);
        if(data.machines)
          {
            await OperationsMachine.insertOrUpdateMultiple(id,data.machines, user_id, req);
          }
        const operationss = await Operations.getAll(req);
        
        // Send the response
        res.status(201).json({ status: 'success', id, message: 'Operations created successfully', data: operationss });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };
  

// Get all Operationss
const getAll = async (req, res) => {
  try {
    const operationss = await Operations.getAll(req);
    res.status(200).json({ status: 'success', data: operationss });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get Operations by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const operations = await Operations.getById(id, req);
    if (operations) {
        operations.machines = await OperationsMachine.getByParentId(operations.id, req);
        operations.attachments_list = await Files.getByParentId('operations', operations.id, req);
      res.status(200).json({ status: 'success', data: operations });
    } else {
      res.status(404).json({ status: 'error', message: 'Operations not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update a Operations by ID
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

      
      // Check if a operations with the same code already exists (excluding current operations)
    //   const existingOperations = await Operations.getByCode(data.code);
    //   if (existingOperations && existingOperations.id !== parseInt(id)) {
    //      return res.status(201).json({
    //       status: 'error',
    //       message: `Operations with code '${data.code}' already exists.`
    //     });
    //   }


      await Operations.update(id, data, req);
      if(data.machines)
      {
        await OperationsMachine.insertOrUpdateMultiple(id,data.machines, user_id, req);
      }
     
      const operationss = await Operations.getAll(req);
      res.status(201).json({ status: 'success', message: 'Operations updated successfully', data: operationss });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete a Operations by ID
const deleteOperations = async (req, res) => {
  try {
    const { id } = req.params;
    await Operations.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Operations deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const nextItem = await Operations.getLastItem(req);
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



const getMachinesByParentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { process_id, type } = req.body;
      const operationMachine = await OperationsMachine.getMachinesByParentId(process_id, type, req );
       

      res.status(200).json({ status: 'success', data: operationMachine });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByWoId = async (req, res) => {
  try {
      const { id } = req.params;
    const woItem = await Operations.getByWoId(id, req);
    res.status(200).json({ status: 'success', data: woItem });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteOperations,
  getNextItem,  
  getMachinesByParentId,
  getByWoId
};
