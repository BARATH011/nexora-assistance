const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PayElement = require('../models/PayElement');

const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      data.created_by = req.user.id; // Assuming you have user authentication middleware
      try {

        const id = await PayElement.create(data, req);
        const payElement = await PayElement.getAll(req);
        res.status(201).json({ status: 'success', id, message: 'Pay Element created successfully', data: payElement });

      }
      catch (error) {
        if (error.message.includes('same code or name already exists')) {
          // Handle duplicate errors separately with 409 Conflict status
          res.status(201).json({ status: 'error', message: error.message });
        } else {
          throw error;
        }
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    const payElement = await PayElement.getAll(req);
    res.status(200).json({ status: 'success', data: payElement });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const payElement = await PayElement.getById(id, req);
    if (payElement) {
      res.status(200).json({ status: 'success', data: payElement });
    } else {
      res.status(404).json({ status: 'error', message: 'PayElement not found' });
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
      try {

        await PayElement.update(id, data, req);
        const payElement = await PayElement.getAll(req);
        res.status(201).json({ status: 'success', message: 'Pay Element updated successfully', data: payElement });
      } catch (error) {
        if (error.message.includes('same code or name already exists')) {
          // Handle duplicate errors separately with 409 Conflict status
          res.status(201).json({ status: 'error', message: error.message });
        } else {
          throw error; // Pass other errors to outer catch block
        }
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteBp = async (req, res) => {
  try {
    const { id } = req.params;
    await PayElement.delete(id, req);
    res.status(200).json({ status: 'success', message: 'PayElement deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseOrder = await PayElement.getLastItem(req);
      let nextItem = 1;
      if (purchaseOrder) {
        nextItem = parseInt(purchaseOrder.code) + 1;
      }

      const payElementValues = await PayElement.getExistsElements(req);

      const existElement = payElementValues.map(item => item.pay_element);


      res.status(200).json({ status: 'success', data: nextItem, existElement: existElement });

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
  deleteBp,
  getNextItem
};
