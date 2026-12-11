const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const ProductionMrg = require('../models/ProductionMrg');
//const ProductionMrgItems = require('../models/ProductionMrgItems');
const Employee = require('../models/Employee');
const Files = require('../models/Files');

const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const Operations = require('../models/Operations');
const ProductionMrgItem = require('../models/ProductionMrgItem');
const WorkOrder = require('../models/WorkOrder');

// const MenuSettings = require('../models/MenuSettings');
// const ApprovalTemplate = require('../models/ApprovalTemplate');
// const ApprovalInbox = require('../models/ApprovalInbox');
// const Message = require('../models/Message');
const { document_type } = 'Production Material Issue'; // Adjust document type

// Create Production Indent
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const id = await ProductionMrg.create(data, req);
            if (data.items) {
                await ProductionMrgItem.insertOrUpdateMultiple(id, data.items, userId, req);
            }


            //   const menu_id = await MenuSettings.getIdByName(document_type);
            //   const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id);

            //   if (approvalDetails.template_id != null) {
            //     const approvalData = {
            //       document_type,
            //       document_id: id,
            //       template_id: approvalDetails.template_id,
            //       stage_id: approvalDetails.stage_id,
            //       authorizer_id: approvalDetails.authorizer_ids
            //     };

            //     await ApprovalInbox.insertOrUpdate(approvalData, userId);
            //     await ProductionMrg.updateParentStatus(id, 'Pending', userId);

            //     const authorizer_ids = approvalDetails.authorizer_ids.split(",");
            //     for (let index = 0; index < authorizer_ids.length; index++) {
            //       const element = authorizer_ids[index];
            //       const msgData = {
            //         from_id: userId,
            //         to_id: element,
            //         subject: "Request for Document Approval",
            //         message: "Request for Document Approval in " + document_type,
            //         sender_type: "User",
            //         message_type: "Approval",
            //         document_type: "Approval",
            //         document_ids: id
            //       };
            //       await Message.insert(msgData);
            //     }
            //   }

            const result = await ProductionMrg.getAll(req);
            res.status(201).json({ status: 'success', message: 'Production Material Issue created successfully', data: result });
        });
    } catch (error) {
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all Production Indents
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const productionMIssues = await ProductionMrg.getAll(req);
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
            const productionMIssue = await ProductionMrg.getById(id, req);

            if (productionMIssue) {
                const workorder = await WorkOrder.getById(productionMIssue.wo_id, req);
                productionMIssue.workorder = workorder
                // const owner = await Employee.getById(productionMIssue.owner_id);
                const items = await ProductionMrgItem.getByMRGId(id, req);
                const attachments = await Files.getByParentId('production_indent', id, req);

                // const supplier = await BusinessPartner.getById(productionMIssue.supplier_id);
                const project = await BpProject.getById(productionMIssue.project_id, req);
                // const operations = await Operations.getById(productionMIssue.operation_id);

                //  productionMIssue.supplier = supplier;   
                productionMIssue.bp_project = project;
                //  productionMIssue.operations = operations;
                productionMIssue.items = items;
                productionMIssue.attachments = attachments;

                const prepared_by = await Employee.getById(productionMIssue.prepared_by, req);

                productionMIssue.preparedBy = prepared_by;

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

            await ProductionMrg.update(id, data, req);
            if (data.items) {
                await ProductionMrgItem.insertOrUpdateMultiple(id, data.items, userId, req);
            }

            const result = await ProductionMrg.getAll(req);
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
            await ProductionMrg.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Production Indent deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Next Production MRG Number
const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastIndent = await ProductionMrg.getLastItem(req); // Assumes getLastItem fetches the most recent indent
            let nextItemNo = 1; // Default starting number
            if (lastIndent) {
                nextItemNo = lastIndent.series_no + 1; // Increment the last indent number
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
            const data = await ProductionMrg.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getGeneralIndentDetails = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id, wo_id } = req.params;

            // Use the ProductionMrgItem model to fetch general indent details
            const generalIndentItems = await ProductionMrgItem.getGeneralIndentDetails(id, wo_id, req);

            res.status(200).json({ status: 'success', data: generalIndentItems });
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
    getNextItem,
    getGeneralIndentDetails
};
