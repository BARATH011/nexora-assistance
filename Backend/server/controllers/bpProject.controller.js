const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const BpProject = require('../models/BpProject');

const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
    const data = req.body;
    data.created_by = req.user.id; // Assuming you have user authentication middleware
    const existingData = await BpProject.checkDuplicate(data, req);
    if (existingData) {
      return res.status(201).json({
        status: 'error',
        message: `BP Project with name '${data.name}' and code '${data.code}'   already exists.`
      });
    }
    const id = await BpProject.create(data, req);
    const projects = await BpProject.getAll(req);
    res.status(201).json({ status: 'success', id, message: 'BP Project created successfully', data: projects });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    const bpProjects = await BpProject.getAll(req);
    res.status(200).json({ status: 'success', data: bpProjects });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const bpProject = await BpProject.getById(id, req);
    if (bpProject) {
      res.status(200).json({ status: 'success', data: bpProject });
    } else {
      res.status(404).json({ status: 'error', message: 'BpProject not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
    const { id } = req.params;
    const data = req.body;
    data.updated_by = req.user.id; // Assuming you have user authentication middleware

    const existingData = await BpProject.checkDuplicate(data, req);
    if (existingData) {
      return res.status(201).json({
        status: 'error',
        message: `BP Project with name '${data.name}' and code '${data.code}'   already exists.`
      });
    }

    await BpProject.update(id, data, req);
    const projects = await BpProject.getAll(req);
    res.status(201).json({ status: 'success', message: 'BP Project updated successfully', data: projects });
    
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteBp = async (req, res) => {
  try {
    const { id } = req.params;
    await BpProject.delete(id, req);
    res.status(200).json({ status: 'success', message: 'BpProject deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllProjectWithSaleOrder = async (req, res) => {
  try {
    const bpProjects = await BpProject.getAllProjectWithSaleOrder(req);
    res.status(200).json({ status: 'success', data: bpProjects });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurchaseValueByProjectId = async (req, res) => {
  try {
    const data = req.body;
    console.log(data)
    const bpProjects = await BpProject.getPurchaseValueByProjectId(req, data.project_id, data.po_id);
    res.status(200).json({ status: 'success', data: bpProjects });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


module.exports = {
  create,
  getAll,
  getById,
  update,
  deleteBp,
  getAllProjectWithSaleOrder,
  getPurchaseValueByProjectId
};
