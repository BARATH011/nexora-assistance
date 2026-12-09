const Target = require('../models/Target');
const { verifyToken } = require('../middleware/authJwt');

const targetController = {
    getAll: async (req, res) => {
        try {
            const targets = await Target.getAll(req.query, req);
            res.status(200).json({ status: 'success', data: targets });
        } catch (error) {
            console.error('Error in targetController.getAll:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getById: async (req, res) => {
        const id = req.params.id;
        try {
            const target = await Target.getById(id, req);
            if (!target) {
                return res.status(404).json({ status: 'error', message: 'Target record not found' });
            }
            res.status(200).json({ status: 'success', data: target });
        } catch (error) {
            console.error('Error in targetController.getById:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getDropdownData: async (req, res) => {
        try {
            const data = await Target.getDropdownData(req);
            res.status(200).json({ status: 'success', data });
        } catch (error) {
            console.error('Error in targetController.getDropdownData:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    addNew: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const data = req.body;
                const userId = req.user?.id;
                const targetId = await Target.create(data, userId, req);
                const updatedList = await Target.getAll({}, req);
                res.status(201).json({
                    status: 'success',
                    message: 'Target created successfully',
                    id: targetId,
                    data: updatedList
                });
            });
        } catch (error) {
            console.error('Error in targetController.addNew:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    update: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const id = req.params.id;
                const data = req.body;
                const userId = req.user?.id;
                await Target.update(id, data, userId, req);
                const updatedList = await Target.getAll({}, req);
                res.status(200).json({
                    status: 'success',
                    message: 'Target updated successfully',
                    data: updatedList
                });
            });
        } catch (error) {
            console.error('Error in targetController.update:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    delete: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const id = req.params.id;
                await Target.delete(id, req);
                const updatedList = await Target.getAll({}, req);
                res.status(200).json({
                    status: 'success',
                    message: 'Target deleted successfully',
                    data: updatedList
                });
            });
        } catch (error) {
            console.error('Error in targetController.delete:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getTargetReport: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const reportResult = await Target.getTargetReport(req.body, req);
                res.status(200).json({
                    status: 'success',
                    data: reportResult
                });
            });
        } catch (error) {
            console.error('Error in targetController.getTargetReport:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    carryForward: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const data = req.body;
                const userId = req.user?.id;
                const result = await Target.carryForward(data, userId, req);
                const updatedList = await Target.getAll({ financial_year: data.target_financial_year }, req);
                res.status(200).json({
                    status: 'success',
                    message: result.message,
                    summary: result,
                    data: updatedList
                });
            });
        } catch (error) {
            console.error('Error in targetController.carryForward:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    getFinancialYears: async (req, res) => {
        try {
            const list = await Target.getFinancialYears(req);
            res.status(200).json({ status: 'success', data: list });
        } catch (error) {
            console.error('Error in targetController.getFinancialYears:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    },

    saveFinancialYear: async (req, res) => {
        try {
            await verifyToken(req, res, async () => {
                const data = req.body;
                const userId = req.user?.id;
                const saved = await Target.saveFinancialYear(data, userId, req);
                const list = await Target.getFinancialYears(req);
                res.status(200).json({
                    status: 'success',
                    message: 'Financial Year saved successfully',
                    item: saved,
                    data: list
                });
            });
        } catch (error) {
            console.error('Error in targetController.saveFinancialYear:', error);
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
};

module.exports = targetController;
