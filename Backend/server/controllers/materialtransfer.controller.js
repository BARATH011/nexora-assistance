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
const MaterialTransfer = require('../models/MaterialTransfer');
const MaterialTransferItems = require('../models/MaterialTransferItems');
const ChartAccount = require('../models/ChartAccount');
const TankerFuelTransfer = require('../models/TankerFuelTransfer');

const processStockItems = (data, id, userId) => {
  return data.items
    .filter(item => item.item_id)
    .flatMap(item => ([
      {
        bp_id: data.vendor_id,
        bp_name: data.name,
        item_id: item.item_id,
        warehouse_id: item.from_warehouse_id,
        bin_id: item.bin_id,
        document_date: data.transfer_date,
        document_due_date: data.delivery_date,
        posting_date: data.transfer_date,
        document_type: 'material_transfer',
        document_id: id,
        document_no: data.transfer_no,
        out_qty: item.quantity,
        stock_price: item.unit_price,
        created_by: userId
      },
      {
        bp_id: data.vendor_id,
        bp_name: data.name,
        item_id: item.item_id,
        warehouse_id: item.to_warehouse_id,
        bin_id: item.bin_id,
        document_date: data.transfer_date,
        document_due_date: data.delivery_date,
        posting_date: data.transfer_date,
        document_type: 'material_transfer',
        document_id: id,
        document_no: data.transfer_no,
        in_qty: item.quantity,
        stock_price: item.unit_price,
        created_by: userId
      }
    ]));
};

const createJournalEntry = async (data, id, userId, req, transaction) => {
  let debitgroupedAccounts = new Map();
  let creditgroupedAccounts = new Map();
  for (const item of data.items) {
    if (item.item_id != '') {
      let debit_accountId = item.inventory_account_id;
      if (!debitgroupedAccounts.has(debit_accountId)) {
        debitgroupedAccounts.set(debit_accountId, {
          gl_account_id: debit_accountId,
          debit: 0,
          credit: null,
          tax_amount: 0,
          gross_value: 0,
          bas_amount: 0,
          created_by: userId,
          control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
        });
      }
      let debit_account = debitgroupedAccounts.get(debit_accountId);
      debit_account.debit += item.total || 0;
      debit_account.tax_amount += item.tax_amount || 0;
      debit_account.gross_value += item.total || 0;
      debit_account.bas_amount += item.sub_total || 0;

      let credit_accountId = item.inventory_account_id;
      if (!creditgroupedAccounts.has(credit_accountId)) {
        creditgroupedAccounts.set(credit_accountId, {
          gl_account_id: credit_accountId,
          debit: null,
          credit: 0,
          tax_amount: 0,
          gross_value: 0,
          bas_amount: 0,
          created_by: userId,
          control_account_id: credit_accountId  // not vendor → gl_account_id = control_account_id
        });
      }
      let credit_account = creditgroupedAccounts.get(credit_accountId);
      credit_account.credit += item.total || 0;
      credit_account.tax_amount += item.tax_amount || 0;
      credit_account.gross_value += item.total || 0;
      credit_account.bas_amount += item.sub_total || 0;
    }
  }

  //journalData.accounting.push(...groupedAccounts.values());
  // Get next journal number
  const next_journal = await JournalEntry.getLastItem(req);
  const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

  // Prepare base journal data
  const journalData = {
    journal_no: next_journal_no,
    posting_date: data.posting_date,
    due_date: null,
    document_date: data.document_date,
    remarks: `Material Transfer - ${data.transfer_no}`,
    origin: "MT",
    origin_no: id,
    trans_no: '',
    trans_code: '',
    bp_project_id: data.bp_project_id,
    total_amount: data.total,
    is_active: 1,
    created_by: userId,
    updated_by: userId,
    accounting: [
      // {
      //   gl_account_id: 1112,
      //   debit: null,
      //   credit: data.sub_total,
      //   tax_amount: data.tax,
      //   gross_value: data.total,
      //   bas_amount: data.sub_total,
      //   created_by: userId
      // },
      ...debitgroupedAccounts.values(),
      ...creditgroupedAccounts.values()
    ]
  };
 // console.log("groupedAccounts:", groupedAccounts)
  console.log("journalData:", journalData)
  const journalEntry_id = await JournalEntry.create(journalData, req, transaction);
  if (journalEntry_id) {
    await JournalEntryAccounting.insertMultiple(journalEntry_id, journalData.accounting, userId, req, transaction);
    await MaterialTransfer.updateJournalID(id, journalEntry_id, req, transaction);
  }
};



const autocreate = async (data, userId, req, transaction) => {

  try {
console.log("data, userId,", userId);

    data.created_by = userId;

    const inv_flg = await checkInventory(data.items, req);
    if (inv_flg) {

      return {
        status: 'error',
        message: `Inventory Account not available.`
      };

    }

    // Create Material Transfer
    const materialTransfer_id = await MaterialTransfer.create(data, req, transaction);

    // Insert Material Transfer Items
    await MaterialTransferItems.insertMultiple(materialTransfer_id, data.items, userId, req, transaction);

    // Process Stock Items
    let stockItemArr = processStockItems(data, materialTransfer_id, userId, req);
    await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

    // Create Journal Entry (Fails if inventory_account_id is missing)
    const journal = await createJournalEntry(data, materialTransfer_id, userId, req, transaction);


    return { material_transfer_id: materialTransfer_id };
  } catch (error) {

    console.error("Error in autocreate:", error);
    return { status: 'error', message: error.message };
  }

};

// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       const userId = req.user.id;
//       data.created_by = userId;
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       const result = await autocreate(data, userId, req, transaction);
//       if (result.status === 'error') {
//         if (transaction) {
//           await transaction.rollback(); // Rollback on error
//           console.log('Transaction rolled back due to error.');
//         }
//         return res.status(201).json(result);
//       }
//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const materialTransfers = await MaterialTransfer.getAll(req);
//       res.status(201).json({ status: 'success', message: 'Material Transfer created successfully', data: materialTransfers });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
//     res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// };
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Create the material transfer
      const result = await autocreate(data, userId, req, transaction);
      
      if (result.status === 'error') {
        if (transaction) {
          await transaction.rollback();
          console.log('Transaction rolled back due to error.');
        }
        return res.status(201).json(result);
      }

      const transferId = result.material_transfer_id;
      
      if (!transferId) {
        throw new Error('Failed to get transfer ID from autocreate');
      }

      console.log('Transfer ID:', transferId);
      console.log('Items data:', JSON.stringify(data.items, null, 2)); // Debug log

      // Process batch transfers for each item
      if (data.items && data.items.length > 0) {
        for (const item of data.items) {
          // Get the quantity - handle both 'quantity' and 'out_qty' fields
          const qty = item.quantity || item.out_qty || 0;
          const itemId = item.item_id; // Make sure this is being read correctly
          console.log("qty");
          
          console.log(`Processing item - ID: ${itemId}, Qty: ${qty}`); // Debug log
          
          if (qty > 0 && itemId) {
            await MaterialTransfer.transferItemBatches(
              itemId,  // Pass the item_id
              qty,
              data.from_warehouse_id,
              data.to_warehouse_id,
              transferId,
              userId,
              transaction
            );
          } else {
            console.log(`Skipping item - ID: ${itemId}, Qty: ${qty}`);
          }
        }
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      
      const materialTransfers = await MaterialTransfer.getAll(req);
      res.status(201).json({ 
        status: 'success', 
        message: 'Material Transfer created successfully with batch transfers', 
        data: materialTransfers 
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error:', error.message);
    }
    console.error('Error in create transfer:', error);
    res.status(500).json({ 
      status: 'error', 
      message: error.message || "Failed to create material transfer" 
    });
  }
};

const checkInventory = async (data) => {
  let flag = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i].item_id != "") {
      if (!data[i].inventory_account_id) {
        flag = 1;
      }
    }
  }
  return flag;
}

const update = async (req, res) => {

  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      data.updated_by = userId;

      const inv_flg = await checkInventory(data.items, req);
      if (inv_flg) {

        return res.status(201).json({
          status: 'error',
          message: `Inventory Account not available.`
        });

      }

      await MaterialTransfer.update(id, data, req);
      await MaterialTransferItems.insertMultiple(id, data.items, userId, req);

      // Ensure all items have `inventory_account_id` before proceeding
      //const journal = await createJournalEntry(data, id, userId);


      const materialTransfers = await MaterialTransfer.getAll(req);

      res.status(201).json({ status: 'success', message: 'Material Transfer updated successfully', data: materialTransfers });

    });
  } catch (error) {

    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const materialTransfer = await MaterialTransfer.getAll(req);
      res.status(200).json({ status: 'success', data: materialTransfer });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const materialTransfer = await MaterialTransfer.getById(id, req);
      if (materialTransfer) {
        //  const owner = await Employee.getById(materialTransfer?.owner_id);
        const vendor = await BusinessPartner.getById(materialTransfer.vendor_id, req);
        if (vendor) {
          const contactPersons = await BPContactPerson.getByBpId(materialTransfer.vendor_id, req);
          vendor.contactPersons = contactPersons ? contactPersons : [];

        }
        materialTransfer.vendor = vendor ? vendor : { code: '', name: '' };
        const bp_project = await BpProject.getById(materialTransfer.bp_project_id, req);
        materialTransfer.bp_project = bp_project;

        const from_warehouse = await WareHouse.getById(materialTransfer.from_warehouse_id, req);
        materialTransfer.from_warehouse = from_warehouse;
        const to_warehouse = await WareHouse.getById(materialTransfer.to_warehouse_id, req);
        materialTransfer.to_warehouse = to_warehouse;
        const items = await MaterialTransferItems.getByInvoiceId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const from_warehouse_i = await WareHouse.getById(element.from_warehouse_id, req);
          element.from_warehouse = from_warehouse_i;
          const to_warehouse_i = await WareHouse.getById(element.to_warehouse_id, req);
          element.to_warehouse = to_warehouse_i;

          element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialTransfer.items = items;
        const attachments_list = await Files.getByParentId('material_receipt', id, req);
        materialTransfer.attachments_list = attachments_list;

         const journal_entry = await JournalEntry.getById(materialTransfer.journal_id, req);
        materialTransfer.journal_entry_no = journal_entry?.ref1 || '';

        if (materialTransfer.tanker_fuel_transfer_id) {
          const tanker_fuel_transfer = await TankerFuelTransfer.getById(materialTransfer.tanker_fuel_transfer_id, req);
          materialTransfer.tanker_fuel_transfer_no = tanker_fuel_transfer?.document_no || '';
        }

        res.status(200).json({ status: 'success', data: materialTransfer });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Transfer not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await MaterialTransfer.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body;
      console.log(orderIds);

      const items = await MaterialTransferItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Transfer items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const materialTransfer = await MaterialTransfer.getLastItem(req);
      let nextItem = 1;
      if (materialTransfer) {
        nextItem = materialTransfer.transfer_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await MaterialTransfer.delete(id, req);
      await MaterialTransferItems.delete(id, req);
      const result = await MaterialTransfer.getAll(req);
      res.status(200).json({ status: 'success', message: 'Material Transfer deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log(id);
      //await PurchaseEnquiry.delete(id);
      await MaterialTransferItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase invoice items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const location_list = await Location.getAll(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
        warehouse_list,
        location_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        tax_group_list,
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await MaterialTransfer.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const project = await BpProject.getById(element.bp_project_id, req);
        element.project_name = project?.name || ''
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
      const materialTransfer = await MaterialTransfer.getSearchDocumentNo(document_no, req);
      if (materialTransfer) {
        const vendor = await BusinessPartner.getById(materialTransfer.vendor_id, req);
         if (vendor) {
          const contactPersons = await BPContactPerson.getByBpId(materialTransfer.vendor_id, req);
          vendor.contactPersons = contactPersons ? contactPersons : [];

        }

        //  materialTransfer.owner = owner;
        materialTransfer.vendor = vendor;
        const bp_project = await BpProject.getById(materialTransfer.bp_project_id, req);
        materialTransfer.bp_project = bp_project;

        const from_warehouse = await WareHouse.getById(materialTransfer.from_warehouse_id, req);
        materialTransfer.from_warehouse = from_warehouse;
        const to_warehouse = await WareHouse.getById(materialTransfer.to_warehouse_id, req);
        materialTransfer.to_warehouse = to_warehouse;
        const items = await MaterialTransferItems.getByInvoiceId(materialTransfer.id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const from_warehouse_i = await WareHouse.getById(element.from_warehouse_id, req);
          element.from_warehouse = from_warehouse_i;
          const to_warehouse_i = await WareHouse.getById(element.to_warehouse_id, req);
          element.to_warehouse = to_warehouse_i;

          element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialTransfer.items = items;
        const attachments_list = await Files.getByParentId('material_transfer', materialTransfer.id, req);
        materialTransfer.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: materialTransfer });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await MaterialTransfer.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Cancel Material Transfer — refer materialreceipt.controller.js cancelEntry.
// create() moves stock OUT of from_warehouse_id and IN to to_warehouse_id for
// every item (see processStockItems above). Cancelling reverses that: insert
// the same quantity back IN to from_warehouse_id and OUT of to_warehouse_id.
// Journal reversal rows are inserted under the EXISTING journal_id — no new
// journal_entry header is created, only journal_entry_accounting gets new
// rows (same as material receipt cancel).
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      try {
        // Get transfer items for stock reversal below
        const transferItems = await MaterialTransferItems.getByInvoiceId(id, req);

        // Cancel the material transfer (status update)
        await MaterialTransfer.cancelEntry(id, userId, req);

        // Get transfer header for stock/journal reversal below
        const materialTransfer = await MaterialTransfer.getById(id, req);

        if (materialTransfer) {
          // REVERSE stock movement on cancel: create() moved stock OUT of
          // from_warehouse_id and IN to to_warehouse_id, so cancel moves it
          // back IN to from_warehouse_id and OUT of to_warehouse_id.
          let reverseStockItemArr = (transferItems || [])
            .filter(item => item.item_id && item.item_id !== '')
            .flatMap(item => ([
              {
                bp_id: materialTransfer.vendor_id,
                bp_name: materialTransfer.name,
                item_id: item.item_id,
                warehouse_id: item.from_warehouse_id,
                bin_id: item?.bin_id,
                document_date: materialTransfer.transfer_date,
                document_due_date: materialTransfer.transfer_date,
                posting_date: materialTransfer.transfer_date,
                document_type: 'material_transfer',
                document_id: id,
                document_no: materialTransfer.transfer_no,
                in_qty: item.quantity,
                stock_price: item.unit_price,
                created_by: userId
              },
              {
                bp_id: materialTransfer.vendor_id,
                bp_name: materialTransfer.name,
                item_id: item.item_id,
                warehouse_id: item.to_warehouse_id,
                bin_id: item?.bin_id,
                document_date: materialTransfer.transfer_date,
                document_due_date: materialTransfer.transfer_date,
                posting_date: materialTransfer.transfer_date,
                document_type: 'material_transfer',
                document_id: id,
                document_no: materialTransfer.transfer_no,
                out_qty: item.quantity,
                stock_price: item.unit_price,
                created_by: userId
              }
            ]));

          if (reverseStockItemArr.length > 0) {
            await Stocks.insertMultiple(reverseStockItemArr, userId, req, transaction);
          }

          // Journal reversal under the EXISTING journal_id.
          // A row that was originally credited comes back debited here,
          // and a row that was originally debited comes back credited.
          const transferJournalId = materialTransfer.journal_id || '';
          if (transferJournalId) {
            const accounting = await JournalEntryAccounting.getByParentId(transferJournalId, req);

            let debitAccount = accounting.filter(item => item.credit).map(item => ({
              gl_account_id: item?.gl_account_id,
              debit: item.credit,
              credit: null,
              debit_sc: item.credit_sc,
              credit_sc: null,
              debit_fc: item.credit_fc,
              credit_fc: null,
              tax_amount: item.tax_amount,
              gross_value: Number(item?.gross_value),
              bas_amount: Number(item?.bas_amount),
              lc_currency_id: item.lc_currency_id,
              sc_currency_id: item.sc_currency_id,
              fc_currency_id: item.fc_currency_id,
              control_account_id: item.control_account_id,
              cost_head_1_type: item.cost_head_1_type,
              cost_head_1: item.cost_head_1,
              cost_head_2_type: item.cost_head_2_type,
              cost_head_2: item.cost_head_2,
              cost_head_3_type: item.cost_head_3_type,
              cost_head_3: item.cost_head_3,
              cost_head_4_type: item.cost_head_4_type,
              cost_head_4: item.cost_head_4,
              cost_head_5_type: item.cost_head_5_type,
              cost_head_5: item.cost_head_5,
              remarks: item.remarks,
              created_by: userId
            }));

            let creditAccount = accounting.filter(item => item.debit).map(item => ({
              gl_account_id: item?.gl_account_id,
              debit: null,
              credit: item.debit,
              debit_sc: null,
              credit_sc: item.debit_sc,
              debit_fc: null,
              credit_fc: item.debit_fc,
              tax_amount: item.tax_amount,
              gross_value: Number(item?.gross_value),
              bas_amount: Number(item?.bas_amount),
              lc_currency_id: item.lc_currency_id,
              sc_currency_id: item.sc_currency_id,
              fc_currency_id: item.fc_currency_id,
              control_account_id: item.control_account_id,
              cost_head_1_type: item.cost_head_1_type,
              cost_head_1: item.cost_head_1,
              cost_head_2_type: item.cost_head_2_type,
              cost_head_2: item.cost_head_2,
              cost_head_3_type: item.cost_head_3_type,
              cost_head_3: item.cost_head_3,
              cost_head_4_type: item.cost_head_4_type,
              cost_head_4: item.cost_head_4,
              cost_head_5_type: item.cost_head_5_type,
              cost_head_5: item.cost_head_5,
              remarks: item.remarks,
              created_by: userId
            }));

            const reversalAccounting = [...debitAccount, ...creditAccount];

            const sum_of_credit = reversalAccounting.reduce((sum, item) => sum + (Number(item.credit) || 0), 0);
            const sum_of_debit = reversalAccounting.reduce((sum, item) => sum + (Number(item.debit) || 0), 0);
            const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
            if (!isBalanced) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
              });
            }

            // Same journalId passed straight through — no JournalEntry.create()
            // call, no new journal header.
            await JournalEntryAccounting.insertMultiple(transferJournalId, reversalAccounting, userId, req, transaction);
          }
        }

        await transaction.commit();

        const result = await MaterialTransfer.getAll(req);
        res.status(200).json({ status: 'success', message: 'Material Transfer cancelled successfully', data: result });
      } catch (err) {
        await transaction.rollback();
        console.error('cancelEntry rollback:', err);
        throw err;
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Close Material Transfer — simple status update, no journal/stock reversal
// (mirrors salesorder.controller.js closeEntry).
const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await MaterialTransfer.closeEntry(id, userId, req);

      const result = await MaterialTransfer.getAll(req);
      res.status(200).json({ status: 'success', message: 'Material Transfer closed successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getDropdownData,
  getByCustomerId,
  getBySelectedId,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  search,
  searchDocumentNo,
  autocreate,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry
};