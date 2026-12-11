const { verifyToken } = require('../middleware/authJwt');
const AdvPayment = require('../models/AdvPayment');
const BPContactPerson = require('../models/BPContactPerson');
const BpProject = require('../models/BpProject');
const BpOpening = require('../models/BpOpening');
const BusinessPartner = require('../models/BusinessPartner');
const ChartAccount = require('../models/ChartAccount');
const CostCenter = require('../models/CostCenter');
const IncomingPayments = require('../models/IncomingPayments');
const IncomingPaymentsItems = require('../models/IncomingPaymentsItems');
const Items = require('../models/Items');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const PaymentMeans = require('../models/PaymentMeans');
const PaymentTerm = require('../models/PaymentTerm');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const SalesCredit = require('../models/SalesCredit');
const SalesInvoice = require('../models/SalesInvoice');
const ServiceInvoice = require('../models/ServiceInvoice');
const ServiceAMC = require('../models/ServiceAMC');
const ServiceAmcInstallments = require('../models/ServiceAmcInstallments');
const SpareInvoice = require('../models/SpareInvoice');
const TaxGroups = require('../models/TaxGroups');
const UomGroup = require('../models/UomGroup');
const getConnection = require('../server');
const User = require('../models/User');
const CostProfitCenter = require('../models/CostProfitCenter');
const DocumentNumbering = require('../models/DocumentNumbering')


const sql = require('mssql');
// Create a new incoming payment record
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;
      data.created_at = new Date();
      data.updated_at = new Date();

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      // const nextItem = await DocumentNumbering.getByDocIdType(4170, null, req);
      // if (nextItem) {
      //   data.incoming_no = nextItem;
      // }
      const nextItem = await DocumentNumbering.getByDocIdType(51, null, req);
      if (nextItem) {
        data.incoming_no = nextItem;
      }

      // Bp Opening isn't wired into real reconciliation (no internal_reconciliation
      // row gets created for it), so its amount must not count toward applied_amount —
      // otherwise History/Reconcile shows it as "Reconciled" with nothing backing it.
      if (data.bp_type != 3 && Array.isArray(data.items)) {
        const hasUnreconcilableItem = data.items.some(
          item => item.is_selected && item.document_type === 'Bp Opening'
        );
        if (hasUnreconcilableItem) {
          data.applied_amount = data.items
            .filter(item => item.is_selected && item.document_type !== 'Bp Opening')
            .reduce((sum, item) => sum + (Number(item.total_payment) || 0), 0);
        }
      }

      // Insert the incoming payment record
      const incomingPaymentId = await IncomingPayments.create(data, req, transaction);

      if (data.bp_type != 3) {
        // Insert incoming payment items if present
        let dataItems = data.items?.filter(item => item.is_selected);

        if (dataItems && dataItems.length > 0) {
          for (const item of dataItems) {

            item.incoming_payment_id = incomingPaymentId;
            item.created_by = userId;
            item.created_at = new Date();
            await IncomingPaymentsItems.create(item, req, transaction);
            if (item.document_type == "SI") {
              console.log("item.total_payment:", item.total_payment)
              await SalesInvoice.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "APAR") {
              await AdvPayment.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "SCM") {
              item.total_payment = item.total_payment * -1;
              console.log("item.total_payment:", item.total_payment)
              item.balance_due = item.balance_due * -1;
              console.log("item.balance_due:", item.balance_due)
              await SalesCredit.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "PCM") {
              await PurchaseCreditmemo.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "SVI") {
              await ServiceInvoice.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "SPI") {
              await SpareInvoice.updatePayments(item, req, transaction);
            }
            else if (item.document_type == "AMI") {
              // Payment Date on the installment is the Incoming Payment's own
              // posting date, not "now" — the two can differ (back-dated entry).
              await ServiceAmcInstallments.updatePayments(
                { ...item, payment_date: data.posting_date || data.document_date },
                req, transaction
              );
            }

          }
        }
      }

      else {
        await IncomingPaymentsItems.insertOrUpdateMultiple(incomingPaymentId, data.items, req, transaction);
      }
      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate("incoming_payments", incomingPaymentId, data.payment_means, userId, req, transaction);
      }
      if (incomingPaymentId) {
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
          remarks: `Incoming Payments - ${data.name}`,
          origin: "IP",
          origin_no: incomingPaymentId,
          trans_no: '',
          trans_code: '',
          bp_project_id: data.bp_project_id,
          total_amount: data?.total_amount,
          payment_on_account: data.payment_on_account === true ? 1 : 0,
          is_active: 1,
          created_by: userId,
          updated_by: userId,
          accounting: []
        };

        let total_amount = data.total_amount;
        let payment_on_account = data.payment_on_account;
        if (payment_on_account) {
          let payment_amount = data.payment_amount;
          // total_amount = parseFloat(total_amount) + parseFloat(payment_amount);
          total_amount = parseFloat(total_amount)
        }


        if (data.bp_type != 3) {
          // Credit account entry
          const creditAccount = {
            gl_account_id: data.vendor_id,
            debit: null,
            credit: total_amount,
            tax_amount: null,
            gross_value: total_amount,
            bas_amount: total_amount,
            remarks: 'vendor',
            created_by: userId,
            control_account_id: vendorControlAccount  // remarks=vendor → accounts_receivable_id
          };
          journalData.accounting.push(creditAccount);
        }
        // else {
        //   let items_details = data.items?.filter(item => item.gl_account_id) || [];

        //   let creditAccount = items_details.map(item => ({
        //     gl_account_id: item?.gl_account_id,
        //     debit: null,
        //     credit: Number(item?.total_payment),
        //     tax_amount: null,
        //     gross_value: Number(item?.total_payment),
        //     bas_amount: Number(item?.total_payment),
        //     remarks: 'Account',
        //     created_by: userId
        //   }));

        //   journalData.accounting.push(...creditAccount); // Spread to avoid nested arrays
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
              debit: null,

              credit: Number(total_payment),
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
          let bc_debitAccount = {
            gl_account_id: bank_charges_gl_account_id,
            debit: Number(bank_charges_amount),
            credit: null,
            tax_amount: null,
            gross_value: Number(bank_charges_amount),
            bas_amount: Number(bank_charges_amount),
            remarks: 'Bank Charges',
            created_by: userId,
            control_account_id: bank_charges_gl_account_id  // not vendor → gl_account_id = control_account_id
          };

          journalData.accounting.push(bc_debitAccount); // Spread to avoid nested arrays
        }

        // Debit account entry
        // const debitAccount = {
        //   gl_account_id: 1154,
        //   debit: data?.total_amount,
        //   credit: null,
        //   tax_amount: data?.tax,
        //   gross_value: data?.total_amount,
        //   bas_amount: data?.total_amount,
        //   remarks: null,
        //   created_by: userId
        // };
        // journalData.accounting.push(debitAccount);
        // Debit account entry ----- cheque details
        let debit_gl_account_id = data.payment_means?.check_gl_account_id;
        let check_details = data.payment_means?.check_details?.filter(item => item.amount) || [];

        console.log("check_details:", check_details);

        if (check_details.length > 0) {
          let debitAccount = check_details.map(item => ({
            gl_account_id: item?.bank_gl_account_id || debit_gl_account_id,
            debit: Number(item?.amount),
            credit: null,
            tax_amount: null,
            gross_value: Number(item?.amount),
            bas_amount: Number(item?.amount),
            remarks: 'Cheque',
            created_by: userId,
            control_account_id: item?.bank_gl_account_id || debit_gl_account_id  // not vendor → gl_account_id = control_account_id
          }));

          journalData.accounting.push(...debitAccount); // Spread to avoid nested arrays
        }
        // Debit account entry ----- bank transfer
        let bank_transfer_gl_account_id = data.payment_means?.bank_transfer_gl_account_id
        let bank_transfer_total = data.payment_means?.bank_transfer_total;
        if (bank_transfer_gl_account_id) {
          let debitAccount1 = {
            gl_account_id: bank_transfer_gl_account_id,
            debit: bank_transfer_total,
            credit: null,
            tax_amount: null,
            gross_value: bank_transfer_total,
            bas_amount: bank_transfer_total,
            remarks: 'Bank Transfer',
            created_by: userId,
            control_account_id: bank_transfer_gl_account_id  // not vendor → gl_account_id = control_account_id
          };
          journalData.accounting.push(debitAccount1);
        }
        // Debit account entry ----- Cash
        let cash_gl_account_id = data.payment_means?.cash_gl_account_id
        let cash_total = data.payment_means?.cash_total;
        if (cash_gl_account_id) {
          let debitAccount2 = {
            gl_account_id: cash_gl_account_id,
            debit: cash_total,
            credit: null,
            tax_amount: null,
            gross_value: cash_total,
            bas_amount: cash_total,
            remarks: 'Cash',
            created_by: userId,
            control_account_id: cash_gl_account_id  // not vendor → gl_account_id = control_account_id
          };
          journalData.accounting.push(debitAccount2);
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

        await IncomingPayments.updateJournalID(incomingPaymentId, journalId, req, transaction);
      }
      //   if (id) {
      //   //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
      //   await DocumentNumbering.updateNextNo(4170, null, req, transaction);
      // }
      // await transaction.rollback();
      if (incomingPaymentId) {
        //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(51, null, req, transaction);
      }
      await transaction.commit();
      console.log('Transaction committed successfully.');

      // An AMC/PMS held 'Pending' by an overdue installment should flip back
      // to 'Open' the moment it's paid off, not wait for the nightly cron.
      // Best-effort: never let this fail the payment that already committed.
      if (data.items?.some(item => item.is_selected && item.document_type === 'AMI')) {
        try {
          await ServiceAMC.syncInstallmentPendingStatus(req);
        } catch (err) {
          console.error('Failed to re-sync AMC installment pending status after payment:', err.message);
        }
      }

      //const result = await IncomingPayments.getAll(req);
      const result = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Incoming Payment created successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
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

  const data = await IncomingPayments.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //     const element = data.records[index];
  //   //  element.locations = await Location.getById(element.location_id, req);
  //     const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //     element.company_name = company?.company_name || ''
  // }
  //console.log("data:", data);
  return data;
}


// Get all incoming payments
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const incomingPayments = await IncomingPayments.getAll(req);
      res.status(200).json({ status: 'success', data: incomingPayments });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get incoming payment by ID
const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const incomingPayment = await IncomingPayments.getById(id, req);

      if (!incomingPayment) {
        return res.status(404).json({ status: 'error', message: 'Incoming Payment not found' });
      }

      if (incomingPayment.vendor_id) {
        const vendor = await BusinessPartner.getById(incomingPayment.vendor_id, req);

        const contactPersons = await BPContactPerson.getByBpId(incomingPayment.vendor_id, req);
        vendor.contactPersons = contactPersons;

        incomingPayment.vendor = vendor;
      }
      const bp_project = await BpProject.getById(incomingPayment.bp_project_id, req);

      incomingPayment.bp_project = bp_project;

      // Fetch related incoming payment items
      const items = await IncomingPaymentsItems.getByParentId(id, req);
      if (incomingPayment.bp_type == 3) {
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          element.gl_account = await ChartAccount.getById(element.gl_account_id, req);
        }
      }
      incomingPayment.items = items;

      const payment_means = await PaymentMeans.getByBaseId("incoming_payments", id, req);
      if (payment_means) {
        payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
        payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
        payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
        payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
        payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
      }
      incomingPayment.payment_means = payment_means;

      res.status(200).json({ status: 'success', data: incomingPayment });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseRequest = await IncomingPayments.getLastItem(req);
      let nextItem = 1;
      if (purchaseRequest) {
        nextItem = parseInt(purchaseRequest.incoming_no) + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update an incoming payment record
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      const oldData = await IncomingPayments.getById(id, req);
      data.updated_by = userId;
      data.updated_at = new Date();

      await IncomingPayments.update(id, data, req);

      const changes = [];

      const compareFields = [
        { field: 'bp_type', label: 'BP Type' },
        { field: 'vendor_id', label: 'Business Partner' },
        { field: 'name', label: 'Name' },
        { field: 'bill_to', label: 'Bill To' },
        { field: 'contact_person_id', label: 'Contact Person' },
        { field: 'bp_project_id', label: 'BP Project' },
        { field: 'incoming_no', label: 'Incoming Payment No' },
        { field: 'reference', label: 'Reference' },
        { field: 'transaction_no', label: 'Transaction No' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'document_date', label: 'Document Date' },
        { field: 'payment_on_account', label: 'Payment On Account' },
        { field: 'payment_amount', label: 'Payment Amount' },
        { field: 'total_amount', label: 'Total Amount' },
        { field: 'open_balance', label: 'Open Balance' },
        { field: 'remarks', label: 'Remarks' },
        { field: 'journal_remarks', label: 'Journal Remarks' },
        { field: 'branch_showroom_id', label: 'Branch' },
        { field: 'sales_emp_id', label: 'Sales Employee' },
        { field: 'applied_amount', label: 'Applied Amount' }
      ];

      compareFields.forEach(({ field, label }) => {
        const oldValue = oldData?.[field] ?? '';
        const newValue = data?.[field] ?? '';

        if (String(oldValue) !== String(newValue)) {
          changes.push(
            `${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`
          );
        }
      });


      // if (data.items && data.items.length > 0) {
      //   // Delete existing items
      //   await IncomingPaymentsItems.deleteByPaymentId(id, req);

      //   // Insert new items
      //   for (const item of data.items) {
      //     item.incoming_payment_id = id;
      //     item.created_by = userId;
      //     item.created_at = new Date();
      //     await IncomingPaymentsItems.create(item, req);
      //   }
      // }

      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate("incoming_payments", id, data.payment_means, userId, req);
      }
      // Journal entry start
      const journalData = {
        journal_no: 1,
        posting_date: data.posting_date,
        due_date: data.due_date,
        document_date: data.document_date,
        remarks: `Incoming Payments - ${data.vendor_id}`,
        origin: "IP",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        total_amount: data?.total_amount,
        is_active: 1,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // Fetch vendor BP → accounts_receivable_id as control_account_id for vendor line
      const vendorBPUpd = await BusinessPartner.getById(data.vendor_id, req);
      const vendorControlAccountUpd = vendorBPUpd?.accounts_receivable_id || null;

      // Credit account entry — dynamic from payment_means (cheque/bank transfer/cash)
      const upd_check_gl = data.payment_means?.check_gl_account_id;
      const upd_bank_gl = data.payment_means?.bank_transfer_gl_account_id;
      const upd_cash_gl = data.payment_means?.cash_gl_account_id;
      const upd_debit_gl = upd_check_gl || upd_bank_gl || upd_cash_gl;

      const creditAccount = {
        gl_account_id: data.vendor_id,
        debit: null,
        credit: data?.total_amount,
        tax_amount: data?.tax,
        gross_value: data?.total,
        bas_amount: data?.total_amount,
        remarks: 'vendor',
        created_by: userId,
        control_account_id: vendorControlAccountUpd  // remarks=vendor → accounts_receivable_id
      };
      journalData.accounting.push(creditAccount);

      // Debit account entry — dynamic from payment_means
      const debitAccount = {
        gl_account_id: upd_debit_gl,
        debit: data?.total_amount,
        credit: null,
        tax_amount: data?.tax,
        gross_value: data?.total_amount,
        bas_amount: data?.total_amount,
        remarks: null,
        created_by: userId,
        control_account_id: upd_debit_gl  // not vendor → gl_account_id = control_account_id
      };
      journalData.accounting.push(debitAccount);

      const journalId = await JournalEntry.create(journalData, req);
      await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req);
      if (changes.length > 0) {
        const pool = await getConnection(req);
        const request = pool.request();

        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        const updatedByUser = await User.getById(userId, req);

        request.input('document_type', sql.NVarChar(100), 'Incoming Payment');
        request.input('document_no', sql.NVarChar(100), String(id));
        request.input('updated_date', sql.Date, updatedAt);
        request.input('updated_time', sql.Time, updatedAt);
        request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
        request.input('user_id', sql.Int, userId);
        request.input(
          'change_message',
          sql.NVarChar(sql.MAX),
          changes.join('; ')
        );

        await request.query(`
        INSERT INTO document_edit_log
        (
          document_type,
          document_no,
          updated_date,
          updated_time,
          updated_by,
          user_id,
          change_message
        )
        VALUES
        (
          @document_type,
          @document_no,
          @updated_date,
          @updated_time,
          @updated_by,
          @user_id,
          @change_message
        )
      `);
      }
      const result = await IncomingPayments.getAll(req);
      res.status(200).json({ status: 'success', message: 'Incoming Payment updated successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Update ONLY Branch and Sales Employee (no journal / financial changes)
const updateBranchSalesEmp = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;
      const oldData = await IncomingPayments.getById(id, req);

      if (!oldData) {
        return res.status(404).json({ status: 'error', message: 'Incoming Payment not found' });
      }

      const data = {
        branch_showroom_id: req.body.branch_showroom_id,
        sales_emp_id: req.body.sales_emp_id,
        updated_by: userId
      };

      await IncomingPayments.updateBranchSalesEmp(id, data, req);

      // Audit log (same table your update uses)
      const changes = [];
      [
        { field: 'branch_showroom_id', label: 'Branch' },
        { field: 'sales_emp_id', label: 'Sales Employee' }
      ].forEach(({ field, label }) => {
        const oldValue = oldData?.[field] ?? '';
        const newValue = data?.[field] ?? '';
        if (String(oldValue) !== String(newValue)) {
          changes.push(`${label} changed from ${oldValue || 'empty'} to ${newValue || 'empty'}`);
        }
      });

      if (changes.length > 0) {
        const pool = await getConnection(req);
        const request = pool.request();
        const { getISTDate } = require('../utils/documentAudit');
        const updatedAt = getISTDate();
        const updatedByUser = await User.getById(userId, req);

        request.input('document_type', sql.NVarChar(100), 'Incoming Payment');
        request.input('document_no', sql.NVarChar(100), String(id));
        request.input('updated_date', sql.Date, updatedAt);
        request.input('updated_time', sql.Time, updatedAt);
        request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
        request.input('user_id', sql.Int, userId);
        request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

        await request.query(`
          INSERT INTO document_edit_log
          (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
          VALUES
          (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
        `);
      }

      const result = await IncomingPayments.getAll(req);
      res.status(200).json({ status: 'success', message: 'Branch / Sales Employee updated successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// Delete an incoming payment record
const deletePayment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      // Delete related items
      await IncomingPaymentsItems.deleteByPaymentId(id, req);

      // Delete the payment record
      await IncomingPayments.delete(id, req);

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

// Search incoming payments
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const filter = req.body;
      const searchText = (filter.search ?? '').toString().trim();
      const hasSearch = searchText !== '';
      const isNumeric = /^\d+$/.test(searchText);
      const sqlFilter = hasSearch ? { ...filter, search: '', perPage: 100000, currentPage: 1 } : filter;
      console.time('SEARCH getAllSearch');
      const results = await IncomingPayments.getAllSearch(sqlFilter, req);
      console.timeEnd('SEARCH getAllSearch');
      console.log('SEARCH rows loaded:', (results?.records || results?.data || results)?.length);

      // ---------- helpers (per request) ----------
      // Cache by id, storing the promise so concurrent calls share one query
      const makeCached = (fn) => {
        const map = new Map();
        return (id) => {
          if (!map.has(id)) map.set(id, fn(id));
          return map.get(id);
        };
      };
      const accCache = new Map();
      const getChartAccount = (id) => {
        const key = String(id);
        if (!accCache.has(key)) {
          accCache.set(key, ChartAccount.getBasicByIds([id], req).then(m => m.get(key) || null));
        }
        return accCache.get(key);
      };
      let pmMap = new Map();
      const getVendor = makeCached((id) => BusinessPartner.getById(id, req));

      // Run fn over arr with at most `limit` running at once
      const mapLimit = async (arr, limit, fn) => {
        let i = 0;
        const workers = Array.from({ length: Math.min(limit, arr.length) }, async () => {
          while (i < arr.length) {
            const idx = i++;
            await fn(arr[idx]);
          }
        });
        await Promise.all(workers);
      };
      const CONCURRENCY = 10; // lower this if your DB pool is small

      // GL Account / GL Account Name (payment mode)
      const enrichGl = async (row) => {
        try {
          const payment_means = pmMap.get(String(row.id));
          const gl_account_id =
            payment_means?.cash_gl_account_id ||
            payment_means?.bank_transfer_gl_account_id ||
            payment_means?.check_gl_account_id ||
            null;

          if (gl_account_id) {
            const chartAccount = await getChartAccount(gl_account_id);
            row.gl_account = chartAccount?.account_no || '';
            row.gl_account_name = chartAccount?.account_name || '';
          } else {
            row.gl_account = null;
            row.gl_account_name = '';
          }
        } catch (innerErr) {
          console.error('Error enriching GL for row id:', row.id, innerErr);
          row.gl_account = row.gl_account ?? null;
          row.gl_account_name = row.gl_account_name ?? '';
        }
      };

      // Name column: Account vs Customer/Vendor
      const enrichName = async (row) => {
        try {
          if (row.bp_type == 3) {
            const items = await IncomingPaymentsItems.getByParentId(row.id, req);
            if (items && items.length > 0) {
              const nameParts = await Promise.all(items
                .filter(item => item.gl_account_id)
                .map(async (item) => {
                  const itemAccount = await getChartAccount(item.gl_account_id);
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
              const vendor = await getVendor(row.vendor_id);
              row.name = vendor?.name || vendor?.bp_name || '';
            } else {
              row.name = row.name || '';
            }
          }
        } catch (innerErr) {
          console.error('Error enriching name for row id:', row.id, innerErr);
          row.name = row.name ?? '';
        }
      };

      // ---------- enrichment ----------
      const records = results?.records || results?.data || results; // adjust to actual shape
      if (Array.isArray(records)) {
        pmMap = await PaymentMeans.getByBaseIds('incoming_payments', records.map(r => r.id), req);
        const glIds = [];
        pmMap.forEach(pm => {
          const g = pm.cash_gl_account_id || pm.bank_transfer_gl_account_id || pm.check_gl_account_id;
          if (g) glIds.push(g);
        });
        const preloaded = await ChartAccount.getBasicByIds(glIds, req);
        preloaded.forEach((v, k) => accCache.set(k, Promise.resolve(v)));
        // Numeric search only filters on incoming_no + gl_account, so Name can wait
        const nameNeededForFilter = !(hasSearch && isNumeric);
        await mapLimit(records, CONCURRENCY, async (row) => {
          await enrichGl(row);
          if (nameNeededForFilter) await enrichName(row);
        });
      }

      // ---------- search on grid columns, then paginate ----------
      if (hasSearch && results && Array.isArray(results.records)) {
        const term = searchText.toLowerCase();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const fmtDate = (d) => {
          if (!d) return '';
          const dt = new Date(d);
          if (isNaN(dt.getTime())) return String(d);
          return `${String(dt.getUTCDate()).padStart(2, '0')}-${months[dt.getUTCMonth()]}-${dt.getUTCFullYear()}`;
        };
        const has = (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(term);

        const matched = results.records.filter(r => {
          if (isNumeric) {
            return String(r.incoming_no).trim() === searchText || has(r.gl_account);
          }
          const code = (r.journal_remarks || '').match(/Incoming Payments\s*-\s*(\S+)/)?.[1] || '';
          return has(r.incoming_no) || has(r.name) || has(code) ||
            has(r.gl_account) || has(r.gl_account_name) ||
            has(fmtDate(r.posting_date)) || has(r.status);
        });

        const perPage = filter.perPage || 10;
        const currentPage = filter.currentPage || 1;
        const start = (currentPage - 1) * perPage;
        results.records = matched.slice(start, start + perPage);
        results.totalRecords = matched.length;
        results.totalPages = Math.ceil(matched.length / perPage);
        results.currentPage = currentPage;
        results.perPage = perPage;

        // Numeric search skipped Name earlier: fill it only for the rows being returned
        if (isNumeric) {
          await mapLimit(results.records, CONCURRENCY, enrichName);
        }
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
      const SI_results = await SalesInvoice.getInvoiceByVendor(id, req);
      const AP_results = await AdvPayment.getInvoiceByVendor(id, req);
      const SCM_results = await SalesCredit.getCreditByVendor(id, req);
      const BP_results = await BpOpening.getInvoiceByVendor(id, req);
      let results = SI_results.concat(AP_results).concat(SCM_results).concat(BP_results);

      console.log("vendor_id:", id)
      console.log("results:", results)
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurchaseCreditByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const results = await PurchaseCreditmemo.getPurchaseCreditByVendor(id, req);

      console.log("vendor_id:", id)
      console.log("results:", results)
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceInvoiceByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const results = await ServiceInvoice.getInvoiceByVendor(id, req);
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSpareInvoiceByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const results = await SpareInvoice.getInvoiceByVendor(id, req);
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceAmcByVendor = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const results = await ServiceAmcInstallments.getByVendor(id, req);
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const { document_no } = req.body;

      const incomingPayment =
        await IncomingPayments.getSearchDocumentNo(document_no, req);

      if (!incomingPayment) {
        return res.status(200).json({
          status: 'success',
          data: null
        });
      }

      /* ---------------- VENDOR ---------------- */
      let vendor = null;
      if (incomingPayment.vendor_id) {
        vendor = await BusinessPartner.getById(
          incomingPayment.vendor_id,
          req
        );

        if (vendor) {
          const contactPersons =
            await BPContactPerson.getByBpId(
              incomingPayment.vendor_id,
              req
            );
          vendor.contactPersons = contactPersons || [];
        }
      }

      incomingPayment.vendor = vendor;

      /* ---------------- PROJECT ---------------- */
      let bp_project = null;
      if (incomingPayment.bp_project_id) {
        bp_project = await BpProject.getById(
          incomingPayment.bp_project_id,
          req
        );
      }
      incomingPayment.bp_project = bp_project;

      /* ---------------- ITEMS ---------------- */
      const items =
        await IncomingPaymentsItems.getByParentId(
          incomingPayment.id,
          req
        );
      incomingPayment.items = items || [];

      /* ---------------- PAYMENT MEANS ---------------- */
      const payment_means =
        await PaymentMeans.getByBaseId(
          "incoming_payments",
          incomingPayment.id,
          req
        );

      if (payment_means) {
        payment_means.check_accounts =
          payment_means.check_gl_account_id
            ? await ChartAccount.getById(
              payment_means.check_gl_account_id,
              req
            )
            : null;

        payment_means.bank_transfer_accounts =
          payment_means.bank_transfer_gl_account_id
            ? await ChartAccount.getById(
              payment_means.bank_transfer_gl_account_id,
              req
            )
            : null;

        payment_means.cash_accounts =
          payment_means.cash_gl_account_id
            ? await ChartAccount.getById(
              payment_means.cash_gl_account_id,
              req
            )
            : null;

        payment_means.check_details =
          await PmCheckDetails.getByParentId(
            payment_means.id,
            req
          );

        payment_means.credit_card =
          await PmCreditCardDetails.getByParentId(
            payment_means.id,
            req
          );
      }

      incomingPayment.payment_means = payment_means || null;

      /* ---------------- RESPONSE ---------------- */
      res.status(200).json({
        status: 'success',
        data: incomingPayment
      });
    });
  } catch (error) {
    console.error('❌ searchDocumentNo error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};


const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await IncomingPayments.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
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

const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const cancelDate = req.body.comment || req.body.cancelDate || '';
      const cancelRemarks = req.body.cancel_remarks || req.body.cancelRemarks || '';

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      let ipjournalData = {};
      const incomingPay = await IncomingPayments.getById(id, req);

      if (incomingPay) {
        let journalId = incomingPay.transaction_no || '';

        ipjournalData = await JournalEntry.getById(journalId, req);
        const accounting = await JournalEntryAccounting.getByParentId(journalId, req);
        ipjournalData.accounting = [];

        // Reverse every line (swap debit/credit), including zero-value lines like Bank Charges
        const reversedLines = accounting.map(item => ({
          gl_account_id: item?.gl_account_id,
          control_account_id: item?.control_account_id,
          debit: item.credit ? item.credit : (item.debit ? null : item.debit),
          credit: item.debit ? item.debit : (item.credit ? null : item.credit),
          tax_amount: null,
          gross_value: Number(item?.gross_value),
          bas_amount: Number(item?.bas_amount),
          remarks: item.remarks,
          created_by: userId
        }));
        ipjournalData.accounting.push(...reversedLines);

        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

        ipjournalData.id = null;
        ipjournalData.journal_no = next_journal_no;
        ipjournalData.posting_date = new Date();

        //ipjournalData.due_date = data.due_date;
        if (cancelDate == "System Date") {
          ipjournalData.document_date = new Date();
        }
        else if (cancelDate == "Document Date") {
          //ipjournalData.document_date = ipjournalData.document_date;
        }
        ipjournalData.created_by = userId;
        ipjournalData.remarks = 'Incoming Payments - Cancelled';
      }

      await IncomingPayments.cancelEntry(id, userId, req, transaction, cancelRemarks);
      const journalData = ipjournalData;

      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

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

      // ---- Create the reversal as a NEW incoming payment row (same number) ----
      const reversal = { ...incomingPay };
      delete reversal.id;
      reversal.incoming_no = incomingPay.incoming_no;   // same document number
      reversal.posting_date = ipjournalData.posting_date;
      reversal.document_date = ipjournalData.document_date;
      reversal.status = null;                           // new row is not "Cancelled"
      reversal.cancel_remarks = null;
      reversal.created_by = userId;
      reversal.created_at = new Date();
      reversal.updated_at = new Date();
      reversal.remarks = 'Incoming Payments - Cancelled';

      reversal.contact_person_id = incomingPay.contact_person_id ?? '';
      const reversalId = await IncomingPayments.create(reversal, req, transaction);
      // console.log("null fields:", Object.keys(reversal).filter(k => reversal[k] === null || reversal[k] === undefined));

      // copy items (needed so the Name column shows on the list screen)
      const oldItems = await IncomingPaymentsItems.getByParentId(id, req);
      if (oldItems && oldItems.length > 0) {
        const newItems = oldItems.map(it => {
          const c = { ...it };
          delete c.id;
          c.incoming_payment_id = reversalId;
          c.created_by = userId;
          c.created_at = new Date();
          return c;
        });

        if (incomingPay.bp_type != 3) {
          for (const c of newItems) {
            await IncomingPaymentsItems.create(c, req, transaction);
          }
        } else {
          await IncomingPaymentsItems.insertOrUpdateMultiple(reversalId, newItems, req, transaction);
        }
      }

      // copy payment means (needed so the GL Account columns show on the list screen)
      const oldPM = await PaymentMeans.getByBaseId("incoming_payments", id, req);
      if (oldPM) {
        const pm = { ...oldPM };
        delete pm.id;
        pm.check_details = await PmCheckDetails.getByParentId(oldPM.id, req);
        await PaymentMeans.insertOrUpdate("incoming_payments", reversalId, pm, userId, req, transaction);
      }

      // link the reversal journal to the NEW row, so the original keeps its own journal
      await IncomingPayments.updateJournalID(reversalId, journalId, req, transaction);
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Incoming Payments cancelled successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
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

      // 🔍 Check record exists
      const incomingPay = await IncomingPayments.getById(id, req);
      if (!incomingPay) {
        await transaction.rollback();
        return res.status(404).json({
          status: 'error',
          message: 'Incoming Payment not found'
        });
      }

      // ❌ Do not allow close if already cancelled
      if (incomingPay.status === 'Cancelled') {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'Cancelled document cannot be closed'
        });
      }

      // ❌ Already closed
      if (incomingPay.status === 'Closed') {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'Document already closed'
        });
      }

      // ✅ Close entry (STATUS ONLY)
      await IncomingPayments.closeEntry(id, userId, req, transaction);

      await transaction.commit();
      console.log('Incoming Payment closed successfully');

      const result = await getAllSearchDetails(req);
      res.status(200).json({
        status: 'success',
        message: 'Incoming Payment closed successfully',
        data: result
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


module.exports = {
  create,
  getAll,
  getById,
  getNextItem,
  update,
  updateBranchSalesEmp,
  deletePayment,
  getDropdownData,
  search,
  getInvoiceByVendor,
  getPurchaseCreditByVendor,
  getServiceInvoiceByVendor,
  getSpareInvoiceByVendor,
  getServiceAmcByVendor,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry,
  checkChequeExists
};