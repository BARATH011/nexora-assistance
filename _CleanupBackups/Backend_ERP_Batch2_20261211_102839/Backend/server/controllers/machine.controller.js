const { verifyToken } = require('../middleware/authJwt');
const BpProject = require('../models/BpProject');
const BusinessPartner = require('../models/BusinessPartner');
const Files = require('../models/Files');
const Items = require('../models/Items');
const Machine = require('../models/Machine');
const MachineSpareItems = require('../models/MachineSpareItems');
const MachineTechSpec = require('../models/MachineTechSpec');
const PMChecklist = require('../models/PMChecklist');
const WareHouse = require('../models/WareHouse');

// Create a new Machine
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id;
            data.created_by = req.user.id; // Assuming you have user authentication middleware
            //   const existingShift = await Machine.getByCode(data.code);
            //   if (existingShift) {
            //      return res.status(201).json({
            //       status: 'error',
            //       message: `Machine with No '${data.code}' already exists.`
            //     });
            //   }
            // Convert start_time to total minutes

            const id = await Machine.create(data, req);
            if (id) {
                await MachineTechSpec.insertOrUpdateMultiple(id, data.technical_spec, user_id, req);
                await MachineSpareItems.insertOrUpdateMultiple(id, data.spare_items, user_id, req);

                if (data.attachments_list) {
                    const attachments = data.attachments_list;
                    const attachmentIds = attachments.map(attachment => attachment.id);
                    const result4 = await Files.updateParentId('machines', id, attachmentIds, req);
                }
            }
            const machineCategories = await Machine.getAll(req);
            res.status(201).json({ status: 'success', id, message: 'Machine created successfully', data: machineCategories });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get all MachineCategories
const getAll = async (req, res) => {
    try {
        const machineCategories = await Machine.getAll(req);
        // for (let index = 0; index < machineCategories.length; index++) {
        //     const element = machineCategories[index];
        //     // const itemgroups = await ItemGroups.getById(element.item_group_id);
        //     // element.itemgroups = itemgroups;
        //     const items = await Items.getById(element.item_id, req);
        //     element.items = items;
      
        //     const project = await BpProject.getById(element.project_id, req);
        //     element.project = project;
        //   }
        res.status(200).json({ status: 'success', data: machineCategories });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};
//getToolListOnly


const getToolListOnly = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { process_id, type } = req.body;
        const machineCategories = await Machine.getToolListOnly(process_id, type, req );
       
        res.status(200).json({ status: 'success', data: machineCategories });
    });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};
// Get Machine by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const machineCategory = await Machine.getById(id, req);
        if (machineCategory) {
            const items = await Items.getById(machineCategory.item_id, req);
            machineCategory.item_no = items.item_no;
            machineCategory.warehouse = await WareHouse.getById(machineCategory.warehouse_id, req);
            machineCategory.amc_vendor = await BusinessPartner.getById(machineCategory.amc_warrenty_vendor_id, req)
            machineCategory.technical_spec = await MachineTechSpec.getByParentId(machineCategory.id, req);
            machineCategory.project = await BpProject.getById(machineCategory.project_id, req);
            machineCategory.spare_items = await MachineSpareItems.getByParentId(machineCategory.id, req);
            machineCategory.attachments_list = await Files.getByParentId('machines', machineCategory.id, req);
            machineCategory.checklist = await PMChecklist.getById(machineCategory.pm_check_list_no, req);
            res.status(200).json({ status: 'success', data: machineCategory });
        } else {
            res.status(404).json({ status: 'error', message: 'Machine not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a Machine by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id;
            data.updated_by = user_id; // Assuming you have user authentication middleware
            //   const existingShift = await Machine.getByCode(data.code);
            //   if (existingShift && existingShift.id !== parseInt(id)) {
            //      return res.status(201).json({
            //       status: 'error',
            //       message: `Machine with No '${data.code}' already exists.`
            //     });
            //   }
            await Machine.update(id, data, req);
            if (id) {
                await MachineTechSpec.insertOrUpdateMultiple(id, data.technical_spec, user_id, req);

                await MachineSpareItems.insertOrUpdateMultiple(id, data.spare_items, user_id, req);

            }
            const machineCategories = await Machine.getAll(req);
            res.status(201).json({ status: 'success', message: 'Machine updated successfully', data: machineCategories });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a Machine by ID
const deleteMachine = async (req, res) => {
    try {
        const { id } = req.params;
        await Machine.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Machine deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const nextItem = await Machine.getLastItem(req);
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

const deleteTechItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log(id);
            //await PurchaseEnquiry.delete(id);
            await MachineTechSpec.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Techinical Specification deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteSpareItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log(id);
            //await PurchaseEnquiry.delete(id);
            await MachineSpareItems.delete(id, req);
            res.status(200).json({ status: 'success', message: 'Spare items deleted successfully' });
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
    deleteMachine,
    getNextItem,
    deleteTechItem,
    deleteSpareItem,
    getToolListOnly,
};
