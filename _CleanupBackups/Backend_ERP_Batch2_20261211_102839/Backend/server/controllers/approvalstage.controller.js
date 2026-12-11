const ApprovalStageSetup = require('../models/ApprovalStageSetup');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');

// Get all approval stages
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const stages = await ApprovalStageSetup.getAll(req);
        res.status(200).json({ status: 'success', data: stages });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Get approval stage by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const stageId = req.params.id;
        const stage = await ApprovalStageSetup.getById(stageId, req);
        if (!stage) {
            return res.status(404).json({ status: 'error', message: 'Approval stage not found' });
        }

        const authorizers = await ApprovalStageAuthorizer.getByStageId(stageId, req);
        for (let index = 0; index < authorizers.length; index++) {
            const element = authorizers[index];
            element.authorizer = await User.getById(element.authorizer_id, req);
        }
        stage.items = authorizers;

        res.status(200).json({ status: 'success', data: stage });
    });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Add new approval stage
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const existingData = await ApprovalStageSetup.checkDuplicate(data, req);
            if (existingData) {
              return res.status(201).json({
                status: 'error',
                message: `Approval Stage with name '${data.stage_name}' already exists.`
              });
            }

            const id = await ApprovalStageSetup.create(data, req);

            if (data.items && data.items.length > 0) {
                // Insert or update multiple authorizers
                await ApprovalStageAuthorizer.insertOrUpdateMultiple(id, data.items, userId, req);
            }

            const stages = await ApprovalStageSetup.getAll(req);
            res.status(201).json({ status: 'success', message: 'Approval stage created successfully', data: stages });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Update approval stage
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const data = req.body;
            const userId = req.user.id;
            data.updated_by = userId;

            const existingData = await ApprovalStageSetup.checkDuplicate(data, req);
            if (existingData) {
              return res.status(201).json({
                status: 'error',
                message: `Approval Stage with name '${data.stage_name}' already exists.`
              });
            }

            const result = await ApprovalStageSetup.update({ id: stageId, ...data }, req);

            if (data.items && data.items.length > 0) {
                // Insert or update multiple authorizers
                await ApprovalStageAuthorizer.insertOrUpdateMultiple(stageId, data.items, userId, req);
            }

            const stages = await ApprovalStageSetup.getAll(req);
            res.status(200).json({ status: 'success', message: 'Approval stage updated successfully', data: stages });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Delete approval stage
const deleteById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const result = await ApprovalStageSetup.deleteById(stageId, req);
            res.status(200).json({ status: 'success', message: 'Approval stage deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};
const deleteItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const result = await ApprovalStageAuthorizer.deleteById(stageId, req);
            res.status(200).json({ status: 'success', message: 'Approval stage deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Get approval stages for dropdowns
const getAllDropDown = async (req, res) => {
    try {
        const stages = await ApprovalStageSetup.getAllDropDown(req);
        res.status(200).json({ status: 'success', data: stages });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};


const search = async(req, res) => {
    try {
      await verifyToken(req, res, async () => {
          const dataFilter = req.body;
          const data = await ApprovalStageSetup.getAllSearch(dataFilter, req);
          res.status(200).json({ status: 'success', data: data });
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    deleteById,
    getAllDropDown,
    search,
    deleteItem
};
