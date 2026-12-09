const { verifyToken } = require('../middleware/authJwt');
const BpGroup = require('../models/BpGroup');
const GLAccount = require('../models/ChartAccount'); 

const getBpGroups = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const data = await BpGroup.getAll(req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getBpGroup = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            var bp_group_id = req.params.id;
            const userId = req.user.id;
            const data = await BpGroup.getById(bp_group_id, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const addBpGroup = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            try {
                const userId = req.user.id;
                let data = req.body;
                
                // Check for duplicate group name
                const existingData = await BpGroup.checkDuplicate(data, req);
                if (existingData) {
                    return res.status(201).json({
                        status: 'error',
                        message: `Business Partner Group with name '${data.group_name}' already exists.`
                    });
                }
                
                // Validate account IDs exist
                if (data.accounts_receivable_id) {
                    const arAccount = await GLAccount.getById(data.accounts_receivable_id, req);
                    if (!arAccount) {
                        return res.status(201).json({
                            status: 'error',
                            message: 'Accounts Receivable account not found'
                        });
                    }
                }
                
                if (data.down_payment_clearing_account_id) {
                    const dpAccount = await GLAccount.getById(data.down_payment_clearing_account_id, req);
                    if (!dpAccount) {
                        return res.status(201).json({
                            status: 'error',
                            message: 'Down Payment Clearing account not found'
                        });
                    }
                }
                
                const id = await BpGroup.insertOrUpdate(data, userId, req);
                const result = await BpGroup.getAll(req);
                
                return res.status(200).json({ 
                    status: 'success', 
                    message: 'Business Partner Group added successfully', 
                    data: result 
                });
            } catch (error) {
                console.error('Error:', error);
                return res.status(500).json({ 
                    status: 'error', 
                    message: 'An unexpected error occurred',
                    error: error.message 
                });
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const updateBpGroup = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            try {
                var id = req.params.id;
                const userId = req.user.id;
                let data = req.body;
                data.id = id; 
                
                // Check for duplicate group name (excluding current record)
                const existingData = await BpGroup.checkDuplicate(data, req);
                if (existingData) {
                    return res.status(201).json({
                        status: 'error',
                        message: `Business Partner Group with name '${data.group_name}' already exists.`
                    });
                }
                
                // Validate account IDs exist
                if (data.accounts_receivable_id) {
                    const arAccount = await GLAccount.getById(data.accounts_receivable_id, req);
                    if (!arAccount) {
                        return res.status(201).json({
                            status: 'error',
                            message: 'Accounts Receivable account not found'
                        });
                    }
                }
                
                if (data.down_payment_clearing_account_id) {
                    const dpAccount = await GLAccount.getById(data.down_payment_clearing_account_id, req);
                    if (!dpAccount) {
                        return res.status(201).json({
                            status: 'error',
                            message: 'Down Payment Clearing account not found'
                        });
                    }
                }
                
                const bp_group_id = await BpGroup.insertOrUpdate(data, userId, req);
                const result = await BpGroup.getAll(req);
                
                return res.status(200).json({ 
                    status: 'success', 
                    message: 'Business Partner Group updated successfully', 
                    data: result 
                });
            } catch (error) {
                console.error('Error:', error);
                return res.status(500).json({ 
                    status: 'error', 
                    message: 'An unexpected error occurred',
                    error: error.message 
                });
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getDropdownData = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            // You can add dropdown data here if needed
            // For example: account lists, status options, etc.
            const account_list = await GLAccount.getAllActive(req);
            
            var data = {
                account_list
            };
            
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ 
            status: 'error', 
            message: "Unauthorized", 
            error: error.message 
        });
    }
};

module.exports = {
    getBpGroups,
    getBpGroup,
    addBpGroup,
    updateBpGroup,
    getDropdownData
};