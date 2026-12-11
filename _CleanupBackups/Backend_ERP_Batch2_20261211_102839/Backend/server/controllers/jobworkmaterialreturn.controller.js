
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const PurchaseOrderItems = require('../models/PurchaseOrderItems');

const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const JobworkMaterialReturn = require('../models/JobworkMaterialReturn');
const JobworkMaterialReturnItem = require('../models/JobworkMaterialReturnItem');
const ChartAccount = require('../models/ChartAccount');




const getAll = async (req, res) => {
  try {
    const billMaterials = await JobworkMaterialReturn.getAll(req);
    res.status(200).json({ status: 'success', data: billMaterials });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const JWMReturn = await JobworkMaterialReturn.getById(id, req);
    if (JWMReturn) {
        
        JWMReturn.items = await JobworkMaterialReturnItem.getJBWMReturnID(JWMReturn.id, req);
      res.status(200).json({ status: 'success', data: JWMReturn });
    } else {
      res.status(404).json({ status: 'error', message: 'JWMReturn not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getNextItem = async (req, res) => {
  try {
    console.log("🔍 Entering getNextItem function");

    await verifyToken(req, res, async () => {
      console.log("✅ Token verified");

      const { id } = req.params;
      console.log("📦 Request Params:", id);

      const nextItem = await JobworkMaterialReturn.getLastItem(req);
      console.log("📌 Next Material Return No:", nextItem);

      res.status(200).json({ status: 'success', data: nextItem });
    });

  } catch (error) {
    console.error("❌ Error in getNextItem:", error.message);
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);
     
 
      const id = await JobworkMaterialReturn.create(data, req);
      if (id) {
      const result2 =await JobworkMaterialReturnItem.insertOrUpdateMultiple(id, data.items,req,userId)
      }
      const JWMReturn = await JobworkMaterialReturn.getAll(req);
      res.status(201).json({ status: 'success', id, message: 'BillMaterial created successfully', data: JWMReturn });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await JobworkMaterialReturn.getAllSearch(dataFilter, req);
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                const item_details = await JobworkMaterialReturnItem.getById(element.item_id, req);
                //element.item_name = item_details.item_name;
            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}
// const getNextItem = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const nextItem = await JobworkMaterialReturn.getLastItem(req);
//       // let nextItem = 1;
//       // if (salesOrder) {
//       //   nextItem = salesOrder.order_no + 1;
//       // }


//       res.status(200).json({ status: 'success', data: nextItem });

//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware

    //   const existingBillMaterial = await BillMaterial.getByCode(data.code);
    //   if (existingBillMaterial && existingBillMaterial.id !== parseInt(id)) {
    //     return res.status(201).json({
    //       status: 'error',
    //       message: `BillMaterial with code '${data.code}' already exists.`
    //     });
    //   }
 
      await JobworkMaterialReturn.update(id, data, req);
      if(data.items)
      {
        await JobworkMaterialReturnItem.insertOrUpdateMultiple(id, data.items, req,user_id)
      }
      const billMaterials = await JobworkMaterialReturn.getAll(req);
      res.status(201).json({ status: 'success', message: 'BillMaterial updated successfully', data: billMaterials });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



module.exports = {
  create,
  getAll,
//   getDropdownData,
//   getByCustomerId,
//   getBySelectedId,

  getById,
  update,
//   deleteP,
//   deleteItem,
 getNextItem,
  search,
//   searchDocumentNo,
//   getFirstLastNextPrevDocumentNo
};
