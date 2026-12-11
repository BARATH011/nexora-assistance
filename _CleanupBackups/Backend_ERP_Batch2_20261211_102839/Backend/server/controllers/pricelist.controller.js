// controllers/location.controller.js
const PriceList = require('../models/PriceList');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const PriceListItems = require('../models/PriceListItems');
const User = require('../models/User');

const getAll = async (req, res) => {
    try {
        const locations = await PriceList.getAll(req);
        res.status(200).json({ status: 'success', data: locations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getItemPriceByParentId = async (req, res) => {
    
    try {
        await verifyToken(req, res, async () => {
            const price_list_id = req.body.price_list_id;
            const item_id = req.body.item_id;
            
          //  const userId = req.user.id;
           // const priceList = await PriceList.getById(price_list_id);
            const items = await PriceListItems.getItemPriceByParentId(price_list_id, item_id, req);
            
            if (!items) {
                return res.status(404).json({ status: 'error', message: 'PriceList not found' });
            }
            res.status(200).json({ status: 'success', data: items });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    
    try {
        await verifyToken(req, res, async () => {
            const price_list_id = req.params.id;
            console.log("price_list:",price_list_id);
          //  const userId = req.user.id;
            const priceList = await PriceList.getById(price_list_id, req);
            const items = await PriceListItems.getItemsByParentId(price_list_id, req);
            priceList.items = items;
            if (!priceList) {
                return res.status(404).json({ status: 'error', message: 'PriceList not found' });
            }
            res.status(200).json({ status: 'success', data: priceList });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const addNew = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
          // If authentication is successful, continue with the controller logic
          // Access user information from req.user
        const data = req.body;
        const userId = req.user.id;
        data.userId = userId;
        const id = await PriceList.insert(data, req);
        const result1 = await PriceListItems.insertMultiple(id, data.items, userId, req);
        const priceList = await PriceList.getAll(req);
        res.status(201).json({ status: 'success', message: 'PriceList created successfully', data: priceList });
    });
} catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const update = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
          // If authentication is successful, continue with the controller logic
          // Access user information from req.user
    const price_list_id = req.params.id;
    const data = req.body;
    const oldParent = await PriceList.getById(price_list_id, req);
    const oldItems = await PriceListItems.getItemsByParentId(price_list_id, req);
    console.log(data);
    const userId = req.user.id;
            data.userId = userId;
            const changes = [];
                if ((oldParent?.name || '') !== (data?.name || '')) {
                    changes.push(
                        `Name changed from ${oldParent?.name || 'empty'} to ${data?.name || 'empty'}`
                    );
                }
        const result = await PriceList.update(price_list_id, data, req);
        const items = await PriceListItems.insertMultiple(price_list_id, data.items, userId, req);
        const oldItemMap = new Map(
            oldItems.map(item => [Number(item.item_id), item])
        );

        for (const newItem of (data.items || [])) {
            const oldItem = oldItemMap.get(Number(newItem.item_id));

            if (!oldItem) {
                changes.push(`Item ${newItem.item_id || 'unknown'} added`);
                continue;
            }

            const itemFields = [
                { field: 'factor', label: 'Factor' },
                { field: 'base_price', label: 'Base Price' },
                { field: 'price', label: 'Price' },
                { field: 'is_manual', label: 'Manual Price' },
                { field: 'inventory_uom', label: 'Inventory UOM' },
                { field: 'pricing_unit', label: 'Pricing Unit' }
            ];

            itemFields.forEach(({ field, label }) => {
                const oldValue = oldItem[field];
                const newValue = newItem[field];

                // Treat null, undefined and empty string as the same value
                const normalize = (value) => {
                    if (value === null || value === undefined || value === '') {
                        return null;
                    }

                    if (typeof value === 'string') {
                        return value.trim();
                    }

                    return value;
                };

                const normalizedOld = normalize(oldValue);
                const normalizedNew = normalize(newValue);

                // Only log when the actual values are different
                if (field === 'price') {
                    const oldPrice = Number(oldValue || 0);
                    const newPrice = Number(newValue || 0);

                    if (oldPrice !== newPrice) {
                        changes.push(
                            `Item ${newItem.item_id}: Price changed from ${oldPrice} to ${newPrice}`
                        );
                    }
                } else if (normalizedOld !== normalizedNew) {
                    changes.push(
                        `Item ${newItem.item_id}: ${label} changed from ${normalizedOld ?? 'empty'} to ${normalizedNew ?? 'empty'}`
                    );
                }
            });
        }
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(userId, req);

                request.input('document_type', sql.NVarChar(100), 'Price List');
                request.input('document_no', sql.NVarChar(100), String(price_list_id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, userId);
                request.input(
                    'change_message',
                    sql.NVarChar(sql.MAX),
                    changes.join('; ')
                );

                await request.query(`
                    INSERT INTO document_edit_log
                    (
                        document_type,
                        document_no,
                        updated_date,
                        updated_time,
                        updated_by,
                        user_id,
                        change_message
                    )
                    VALUES
                    (
                        @document_type,
                        @document_no,
                        @updated_date,
                        @updated_time,
                        @updated_by,
                        @user_id,
                        @change_message
                    )
                `);
            }

        const locations = await PriceList.getAll(req);
        res.status(200).json({ status: 'success', message: 'PriceList updated successfully', data: locations });
        });
} catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    getItemPriceByParentId
};
