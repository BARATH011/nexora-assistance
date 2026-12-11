const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const ProductionIndent = require('../models/ProductionIndent');
//const ProductionIndentItems = require('../models/ProductionIndentItems');
const Employee = require('../models/Employee');
const Files = require('../models/Files');
const ProductionIndentItem = require('../models/ProductionIndentItem');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const Operations = require('../models/Operations');
const WorkOrderItem = require('../models/WorkOrderItem');
// const MenuSettings = require('../models/MenuSettings');
// const ApprovalTemplate = require('../models/ApprovalTemplate');
// const ApprovalInbox = require('../models/ApprovalInbox');
// const Message = require('../models/Message');
const { document_type } = 'Production Indents'; // Adjust document type

// Create Production Indent
const sql = require('mssql'); // Make sure sql is imported

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            // console.log("payload", data);


            try {
                await transaction.begin();


                const request = new sql.Request(transaction);


                const id = await ProductionIndent.create(data, req, transaction);
                console.log("IndentId", id);


                if (data.items) {
                    await ProductionIndentItem.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
                    //await WorkOrderItem.updateRemainingQty(data.items, userId, req, transaction);
                }

                await transaction.commit();

                const result = await getAllSearchDetails(req);
                return res.status(201).json({
                    status: 'success',
                    message: 'Production Indent created successfully',
                    data: result
                });
            } catch (err) {
                await transaction.rollback();
                return res.status(500).json({ status: 'error', message: 'Transaction failed: ' + err.message });
            }
        });
    } catch (error) {
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all Production Indents
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const productionIndents = await ProductionIndent.getAll(req);
            res.status(200).json({ status: 'success', data: productionIndents });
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
            const productionIndent = await ProductionIndent.getById(id, req);

            if (productionIndent) {
                // const owner = await Employee.getById(productionIndent.owner_id);
                const items = await ProductionIndentItem.getByIndentId(id, req);
                const attachments = await Files.getByParentId('production_indent', id, req);

                const supplier = await BusinessPartner.getById(productionIndent.supplier_id, req);
                const project = await BpProject.getById(productionIndent.project_id, req);
                const operations = await Operations.getById(productionIndent.operation_id, req);

                productionIndent.supplier = supplier;
                productionIndent.bp_project = project;
                productionIndent.operations = operations;
                productionIndent.items = items;
                productionIndent.attachments = attachments;

                const prepared_by = await Employee.getById(productionIndent.prepared_by, req);

                productionIndent.preparedBy = prepared_by;

                res.status(200).json({ status: 'success', data: productionIndent });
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

            await ProductionIndent.update(id, data, req);
            if (data.items) {
                await ProductionIndentItem.insertOrUpdateMultiple(id, data.items, userId, req);
                // await WorkOrderItem.updateRemainingQty(data.items, userId, req)
            }

            const result = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'Production Indent updated successfully', data: result });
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
            await ProductionIndent.delete(id, req);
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
            const lastIndent = await ProductionIndent.getLastItem(req); // Assumes getLastItem fetches the most recent indent
            let nextItemNo = 1; // Default starting number
            if (lastIndent) {
                nextItemNo = parseInt(lastIndent.indent_no) + 1; // Increment the last indent number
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
            const data = await ProductionIndent.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByIndentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const productionIndent = await ProductionIndent.getByIndentId(id, req);
            // if (productionIndent.length > 0) {
            //   for (let index = 0; index < productionIndent.length; index++) {
            //     const element = productionIndent[index];
            //     element.locations = await Location.getById(element.location_id);
            //     element.suppliers = await BusinessPartner.getById(element.supplier_id);
            //   }
            // }
            res.status(200).json({ status: 'success', data: productionIndent });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all BillMaterials
const findAll = async (req, res) => {
    try {
        const pIndentItem = await ProductionIndentItem.getAll(req);
        res.status(200).json({ status: 'success', data: pIndentItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getPIndentDetails = async (req, res) => {
    try {

        const { id, wo_id } = req.params;
        const pIndentItem = await ProductionIndentItem.getPIndentDetails(id, wo_id, req);
        res.status(200).json({ status: 'success', data: pIndentItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const findItems = async (req, res) => {
    try {
        const data = req.body;
        const pIndentItem = await ProductionIndentItem.findItems(data, req);
        res.status(200).json({ status: 'success', data: pIndentItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

//getItemDetails



const getItemDetails = async (req, res) => {
    try {
        const data = req.body;
        const woItem = await ProductionIndentItem.getItemDetails(data, req);
        res.status(200).json({ status: 'success', data: woItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getAllSearchDetails = async (req, res) => {
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const startDate = now.toISOString().slice(0, 10);

    let dataFilter = {
        search_based_on: '',
        search: '',


        startDate: startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: 'All',
        currentPage: 1,
        totalPage: 1
    };

    const data = await ProductionIndent.getAllSearch(dataFilter, req);


    return data;
}

// Export the controller
module.exports = {
    create,
    getAll,
    getById,
    update,
    deleteIndent,
    search,
    getNextItem,
    getByIndentId,
    findAll,
    findItems,
    getItemDetails,
    getPIndentDetails
};
