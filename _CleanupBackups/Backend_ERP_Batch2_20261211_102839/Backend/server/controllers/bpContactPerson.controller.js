const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const BPContactPerson = require('../models/BPContactPerson');

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const contactPersons = await BPContactPerson.getAll(req);
        res.status(200).json(contactPersons);
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const id = req.params.id;
            const contactPerson = await BPContactPerson.getById(id, req);
            if (!contactPerson) {
                return res.status(404).json({ message: 'Contact person not found' });
            }
            res.status(200).json(contactPerson);
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            data.created_at = new Date();
            const result = await BPContactPerson.create(data, req);
            const result1 = await BPContactPerson.getAll(req);
            res.status(201).json({ message: 'Contact person added successfully', data:result1 });
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const id = req.params.id;
            const data = req.body;
            data.updated_at = new Date();
            const result = await BPContactPerson.update(id, data, req);
            const result1 = await BPContactPerson.getAll(req);
            res.status(200).json({ message: 'Contact person updated successfully', data:result1 });
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getAll,
    getById,
    create,
    update
};
