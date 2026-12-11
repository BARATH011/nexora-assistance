const { verifyToken } = require('../middleware/authJwt');
const CostCenter = require('../models/CostCenter');
const OutgoingPayments = require('../models/OutgoingPayments');
const OutgoingPaymentsItems = require('../models/OutgoingPaymentsItems');
const Items = require('../models/Items');
const Files = require('../models/Files');
const PaymentTerm = require('../models/PaymentTerm');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const TaxGroups = require('../models/TaxGroups');
const UomGroup = require('../models/UomGroup');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const BusinessPartner = require('../models/BusinessPartner');
const BPContactPerson = require('../models/BPContactPerson');
const BpProject = require('../models/BpProject');
const PaymentMeans = require('../models/PaymentMeans');
const ChartAccount = require('../models/ChartAccount');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const PurchaseAdvancepay = require('../models/PurchaseAdvancepay');
const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const SalesCredit = require('../models/SalesCredit');
const CostProfitCenter = require('../models/CostProfitCenter');
const DocumentNumbering = require('../models/DocumentNumbering')



// Create a new outgoing payment record
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      // if (!data.branch_id || !data.sales_emp_id) {
      //     return res.status(200).json({
      //     status: 'error',
      //     message: 'Branch and Sales Employee are required.'
      //   });
      // }
      // Branch is required at header level only when no document/account line carries its own branch
      const activeLines = (data.items || []).filter(i =>
        data.bp_type == 3 ? i.gl_account_id : i.is_selected
      );
      const allLinesHaveBranch = activeLines.length > 0 && activeLines.every(i => i.branch_id);

      if ((!data.branch_id && !allLinesHaveBranch) || !data.sales_emp_id) {
        return res.status(200).json({
          status: 'error',
          message: 'Branch and Sales Employee are required.'
        });
      }
      if (!data.branch_id) {
        data.branch_id = null; // header branch left empty, line branches are used instead
      }
      const userId = req.user.id;
      data.created_by = userId;
      data.created_at = new Date();
      data.updated_at = new Date();

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      const nextItem = await DocumentNumbering.getByDocIdType(52, null, req);
      if (nextItem) {
        data.outgoing_no = nextItem;
      }
      // Insert the outgoing payment record
      const outgoingPaymentId = await OutgoingPayments.create(data, req, transaction);
      if (data.bp_type != 3) {
        // Insert outgoing payment items if present
        if (data.items && data.items.length > 0) {
          for (const item of data.items) {
            if (item.is_selected) {
              item.outgoing_payment_id = outgoingPaymentId;
              item.created_by = userId;
              item.created_at = new Date();
              await OutgoingPaymentsItems.create(item, req, transaction);

              if (item.document_type == "PI") {
                await PurchaseInvoice.updatePayments(item, req, transaction);
              }
              else if (item.document_type == "APAP") {
                await PurchaseAdvancepay.updatePayments(item, req, transaction);
              }
              else if (item.document_type == "SCM") {

                await SalesCredit.updatePayments(item, req, transaction);

                // Refresh reconcile flags after the payment has been applied to the credit memo
                await new sql.Request(transaction)
                  .input('credit_no', sql.NVarChar, String(item.document_no))
                  .query(`
                    UPDATE scm
                    SET is_reconciled = CASE WHEN c.remaining <= 0.001 THEN 1 ELSE 0 END,
                        remaining_reconcile_amount = CASE WHEN c.remaining > 0.001 THEN c.remaining ELSE 0 END
                    FROM sales_creditmemo scm
                    CROSS APPLY (
                      SELECT ISNULL(scm.balance_amount, ISNULL(scm.total, 0) - ISNULL(scm.paid_amount, 0)) AS remaining
                    ) c
                    WHERE scm.credit_no = @credit_no
                  `);
              }
              else if (item.document_type == "PCM") {
                item.total_payment = item.total_payment * -1;
                console.log("item.total_payment:", item.total_payment)
                item.balance_due = item.balance_due * -1;
                console.log("item.balance_due:", item.balance_due)
                await PurchaseCreditmemo.updatePayments(item, req, transaction);
              }
            }
          }
        }
      }
      else {
        await OutgoingPaymentsItems.insertOrUpdateMultiple(outgoingPaymentId, data.items, req, transaction);
      }

      // In outgoingpayment.controller.js - update the PaymentMeans.insertOrUpdate call
      if (data.payment_means) {
        // Pass the necessary parent data along with payment_means
        const paymentMeansData = {
          ...data.payment_means,
          parentData: {
            vendor_id: data.vendor_id,
            reference: data.reference,
            transaction_no: data.transaction_no,
            posting_date: data.posting_date,
            due_date: data.due_date,
            // Add bank_gl_account_id if available in outgoing payment data
            //bank_gl_account_id: data.bank_gl_account_id || null
          }
        };
        await PaymentMeans.insertOrUpdate("outgoing_payments", outgoingPaymentId, paymentMeansData, userId, req, transaction);
      }

      if (outgoingPaymentId) {
        // Get next journal number
        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

        // Fetch vendor BP → accounts_receivable_id as control_account_id for vendor line
        const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
        const vendorControlAccount = vendorBP?.accounts_receivable_id || null;
        // Journal entry start
        const journalData = {
          journal_no: next_journal_no,
          posting_date: data.posting_date,
          due_date: data.due_date,
          document_date: data.document_date,
          remarks: `Outgoing Payments - ${data.vendor_id}`,
          origin: "OP",
          origin_no: outgoingPaymentId,
          trans_no: '',
          trans_code: '',
          bp_project_id: data.bp_project_id,
          total_amount: data?.total_amount,
          is_active: 1,
          created_by: userId,
          updated_by: userId,
          accounting: []
        };
        // Credit account entry ----- cheque details
        let credit_gl_account_id = data.payment_means?.check_gl_account_id;
        let check_details = data.payment_means?.check_details?.filter(item => item.amount) || [];

        console.log("check_details:", check_details);

        if (check_details.length > 0) {
          let creditAccount = check_details.map(item => ({
            gl_account_id: item?.bank_gl_account_id || credit_gl_account_id,
            debit: null,
            credit: Number(item?.amount),
            tax_amount: null,
            gross_value: Number(item?.amount),
            bas_amount: Number(item?.amount),
            remarks: 'Cheque',
            created_by: userId,
            control_account_id: item?.bank_gl_account_id || credit_gl_account_id  // not vendor → gl_account_id = control_account_id
          }));

          journalData.accounting.push(...creditAccount); // Spread to avoid nested arrays
        }
        // Credit account entry ----- bank transfer
        let bank_transfer_gl_account_id = data.payment_means?.bank_transfer_gl_account_id
        let bank_transfer_total = data.payment_means?.bank_transfer_total;
        if (bank_transfer_gl_account_id) {
          let creditAccount1 = {
            gl_account_id: bank_transfer_gl_account_id,
            debit: null,
            credit: bank_transfer_total,
            tax_amount: null,
            gross_value: bank_transfer_total,
            bas_amount: bank_transfer_total,
            remarks: 'Bank Transfer',
            created_by: userId,
            control_account_id: bank_transfer_gl_account_id  // not vendor → gl_account_id = control_account_id
          };
          journalData.accounting.push(creditAccount1);
        }
        // Credit account entry ----- Cash
        let cash_gl_account_id = data.payment_means?.cash_gl_account_id
        let cash_total = data.payment_means?.cash_total;
        if (cash_gl_account_id) {
          let creditAccount2 = {
            gl_account_id: cash_gl_account_id,
            debit: null,
            credit: cash_total,
            tax_amount: null,
            gross_value: cash_total,
            bas_amount: cash_total,
            remarks: 'Cash',
            created_by: userId,
            control_account_id: cash_gl_account_id  // not vendor → gl_account_id = control_account_id
          };
          journalData.accounting.push(creditAccount2);
        }


        let total_amount = data.total_amount;
        let payment_on_account = data.payment_on_account;
        if (payment_on_account) {
          let payment_amount = data.payment_amount;
          total_amount = parseFloat(payment_amount);

        }

        // Debit account entry
        if (data.bp_type != 3) {
          const debitAccount = {
            gl_account_id: data.vendor_id,
            debit: total_amount,
            credit: null,
            tax_amount: null,
            gross_value: total_amount,
            bas_amount: total_amount,
            remarks: 'vendor',
            created_by: userId,
            control_account_id: vendorControlAccount  // remarks=vendor → accounts_receivable_id
          };
          journalData.accounting.push(debitAccount);
        }
        // else {
        //   let items_details = data.items?.filter(item => item.gl_account_id) || [];

        //   let debitAccount = items_details.map(item => ({
        //     gl_account_id: item?.gl_account_id,
        //     debit: Number(item?.total_payment),
        //     credit: null,
        //     tax_amount: null,
        //     gross_value: Number(item?.total_payment),
        //     bas_amount: Number(item?.total_payment),
        //     remarks: 'Account',
        //     created_by: userId
        //   }));

        //   journalData.accounting.push(...debitAccount); // Spread to avoid nested arrays
        // }
        else {
          let items_details = data.items?.filter(item => item.gl_account_id) || [];

          for (const element of items_details) {
            // Extract cost head details
            const {
              cost_head_1_type,
              cost_head_1,
              cost_head_2_type,
              cost_head_2,
              cost_head_3_type,
              cost_head_3,
              cost_head_4_type,
              cost_head_4,
              cost_head_5_type,
              cost_head_5,
              gl_account_id,
              total_payment
            } = element;

            // 🔹 Fetch cost head type objects from DB
            const [
              headType1,
              headType2,
              headType3,
              headType4,
              headType5
            ] = await Promise.all([
              CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
              CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
              CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
              CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
              CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
            ]);

            // Collect all heads
            const heads = [
              [cost_head_1_type, cost_head_1, headType1],
              [cost_head_2_type, cost_head_2, headType2],
              [cost_head_3_type, cost_head_3, headType3],
              [cost_head_4_type, cost_head_4, headType4],
              [cost_head_5_type, cost_head_5, headType5],
            ];

            // 🔹 Get ledger account info
            const ledger = await ChartAccount.getLedgerById(gl_account_id, req);
            const ledgerName = ledger?.account_name;

            // Determine Cost vs Profit Center requirement
            const requiredType =
              (ledgerName !== "Assets" &&
                ledgerName !== "Liabilities" &&
                ledgerName !== "Capital and Reserves")
                ? "Cost Center"
                : "Profit Center";

            // 🔹 Filter valid heads
            const validHeads = heads.map(([type, head, obj]) => {
              return (obj?.cost_type === requiredType || obj?.cost_type === "Both")
                ? { type, head }
                : { type: null, head: null };
            });

            // 🔹 Build journal line with cost heads
            const debitLine = {
              gl_account_id,
              debit: Number(total_payment),
              credit: null,
              tax_amount: null,
              gross_value: Number(total_payment),
              bas_amount: Number(total_payment),
              remarks: 'Account',
              created_by: userId,
              cost_head_1_type: validHeads[0].type,
              cost_head_1: validHeads[0].head,
              cost_head_2_type: validHeads[1].type,
              cost_head_2: validHeads[1].head,
              cost_head_3_type: validHeads[2].type,
              cost_head_3: validHeads[2].head,
              cost_head_4_type: validHeads[3].type,
              cost_head_4: validHeads[3].head,
              cost_head_5_type: validHeads[4].type,
              cost_head_5: validHeads[4].head,
              control_account_id: gl_account_id  // not vendor → gl_account_id = control_account_id
            };

            // Push into journal array
            journalData.accounting.push(debitLine);
          }
        }


        if (payment_on_account) {
          let payment_amount = data.payment_amount;


          let bank_charges_gl_account_id = data.payment_means.bank_charges_gl_account_id;
          let bank_charges_amount = data.payment_means.bank_charges_amount;
          //Bank charges 
          let bc_creditAccount = {
            gl_account_id: bank_charges_gl_account_id,
            debit: null,
            credit: Number(bank_charges_amount),
            tax_amount: null,
            gross_value: Number(bank_charges_amount),
            bas_amount: Number(bank_charges_amount),
            remarks: 'Bank Charges',
            created_by: userId,
            control_account_id: bank_charges_gl_account_id  // not vendor → gl_account_id = control_account_id
          };

          journalData.accounting.push(bc_creditAccount); // Spread to avoid nested arrays
        }

        console.log("journalData.accounting:", journalData.accounting)

        const sum_of_credit = journalData.accounting.reduce((sum, item) => {
          return sum + (Number(item.credit) || 0);
        }, 0);

        const sum_of_debit = journalData.accounting.reduce((sum, item) => {
          return sum + (Number(item.debit) || 0);
        }, 0);
        console.log("journalData.sum_of_credit:", sum_of_credit)
        console.log("journalData.sum_of_debit:", sum_of_debit)
        // Compare with tolerance for floating-point errors
        const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
        if (!isBalanced) {
          await transaction.rollback();
          return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
            status: 'error',
            message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
          });
        }

        const journalId = await JournalEntry.create(journalData, req, transaction);
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

        await OutgoingPayments.updateJournalID(outgoingPaymentId, journalId, req, transaction);
      }

      if (outgoingPaymentId) {
        //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(52, null, req, transaction);
      }
      // Set reconcile flags for the new outgoing payment
      if (outgoingPaymentId) {
        await new sql.Request(transaction)
          .input('op_id', sql.Int, outgoingPaymentId)
          .query(`
            UPDATE op
            SET is_reconciled = CASE WHEN c.reconciled >= ISNULL(op.total_amount,0) - 0.001 THEN 1 ELSE 0 END,
                remaining_reconcile_amount = CASE WHEN ISNULL(op.total_amount,0) - c.reconciled > 0.001
                                                  THEN ISNULL(op.total_amount,0) - c.reconciled ELSE 0 END
            FROM outgoing_payments op
            CROSS APPLY (
              SELECT CASE WHEN ISNULL(op.payment_on_account, 0) = 1
                          THEN 0
                          ELSE ISNULL(op.applied_amount, 0) END AS reconciled
            ) c
            WHERE op.id = @op_id
          `);
      }

      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');

      // const result = await OutgoingPayments.getAll(req);
      const result = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Outgoing Payment created successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Adds name / gl_account / gl_account_name to rows (same logic as the search function)
const enrichOutgoingRows = async (results, req) => {
  const records = results?.records || results?.data || results;
  if (!Array.isArray(records)) return results;

  await Promise.all(records.map(async (row) => {
    try {
      const payment_means = await PaymentMeans.getByBaseId('outgoing_payments', row.id, req);
      const gl_account_id =
        payment_means?.cash_gl_account_id ||
        payment_means?.bank_transfer_gl_account_id ||
        payment_means?.check_gl_account_id ||
        null;

      if (gl_account_id) {
        const chartAccount = await ChartAccount.getById(gl_account_id, req);
        row.gl_account = chartAccount?.account_no || '';
        row.gl_account_name = chartAccount?.account_name || '';
      } else {
        row.gl_account = null;
        row.gl_account_name = '';
      }

      if (row.bp_type == 3) {
        const items = await OutgoingPaymentsItems.getByParentId(row.id, req);
        if (items && items.length > 0) {
          const nameParts = await Promise.all(items
            .filter(item => item.gl_account_id)
            .map(async (item) => {
              const itemAccount = await ChartAccount.getById(item.gl_account_id, req);
              const accNo = itemAccount?.account_no || '';
              const accName = itemAccount?.account_name || '';
              return accName ? `${accNo} - ${accName}` : accNo;
            }));
          row.name = nameParts.join(', ');
        } else {
          row.name = '';
        }
      } else {
        if (row.vendor_id) {
          const vendor = await BusinessPartner.getById(row.vendor_id, req);
          row.name = vendor?.name || vendor?.bp_name || '';
        } else {
          row.name = row.name || '';
        }
      }
    } catch (innerErr) {
      console.error('Error enriching row id:', row.id, innerErr);
      row.gl_account = row.gl_account ?? null;
      row.gl_account_name = row.gl_account_name ?? '';
      row.name = row.name ?? '';
    }
  }));

  return results;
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

  const data = await OutgoingPayments.getAllSearch(dataFilter, req);
  await enrichOutgoingRows(data, req);
  // for (let index = 0; index < data.records.length; index++) {
  //     const element = data.records[index];
  //   //  element.locations = await Location.getById(element.location_id, req);
  //     const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //     element.company_name = company?.company_name || ''
  // }
  console.log("data:", data);
  return data;
}

// Get all outgoing payments
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const outgoingPayments = await OutgoingPayments.getAll(req);
      res.status(200).json({ status: 'success', data: outgoingPayments });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get outgoing payment by ID
const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const outgoingPayment = await OutgoingPayments.getById(id, req);

      if (!outgoingPayment) {
        return res.status(404).json({ status: 'error', message: 'Outgoing Payment not found' });
      }
      if (outgoingPayment.vendor_id) {
        const vendor = await BusinessPartner.getById(outgoingPayment.vendor_id, req);

        const contactPersons = await BPContactPerson.getByBpId(outgoingPayment.vendor_id, req);

        vendor.contactPersons = contactPersons;
        outgoingPayment.vendor = vendor;
      }
      const bp_project = await BpProject.getById(outgoingPayment.bp_project_id, req);

      outgoingPayment.bp_project = bp_project;
      // Fetch related outgoing payment items
      const items = await OutgoingPaymentsItems.getByParentId(id, req);
      if (outgoingPayment.bp_type == 3) {
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
        }
      }
      outgoingPayment.items = items;

      const payment_means = await PaymentMeans.getByBaseId("outgoing_payments", id, req);
      if (payment_means) {
        payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
        payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
        payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
        payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
        payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
      }
      outgoingPayment.payment_means = payment_means;

      outgoingPayment.attachments_list = await Files.getByParentId('outgoing_payments', id, req);
      res.status(200).json({ status: 'success', data: outgoingPayment });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseRequest = await OutgoingPayments.getLastItem(req);
      let nextItem = 1;
      if (purchaseRequest) {
        nextItem = parseInt(purchaseRequest.outgoing_no) + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update an outgoing payment record
// const update = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       const userId = req.user.id;
//       data.updated_by = userId;
//       data.updated_at = new Date();

//       await OutgoingPayments.update(id, data, req);

//       // Update outgoing payment items
//       if (data.items && data.items.length > 0) {
//         // Delete existing items
//         await OutgoingPaymentsItems.deleteByPaymentId(id, req);

//         // Insert new items
//         for (const item of data.items) {
//           item.outgoing_payment_id = id;
//           item.created_by = userId;
//           item.created_at = new Date();
//           await OutgoingPaymentsItems.create(item, req);
//         }
//       }

//       if (data.payment_means) {
//         await PaymentMeans.insertOrUpdate("outgoing_payments", id, data.payment_means, userId, req);
//       }
//       // Journal entry start
//       const journalData = {
//         journal_no: 1,
//         posting_date: data.posting_date,
//         due_date: data.due_date,
//         document_date: data.document_date,
//         remarks: `Incoming Payments - ${data.vendor_id}`,
//         origin: "IP",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id,
//         total_amount: data?.total_amount,
//         is_active: 1,
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       // Fetch vendor BP → accounts_receivable_id as control_account_id for vendor line
//       const vendorBPUpd = await BusinessPartner.getById(data.vendor_id, req);
//       const vendorControlAccountUpd = vendorBPUpd?.accounts_receivable_id || null;

//       // Credit account entry — dynamic from payment_means (cheque/bank transfer/cash)
//       const upd_check_gl = data.payment_means?.check_gl_account_id;
//       const upd_bank_gl  = data.payment_means?.bank_transfer_gl_account_id;
//       const upd_cash_gl  = data.payment_means?.cash_gl_account_id;
//       const upd_credit_gl = upd_check_gl || upd_bank_gl || upd_cash_gl;

//       // Credit account entry — dynamic
//       const creditAccount = {
//         gl_account_id: upd_credit_gl,
//         debit: null,
//         credit: data?.total_amount,
//         tax_amount: data?.tax,
//         gross_value: data?.total,
//         bas_amount: data?.total_amount,
//         remarks: null,
//         created_by: userId,
//         control_account_id: upd_credit_gl  // not vendor → gl_account_id = control_account_id
//       };
//       journalData.accounting.push(creditAccount);

//       // Debit account entry — vendor
//       const debitAccount = {
//         gl_account_id: data.vendor_id,
//         debit: data?.total_amount,
//         credit: null,
//         tax_amount: data?.tax,
//         gross_value: data?.total_amount,
//         bas_amount: data?.total_amount,
//         remarks: 'vendor',
//         created_by: userId,
//         control_account_id: vendorControlAccountUpd  // remarks=vendor → accounts_receivable_id
//       };
//       journalData.accounting.push(debitAccount);

//       const journalId = await JournalEntry.create(journalData, req);
//       await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req);

//       const result = await OutgoingPayments.getAll(req);
//       res.status(200).json({ status: 'success', message: 'Incoming Payment updated successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

// Update an outgoing payment record
// Scoped update: this endpoint is only allowed to change the header "remarks"
// and each item's "branch_id". It must never delete/recreate items, touch
// payment_means, or create a journal entry — that all belongs to `create`.
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      data.updated_by = userId;
      data.updated_at = new Date();

      await OutgoingPayments.update(id, data, req);

      if (data.items && data.items.length > 0) {
        for (const item of data.items) {
          const itemId = parseInt(item.id, 10);
          const branchId = (item.branch_id === '' || item.branch_id == null) ? null : parseInt(item.branch_id, 10);
          if (!isNaN(itemId) && (branchId === null || !isNaN(branchId))) {
            await OutgoingPaymentsItems.updateBranchId(itemId, branchId, req);
          }
        }
      }

      const result = await OutgoingPayments.getAll(req);
      res.status(200).json({ status: 'success', message: 'Outgoing Payment updated successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete an outgoing payment record
const deletePayment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Delete related items
      await OutgoingPaymentsItems.deleteByPaymentId(id, req);

      // Delete the payment record
      await OutgoingPayments.delete(id, req);

      res.status(200).json({ status: 'success', message: 'Incoming Payment deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get dropdown data
const getDropdownData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      // Implement your dropdown data fetching logic here
      // For example:
      const paymentTerms = await PaymentTerm.getAllDropDown(req);
      const costCenters = await CostCenter.getAllDropDown(req);
      const uomGroups = await UomGroup.getAllDropDown(req);
      const items = await Items.getAllDropDown(req);
      const taxGroups = await TaxGroups.getAllDropDown('Output Tax', req);

      const data = {
        paymentTerms,
        costCenters,
        uomGroups,
        items,
        taxGroups
      };

      res.status(200).json({ status: 'success', data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Search outgoing payments
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const filter = req.body;
      const results = await OutgoingPayments.getAllSearch(filter, req);

      const records = results?.records || results?.data || results; // adjust to actual shape
      if (Array.isArray(records)) {
        await Promise.all(records.map(async (row) => {
          try {
            // ---------- GL Account / GL Account Name (payment mode) ----------
            const payment_means = await PaymentMeans.getByBaseId('outgoing_payments', row.id, req);
            const gl_account_id =
              payment_means?.cash_gl_account_id ||
              payment_means?.bank_transfer_gl_account_id ||
              payment_means?.check_gl_account_id ||
              null;

            if (gl_account_id) {
              const chartAccount = await ChartAccount.getById(gl_account_id, req);
              row.gl_account = chartAccount?.account_no || '';
              row.gl_account_name = chartAccount?.account_name || '';
            } else {
              row.gl_account = null;
              row.gl_account_name = '';
            }

            // ---------- Name column: Account vs Customer/Vendor ----------
            if (row.bp_type == 3) {
              const items = await OutgoingPaymentsItems.getByParentId(row.id, req);
              if (items && items.length > 0) {
                const nameParts = await Promise.all(items
                  .filter(item => item.gl_account_id)
                  .map(async (item) => {
                    const itemAccount = await ChartAccount.getById(item.gl_account_id, req);
                    const accNo = itemAccount?.account_no || '';
                    const accName = itemAccount?.account_name || '';
                    return accName ? `${accNo} - ${accName}` : accNo;
                  }));
                row.name = nameParts.join(', ');
              } else {
                row.name = '';
              }
            } else {
              if (row.vendor_id) {
                const vendor = await BusinessPartner.getById(row.vendor_id, req);
                row.name = vendor?.name || vendor?.bp_name || '';
              } else {
                row.name = row.name || '';
              }
            }
          } catch (innerErr) {
            console.error('Error enriching row id:', row.id, innerErr);
            row.gl_account = row.gl_account ?? null;
            row.gl_account_name = row.gl_account_name ?? '';
            row.name = row.name ?? '';
          }
        }));
      }

      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInvoiceByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const PI_results = await PurchaseInvoice.getInvoiceByVendor(id, req);
      const AP_results = await PurchaseAdvancepay.getInvoiceByVendor(id, req);
      const PCM_results = await PurchaseCreditmemo.getOPCreditByVendor(id, req);

      const results = PI_results.concat(AP_results).concat(PCM_results)
      console.log("vendor_id:", id)
      console.log("results:", results)
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getSalesCreditByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const results = await SalesCredit.getOPCreditByVendor(id, req);

      console.log("vendor_id:", id)
      console.log("results:", results)
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const document_no = req.body.document_no;
      const outgoingPayment = await OutgoingPayments.getSearchDocumentNo(document_no, req);

      if (!outgoingPayment) {
        return res.status(200).json({ status: 'success', data: null });
      }

      /* =======================
         VENDOR (SAFE)
      ======================= */
      let vendor = null;
      let contactPersons = [];

      if (outgoingPayment.vendor_id) {
        vendor = await BusinessPartner.getById(outgoingPayment.vendor_id, req);

        if (vendor) {
          contactPersons = await BPContactPerson.getByBpId(outgoingPayment.vendor_id, req);
          vendor.contactPersons = contactPersons || [];
        }
      }

      outgoingPayment.vendor = vendor;

      /* =======================
         BP PROJECT (SAFE)
      ======================= */
      outgoingPayment.bp_project = outgoingPayment.bp_project_id
        ? await BpProject.getById(outgoingPayment.bp_project_id, req)
        : null;

      /* =======================
         ITEMS
      ======================= */
      outgoingPayment.items = await OutgoingPaymentsItems.getByParentId(outgoingPayment.id, req);

      /* =======================
         PAYMENT MEANS
      ======================= */
      const payment_means = await PaymentMeans.getByBaseId(
        'outgoing_payments',
        outgoingPayment.id,
        req
      );

      if (payment_means) {
        payment_means.check_accounts = payment_means.check_gl_account_id
          ? await ChartAccount.getById(payment_means.check_gl_account_id, req)
          : null;

        payment_means.bank_transfer_accounts = payment_means.bank_transfer_gl_account_id
          ? await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req)
          : null;

        payment_means.cash_accounts = payment_means.cash_gl_account_id
          ? await ChartAccount.getById(payment_means.cash_gl_account_id, req)
          : null;

        payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
        payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
      }

      outgoingPayment.payment_means = payment_means;

      return res.status(200).json({
        status: 'success',
        data: outgoingPayment
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await OutgoingPayments.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;
      const cancelDateOption = req.body.comment || req.body.cancelDate || ''; // "System Date" or "Document Date"
      const cancelRemarks = req.body.cancel_remarks || req.body.cancelRemarks || '';

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const outgoingPay = await OutgoingPayments.getById(id, req);
      if (!outgoingPay) {
        await transaction.rollback();
        return res.status(404).json({ status: 'error', message: 'Outgoing Payment not found' });
      }

      const origJournalId = outgoingPay.transaction_no || '';
      const journalData = await JournalEntry.getById(origJournalId, req);
      const accounting = await JournalEntryAccounting.getByParentId(origJournalId, req);

      if (!journalData || !accounting.length) {
        await transaction.rollback();
        return res.status(404).json({ status: 'error', message: 'Journal entry not found for cancellation' });
      }

      // Reverse EVERY line (swap debit/credit), including zero-value lines like Bank Charges
      journalData.accounting = accounting.map(item => ({
        gl_account_id: item.gl_account_id,
        debit: item.credit ? Number(item.credit) : (item.debit ? null : 0),
        credit: item.debit ? Number(item.debit) : (item.credit ? null : 0),
        tax_amount: null,
        gross_value: Number(item.gross_value),
        bas_amount: Number(item.bas_amount),
        remarks: item.remarks,
        created_by: userId,
        control_account_id: item.control_account_id || item.gl_account_id
      }));

      // New journal number and dates
      const nextJournal = await JournalEntry.getLastItem(req);
      const nextJournalNo = nextJournal ? parseInt(nextJournal.journal_no) + 1 : 1;

      journalData.id = null;
      journalData.journal_no = nextJournalNo;
      journalData.posting_date = new Date();

      if (cancelDateOption === "System Date") {
        journalData.document_date = new Date();
      } else if (cancelDateOption === "Document Date" && journalData.document_date) {
        // keep existing document_date
      } else {
        journalData.document_date = new Date();
      }

      journalData.created_by = userId;
      journalData.remarks = 'Outgoing Payments - Cancelled';

      // Mark the ORIGINAL payment as cancelled with cancel remarks
      await OutgoingPayments.cancelEntry(id, userId, req, transaction, cancelRemarks);

      // Balance validation
      const sumCredit = journalData.accounting.reduce((sum, i) => sum + (Number(i.credit) || 0), 0);
      const sumDebit = journalData.accounting.reduce((sum, i) => sum + (Number(i.debit) || 0), 0);

      if (Math.abs(sumCredit - sumDebit) >= 0.01) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sumCredit.toFixed(2)}) ≠ Debits (${sumDebit.toFixed(2)}).`,
        });
      }

      // 1. Create the reversal journal
      const newJournalId = await JournalEntry.create(journalData, req, transaction);
      await JournalEntryAccounting.insertMultiple(newJournalId, journalData.accounting, userId, req, transaction);

      // 2. Create the reversal as a NEW outgoing payment row (same number)
      const reversal = { ...outgoingPay };
      delete reversal.id;
      reversal.outgoing_no = outgoingPay.outgoing_no;
      reversal.posting_date = journalData.posting_date;
      reversal.document_date = journalData.document_date;
      reversal.status = null;
      reversal.cancel_remarks = null;
      reversal.created_by = userId;
      reversal.created_at = new Date();
      reversal.updated_at = new Date();
      reversal.remarks = 'Outgoing Payments - Cancelled';
      reversal.contact_person_id = outgoingPay.contact_person_id ?? '';

      const reversalId = await OutgoingPayments.create(reversal, req, transaction);

      // 3. Copy items
      const oldItems = await OutgoingPaymentsItems.getByParentId(id, req);
      if (oldItems && oldItems.length > 0) {
        const newItems = oldItems.map(it => {
          const c = { ...it };
          delete c.id;
          c.outgoing_payment_id = reversalId;
          c.created_by = userId;
          c.created_at = new Date();

          // Clean numeric fields: anything that is not a valid number becomes null
          const cleanNum = v => (v === '' || v === undefined || v === null || isNaN(Number(v))) ? null : Number(v);
          c.branch_id = cleanNum(it.branch_id);
          c.gl_account_id = cleanNum(it.gl_account_id);
          return c;
        });

        if (outgoingPay.bp_type != 3) {
          for (const c of newItems) {
            await OutgoingPaymentsItems.create(c, req, transaction);
          }
        } else {
          await OutgoingPaymentsItems.insertOrUpdateMultiple(reversalId, newItems, req, transaction);
        }
      }

      // 4. Copy payment means
      const oldPM = await PaymentMeans.getByBaseId("outgoing_payments", id, req);
      if (oldPM) {
        const pm = { ...oldPM };
        delete pm.id;
        pm.check_details = await PmCheckDetails.getByParentId(oldPM.id, req);
        pm.parentData = {
          vendor_id: outgoingPay.vendor_id,
          reference: outgoingPay.reference,
          transaction_no: newJournalId,
          posting_date: journalData.posting_date,
          due_date: outgoingPay.due_date
        };
        await PaymentMeans.insertOrUpdate("outgoing_payments", reversalId, pm, userId, req, transaction);
      }

      // 5. Link the reversal journal to the NEW row (original keeps its own journal)
      await OutgoingPayments.updateJournalID(reversalId, newJournalId, req, transaction);

      await transaction.commit();
      console.log('✅ Transaction committed successfully.');

      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Outgoing Payment cancelled successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('❌ Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const closeEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const outgoingPay = await OutgoingPayments.getById(id, req);
      if (!outgoingPay) {
        await transaction.rollback();
        return res.status(404).json({
          status: 'error',
          message: 'Outgoing Payment not found'
        });
      }

      if (outgoingPay.status !== 'Open') {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Only Open documents can be closed. Current status: ${outgoingPay.status}`
        });
      }

      await OutgoingPayments.closeEntry(id, userId, req, transaction);

      await transaction.commit();

      const result = await getAllSearchDetails(req);

      res.status(200).json({
        status: 'success',
        message: 'Outgoing Payment closed successfully',
        data: result
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
    }
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};


const checkChequeExists = async (req, res) => {
  try {
    const { cheque_no, method_type } = req.params;

    if (!cheque_no || !method_type) {
      return res.status(400).json({
        success: false,
        message: "Missing cheque_no or method_type"
      });
    }

    const result = await PmCheckDetails.checkChequeNoExists(cheque_no, method_type, req);

    return res.json({
      success: true,
      exists: result.check_nocount > 0,
      count: result.check_nocount
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error checking cheque: ${error.message}`
    });
  }
};
// const cancelEntry = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       const cancelDate = req.body.comment || '';

//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       let ipjournalData = {};
//       const outgoingPay = await OutgoingPayments.getById(id, req);

//       if (outgoingPay) {
//         let journalId = outgoingPay.transaction_no || '';

//         ipjournalData = await JournalEntry.getById(journalId, req);
//         const accounting = await JournalEntryAccounting.getByParentId(journalId, req);
//         ipjournalData.accounting = [];

//         let debitAccount = accounting.filter(item => item.credit).map(item => ({
//           gl_account_id: item?.gl_account_id,
//           debit: item.credit,
//           credit: null,
//           tax_amount: null,
//           gross_value: Number(item?.gross_value),
//           bas_amount: Number(item?.bas_amount),
//           remarks: item.remarks,
//           created_by: userId
//         }));

//         ipjournalData.accounting.push(...debitAccount); // Spread to avoid nested arrays


//         let creditAccount = accounting.filter(item => item.debit).map(item => ({
//           gl_account_id: item?.gl_account_id,
//           debit: null,
//           credit: item.debit,
//           tax_amount: null,
//           gross_value: Number(item?.gross_value),
//           bas_amount: Number(item?.bas_amount),
//           remarks: item.remarks,
//           created_by: userId
//         }));
//         ipjournalData.accounting.push(...creditAccount); // Spread to avoid nested arrays

//         const next_journal = await JournalEntry.getLastItem(req);
//         const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
//         ipjournalData.id = null;
//         ipjournalData.journal_no = next_journal_no;
//         ipjournalData.posting_date = new Date();
//         //ipjournalData.due_date = data.due_date;
//         if (cancelDate == "System Date") {
//           ipjournalData.document_date = new Date();
//         }
//         else if (cancelDate == "Document Date") {
//           ipjournalData.document_date = ipjournalData.document_date;
//         }
//         ipjournalData.created_by = userId;
//         ipjournalData.remarks = 'Outgoing Payments - Cancelled';
//       }

//       await OutgoingPayments.cancelEntry(id, userId, req, transaction);
//       const journalData = ipjournalData;

//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       // Compare with tolerance for floating-point errors
//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
//       if (!isBalanced) {
//         await transaction.rollback();
//         return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result = await getAllSearchDetails(req);
//       res.status(200).json({ status: 'success', message: 'Outgoing Payments cancelled successfully', data: result });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

module.exports = {
  create,
  getAll,
  getById,
  getNextItem,
  update,
  deletePayment,
  getDropdownData,
  search,
  getInvoiceByVendor,
  getSalesCreditByVendor,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  checkChequeExists,
  cancelEntry,
  closeEntry
};