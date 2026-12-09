const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const Location = require('../models/Location');
const sql = require('mssql');
const materialissueController = require('../controllers/materialissue.controller');
// const FuelDistributeItems = require('../models/FuelDistributeItems');
const MaintenancePlan = require('../models/MaintenancePlan');
const PMChecklist = require('../models/PMChecklist');
const FuelDistributeItems = require('../models/FuelDistributeItems');
const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');
const FuelDistribute = require('../models/FuelDistribute');
const BpProject = require('../models/BpProject');
const MaintenanceCarriedOut = require('../models/MaintenanceCarriedOut');
const PMChecklistItems = require('../models/PMChecklistItems');
const MaintenanceCarriedOutActivity = require('../models/MaintenanceCarriedOutActivity');
const MaterialIssue = require('../models/MaterialIssue');
const MaterialIssueItems = require('../models/MaterialIssueItems');

const itemsController = require('../controllers/items.controller');
const Machine = require('../models/Machine');
const MenuSettings = require('../models/MenuSettings');
const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const Message = require('../models/Message');

// Create a new FuelDistribute
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware

            // Create the new shift
            const id = await FuelDistribute.insertOrUpdate(data, user_id, req);
            if (id) {
                await FuelDistributeItems.insertOrUpdateMultiple(id, data.items, user_id, req);

                // if (data.items) {
                //     for (let index = 0; index < data.items.length; index++) {
                //         const element = data.items[index];
                //         if (element.vehicle_id != null && element.vehicle_id !== '') {
                //             current_kilometer = parseInt(element.kilometer);
                //             const carriedout = await MaintenanceCarriedOut.checkLastCarriedOut(element.type, element.vehicle_id);

                //             current_reading = 0;
                //             if (carriedout) {
                //                 console.log("carriedout:", carriedout);

                //                 current_reading = parseInt(carriedout.current_reading);
                //             }
                //             const diff = current_kilometer - current_reading;

                //             if (element.type == 3) {
                //                 const vehicle_details = await Vehicles.getById(element.vehicle_id);
                //                 const service_km = vehicle_details.service_km || 0;

                //                 if (service_km <= diff) { //&& carriedout.status != 'Open'
                //                     //entry for maintenance carried out
                //                     const next_carriedout = await MaintenanceCarriedOut.getLastItem();
                //                     let next_carriedout_no = 1;
                //                     if (next_carriedout) {
                //                         next_carriedout_no = parseInt(next_carriedout.carriedout_no) + 1;
                //                     }
                //                     const mData = {
                //                         "carriedout_no": next_carriedout_no,
                //                         "location_id": element.site_id,
                //                         "type_id": element.type,
                //                         "document_date": data.document_date,
                //                         "vehicle_id": element.vehicle_id,
                //                         "status": 'Open',
                //                         "description": element.vehicle_name,
                //                         "mplan_id": null,
                //                         "technician_id": null,
                //                         "current_reading": element.kilometer,
                //                         "checklist_id": null,
                //                         'freq_in_kmhr': null,
                //                         'freq_type': null,
                //                         "frequency": null,
                //                         "prepared_by": data.prepared_by,
                //                         "approved_by": null,
                //                         "grand_total": null,
                //                         "remarks": 'Based on fuel distribute No: ' + data.fuel_distribute_no + '  update current km to generate ',
                //                         "created_by": user_id,
                //                         "updated_by": user_id
                //                     };

                //                     const mCareeidout_id = await MaintenanceCarriedOut.insertOrUpdate(mData, user_id);
                //                     if (mCareeidout_id) {
                //                         const mCareeidout_activities = await PMChecklistItems.getByTypeId(element.type);
                //                         // console.log("mCareeidout_activities:",mCareeidout_activities)
                //                         if (mCareeidout_activities) {
                //                             await MaintenanceCarriedOutActivity.insertOrUpdateMultiple(mCareeidout_id, mCareeidout_activities, user_id);
                //                         }
                //                     }
                //                 }
                //             }


                //         }
                //     }
                // }

            }
            const activity = await getAllDetails();

            // Send the response
            res.status(201).json({ status: 'success', id, message: 'Fuel Distribution created successfully', data: activity });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllDetails = async (req, res) => {
    const activity = await FuelDistribute.getAll(req);
    for (let index = 0; index < activity.length; index++) {
        const element = activity[index];
        const category = await VehicleCategory.getById(element.category_id, req);
        element.category = category;
        const location = await Location.getById(element.location_id, req);
        element.location = location;

    }
    return activity;
}
// Get all FuelDistributes
const getAll = async (req, res) => {
    try {

        const activity = await getAllDetails();
        res.status(200).json({ status: 'success', data: activity });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get FuelDistribute by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const shift = await FuelDistribute.getById(id, req);
        if (shift) {

            const mainitems = await Items.getById(shift.item_id, req);
            shift.item_no = mainitems.item_no;
            let vehicles = { vehicle_name: '' }
            if (shift.distribute_type == "Tanker") {
                vehicles = await Vehicles.getById(shift.vehicle_id, req);
                const vitems = await Items.getById(vehicles.vehicle_id, req);
                vehicles.items = vitems;
            }
            shift.vehicles = vehicles;

            const preparedBy = await Employee.getById(shift.prepared_by, req);
            shift.preparedBy = preparedBy;

            const approvedBy = await Employee.getById(shift.approved_by, req);
            shift.approvedBy = approvedBy


            const material_issue = await MaterialIssue.getById(shift.material_issue_id, req);
            if (material_issue) {
                shift.material_issue_no = material_issue.issue_no;
            }

            // const mplan = await MaintenancePlan.getById(shift.mplan_id)
            // shift.mplan = mplan;
            // const pmchecklist = await PMChecklist.getById(shift.checklist_id)
            // shift.checklist = pmchecklist;
            const project = await BpProject.getById(shift.project_id, req);
            shift.project = project;


            const items = await FuelDistributeItems.getByParentId(shift.id, req);
            for (let index = 0; index < items.length; index++) {
                const element = items[index];
                var item_id;
                if (element.type == 3) {
                    vehicles = await Vehicles.getById(element.vehicle_id, req);
                    element.ref_no = vehicles.ref_no;
                    element.vehicle_name = vehicles.vehicle_name;
                    element.registration_no = vehicles.registration_no;
                    item_id = vehicles.vehicle_id;
                }
                else if (element.type != 3) {
                    vehicles = await Machine.getById(element.vehicle_id, req);

                    element.registration_no = vehicles.machine_no;
                    element.ref_no = vehicles.ref_no;
                    element.vehicle_name = vehicles.description;
                    item_id = vehicles.item_id;
                }

                if (item_id) {
                    const vitems = await Items.getById(item_id, req);
                    element.item_no = vitems.item_no;
                }


            }
            shift.items = items;

            res.status(200).json({ status: 'success', data: shift });
        } else {
            res.status(404).json({ status: 'error', message: 'FuelDistribute not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a FuelDistribute by ID
const update = async (req, res) => {
    let transaction; // Declare a transaction object
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware
            const pool = await sql.connect(); // Ensure you have a connection pool
            transaction = new sql.Transaction(pool, req);
            await transaction.begin(); // Begin transaction
            let materialIssueData = {}
            await FuelDistribute.insertOrUpdate(data, user_id, req);
            if (data.id) {

                await FuelDistributeItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);

                if (data.items) {
                    if (data.distribute_type == "Tanker") {
                        if (data.approved_status == "Yes" && data.stock_posting_flg == 1 && data.remaining_qty >= 0) {
                            for (let index = 0; index < data.items.length; index++) {
                                const element = data.items[index];
                                if (element.vehicle_id != null && element.vehicle_id !== '') {

                                    if (element.type == 3) {

                                        await Vehicles.updateClosingKMByVehicleId(element.vehicle_id, { closing_km: element.kilometer, driver_name: element.driver_name }, user_id, req);
                                    }
                                    else {
                                        await Machine.updateClosingKMByMacineId(element.vehicle_id, { closing_km: element.kilometer, driver_name: element.driver_name }, user_id, req);
                                    }
                                    console.log("----", element.kilometer);
                                    current_kilometer = parseInt(element.kilometer);
                                    const carriedout = await MaintenanceCarriedOut.checkLastCarriedOut(element.type, element.vehicle_id, req);

                                    current_reading = 0;
                                    if (carriedout) {
                                        console.log("carriedout:", carriedout);

                                        current_reading = parseInt(carriedout.current_reading);
                                    }
                                    const diff = current_kilometer - current_reading;

                                    if (element.type == 3) {
                                        const vehicle_details = await Vehicles.getById(element.vehicle_id, req);
                                        const service_km = vehicle_details.service_km || 0;

                                        if (service_km <= diff) { //&& carriedout.status != 'Open'
                                            //entry for maintenance carried out
                                            const next_carriedout = await MaintenanceCarriedOut.getLastItem(req);
                                            let next_carriedout_no = 1;
                                            if (next_carriedout) {
                                                next_carriedout_no = parseInt(next_carriedout.carriedout_no) + 1;
                                            }
                                            const mData = {
                                                "carriedout_no": next_carriedout_no,
                                                "location_id": element.site_id,
                                                "type_id": element.type,
                                                "document_date": data.document_date,
                                                "vehicle_id": element.vehicle_id,
                                                "status": 'Pending',
                                                "description": element.vehicle_name,
                                                "mplan_id": null,
                                                "technician_id": null,
                                                "current_reading": element.kilometer,
                                                "checklist_id": null,
                                                'freq_in_kmhr': null,
                                                'freq_type': null,
                                                "frequency": null,
                                                "prepared_by": data.prepared_by,
                                                "approved_by": null,
                                                "grand_total": null,
                                                "remarks": '',
                                                "created_by": user_id,
                                                "updated_by": user_id
                                            };

                                            const mCareeidout_id = await MaintenanceCarriedOut.insertOrUpdate(mData, user_id, req);
                                            if (mCareeidout_id) {
                                                const mCareeidout_activities = await PMChecklistItems.getByTypeId(element.type);
                                                // console.log("mCareeidout_activities:",mCareeidout_activities)
                                                if (mCareeidout_activities) {
                                                    await MaintenanceCarriedOutActivity.insertOrUpdateMultiple(mCareeidout_id, mCareeidout_activities, user_id, req);
                                                }
                                                let document_type1 = "Maintenance Carried Out";
                                                const menu_id = await MenuSettings.getIdByName(document_type1, req)
                                                const approvalDetails = await ApprovalTemplate.getApprovalDetails(user_id, menu_id, req);
                                                if (approvalDetails) {
                                                    const approvalData = {}
                                                    approvalData.document_type = document_type1;
                                                    approvalData.document_id = mCareeidout_id;
                                                    approvalData.template_id = approvalDetails.template_id;
                                                    approvalData.stage_id = approvalDetails.stage_id;
                                                    approvalData.authorizer_id = approvalDetails.authorizer_ids;
                                                    const authorizer_ids = approvalDetails.authorizer_ids.split(",");

                                                    const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, user_id, req);
                                                    if (approvalInbox) {
                                                        const authorizer = await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, authorizer_ids, user_id, req);
                                                    }
                                                    const document_ids = approvalInbox.id.toString();
                                                    // await PurchaseOrder.updateParentStatus(id, 'Pending', user_id);
                                                    //  const authorizer_ids = approvalDetails.authorizer_ids.split(",");
                                                    if (authorizer_ids.length > 0) {
                                                        //  for (let index = 0; index < authorizer_ids.length; index++) {
                                                        const authorizer_id = authorizer_ids[0];
                                                        const msgData = {
                                                            "from_id": user_id,
                                                            "to_id": authorizer_id,
                                                            "subject": "Request for Document Approval ",
                                                            "message": "Request for Document Approval in " + document_type1,
                                                            "sender_type": "User",
                                                            "message_type": "Approval",
                                                            "document_type": "Approval",
                                                            "document_ids": document_ids
                                                        }
                                                        await Message.insert(msgData, req);
                                                        //  }
                                                    }

                                                }
                                            }
                                        }
                                    }
                                }
                            }


                            const materialIssue = await MaterialIssue.getLastItem();
                            let issue_no = 1;
                            if (materialIssue) {
                                issue_no = materialIssue.issue_no + 1;
                            }
                            var itemDetails = await itemsController.getItemDetailsById(data.item_id);
                            console.log("itemDetails:", itemDetails)
                            // var default_warehouse_id = '';
                            var inventory_account_id = '';
                            var item_cost = ''
                            var uom_code = '';
                            if (itemDetails) {
                                uom_code = itemDetails.uom_group_id;
                                // default_warehouse_id = itemDetails.warehouse_id;
                                inventory_account_id = itemDetails.inventory_account_id;
                                item_cost = itemDetails.item_cost;
                            }
                            if (inventory_account_id == "") {
                                throw new Error("Inventory Account not available.")
                                return;
                            }
                            let total = (data.total_qty * item_cost);
                            materialIssueData = {
                                'issue_no': issue_no,
                                'status': 'Open',
                                'issue_date': data.document_date,
                                'issue_type': 'Fuel Distribution',
                                'posting_date': data.document_date,
                                'document_date': data.document_date,
                                'name': '',
                                'price_list_id': '',
                                'ref1': '',
                                'ref2': '',
                                'sub_total': total,
                                'total': total,
                                'remarks': 'Automatically material issue in Fuel Distribution',
                                'journal_remark': 'Automatically material issue in Fuel Distribution',
                                'is_active': 1,
                                'created_by': user_id,
                                'bp_project_id': data.project_id,
                                'items': [{
                                    'item_id': data.item_id,
                                    'quantity': data.total_qty,
                                    'unit_price': item_cost,
                                    'sub_total': total,
                                    'total': total,
                                    'warehouse_id': data.warehouse_id,
                                    'inventory_account_id': inventory_account_id,
                                    'item_cost': item_cost,
                                    'uom_code': uom_code,
                                    'cost_center_id': '',
                                    'remarks': '',
                                    'created_by': user_id,
                                    'created_at': new Date(),
                                    'updated_by': user_id,
                                    'updated_at': new Date(),
                                    //'status': item.status,
                                    // 'remaining_qty':item.remaining_qty,
                                    // 'order_id':item.order_id,
                                    // 'base_type': item.base_type,
                                    // 'base_id': item.base_id,
                                    // 'base_line_id': item.base_line_id,
                                    'bp_project_id': data.bp_project_id,

                                }]
                            }
                            if (materialIssueData) {
                                const material_issue = await materialissueController.autocreate(materialIssueData, user_id);
                                console.log("material_issue:", material_issue)
                                if (material_issue) {
                                    console.log("material_issue:", material_issue)
                                    await FuelDistribute.updateMaterialIssueNo(data.id, material_issue.material_issue_id)
                                }
                            }
                        }
                    }
                }
            }
            //const activity = await FuelDistribute.getAll();
            const activity = await getAllDetails();
            await transaction.commit();

            res.status(201).json({ status: 'success', message: 'Fuel Distribution updated successfully', data: activity });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Delete a FuelDistribute by ID
const deleteFuelDistribute = async (req, res) => {
    try {
        const { id } = req.params;
        await FuelDistribute.delete(id);
        res.status(200).json({ status: 'success', message: 'FuelDistribute deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        await FuelDistributeItems.delete(id);
        res.status(200).json({ status: 'success', message: 'FuelDistribute Item deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const salesOrder = await FuelDistribute.getLastItem();
            console.log("salesOrder:", salesOrder)
            let nextItem = 1;
            if (salesOrder) {
                nextItem = parseInt(salesOrder.fuel_distribute_no) + 1;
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
            const data = await FuelDistribute.getAllSearch(dataFilter, req);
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

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const shift = await FuelDistribute.getSearchDocumentNo(document_no);
            if (shift) {
                const mainitems = await Items.getById(shift.item_id);
                if (mainitems) {
                    shift.item_no = mainitems.item_no;
                }

                const vehicles = await Vehicles.getById(shift.vehicle_id);
                if (vehicles) {
                    const vitems = await Items.getById(vehicles.vehicle_id);
                    vehicles.items = vitems;
                }

                shift.vehicles = vehicles;

                const preparedBy = await Employee.getById(shift.prepared_by);
                shift.preparedBy = preparedBy;

                const approvedBy = await Employee.getById(shift.approved_by);
                shift.approvedBy = approvedBy


                const material_issue = await MaterialIssue.getById(shift.material_issue_id);
                if (material_issue) {
                    shift.material_issue_no = material_issue.issue_no;
                }

                // const mplan = await MaintenancePlan.getById(shift.mplan_id)
                // shift.mplan = mplan;
                // const pmchecklist = await PMChecklist.getById(shift.checklist_id)
                // shift.checklist = pmchecklist;
                const project = await BpProject.getById(shift.project_id);
                shift.project = project;


                const items = await FuelDistributeItems.getByParentId(shift.id);

                shift.items = items;
            }

            res.status(200).json({ status: 'success', data: shift });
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
    deleteFuelDistribute,
    getNextItem,
    search,
    deleteItem,
    searchDocumentNo
};
