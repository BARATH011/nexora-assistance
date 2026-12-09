const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const ProductionMaterialIssue = require('../models/ProductionMaterialIssue');
//const ProductionMaterialIssueItems = require('../models/ProductionMaterialIssueItems');
const Employee = require('../models/Employee');
const Files = require('../models/Files');
const sql = require('mssql');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const Operations = require('../models/Operations');
const Location = require('../models/Location');
const ProductionMaterialIssueItem = require('../models/ProductionMaterialIssueItem');
const Stocks = require('../models/Stocks');

// const MenuSettings = require('../models/MenuSettings');
// const ApprovalTemplate = require('../models/ApprovalTemplate');
// const ApprovalInbox = require('../models/ApprovalInbox');
// const Message = require('../models/Message');
const { document_type } = 'Production Material Issue'; // Adjust document type

// Create Production Indent
const create = async (req, res) => {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            await transaction.begin();

            const id = await ProductionMaterialIssue.create(data, req, transaction);

            if (data.items) {
                await ProductionMaterialIssueItem.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
                //await ProductionMaterialIssueItem.updateIssuedQty(id, data.items, userId, req, transaction);

                let itemData = data.items;

                let outstockItemArr = itemData
                    .filter(item => item.item_id)
                    .map(item => ({
                        item_id: item.item_id,
                        warehouse_id: data.from_warehouse_id,
                        document_date: data.document_date,
                        posting_date: data.posting_date,
                        document_type: 'production_material_issue',
                        document_id: id,
                        document_no: data.issue_no,
                        out_qty: item.issued_qty,
                        stock_price: item.item_cost,
                        created_by: userId,
                    }));

                await Stocks.insertMultiple(outstockItemArr, userId, req, transaction);

                let instockItemArr = itemData
                    .filter(item => item.item_id)
                    .map(item => ({
                        item_id: item.item_id,
                        warehouse_id: data.to_warehouse_id,
                        document_date: data.document_date,
                        posting_date: data.posting_date,
                        document_type: 'production_material_issue',
                        document_id: id,
                        document_no: data.issue_no,
                        in_qty: item.issued_qty,
                        stock_price: item.item_cost,
                        created_by: userId,
                    }));

                await Stocks.insertMultiple(instockItemArr, userId, req, transaction);
            }

            await transaction.commit();

            const result = await ProductionMaterialIssue.getAll(req);
            res.status(201).json({ status: 'success', message: 'Production Material Issue created successfully', data: result });
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Transaction failed:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


// Get all Production Indents
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const productionMIssues = await ProductionMaterialIssue.getAll(req);

            res.status(200).json({ status: 'success', data: productionMIssues });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Production Indent by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const productionMIssue = await ProductionMaterialIssue.getById(id, req);

            if (productionMIssue) {
                // const owner = await Employee.getById(productionMIssue.owner_id);
                const items = await ProductionMaterialIssueItem.getByIssueId(id, req);
                // const attachments = await Files.getByParentId('production_indent', id);

                // const supplier = await BusinessPartner.getById(productionMIssue.supplier_id);
                // const project = await BpProject.getById(productionMIssue.project_id);
                // const operations = await Operations.getById(productionMIssue.operation_id);

                //  productionMIssue.supplier = supplier;
                //  productionMIssue.bp_project = project;
                //  productionMIssue.operations = operations;
                productionMIssue.items = items;
                // productionMIssue.attachments = attachments;

                const issued_by = await Employee.getById(productionMIssue.issued_by, req);
                productionMIssue.issuedBy = issued_by;
                const received_by = await Employee.getById(productionMIssue.received_by, req);
                productionMIssue.receivedBy = received_by;

                res.status(200).json({ status: 'success', data: productionMIssue });
            } else {
                res.status(404).json({ status: 'error', message: 'Production Indent not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update Production Indent
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const userId = req.user.id;
            data.updated_by = userId;

            await ProductionMaterialIssue.update(id, data, req);
            if (data.items) {
                await ProductionMaterialIssueItem.insertOrUpdateMultiple(id, data.items, userId, req);

                //     let itemData = data.items;
                //     let stockItemArr = [];

                //     // Items for the `from_warehouse_id`
                //    let outstockItemArr = itemData
                //       .filter(item => item.item_id)
                //       .map(item => ({
                //         item_id: item.item_id,
                //         warehouse_id: data.from_warehouse_id,
                //         document_date: data.document_date,
                //         posting_date: data.posting_date,
                //         document_type: 'production_material_issue',
                //         document_id: id,
                //         document_no: data.issue_no,
                //         out_qty: item.issued_qty,
                //         stock_price: item.item_cost,
                //         created_by: userId,
                //       }));
                //       console.log("outstockItemArr:", outstockItemArr);
                //       await Stocks.insertMultiple(outstockItemArr, userId);
                //     // Items for the `to_warehouse_id` - concatenate to existing array
                //     let instockItemArr =  
                //     itemData
                //         .filter(item => item.item_id)
                //         .map(item => ({
                //           item_id: item.item_id,
                //           warehouse_id: data.to_warehouse_id,
                //           document_date: data.document_date,
                //           posting_date: data.posting_date,
                //           document_type: 'production_material_issue',
                //           document_id: id,
                //           document_no: data.issue_no,
                //           in_qty: item.issued_qty,
                //           stock_price: item.item_cost,
                //           created_by: userId,
                //         }));


                //     console.log("instockItemArr:", instockItemArr);
                //     await Stocks.insertMultiple(instockItemArr, userId);


            }

            const result = await ProductionMaterialIssue.getAll(req);
            res.status(201).json({ status: 'success', message: 'Production Material Issue updated successfully', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete Production Indent
const deleteIndent = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            await ProductionMaterialIssue.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Production Indent deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Next Production Indent Number
const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastIndent = await ProductionMaterialIssue.getLastItem(req); // Assumes getLastItem fetches the most recent indent
            let nextItemNo = 1; // Default starting number
            if (lastIndent) {
                nextItemNo = parseInt(lastIndent.issue_no) + 1; // Increment the last indent number
            }

            res.status(200).json({ status: 'success', data: nextItemNo });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


// Search Production Indents
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await ProductionMaterialIssue.getAllSearch(dataFilter, req);
            if (data.records.length > 0) {
                for (let index = 0; index < data.records.length; index++) {

                    const element = data.records[index];
                    console.log("element:", element.from_location_id);
                    element.from_location = await Location.getById(element.from_location_id, req);
                    element.to_location = await Location.getById(element.to_location_id, req);

                }
            }
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Export the controller
module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteIndent,
    search,
    getNextItem
};
