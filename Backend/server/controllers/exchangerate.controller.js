const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Currency = require('../models/Currency');
const exchangerate = require('../models/Exchangerate');
const User = require('../models/User');

// exchangerate.controller.js

exports.create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { fromDate, toDate, currencies } = req.body;
      const userId = req.user.id;

      if (!currencies || currencies.length === 0) {
        return res.status(400).json({ status: 'error', message: 'No currencies provided' });
      }

      // filter only valid records
      const validRecords = currencies.filter(c => c.exchange_rate && c.exchange_rate !== "");

      if (validRecords.length === 0) {
        return res.status(400).json({ status: 'error', message: 'No records to insert' });
      }

      await exchangerate.insertOrUpdateMultiple(fromDate, toDate, validRecords, userId, req);

      const result1 = await exchangerate.getAll(req);
      res.status(201).json({ status: 'success', message: 'Exchange rates created successfully', data: result1 });
    });
  } catch (error) {
    console.error('Error creating exchangerate:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};



// exports.create = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const currencyList = req.body; // Expecting an array of {name, code, ...}
//       const createdBy = req.user.id;

//       // Loop through and insert each row
//       for (const currencyData of currencyList) {
//         currencyData.created_by = createdBy;
//         await exchangerate.insertMultiple(currencyData, req);
//       }

//       const result1 = await exchangerate.getAll(req);
//       res.status(201).json({
//         status: 'success',
//         message: 'Exchange rates created successfully',
//         data: result1
//       });
//     });
//   } catch (error) {
//     console.error('Error creating exchangerates:', error);
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


exports.getById = async (req, res) => {
    try {
        const { fromDate } = req.params;
        const exchangerate = await exchangerate.getById(fromDate, req);
        if (!exchangerate) {
            return res.status(404).json({ status: 'error', message: 'exchangerate not found' });
        }
        res.status(200).json({ status: 'success', data: exchangerate });
    } catch (error) {
        console.error('Error fetching exchangerate by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// controller
exports.getByDate = async (req, res) => {
  try {
    const { fromDate } = req.params;
    const exchangerates = await exchangerate.getByDate(fromDate, req);

    if (!exchangerates || exchangerates.length === 0) {
      return res.status(404).json({ status: 'error', message: 'No exchange rates found for this date' });
    }

    res.status(200).json({ status: 'success', data: exchangerates });
  } catch (error) {
    console.error('Error fetching exchangerate by date:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getConvertRate = async (req, res) => {
  try {
    const { currency_id, document_date } = req.body;
    const exchangerates = await exchangerate.getConvertRate(currency_id, document_date, req);

    if (!exchangerates || exchangerates.length === 0) {
      return res.status(202).json({ status: 'error', message: 'No exchange rates found for this date' });
    }

    res.status(200).json({ status: 'success', data: exchangerates });
  } catch (error) {
    console.error('Error fetching exchangerate by date:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    const records = await exchangerate.getAll(req);
    res.status(200).json({ status: 'success', data: records });
  } catch (error) {
    console.error('Error fetching all exchangerate:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


exports.update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { fromDate, toDate, currencies } = req.body;
      const userId = req.user.id;

      if (!currencies || currencies.length === 0) {
        return res.status(400).json({ status: 'error', message: 'No currencies provided' });
      }

      const validRecords = currencies.filter(c => c.checked && c.exchange_rate && c.exchange_rate !== "");

      if (validRecords.length === 0) {
        return res.status(400).json({ status: 'error', message: 'No records to update' });
      }

      await exchangerate.updateMultiple(fromDate, toDate, validRecords, userId, req);

      const updatedList = await exchangerate.getAll(req);  // ✅ renamed variable
      res.status(200).json({ status: 'success', message: 'Exchange rates updated successfully', data: updatedList });
    });
  } catch (error) {
    console.error('Error updating exchangerate:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};



exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await exchangerate.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'exchangerate not found' });
        }
        res.status(200).json({ status: 'success', message: 'exchangerate deleted successfully' });
    } catch (error) {
        console.error('Error deleting exchangerate:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

//getByDateAndCurrency

exports.getByDateAndCurrency = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const user_list = await User.getAllDropDown(req);
            //const Currency_type_list = await CurrencyType.getAllDropDown();
            var data = {

                user_list: user_list,
               // Currency_type_list: Currency_type_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}

exports.getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const user_list = await User.getAllDropDown(req);
            //const Currency_type_list = await CurrencyType.getAllDropDown();
            var data = {

                user_list: user_list,
               // Currency_type_list: Currency_type_list,
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}