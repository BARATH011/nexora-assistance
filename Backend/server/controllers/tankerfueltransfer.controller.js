const { verifyToken } = require('../middleware/authJwt');
const Employee = require('../models/Employee');
const Items = require('../models/Items');
const Location = require('../models/Location');
const sql = require('mssql');
//const materialissueController = require('../controllers/materialissue.controller');
const materialtransferController = require('../controllers/materialtransfer.controller');

const VehicleCategory = require('../models/VehicleCategory');
const Vehicles = require('../models/Vehicles');

const itemsController = require('../controllers/items.controller');
const TankerFuelTransfer = require('../models/TankerFuelTransfer');
const TankerFuelTransferItems = require('../models/TankerFuelTransferItems');
const MaterialIssue = require('../models/MaterialIssue');
const MaterialTransfer = require('../models/MaterialTransfer');

// Create a new TankerFuelTransfer
const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware

            // Create the new shift
            const id = await TankerFuelTransfer.insertOrUpdate(data, user_id, req);
            if (id) {
                await TankerFuelTransferItems.insertOrUpdateMultiple(id, data.items, user_id, req);
            }
            const activity = await getAllDetails(req);

            // Send the response
            res.status(201).json({ status: 'success', id, message: 'Tanker Fuel transfered successfully', data: activity });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllDetails = async (req, res) => {
    const activity = await TankerFuelTransfer.getAll(req);
    for (let index = 0; index < activity.length; index++) {
        const element = activity[index];
        // const category = await VehicleCategory.getById(element.category_id);
        // element.category = category;
        const location = await Location.getById(element.location_id, req);
        element.location = location;

    }
    return activity;
}
// Get all TankerFuelTransfers
const getAll = async (req, res) => {
    try {

        const activity = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: activity });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get TankerFuelTransfer by ID
const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const shift = await TankerFuelTransfer.getById(id, req);
        if (shift) {

            const mainitems = await Items.getById(shift.item_id, req);
            shift.item_no = mainitems.item_no;


            const preparedBy = await Employee.getById(shift.prepared_by, req);
            shift.preparedBy = preparedBy;

            const approvedBy = await Employee.getById(shift.approved_by, req);
            shift.approvedBy = approvedBy


            const material_transfer = await MaterialTransfer.getById(shift.material_issue_id, req);
            if (material_transfer) {
                shift.material_transfer_no = material_transfer.transfer_no;
            }

            // const mplan = await MaintenancePlan.getById(shift.mplan_id)
            // shift.mplan = mplan;
            // const pmchecklist = await PMChecklist.getById(shift.checklist_id)
            // shift.checklist = pmchecklist;


            const items = await TankerFuelTransferItems.getByParentId(shift.id, req);


            shift.items = items;

            res.status(200).json({ status: 'success', data: shift });
        } else {
            res.status(404).json({ status: 'error', message: 'TankerFuelTransfer not found' });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Update a TankerFuelTransfer by ID
const update = async (req, res) => {
    let transaction; // Declare a transaction object
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            const user_id = req.user.id; // Assuming you have user authentication middleware
            const pool = await sql.connect(); // Ensure you have a connection pool
            transaction = new sql.Transaction(pool);
            await transaction.begin(); // Begin transaction
            let materialIssueData = {}
            await TankerFuelTransfer.insertOrUpdate(data, user_id, req);
            if (data.id) {

                await TankerFuelTransferItems.insertOrUpdateMultiple(data.id, data.items, user_id, req);
               
                if (data.approved_status == "Yes" && data.stock_posting_flg == 1 && data.remaining_qty >=0 ) {
                    const materialIssue = await MaterialTransfer.getLastItem(req);
                    let transfer_no = 1;
                    if (materialIssue) {
                        transfer_no = materialIssue.transfer_no + 1;
                    }
                    var itemDetails = await itemsController.getItemDetailsById(data.item_id, req);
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
                    if(inventory_account_id == "")
                    {
                        throw new Error("Inventory Account not available.")
                        return;
                    }
                    let total = (data.total_qty * item_cost);
                    materialIssueData = {
                        'transfer_no': transfer_no,
                        'status': 'Closed',
                        'transfer_date': data.document_date,
                        //'issue_type': 'Fuel Distribution',
                        'delivery_date': data.document_date,
                        'document_date': data.document_date,
                        'name': '',
                        'price_list_id': '',
                        'ref1': '',
                        'ref2': '',
                        'sub_total': total,
                        'total': total,
                        'remarks': 'Automatically material transfer in Tanker Fuel Transfer',
                        'journal_remarks': 'Automatically material transfer in Tanker Fuel Transfer',
                        'is_active': 1,
                        'created_by': user_id,
                        'bp_project_id': '',
                        'tanker_fuel_transfer_id': data.id,
                        'items': []
                    }
                    let itemsDetails = data.items;
                    if (itemsDetails) {
                        for (let index = 0; index < itemsDetails.length; index++) {
                            const element = itemsDetails[index];
                            if (element.vehicle_id) {
                                let stotal = (element.quantity * item_cost);
                                let tankerItems = {
                                    'item_id': data.item_id,
                                    'quantity': element.quantity,
                                    'from_warehouse_id': data.warehouse_id, 
                                    'to_warehouse_id': element.warehouse_id,
                                    'unit_price': item_cost,
                                    'sub_total': stotal,
                                    'total': stotal,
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
                                    //'bp_project_id': data.bp_project_id,

                                }
                                materialIssueData.items.push(tankerItems);
                                await Vehicles.updateDriverByVehicleId(element.vehicle_id, element.driver_name,   user_id, req);
              
                            }

                        }
                    }


                    if (materialIssueData) {
                        const material_transfer = await materialtransferController.autocreate(materialIssueData, user_id, req);
                        console.log("material_transfer:", material_transfer)
                        if (material_transfer) {
                            console.log("material_transfer:", material_transfer)
                            await TankerFuelTransfer.updateMaterialIssueNo(data.id, material_transfer.material_transfer_id, req)
                        }
                    }
                }
            }
            //const activity = await TankerFuelTransfer.getAll();
            const activity = await getAllDetails(req);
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

// Delete a TankerFuelTransfer by ID
const deleteTankerFuelTransfer = async (req, res) => {
    try {
        const { id } = req.params;
        await TankerFuelTransfer.delete(id, req);
        res.status(200).json({ status: 'success', message: 'TankerFuelTransfer deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        await TankerFuelTransferItems.delete(id, req);
        res.status(200).json({ status: 'success', message: 'TankerFuelTransfer Item deleted successfully' });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const salesOrder = await TankerFuelTransfer.getLastItem(req);
            let nextItem = 1;
            if (salesOrder) {
                nextItem = parseInt(salesOrder.document_no) + 1;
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
            const data = await TankerFuelTransfer.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const location = await Location.getById(element.location_id, req);
                element.location = location;
                //const category = await VehicleCategory.getById(element.category_id);
                // element.category = category;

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
            const shift = await TankerFuelTransfer.getSearchDocumentNo(document_no, req);
            if (shift) {
                const mainitems = await Items.getById(shift.item_id, req);
                if (mainitems) {
                    shift.item_no = mainitems.item_no;
                }

                const preparedBy = await Employee.getById(shift.prepared_by, req);
                shift.preparedBy = preparedBy;

                // const approvedBy = await Employee.getById(shift.approved_by);
                // shift.approvedBy = approvedBy


                // const material_issue = await MaterialIssue.getById(shift.material_issue_id);
                // if (material_issue) {
                //     shift.material_issue_no = material_issue.issue_no;
                // }


                const items = await TankerFuelTransferItems.getByParentId(shift.id, req);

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
    deleteTankerFuelTransfer,
    getNextItem,
    search,
    deleteItem,
    searchDocumentNo
};
