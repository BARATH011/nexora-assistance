const { verifyToken } = require('../middleware/authJwt');
const ComponentRouting = require('../models/ComponentRouting');
const ComponentRoutingBom = require('../models/ComponentRoutingBom');
const ComponentRoutingItems = require('../models/ComponentRoutingItems');
const ComponentRoutingMachines = require('../models/ComponentRoutingMachines');
const ComponentRoutingTools = require('../models/ComponentRoutingTools');
const Files = require('../models/Files');


const BillMaterialItem = require('../models/BillMaterialItem');

// Create a new ComponentRouting
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            //data.created_by = req.user.id; // Assuming you have user authentication middleware

            const userId = req.user.id;
            data.created_by = userId;
            console.log("data:", data);


            const id = await ComponentRouting.create(data, req);
            console.log("Generated Routing ID:", id);

            const result1 = await ComponentRouting.Process_insertOrUpdateMultiple(id, data.items, userId, req)
            const result2 = await ComponentRouting.BOM_insertOrUpdateMultiple(id, data.bom_details, userId, req)
            const result3 = await ComponentRouting.Machine_insertOrUpdateMultiple(id, data.machine_details, userId, req)
            const result4 = await ComponentRouting.Tools_insertOrUpdateMultiple(id, data.tools_details, userId, req)
            
            const componentroutings = await ComponentRouting.getAll(req);
            res.status(201).json({ status: 'success', id, message: 'Component Routing created successfully', data: componentroutings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all ComponentRoutings
const getAll = async (req, res) => {
    try {
        const componentroutings = await ComponentRouting.getAll(req);
        res.status(200).json({ status: 'success', data: componentroutings });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get ComponentRouting by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const componentrouting = await ComponentRouting.getById(id, req);
        if (componentrouting) {
            componentrouting.items = await ComponentRoutingItems.getByRoutingId(componentrouting.id, req);
            componentrouting.machine_details = await ComponentRoutingMachines.getByRoutingId(componentrouting.id, req);
            componentrouting.tools_details = await ComponentRoutingTools.getByRoutingId(componentrouting.id, req);
            componentrouting.bom_details = await ComponentRoutingBom.getByRoutingId(componentrouting.id, req);
            componentrouting.attachments_list = await Files.getByParentId('component_routing', componentrouting.id, req);
            componentrouting.bom_details_view = await BillMaterialItem.GetBomList(id, req);

            res.status(200).json({ status: 'success', data: componentrouting });
        } else {
            res.status(404).json({ status: 'error', message: 'Component Routing not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a ComponentRouting by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id;
            data.updated_by = req.user.id; // Assuming you have user authentication middleware

            await ComponentRouting.update(id, data, req);
            
            if (data.items) {
                await ComponentRouting.Process_insertOrUpdateMultiple(id, data.items, user_id, req);
            }
            if (data.machine_details) {
                await ComponentRouting.Machine_insertOrUpdateMultiple(id, data.machine_details, user_id, req);
            }
            if (data.tools_details) {
                await ComponentRouting.Tools_insertOrUpdateMultiple(id, data.tools_details, user_id, req);
            }
            if (data.bom_details) {
                await ComponentRouting.BOM_insertOrUpdateMultiple(id, data.bom_details, user_id, req);
            }

            const componentroutings = await ComponentRouting.getAll(req);
            res.status(201).json({ status: 'success', message: 'Component Routing updated successfully', data: componentroutings });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a ComponentRouting by ID
const deleteComponentRouting = async (req, res) => {
    try {
        const { id } = req.params;
        await ComponentRouting.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Component Routing deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a ComponentRouting by ID
const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        await ComponentRoutingItems.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Component Routing deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteMachine = async (req, res) => {
    try {
        const { id } = req.params;
        await ComponentRoutingMachines.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Component Routing deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteTool = async (req, res) => {
    try {
        const { id } = req.params;
        await ComponentRoutingTools.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Component Routing deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteBOM = async (req, res) => {
    try {
        const { id } = req.params;
        await ComponentRoutingBom.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Component Routing deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const nextItem = await ComponentRouting.getLastItem(req);
            // let nextItem = 1;
            // if (salesOrder) {
            //   nextItem = salesOrder.order_no + 1;
            // }


            res.status(200).json({ status: 'success', data: nextItem });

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
    deleteComponentRouting,
    deleteItem,
    deleteMachine,
    deleteTool,
    deleteBOM,
    getNextItem
};
