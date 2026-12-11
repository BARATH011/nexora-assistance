const { verifyToken } = require('../middleware/authJwt');
const AccountType = require('../models/AccountType');

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const accountTypes = await AccountType.getAll(req); // <-- now returns data
            res.status(200).json({ status: 'success', data: accountTypes }); // send response once
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch account types' });
    }
};

module.exports = { getAll };
