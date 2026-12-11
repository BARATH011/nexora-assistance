const { verifyToken } = require('../middleware/authJwt');
const HsnCode = require('../models/HsnCode');

// Create a new HSN Code
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            console.log("HSN Code data:", data);
            
            const user_id = req.user.id;

            // Check for duplicate HSN code
            const existingHsnCode = await HsnCode.checkDuplicate(data, req);
            if (existingHsnCode) {
                let message = '';
                if (existingHsnCode.hsn_code === data.hsn_code) {
                    message = `HSN Code '${data.hsn_code}' already exists.`;
                }
                
                return res.status(201).json({
                    status: 'error',
                    message: message
                });
            }

            // Validate is_active value
            if (data.is_active !== undefined && ![0, 1].includes(parseInt(data.is_active))) {
                return res.status(201).json({
                    status: 'error',
                    message: 'Status must be either 0 (inactive) or 1 (active)'
                });
            }

            // Create the new HSN code
            const id = await HsnCode.insertOrUpdate(data, user_id, req);
            const hsnCodes = await HsnCode.getAll(req);

            // Send the response
            res.status(201).json({ 
                status: 'success', 
                id, 
                message: 'HSN Code created successfully', 
                data: hsnCodes 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all HSN Codes
const getAll = async (req, res) => {
    try {
        const hsnCodes = await HsnCode.getAll(req);
        res.status(200).json({ 
            status: 'success', 
            data: hsnCodes,
            count: hsnCodes.length 
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get HSN Code by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const hsnCode = await HsnCode.getById(id, req);
        if (hsnCode) {
            res.status(200).json({ status: 'success', data: hsnCode });
        } else {
            res.status(404).json({ status: 'error', message: 'HSN Code not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update an HSN Code by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            data.id = parseInt(id);
            const user_id = req.user.id;

            // Check if HSN code exists
            const existingHsnCode = await HsnCode.getById(id, req);
            if (!existingHsnCode) {
                return res.status(404).json({
                    status: 'error',
                    message: 'HSN Code not found'
                });
            }

            // Check for duplicate HSN code (excluding current record)
            const duplicateHsnCode = await HsnCode.checkDuplicate(data, req);
            if (duplicateHsnCode) {
                return res.status(201).json({
                    status: 'error',
                    message: `HSN Code '${data.hsn_code}' already exists.`
                });
            }

            // Validate is_active value
            if (data.is_active !== undefined && ![0, 1].includes(parseInt(data.is_active))) {
                return res.status(201).json({
                    status: 'error',
                    message: 'Status must be either 0 (inactive) or 1 (active)'
                });
            }

            await HsnCode.insertOrUpdate(data, user_id, req);
            const hsnCodes = await HsnCode.getAll(req);

            res.status(200).json({ 
                status: 'success', 
                message: 'HSN Code updated successfully', 
                data: hsnCodes 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete an HSN Code by ID
const deleteHsnCode = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if HSN code exists
        const existingHsnCode = await HsnCode.getById(id, req);
        if (!existingHsnCode) {
            return res.status(404).json({
                status: 'error',
                message: 'HSN Code not found'
            });
        }

        await HsnCode.delete(id, req);
        const hsnCodes = await HsnCode.getAll(req);
        
        res.status(200).json({ 
            status: 'success', 
            message: 'HSN Code deleted successfully',
            data: hsnCodes 
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get next item (last ID + 1)
const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastHsnCode = await HsnCode.getLastItem(req);
            let nextId = 1;
            if (lastHsnCode) {
                nextId = parseInt(lastHsnCode.id) + 1;
            }

            res.status(200).json({ status: 'success', data: nextId });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get active HSN codes only
const getActiveHsnCodes = async (req, res) => {
    try {
        const activeHsnCodes = await HsnCode.getActiveHsnCodes(req);
        res.status(200).json({ 
            status: 'success', 
            data: activeHsnCodes,
            count: activeHsnCodes.length 
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Search HSN codes
const searchHsnCodes = async (req, res) => {
    try {
        const { search } = req.query;
        if (!search || search.trim() === '') {
            return getAll(req, res);
        }

        const results = await HsnCode.search(search, req);
        res.status(200).json({ 
            status: 'success', 
            data: results,
            count: results.length 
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
    deleteHsnCode,
    getNextItem,
    getActiveHsnCodes,
    searchHsnCodes
};