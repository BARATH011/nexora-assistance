// controllers/creditCardController.js
const Country = require('../models/Country');
const { verifyToken } = require('../middleware/authJwt');
const CreditCard = require('../models/CreditCard');
// Controller to get all creditCard
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const creditCard = await CreditCard.getAll(req);
       
        res.status(200).json({ status: 'success', data: creditCard });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch creditCard' });
    }
};

// Controller to add a new creditCard
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const { cc_name } = req.body;
        if (!cc_name) {
            return res.status(400).json({ status: 'error', message: 'Credit Card name is required' });
        }
        const creditCardData = req.body;
        const userId = req.user.id; 
        const result = await CreditCard.insertOrUpdate(creditCardData, userId, req);
        const result2 = await CreditCard.getAll(req);
        res.status(201).json({ status: 'success', message: 'Credit Card added successfully', data: result2 });
    });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to add creditCard' });
    }
};

// Controller to update a creditCard
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const { id } = req.params;
        const { cc_name } = req.body;
        if (!cc_name) {
            return res.status(400).json({ status: 'error', message: 'Credit Card name is required' });
        }
        const creditCardData = req.body;
       const userId = req.user.id; 
        const result = await CreditCard.insertOrUpdate(creditCardData, userId, req);
        
        // if (result.rowsAffected[0] === 0) {
        //     return res.status(404).json({ status: 'error', message: 'CreditCard not found' });
        // }
        const result2 = await CreditCard.getAll(req);
        res.status(200).json({ status: 'success', message: 'CreditCard updated successfully', data:result2 });
    });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update creditCard' });
    }
};

module.exports = { getAll, addNew, update };
