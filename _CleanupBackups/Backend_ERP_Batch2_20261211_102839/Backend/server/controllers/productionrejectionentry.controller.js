const { promisify } = require('util');
const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const productionrejectionentry = require('../models/productionrejectionentry');
const productionrejectionentryItem = require('../models/productionrejectionentryItem');

const Employee = require('../models/Employee');
const Files = require('../models/Files');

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


                const id = await productionrejectionentry.create(data, req, request);
                console.log("id", id);


                if (id) {
                    await productionrejectionentryItem.insertOrUpdateMultiple(id, data.items, userId, req, request);
                    //await WorkOrderItem.updateRemainingQty(data.items, userId, req, transaction);
                }

                await transaction.commit();

                const result = await getAllSearchDetails(req);
                return res.status(201).json({
                    status: 'success',
                    message: 'productionrejectionentry created successfully',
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
            const productionrejectionentry = await productionrejectionentry.getAll(req);
            res.status(200).json({ status: 'success', data: productionrejectionentry });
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

      // ✅ If Add page or invalid ID, just return an empty template object
      if (!id || isNaN(id)) {
        return res.status(200).json({
          status: 'success',
          data: { id: null, items: [] } // default empty object
        });
      }

      // ✅ Otherwise fetch by ID
      const productionRejectionEntry = await productionrejectionentry.getById(Number(id), req);

      if (!productionRejectionEntry) {
        return res.status(404).json({ status: 'error', message: 'Rejection entry not found' });
      }

      // ✅ Only fetch items if entry exists
      productionRejectionEntry.items = await productionrejectionentryItem.getByRejectionId(
        productionRejectionEntry.id,
        req
      );

      res.status(200).json({ status: 'success', data: productionRejectionEntry });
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

            await productionrejectionentry.update(id, data, req);
            if (data.items) {
                await productionrejectionentryItem.insertOrUpdateMultiple(id, data.items, userId, req);
                // await WorkOrderItem.updateRemainingQty(data.items, userId, req)
            }

            const result = await getAllSearchDetails(req);
            res.status(201).json({ status: 'success', message: 'productionrejectionentry updated successfully', data: result });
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
            await productionrejectionentry.delete(id, req);
            res.status(200).json({ status: 'success', message: 'productionrejectionentry deleted successfully' });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// Get Next Production Indent Number
const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastrow = await productionrejectionentry.getLastItem(req);
            console.log('Last Row:', lastrow);

            let nextItemNo = 1;
            if (lastrow) {
                nextItemNo = parseInt(lastrow.id) + 1;
            }

            console.log('Next Item No:', nextItemNo); // ✅ Debug
            res.status(200).json({ status: 'success', data: nextItemNo });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};




// Search Production Indents
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await productionrejectionentry.getAllSearch(dataFilter, req);
            res.status(200).json({ status: 'success', data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// const getByIndentId = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const { id } = req.params;
//             const productionrejectionentry = await productionrejectionentry.getByIndentId(id, req);
//             // if (productionrejectionentry.length > 0) {
//             //   for (let index = 0; index < productionrejectionentry.length; index++) {
//             //     const element = productionrejectionentry[index];
//             //     element.locations = await Location.getById(element.location_id);
//             //     element.suppliers = await BusinessPartner.getById(element.supplier_id);
//             //   }
//             // }
//             res.status(200).json({ status: 'success', data: productionrejectionentry });
//         });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };

// Get all BillMaterials
const findAll = async (req, res) => {
    try {
        const pIndentItem = await productionrejectionentryItem.getAll(req);
        res.status(200).json({ status: 'success', data: pIndentItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

// const getPIndentDetails = async (req, res) => {
//     try {

//         const { id, wo_id } = req.params;
//         const pIndentItem = await productionrejectionentryItem.getPIndentDetails(id, wo_id, req);
//         res.status(200).json({ status: 'success', data: pIndentItem });
//     } catch (error) {
//         res.status(500).json({ status: 'error', message: error.message });
//     }
// };


const findItems = async (req, res) => {
    try {
        const data = req.body;
        const pIndentItem = await productionrejectionentryItem.findItems(data, req);
        res.status(200).json({ status: 'success', data: pIndentItem });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

//getItemDetails



const getItemDetails = async (req, res) => {
    try {
        const data = req.body;
        const woItem = await productionrejectionentryItem.getItemDetails(data, req);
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

    const data = await productionrejectionentry.getAllSearch(dataFilter, req);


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
    //getByIndentId,
    findAll,
    findItems,
    getItemDetails,
   // getPIndentDetails
};
