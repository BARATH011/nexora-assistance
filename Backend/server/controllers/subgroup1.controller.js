const { verifyToken } = require('../middleware/authJwt');
const SubGroup1 = require('../models/SubGroup1');
const sql = require('mssql');
const User = require('../models/User');
const getConnection = require('../server');

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = await SubGroup1.getAll(req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

const getId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = await SubGroup1.getById(req.params.id, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// GET /api/subgroup1/byitemgroup/:item_group_id
// Used in Add Item & Add Item Group dropdowns
const getByItemGroup = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = await SubGroup1.getByItemGroupId(req.params.item_group_id, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const data = req.body;

            const duplicate = await SubGroup1.checkDuplicate(data, req);
            if (duplicate) {
                return res.status(201).json({
                    status: 'error',
                    message: `Sub Group 1 with name '${data.name}' already exists for this Item Group.`
                });
            }

            data.created_by = userId;
            await SubGroup1.create(data, req);

            const result = await SubGroup1.getAll(req);
            return res.status(200).json({ status: 'success', message: 'Sub Group 1 added successfully', data: result });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const id = req.params.id;
            const userId = req.user.id;
            const data = req.body;
            const oldData = await SubGroup1.getById(id, req);

            const duplicate = await SubGroup1.checkDuplicate(data, req);
            if (duplicate) {
                return res.status(201).json({
                    status: 'error',
                    message: `Sub Group 1 with name '${data.name}' already exists for this Item Group.`
                });
            }

            data.updated_by = userId;
            await SubGroup1.update(id, data, req);

            const changes = [];

            if ((oldData?.name || '') !== (data?.name || '')) {
                changes.push(`Name changed from ${oldData?.name || 'empty'} to ${data?.name || 'empty'}`);
            }

            if (Number(oldData?.item_group_id || 0) !== Number(data?.item_group_id || 0)) {
                changes.push(`Item Group changed from ${oldData?.item_group_id || 'empty'} to ${data?.item_group_id || 'empty'}`);
            }

            if (Boolean(oldData?.is_active) !== Boolean(data?.is_active)) {
                changes.push(`Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${data?.is_active ? 'Active' : 'Inactive'}`);
            }            

            const result = await SubGroup1.getAll(req);
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), 'Sub Group 1');
                request.input('document_no', sql.NVarChar(100), String(id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, userId);
                request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

                await request.query(`
                    INSERT INTO document_edit_log
                    (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
                    VALUES
                    (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
                `);
            }
            return res.status(200).json({ status: 'success', message: 'Sub Group 1 updated successfully', data: result });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

module.exports = { getAll, getId, getByItemGroup, addNew, update };