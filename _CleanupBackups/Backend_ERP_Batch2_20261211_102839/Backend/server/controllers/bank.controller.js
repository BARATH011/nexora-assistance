// controllers/bankController.js
const Country = require('../models/Country');
const { verifyToken } = require('../middleware/authJwt');
const Bank = require('../models/Bank');
const ChartAccount = require('../models/ChartAccount');
// Controller to get all banks
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const banks = await Bank.getAll(req);
            for (let index = 0; index < banks.length; index++) {
                const element = banks[index];
                // element.country = await Country.getById(element.country_id);
                element.gl_accounts = await ChartAccount.getById(element.gl_account_id, req);
            }
            res.status(200).json({ status: 'success', data: banks });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch banks' });
    }
};

// Controller to add a new bank
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { bank_name } = req.body;
            if (!bank_name) {
                return res.status(400).json({ status: 'error', message: 'Bank name is required' });
            }
            const bankData = req.body;
            const userId = req.user.id;
            const existingData = await Bank.checkDuplicate(bankData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Bank with name '${bankData.bank_name}' and code '${bankData.bank_code}'   already exists.`
                });
            }
            const result = await Bank.insertOrUpdate(bankData, userId, req);
            const result2 = await Bank.getAll(req);
            for (let index = 0; index < result2.length; index++) {
                const element = result2[index];
                // element.country = await Country.getById(element.country_id);
                element.gl_accounts = await ChartAccount.getById(element.gl_account_id, req);
            }
            res.status(201).json({ status: 'success', message: 'Bank added successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to add bank' });
    }
};

// Controller to update a bank
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const { bank_name } = req.body;
            if (!bank_name) {
                return res.status(400).json({ status: 'error', message: 'Bank name is required' });
            }
            const bankData = req.body;
            const userId = req.user.id;
            const existingData = await Bank.checkDuplicate(bankData, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Bank with name '${bankData.bank_name}' and code '${bankData.bank_code}'   already exists.`
                });
            }
            const result = await Bank.insertOrUpdate(bankData, userId, req);

            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Bank not found' });
            // }
            const result2 = await Bank.getAll(req);
            for (let index = 0; index < result2.length; index++) {
                const element = result2[index];
                // element.country = await Country.getById(element.country_id);
                element.gl_accounts = await ChartAccount.getById(element.gl_account_id, req);
            }
            res.status(200).json({ status: 'success', message: 'Bank updated successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update bank' });
    }
};

module.exports = { getAll, addNew, update };
