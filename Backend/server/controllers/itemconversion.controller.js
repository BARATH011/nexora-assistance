const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ItemConversion = require('../models/ItemConversion');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const PayPeriod = require('../models/PayPeriod');
const BpProject = require('../models/BpProject');
const WorkOrder = require('../models/WorkOrder');
const Operations = require('../models/Operations');
const Items = require('../models/Items');
const Shift = require('../models/Shift');
const Location = require('../models/Location');
const WareHouse = require('../models/WareHouse');

// Create a new ItemConversion
exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const conversionData = req.body;
            conversionData.created_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await ItemConversion.create(conversionData, req);
            const allItemConversions = await ItemConversion.getAll(req);
            res.status(201).json({ status: 'success', message: 'Work InProgress created successfully', data: allItemConversions });
        });
    } catch (error) {
        console.error('Error creating ItemConversion:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get a ItemConversion by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const conversion = await ItemConversion.getById(id, req);
        if (!conversion) {
            return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
        }
        const from_warehouse = await WareHouse.getById(conversion.from_warehouse_id, req);
        conversion.from_warehouse = from_warehouse;
        const to_warehouse = await WareHouse.getById(conversion.to_warehouse_id, req);
        conversion.to_warehouse = to_warehouse;
        const prepared_by = await Employee.getById(conversion.prepared_by, req);
        if (prepared_by) {
            prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
        }
        conversion.items = [];

        conversion.preparedBy = prepared_by;
        res.status(200).json({ status: 'success', data: conversion });
    } catch (error) {
        console.error('Error fetching ItemConversion by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all ItemConversions
exports.getAll = async (req, res) => {
    try {
        const conversion = await ItemConversion.getAll(req);
        for (let index = 0; index < conversion.length; index++) {
            const element = conversion[index];
            const employee = await Employee.getById(element.employee_id, req);
            if (employee) {
                employee.name = employee.last_name + " " + employee.first_name;
            }

            element.employee = employee;
            const leave = await Leave.getById(element.leave_id, req);
            element.leave = leave;
            const prepared_by = await Employee.getById(element.prepared_by, req);
            if (prepared_by) {
                prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
            }

            element.preparedBy = prepared_by;

        }
        res.status(200).json({ status: 'success', data: conversion });
    } catch (error) {
        console.error('Error fetching all ItemConversions:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const conversion = await ItemConversion.getLastItem(req);
            let nextItem = 1;
            if (conversion) {
                nextItem = parseInt(conversion.conversion_no) + 1;
            }

            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        console.error('Error fetching next ItemConversion item:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a ItemConversion by ID
exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const conversionData = req.body;
            conversionData.updated_by = req.user.id; // Assuming `req.user.id` contains the ID of the authenticated user
            const result = await ItemConversion.update(id, conversionData, req);
            //const result1 = await Employee.updateLeaveBalance(conversionData);
            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Work InProgress not found or no changes made' });
            // }
            const updatedItemConversions = await ItemConversion.getAll(req);
            res.status(200).json({ status: 'success', message: 'Work InProgress updated successfully', data: updatedItemConversions });
        });
    } catch (error) {
        console.error('Error updating ItemConversion:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a ItemConversion by ID
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await ItemConversion.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'Work InProgress not found' });
        }
        res.status(200).json({ status: 'success', message: 'Work InProgress deleted successfully' });
    } catch (error) {
        console.error('Error deleting ItemConversion:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await ItemConversion.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const location = await Location.getById(element.location_id, req);
                element.location = location;
                const from_warehouse = await WareHouse.getById(element.from_warehouse_id, req);
                element.from_warehouse = from_warehouse;
                const to_warehouse = await WareHouse.getById(element.to_warehouse_id, req);
                element.to_warehouse = to_warehouse;
                const prepared_by = await Employee.getById(element.prepared_by, req);
                if (prepared_by) {
                    prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
                }

                element.preparedBy = prepared_by;

            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

// Get all ItemConversions
exports.getByEmpid = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const conversion = await ItemConversion.getByEmpid(id, req);
            for (let index = 0; index < conversion.length; index++) {
                const element = conversion[index];
                const employee = await Employee.getById(element.employee_id, req);
                if (employee) {
                    employee.name = employee.last_name + " " + employee.first_name;
                }

                element.employee = employee;
                const leave = await Leave.getById(element.leave_id, req, req);
                element.leave = leave;
                const prepared_by = await Employee.getById(element.prepared_by, req);
                if (prepared_by) {
                    prepared_by.name = prepared_by.last_name + " " + prepared_by.first_name;
                }

                element.preparedBy = prepared_by;

            }
            res.status(200).json({ status: 'success', data: conversion });
        });
    } catch (error) {
        console.error('Error fetching all ItemConversions:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};
