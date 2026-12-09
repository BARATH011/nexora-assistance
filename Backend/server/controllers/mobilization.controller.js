const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Location = require('../models/Location');


// const MobilizationItems = require('../models/MobilizationItems');
const MaintenancePlan = require('../models/MaintenancePlan');
const PMChecklist = require('../models/PMChecklist');
const MobilizationItems = require('../models/MobilizationItems');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const Mobilization = require('../models/Mobilization');
const BpProject = require('../models/BpProject');



// Create a new Mobilization
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware

            // Create the new shift
            const id = await Mobilization.insertOrUpdate(data, user_id, req);
            if (id) {
                await MobilizationItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
            }
            const activity = await getAllDetails(req);

            // Send the response
            res.status(201).json({ status: 'success', id, message: 'Mobilization created successfully', data: activity });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllDetails = async (req, res) => {
    const activity = await Mobilization.getAll(req);
    for (let index = 0; index < activity.length; index++) {
        const element = activity[index];
        const category = await VehicleCategory.getById(element.category_id, req);
        element.category = category;
        const location = await Location.getById(element.location_id, req);
        element.location = location;

    }
    return activity;
}
// Get all Mobilizations
const getAll = async (req, res) => {
    try {

        const activity = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: activity });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Mobilization by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const shift = await Mobilization.getById(id, req);
        if (shift) {
            const vehicles = await Vehicles.getById(shift.vehicle_id, req);
            shift.vehicles = vehicles;
            const technician = await Employee.getById(shift.technician_id, req);
            if (technician) {
                technician.name = technician.last_name + " " + technician.first_name;
            }
            shift.technician = technician;
            const mplan = await MaintenancePlan.getById(shift.mplan_id, req)
            shift.mplan = mplan;
            const pmchecklist = await PMChecklist.getById(shift.checklist_id, req)
            shift.checklist = pmchecklist;
            const from_project = await BpProject.getById(shift.from_project_id, req);
            shift.from_project = from_project;
            const to_project = await BpProject.getById(shift.to_project_id, req);
            shift.to_project = to_project;

            const items = await MobilizationItems.getByParentId(shift.id, req);

            shift.items = items;

            res.status(200).json({ status: 'success', data: shift });
        } else {
            res.status(404).json({ status: 'error', message: 'Mobilization not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a Mobilization by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware


            await Mobilization.insertOrUpdate(data, user_id, req);
            if (data.id) {
                await MobilizationItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
            }
            //const activity = await Mobilization.getAll();
            const activity = await getAllDetails(req);

            res.status(201).json({ status: 'success', message: 'Mobilization updated successfully', data: activity });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a Mobilization by ID
const deleteMobilization = async (req, res) => {
    try {
        const { id } = req.params;
        await Mobilization.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Mobilization deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
      const { id } = req.params;
      await MobilizationItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Mobilization Item deleted successfully' });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const salesOrder = await Mobilization.getLastItem(req);
            console.log("salesOrder:", salesOrder)
            let nextItem = 1;
            if (salesOrder) {
                nextItem = parseInt(salesOrder.mobilization_no) + 1;
            }


            res.status(200).json({ status: 'success', data: nextItem });

        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await Mobilization.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const location = await Location.getById(element.location_id, req);
                element.location = location;
                //const category = await VehicleCategory.getById(element.category_id);
                // element.category = category;

                const technician = await Employee.getById(element.technician_id, req);
                if (technician) {
                    technician.name = technician.last_name + " " + technician.first_name;
                }
                element.technician = technician;

            }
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
    deleteMobilization,
    getNextItem,
    search,
    deleteItem  
};
