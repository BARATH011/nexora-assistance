const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Location = require('../models/Location');


const LogsheetItems = require('../models/LogsheetItems');
const MaintenancePlan = require('../models/MaintenancePlan');
const PMChecklist = require('../models/PMChecklist');
//
//const LogsheetItems = require('../models/LogsheetItems');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const Logsheet = require('../models/Logsheet');
const BpProject = require('../models/BpProject');

const Message = require('../models/Message');

// Create a new Logsheet
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware

            // Create the new logsheet
            const id = await Logsheet.insertOrUpdate(data, user_id, req);
            console.log("id:",id);
            if (id) {
                await LogsheetItems.insertOrUpdateMultiple(id, data.items, user_id, req);
                await Vehicles.updateClosingKM(data.items, user_id, req);
                const fleetDetails = data.items;
                for (let fleet of fleetDetails) {
                    const reached = await MaintenancePlan.checkFleetMaintenanceReachKM(fleet.vehicle_id, fleet.closing_km, req);

                    if (reached) {
                        // Populate message data dynamically
                        const messageData = `
                           
                            Fleet no: ${fleet.registration_no || 'N/A'}<br>
                            Fleet name: ${fleet.vehicle_name || 'N/A'}<br>
                            Starting KM: ${fleet.starting_km || 'N/A'}<br>
                            Closing KM: ${fleet.closing_km || 'N/A'}<br>
                            Project Name: ${data.project?.name || 'N/A'}<br>
                        `;

                        // Fetch authorizer IDs dynamically (if applicable) or use hardcoded ones
                        const authorizerIds = [1]; // Replace with a dynamic fetch if needed
                        for (let authorizerId of authorizerIds) {
                            const msgData = {
                                from_id: user_id,
                                to_id: authorizerId,
                                subject: "Maintenance Carried Out Due",
                                message: messageData,
                                sender_type: "User",
                                message_type: "Message",
                                document_type: "Message",
                                document_ids: data.id.toString(), // Use the correct variable
                            };
                            await Message.insert(msgData, req);
                        }
                    }
                }

            }
            const activity = await getAllDetails(req);

            // Send the response
            res.status(201).json({ status: 'success', id, message: 'Logsheet created successfully', data: activity });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllDetails = async (req, res) => {
    const activity = await Logsheet.getAll( req);
    for (let index = 0; index < activity.length; index++) {
        const element = activity[index];
        const category = await VehicleCategory.getById(element.category_id, req);
        element.category = category;
        const location = await Location.getById(element.location_id, req);
        element.location = location;

    }
    return activity;
}
// Get all Logsheets
const getAll = async (req, res) => {
    try {

        const activity = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: activity });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Logsheet by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const logsheet = await Logsheet.getById(id, req);
        if (logsheet) {
            const operator = await Employee.getById(logsheet.operator_id, req);
            if (operator) {
                operator.name = operator.last_name + " " + operator.first_name;
            }
            logsheet.operator = operator;
            const vehicles = await Vehicles.getById(logsheet.vehicle_id, req);
            logsheet.vehicles = vehicles;
            const technician = await Employee.getById(logsheet.technician_id, req);
            if (technician) {
                technician.name = technician.last_name + " " + technician.first_name;
            }
            logsheet.technician = technician;
            const mplan = await MaintenancePlan.getById(logsheet.mplan_id, req)
            logsheet.mplan = mplan;
            const pmchecklist = await PMChecklist.getById(logsheet.checklist_id, req)
            logsheet.checklist = pmchecklist;
            const project = await BpProject.getById(logsheet.project_id, req);
            logsheet.project = project;

            const items = await LogsheetItems.getByParentId(logsheet.id, req);
            logsheet.items = items;

            // const authorisedBy = await Employee.getById(logsheet.authorised_by);
            // logsheet.authorisedBy = authorisedBy;
            // const preparedBy = await Employee.getById(logsheet.prepared_by);
            // logsheet.preparedBy = preparedBy;
            // const supplier = await BusinessPartner.getById(logsheet.supplier_id);
            // logsheet.supplier = supplier;
            res.status(200).json({ status: 'success', data: logsheet });
        } else {
            res.status(404).json({ status: 'error', message: 'Logsheet not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a Logsheet by ID
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware

            // Update the main logsheet and associated data
            await Logsheet.insertOrUpdate(data, user_id, req);

            if (data.id) {
                await LogsheetItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
                await Vehicles.updateClosingKM(data.items, user_id, req);

                const fleetDetails = data.items;
                for (let fleet of fleetDetails) {
                    const reached = await MaintenancePlan.checkFleetMaintenanceReachKM(fleet.vehicle_id, fleet.closing_km, req);

                    if (reached) {
                        // Populate message data dynamically
                        const messageData = `
                           
                            Fleet no: ${fleet.registration_no || 'N/A'}<br>
                            Fleet name: ${fleet.vehicle_name || 'N/A'}<br>
                            Starting KM: ${fleet.starting_km || 'N/A'}<br>
                            Closing KM: ${fleet.closing_km || 'N/A'}<br>
                            Project Name: ${data.project.name || 'N/A'}<br>
                        `;

                        // Fetch authorizer IDs dynamically (if applicable) or use hardcoded ones
                        const authorizerIds = [1]; // Replace with a dynamic fetch if needed
                        for (let authorizerId of authorizerIds) {
                            const msgData = {
                                from_id: user_id,
                                to_id: authorizerId,
                                subject: "Maintenance Carried Out Due",
                                message: messageData,
                                sender_type: "User",
                                message_type: "Message",
                                document_type: "Message",
                                document_ids: data.id.toString(), // Use the correct variable
                            };
                            await Message.insert(msgData, req);
                        }
                    }
                }
            }

            // Fetch updated activity details
            const activity = await getAllDetails(req);

            res.status(201).json({
                status: 'success',
                message: 'Logsheet updated successfully',
                data: activity,
            });
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message,
        });
    }
};


// Delete a Logsheet by ID
const deleteLogsheet = async (req, res) => {
    try {
        const { id } = req.params;
        await Logsheet.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Logsheet deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        await LogsheetItems.delete(id, req);
        res.status(200).json({ status: 'success', message: 'Logsheet Item deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const salesOrder = await Logsheet.getLastItem( req);
            let nextItem = 1;
            if (salesOrder) {
                nextItem = parseInt(salesOrder.logsheet_no) + 1;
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
            const data = await Logsheet.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const operator = await Employee.getById(element.operator_id, req);
                if (operator) {
                    operator.name = operator.last_name + " " + operator.first_name;
                }
                element.operator = operator;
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

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const logsheet = await Logsheet.getSearchDocumentNo(document_no, req);
            if (logsheet) {
                const operator = await Employee.getById(logsheet.operator_id, req);
                if (operator) {
                    operator.name = operator.last_name + " " + operator.first_name;
                }
                logsheet.operator = operator;
                const vehicles = await Vehicles.getById(logsheet.vehicle_id, req);
                logsheet.vehicles = vehicles;
                const technician = await Employee.getById(logsheet.technician_id, req);
                if (technician) {
                    technician.name = technician.last_name + " " + technician.first_name;
                }
                logsheet.technician = technician;
                const mplan = await MaintenancePlan.getById(logsheet.mplan_id, req)
                logsheet.mplan = mplan;
                const pmchecklist = await PMChecklist.getById(logsheet.checklist_id, req)
                logsheet.checklist = pmchecklist;
                const project = await BpProject.getById(logsheet.project_id, req);
                logsheet.project = project;

                const items = await LogsheetItems.getByParentId(logsheet.id, req);
                logsheet.items = items;
            }

            res.status(200).json({ status: 'success', data: logsheet });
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
    deleteLogsheet,
    getNextItem,
    search,
    deleteItem,
    searchDocumentNo
};
