
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const  sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const PurchaseQuotationItems = require('../models/PurchaseQuotationItems');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const PurchaseQuotation = require('../models/PurchaseQuotation');
const PurchaseComparequoteItems = require('../models/PurchaseComparequoteItems');
const PurchaseComparequote = require('../models/PurchaseComparequote');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
 

const GlAccountDetermination = require('../models/GlAccountDetermination'); // path to your model

const create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataModel = req.body; // the Angular form model
            const userId = req.user.id;

            // Optional: you can add created_by / updated_by fields in each item if needed
            for (const tab of ['sales', 'purchasing', 'general', 'inventory', 'resources', 'wipmapping']) {
                if (dataModel[tab]) {
                    dataModel[tab] = dataModel[tab].map(item => ({
                        ...item,
                        created_by: userId,
                        updated_by: userId
                    }));
                }
            }

            // Call the model function to insert or update
            const result = await GlAccountDetermination.insertOrUpdateMultiple(dataModel, req);

            // Optionally fetch updated data to return
            // const allData = await GlAccountDetermination.getAll(req);

            res.status(200).json({
                status: 'success',
                message: 'GL Account Determination saved successfully',
                // data: allData
            });
        });
    } catch (error) {
        console.error('Error in GL Determination controller:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to save GL Account Determination',
            error: error.message
        });
    }
};


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const journalEntry = await GlAccountDetermination.getAll(req);
        res.status(200).json({ status: 'success', data: journalEntry });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getYear = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const journalEntry = await GlAccountDetermination.getYear(req);
        res.status(200).json({ status: 'success', data: journalEntry });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getById = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//         const { id } = req.params;
//         const salesOrder = await JournalEntry.getById(id, req);
//         const bp_project = await BpProject.getById(salesOrder.bp_project_id, req);
//         salesOrder.bp_project = bp_project;
//         const items = await JournalEntryAccounting.getByParentId(id, req);
//         for (let index = 0; index < items.length; index++) {
//             const element = items[index];
            
//             if(element.remarks == "vendor")
//             {
//                 const accounts = await BusinessPartner.getById(element.gl_account_id, req);
//                 let account_no = accounts?.code;
//                 let account_name = accounts?.name;
//                 element.account_no = account_no;
//                 element.account_name = account_name;
//             }
           
//         }
//         salesOrder.items = items;
        
//         if (salesOrder) {
//         res.status(200).json({ status: 'success', data: salesOrder });
//         } else {
//         res.status(404).json({ status: 'error', message: 'Purchase Order not found' });
//         }
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


// const getNextItem = async (req, res) => {
//     try {
//       await verifyToken(req, res, async () => {
//           const { id } = req.params;
//           const salesOrder = await JournalEntry.getLastItem( req);
//           let nextItem = 1;
//           if (salesOrder) {
//            nextItem =  salesOrder.journal_no+1;
//           }
         
          
//           res.status(200).json({ status: 'success', data: nextItem });
          
//       });
//     } catch (error) {
//       res.status(500).json({ status: 'error', message: error.message });
//     }
//   };
 
// const deleteP = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//     const { id } = req.params;
//     await PurchaseOrder.delete(id, req);
//     await PurchaseOrderItems.delete(id, req);
//     const result = await PurchaseOrder.getAll(req);
//     res.status(200).json({ status: 'success', message: 'Purchase Order deleted successfully', data:result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

// const deleteItem = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//     const { id } = req.params;
//     console.log(id);
//     //await PurchaseEnquiry.delete(id);
//     await PurchaseOrderItems.delete(id, req);
//     res.status(200).json({ status: 'success', message: 'Purchase order items deleted successfully' });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


 

// const getByCustomerId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//         const salesOrder = await PurchaseOrder.getByCustomerId(id, req);
//         res.status(200).json({ status: 'success', data: salesOrder });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

// const getBySelectedId = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//         const orderIds = req.body;
//         console.log(orderIds);
        
//         const items = await PurchaseOrderItems.getBySelectedId(orderIds, req);
        
//         if (items) {
//         res.status(200).json({ status: 'success', data: items });
//         } else {
//         res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
//         }
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

// const update = async (req, res) => {
//     try {
//       await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware
//       const result = await JournalEntry.update(id, data, req);
//         const result2 = await JournalEntryAccounting.insertMultiple(id, data.items, userId, req);
        
      
//       const result1 = await JournalEntry.getAll(req);
//       res.status(201).json({ status: 'success', message: 'Journal entry updated successfully', data: result1});
//       });
//     } catch (error) {
//       res.status(500).json({ status: 'error', message: error.message });
//     }
//   };

// Function to add one month to a date
function addOneMonthToDate(date) {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + 1);
  return newDate;
}

// Function to format a date as 'YYYY-MM-DD'
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-based, so we add 1
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// const search = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const dataFilter = req.body;
//       const data = await JournalEntry.getAllSearch(dataFilter, req);
//       res.status(200).json({ status: 'success', data: data });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// }

module.exports = {
   create,
//   getDropdownData,
//   getBySelectedId,
//   getByCustomerId,
  getAll,
  getYear,
//   getById,
//    update,
//   deleteP,
//   deleteItem,
//   getNextItem,
//   search,
};
