const { verifyToken } = require('../middleware/authJwt');
const EmployeeType = require('../models/EmployeeType');

// Create a new EmployeeType
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id;

            const existingEmployeeType = await EmployeeType.checkDuplicate(data, req);
            if (existingEmployeeType) {
                return res.status(201).json({
                    status: 'error',
                    message: `Employee Type with name '${data.name}' already exists.`
                });
            }

            const id = await EmployeeType.insertOrUpdate(data, user_id, req);
            const employeeTypes = await EmployeeType.getAll(req);

            res.status(201).json({ 
                status: 'success', 
                id, 
                message: 'Employee Type created successfully', 
                data: employeeTypes 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllDetails = async (req, res) => {
    const employeeTypes = await EmployeeType.getAll(req);
    return employeeTypes;
}

// Get all EmployeeTypes
const getAll = async (req, res) => {
    try {
        const employeeTypes = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: employeeTypes });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get EmployeeType by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const employeeType = await EmployeeType.getById(id, req);
        if (employeeType) {
            res.status(200).json({ status: 'success', data: employeeType });
        } else {
            res.status(404).json({ status: 'error', message: 'Employee Type not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a EmployeeType by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id;

            const existingEmployeeType = await EmployeeType.checkDuplicate(data, req);
            if (existingEmployeeType) {
                return res.status(201).json({
                    status: 'error',
                    message: `Employee Type with name '${data.name}' already exists.`
                });
            }

            await EmployeeType.insertOrUpdate(data, user_id, req);
            const employeeTypes = await getAllDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Employee Type updated successfully', 
                data: employeeTypes 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a EmployeeType by ID
const deleteEmployeeType = async (req, res) => {
    try {
        const { id } = req.params;
        await EmployeeType.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Employee Type deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const employeeType = await EmployeeType.getLastItem(req);
            let nextItem = 1;
            if (employeeType) {
                nextItem = parseInt(employeeType.ref_no) + 1;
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
    deleteEmployeeType,
    getNextItem
};