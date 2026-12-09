const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalTemplateOriginator = require('../models/ApprovalTemplateOriginator');
const ApprovalTemplateDocument = require('../models/ApprovalTemplateDocument');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');

// Get all approval templates
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templates = await ApprovalTemplate.getAll(req);
            res.status(200).json({ status: 'success', data: templates });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Get approval template by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templateId = req.params.id;
            const template = await ApprovalTemplate.getById(templateId, req);
            if (!template) {
                return res.status(404).json({ status: 'error', message: 'Approval template not found' });
            }

            // Retrieve originators, documents, and stages associated with the template
            const originators = await ApprovalTemplateOriginator.getByTemplateId(templateId, req);
            const documents = await ApprovalTemplateDocument.getByTemplateId(templateId, req);
            const stages = await ApprovalTemplateStage.getByTemplateId(templateId, req);

            // for (let index = 0; index < originators.length; index++) {
            //     const originator = originators[index];
            //     originator.user = await User.getById(originator.user_id);
            // }

            const documentApprovalString = documents?.document_approval; // Or any other value

            const documentApprovalArray = documentApprovalString ? documentApprovalString.split(',').map(item => item.trim()).map(Number) : [];



            template.originators = originators;
            template.document_type = documents?.document_type || '';
            template.document_approval = documentApprovalArray;
            template.approval_stage = stages;

            res.status(200).json({ status: 'success', data: template });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Add new approval template
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const existingData = await ApprovalTemplate.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Approval Template with name '${data.name}' already exists.`
                });
            }


            const id = await ApprovalTemplate.create(data, userId, req);

            if (data.originators && data.originators.length > 0) {
                await ApprovalTemplateOriginator.insertOrUpdateMultiple(id, data.originators, userId, req);
            }

            // if (data.documents && data.documents.length > 0) {
            //     await ApprovalTemplateDocument.insertOrUpdateMultiple(id, data.documents, userId, req);
            // }

              if (data.document_approval && data.document_approval.length > 0) {
                await ApprovalTemplateDocument.insertOrUpdateMultiple(id, data.document_type, data.document_approval, userId, req);
            }

            if (data.approval_stage && data.approval_stage.length > 0) {
                console.log("data.approval_stage:", data.approval_stage);
                await ApprovalTemplateStage.insertOrUpdateMultiple(id, data.approval_stage, userId, req);
            }

            const templates = await ApprovalTemplate.getAll(req);
            res.status(201).json({ status: 'success', message: 'Approval template created successfully', data: templates });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Update approval template
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templateId = req.params.id;
            const data = req.body;
            const userId = req.user.id;
            data.updated_by = userId;
            
            const existingData = await ApprovalTemplate.checkDuplicate(data, req);
            if (existingData) {
                return res.status(201).json({
                    status: 'error',
                    message: `Approval Template with name '${data.name}' already exists.`
                });
            }

            const result = await ApprovalTemplate.update({ id: templateId, ...data }, userId, req);

            if (data.originators && data.originators.length > 0) {
                await ApprovalTemplateOriginator.insertOrUpdateMultiple(templateId, data.originators, userId, req);
            }

            if (data.document_approval && data.document_approval.length > 0) {
                await ApprovalTemplateDocument.insertOrUpdateMultiple(templateId, data.document_type, data.document_approval, userId, req);
            }

            if (data.approval_stage && data.approval_stage.length > 0) {
                console.log("data.approval_stage:", data.approval_stage);
                await ApprovalTemplateStage.insertOrUpdateMultiple(templateId, data.approval_stage, userId, req);
            }


            const templates = await ApprovalTemplate.getAll(req);
            res.status(200).json({ status: 'success', message: 'Approval template updated successfully', data: templates });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Delete approval template
const deleteById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templateId = req.params.id;
            const result = await ApprovalTemplate.deleteById(templateId, req);
            res.status(200).json({ status: 'success', message: 'Approval template deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

const deleteOriginators = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templateId = req.params.id;
            const result = await ApprovalTemplateOriginator.delete(templateId, req);
            res.status(200).json({ status: 'success', message: 'Originators deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

const deleteStage = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const templateId = req.params.id;
            const result = await ApprovalTemplateStage.delete(templateId, req);
            res.status(200).json({ status: 'success', message: 'Originators deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};


// Get approval templates for dropdowns
const getAllDropDown = async (req, res) => {
    try {
        const templates = await ApprovalTemplate.getAllDropDown(req);
        res.status(200).json({ status: 'success', data: templates });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Search approval templates
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await ApprovalTemplate.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    getAll,
    getById,
    addNew,
    update,
    deleteById,
    getAllDropDown,
    search,
    deleteOriginators,
    deleteStage
};
