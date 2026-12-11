const { verifyToken } = require('../middleware/authJwt');
const Parameter = require('../models/Parameter');

// Create a new Parameter
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            data.created_by = req.user.id;

            // Check if parameter with same code exists
            const existingParameter = await Parameter.getByCode(data.code, req);
            if (existingParameter) {
                return res.status(201).json({
                    status: 'error',
                    message: `Parameter with code '${data.code}' already exists.`
                });
            }

            const id = await Parameter.create(data, req);
            const parameters = await Parameter.getAll(req);
            
            res.status(201).json({ 
                status: 'success', 
                id, 
                message: 'Parameter created successfully', 
                data: parameters 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all Parameters
const getAll = async (req, res) => {
    try {
        const parameters = await Parameter.getAll(req);
        res.status(200).json({ status: 'success', data: parameters });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Parameter by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const parameter = await Parameter.getById(id, req);
        if (parameter) {
            res.status(200).json({ status: 'success', data: parameter });
        } else {
            res.status(404).json({ status: 'error', message: 'Parameter not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a Parameter by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            data.updated_by = req.user.id;

            // Check if parameter with same code exists (excluding current one)
            const existingParameter = await Parameter.getByCode(data.code, req);
            if (existingParameter && existingParameter.id !== parseInt(id)) {
                return res.status(201).json({
                    status: 'error',
                    message: `Parameter with code '${data.code}' already exists.`
                });
            }

            await Parameter.update(id, data, req);
            const parameters = await Parameter.getAll(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Parameter updated successfully', 
                data: parameters 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get next parameter code
const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const nextItem = await Parameter.getLastItem(req);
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
    getNextItem
};