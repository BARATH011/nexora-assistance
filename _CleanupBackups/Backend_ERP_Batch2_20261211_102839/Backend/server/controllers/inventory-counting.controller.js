const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const InventoryCounting = require('../models/InventoryCounting');
const InventoryCountingItems = require('../models/InventoryCountingItems');
const Stocks = require('../models/Stocks');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');

// const create = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const data = req.body;
//             let userId = req.user.id;
//             data.created_by = userId;
//             console.log("inventory counting data:", data);
//             data.document_no = data.document_no;
//             const id = await InventoryCounting.create(data, req);
//             const result2 = await InventoryCountingItems.insertMultiple(id, data.items, userId, req);
            
//             const result1 = await InventoryCounting.getAll(req);
//             res.status(201).json({ status: 'success', message: 'Inventory Counting created successfully', data: result1 });
//         });
//     } catch (error) {
//         return res.status(401).json({ status: 'error', message: "Unauthorized" });
//     }
// };


const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("inventory counting data:", data);
            
            // Start a transaction
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            
            try {
                await transaction.begin();
                
                // Create inventory counting record
                const id = await InventoryCounting.create(data, req, transaction);
                
                // Create inventory counting items
                const result2 = await InventoryCountingItems.insertMultiple(id, data.items, userId, req, transaction);
                
                // Process stock posting and journal entry for items with difference
                const stockItems = [];
                const accountingItems = [];
                let totalDifferenceValue = 0;
                
                for (const item of data.items) {
                    if (item.item_id && item.difference_qty !== 0) {
                        const differenceQty = Math.abs(item.difference_qty);
                        const differenceValue = differenceQty * (item.unit_price || 0);
                        totalDifferenceValue += differenceValue;
                        
                        // Prepare stock entry
                        if (item.difference_qty > 0) {
                            // Positive difference (surplus) - Stock IN
                            stockItems.push({
                                bp_id: null,
                                bp_name: null,
                                item_id: item.item_id,
                                warehouse_id: item.warehouse_id,
                                bin_id: null,
                                document_date: data.count_date,
                                document_due_date: data.count_date,
                                posting_date: data.count_date,
                                document_type: 'inventory_counting',
                                document_id: id,
                                document_no: data.document_no,
                                in_qty: differenceQty,
                                out_qty: 0,
                                stock_price: item.unit_price || 0,
                                inventory_account: item.inventory_account_id,
                                inventory_offset_account: item.inventory_increase_account_id,
                                created_by: userId
                            });
                     
                            
                            // Journal Entry for surplus: Dr Inventory, Cr Increase Account
                            accountingItems.push(
                                {
                                    gl_account_id: item.inventory_account_id,
                                    debit: differenceValue,
                                    credit: 0,
                                    remarks: `Inventory counting surplus - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_account_id
                                },
                                {
                                    gl_account_id: item.inventory_increase_account_id,
                                    debit: 0,
                                    credit: differenceValue,
                                    remarks: `Inventory counting surplus - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_increase_account_id
                                }
                            );
                        } else {
                            // Negative difference (shortage) - Stock OUT
                            stockItems.push({
                                bp_id: null,
                                bp_name: null,
                                item_id: item.item_id,
                                warehouse_id: item.warehouse_id,
                                bin_id: null,
                                document_date: data.count_date,
                                document_due_date: data.count_date,
                                posting_date: data.count_date,
                                document_type: 'inventory_counting',
                                document_id: id,
                                document_no: data.document_no,
                                in_qty: 0,
                                out_qty: differenceQty,
                                stock_price: item.unit_price || 0,
                                inventory_account: item.inventory_account_id,
                                inventory_offset_account: item.inventory_decrease_account_id,
                                created_by: userId
                            });
                            
                            // Journal Entry for shortage: Dr Decrease Account, Cr Inventory
                            accountingItems.push(
                                {
                                    gl_account_id: item.inventory_decrease_account_id,
                                    debit: differenceValue,
                                    credit: 0,
                                    remarks: `Inventory counting shortage - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_decrease_account_id
                                },
                                {
                                    gl_account_id: item.inventory_account_id,
                                    debit: 0,
                                    credit: differenceValue,
                                    remarks: `Inventory counting shortage - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_account_id
                                }
                            );
                        }
                    }
                }
                
                // Create stock entries if there are any differences
                if (stockItems.length > 0) {
                    await Stocks.insertMultiple(stockItems, userId, req, transaction);
                }
                
                // Create journal entry if there are any accounting items
                if (accountingItems.length > 0) {
                    // Get next journal number
                    const lastJournal = await JournalEntry.getLastItem(req);
                    let journalNo = 1;
                    if (lastJournal) {
                        const numericPart = parseInt(lastJournal.journal_no.toString().replace(/\D/g, '')) || 0;
                        journalNo = numericPart + 1;
                    }
                    
                    // Create journal entry
                    const journalData = {
                        journal_no: journalNo,
                        posting_date: data.count_date,
                        due_date: data.count_date,
                        document_date: data.count_date,
                        remarks: `Inventory Counting - ${data.document_no}`,
                        origin: 'IC',
                        origin_no: id,
                        is_active: 1,
                        created_by: userId,
                        total_amount: totalDifferenceValue
                    };
                    
                    const journalId = await JournalEntry.create(journalData, req, transaction);


                    
                    // Add journal entry lines
                    for (const accItem of accountingItems) {
                        accItem.journal_id = journalId;
                        accItem.created_by = userId;
                    }

                    if (journalId) {
                    await JournalEntryAccounting.insertMultiple(journalId, accountingItems, userId, req, transaction);
                    await InventoryCounting.updateJournalId(id, journalId, userId, req, transaction);
                }
                    
                  
                }
                
                await transaction.commit();
                
                const result1 = await InventoryCounting.getAll(req);
                res.status(201).json({ status: 'success', message: 'Inventory Counting created successfully', data: result1 });
                
            } catch (error) {
                await transaction.rollback();
                console.error('Transaction error:', error);
                res.status(500).json({ status: 'error', message: error.message });
            }
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const inventoryCountings = await InventoryCounting.getAll(req);
            res.status(200).json({ status: 'success', data: inventoryCountings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const inventoryCounting = await InventoryCounting.getById(id, req);
     
            
            if (inventoryCounting) {
                  const journalEntry = await JournalEntry.getById(inventoryCounting.journal_id, req);
               
                  
                inventoryCounting.journal_no = journalEntry.journal_no;
                  const items = await InventoryCountingItems.getByParentId(id, req);
            inventoryCounting.items = items;
                res.status(200).json({ status: 'success', data: inventoryCounting });
            } else {
                res.status(404).json({ status: 'error', message: 'Inventory Counting not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const inventoryCounting = await InventoryCounting.getLastDocument(req);
            let nextDocumentNo = 1;
            if (inventoryCounting) {
                // Extract numeric part and increment
                const numericPart = parseInt(inventoryCounting.document_no.replace(/\D/g, '')) || 0;
                nextDocumentNo = numericPart + 1;
            }
            
            res.status(200).json({ status: 'success', data: nextDocumentNo });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteP = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await InventoryCounting.delete(id, req);
            await InventoryCountingItems.deleteByParentId(id, req);
            const result = await InventoryCounting.getAll(req);
            res.status(200).json({ status: 'success', message: 'Inventory Counting deleted successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// const update = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             const data = req.body;
//             let userId = req.user.id;
//             data.updated_by = userId;
//             const result = await InventoryCounting.update(id, data, req);
//             const result2 = await InventoryCountingItems.insertMultiple(id, data.items, userId, req);
            
//             const result1 = await InventoryCounting.getAll(req);
//             res.status(201).json({ status: 'success', message: 'Inventory Counting updated successfully', data: result1 });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            let userId = req.user.id;
            data.updated_by = userId;
            
            // Start a transaction
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            
            try {
                await transaction.begin();
                
                // Update inventory counting
                const result = await InventoryCounting.update(id, data, req, transaction);
                
                // Delete existing items and insert new ones
                await InventoryCountingItems.deleteByParentId(id, req, transaction);
                const result2 = await InventoryCountingItems.insertMultiple(id, data.items, userId, req, transaction);
                
                // Process stock posting and journal entry for items with difference
                const stockItems = [];
                const accountingItems = [];
                let totalDifferenceValue = 0;
                
                for (const item of data.items) {
                    if (item.item_id && item.difference_qty !== 0) {
                        const differenceQty = Math.abs(item.difference_qty);
                        const differenceValue = differenceQty * (item.unit_price || 0);
                        totalDifferenceValue += differenceValue;
                        
                        // Prepare stock entry
                        if (item.difference_qty > 0) {
                            // Positive difference (surplus) - Stock IN
                            stockItems.push({
                                bp_id: null,
                                bp_name: null,
                                item_id: item.item_id,
                                warehouse_id: item.warehouse_id,
                                bin_id: null,
                                document_date: data.count_date,
                                document_due_date: data.count_date,
                                posting_date: data.count_date,
                                document_type: 'inventory_counting',
                                document_id: id,
                                document_no: data.document_no,
                                in_qty: differenceQty,
                                out_qty: 0,
                                stock_price: item.unit_price || 0,
                                inventory_account: item.inventory_account_id,
                                inventory_offset_account: item.inventory_increase_account_id,
                                created_by: userId
                            });
                            
                            // Journal Entry for surplus: Dr Inventory, Cr Increase Account
                            accountingItems.push(
                                {
                                    gl_account_id: item.inventory_account_id,
                                    debit: differenceValue,
                                    credit: 0,
                                    remarks: `Inventory counting surplus - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_account_id
                                },
                                {
                                    gl_account_id: item.inventory_increase_account_id,
                                    debit: 0,
                                    credit: differenceValue,
                                    remarks: `Inventory counting surplus - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_increase_account_id
                                }
                            );
                        } else {
                            // Negative difference (shortage) - Stock OUT
                            stockItems.push({
                                bp_id: null,
                                bp_name: null,
                                item_id: item.item_id,
                                warehouse_id: item.warehouse_id,
                                bin_id: null,
                                document_date: data.count_date,
                                document_due_date: data.count_date,
                                posting_date: data.count_date,
                                document_type: 'inventory_counting',
                                document_id: id,
                                document_no: data.document_no,
                                in_qty: 0,
                                out_qty: differenceQty,
                                stock_price: item.unit_price || 0,
                                inventory_account: item.inventory_account_id,
                                inventory_offset_account: item.inventory_decrease_account_id,
                                created_by: userId
                            });
                            
                            // Journal Entry for shortage: Dr Decrease Account, Cr Inventory
                            accountingItems.push(
                                {
                                    gl_account_id: item.inventory_decrease_account_id,
                                    debit: differenceValue,
                                    credit: 0,
                                    remarks: `Inventory counting shortage - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_decrease_account_id
                                },
                                {
                                    gl_account_id: item.inventory_account_id,
                                    debit: 0,
                                    credit: differenceValue,
                                    remarks: `Inventory counting shortage - Item: ${item.item_no}`,
                                    control_account_id: item.inventory_account_id
                                }
                            );
                        }
                    }
                }
                
                // Create stock entries if there are any differences
                if (stockItems.length > 0) {
                    await Stocks.insertMultiple(stockItems, userId, req, transaction);
                }
                
                // Create journal entry if there are any accounting items
                if (accountingItems.length > 0) {
                    // Get next journal number
                    const lastJournal = await JournalEntry.getLastItem(req);
                    let journalNo = 1;
                    if (lastJournal) {
                        const numericPart = parseInt(lastJournal.journal_no.toString().replace(/\D/g, '')) || 0;
                        journalNo = numericPart + 1;
                    }
                    
                    // Create journal entry
                    const journalData = {
                        journal_no: journalNo,
                        posting_date: data.count_date,
                        due_date: data.count_date,
                        document_date: data.count_date,
                        remarks: `Inventory Counting - ${data.document_no}`,
                        origin: 'IC',
                        origin_no: id,
                        is_active: 1,
                        created_by: userId,
                        total_amount: totalDifferenceValue
                    };
                    
                    const journalId = await JournalEntry.create(journalData, req, transaction);
                    
                    // Add journal entry lines
                    for (const accItem of accountingItems) {
                        accItem.journal_id = journalId;
                        accItem.created_by = userId;
                    }
                    
                    await JournalEntryAccounting.insertMultiple(journalId, accountingItems, userId, req, transaction);
                }
                
                await transaction.commit();
                
                const result1 = await InventoryCounting.getAll(req);
                res.status(201).json({ status: 'success', message: 'Inventory Counting updated successfully', data: result1 });
                
            } catch (error) {
                await transaction.rollback();
                console.error('Transaction error:', error);
                res.status(500).json({ status: 'error', message: error.message });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await InventoryCounting.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteP,
    getNextDocumentNo,
    search,
};