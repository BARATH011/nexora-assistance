const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const Contra = require('../models/Contra');
const ContraAccounting = require('../models/ContraAccounting');

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("contra data:", data);
            data.contra_no = data.id;
            const id = await Contra.create(data, req);
            const result2 = await ContraAccounting.insertMultiple(id, data.items, userId, req);
            
            const result1 = await Contra.getAll(req);
            res.status(201).json({ status: 'success', message: 'Contra created successfully', data: result1 });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const contra = await Contra.getAll(req);
            res.status(200).json({ status: 'success', data: contra });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const contra = await Contra.getById(id, req);
            const bp_project = await BpProject.getById(contra.bp_project_id, req);
            contra.bp_project = bp_project;
            const items = await ContraAccounting.getByParentId(id, req);
            for (let index = 0; index < items.length; index++) {
                const element = items[index];
                
                if (element.remarks == "vendor") {
                    const accounts = await BusinessPartner.getById(element.gl_account_id, req);
                    let account_no = accounts?.code;
                    let account_name = accounts?.name;
                    element.account_no = account_no;
                    element.account_name = account_name;
                }
            }
            contra.items = items;
            
            if (contra) {
                res.status(200).json({ status: 'success', data: contra });
            } else {
                res.status(404).json({ status: 'error', message: 'Contra not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const contra = await Contra.getLastItem(req);
            let nextItem = 1;
            if (contra) {
                nextItem = contra.contra_no + 1;
            }
            
            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteP = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await Contra.delete(id, req);
            await ContraAccounting.deleteByParentId(id, req);
            const result = await Contra.getAll(req);
            res.status(200).json({ status: 'success', message: 'Contra deleted successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            let userId = req.user.id;
            data.updated_by = userId;
            const result = await Contra.update(id, data, req);
            const result2 = await ContraAccounting.insertMultiple(id, data.items, userId, req);
            
            const result1 = await Contra.getAll(req);
            res.status(201).json({ status: 'success', message: 'Contra updated successfully', data: result1 });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await Contra.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

const getContraReport = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            try {
                const { from_date, to_date, account_id } = req.query;
                const data = await Contra.getContraReport(from_date, to_date, account_id, req);
                res.status(200).json({ status: 'success', data: data });
            } catch (error) {
                res.status(500).json({ status: 'error', message: error.message });
            }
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
    deleteP,
    getNextItem,
    search,
    getContraReport,
};