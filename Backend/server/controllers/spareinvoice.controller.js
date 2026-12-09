const { verifyToken } = require('../middleware/authJwt');
const getConnection = require('../server');
const sql = require('mssql');

const SpareInvoice = require('../models/SpareInvoice');
const DocumentEditLog = require('../models/DocumentEditLog');
const SpareInvoiceItems = require('../models/SpareInvoiceItems');
const SpareDelivery = require('../models/SpareDelivery');
const ServiceCall = require('../models/ServiceCall');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const FreightCharges = require('../models/FreightCharges');
const PaymentMeans = require('../models/PaymentMeans');
const ChartAccount = require('../models/ChartAccount');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const CompanyDetails = require('../models/CompanyDetails');
const MenuSettings = require('../models/MenuSettings');
const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const DocumentNumbering = require('../models/DocumentNumbering');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');

// ───── CHANGE THESE CONSTANTS TO MATCH YOUR APP ─────
const document_type = 'Spare Invoice';
const DOC_NUMBERING_ID = 8261;    
const JOURNAL_ORIGIN = 'SPI';
// ─────────────────────────────────────────────────────

const spareInvoiceAuditConfig = {
  parentFields: [
    { field: 'invoice_date', label: 'Invoice Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'sales_type', label: 'Sales Type' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'customer_order_no', label: 'Customer Order No' },
    { field: 'branch_showroom_id', label: 'Branch Showroom' },
    { field: 'service_call_id', label: 'Service Call' },
    { field: 'service_call_no', label: 'Service Call No' },
    { field: 'is_internal_reconsilation', label: 'Internal Reconciliation' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' }
  ],
  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'mrp_unit_price', label: 'MRP', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'sold_price', label: 'Sold Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'discount_amount', label: 'Discount Amount', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'item_cost', label: 'Item Cost', numeric: true }
  ]
};

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) return null;
  return localValue / exchangeRate;
}

const getItemGroupAccountingId = async (item_id, accounting_type_id, req, transaction = null) => {
  const request = transaction ? new sql.Request(transaction) : new sql.Request();
  request.input('itemId', sql.Int, item_id);
  request.input('accountingTypeId', sql.Int, accounting_type_id);
  const result = await request.query(`
    SELECT TOP 1 iga.ca_account_id
    FROM items i
    INNER JOIN item_groups_accounting iga ON iga.item_group_id = i.item_group_id
    WHERE i.id = @itemId AND iga.account_id = @accountingTypeId
  `);
  return result.recordset[0]?.ca_account_id || null;
};

function groupByGLAccount(data) {
  const grouped = data.reduce((acc, curr) => {
    const id = curr.gl_account_id;
    if (!acc[id]) {
      acc[id] = {
        gl_account_id: id,
        debit: 0, credit: 0, tax_amount: 0,
        gross_value: 0, bas_amount: 0,
        remarks: curr.remarks,
        cost_head_1_type: curr.cost_head_1_type,
        cost_head_1: curr.cost_head_1,
        cost_head_2_type: curr.cost_head_2_type,
        cost_head_2: curr.cost_head_2,
        cost_head_3_type: curr.cost_head_3_type,
        cost_head_3: curr.cost_head_3,
        cost_head_4_type: curr.cost_head_4_type,
        cost_head_4: curr.cost_head_4,
        cost_head_5_type: curr.cost_head_5_type,
        cost_head_5: curr.cost_head_5,
        control_account_id: curr.control_account_id,
        credit_sc: curr.credit_sc || 0,
        debit_sc: curr.debit_sc || 0
      };
    }
    acc[id].debit += parseFloat(curr.debit) || 0;
    acc[id].credit += parseFloat(curr.credit) || 0;
    acc[id].tax_amount += parseFloat(curr.tax_amount) || 0;
    acc[id].gross_value += parseFloat(curr.gross_value) || 0;
    acc[id].bas_amount += parseFloat(curr.bas_amount) || 0;
    acc[id].credit_sc += parseFloat(curr.credit_sc) || 0;
    acc[id].debit_sc += parseFloat(curr.debit_sc) || 0;
    return acc;
  }, {});
  return Object.values(grouped);
}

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

      // 1) Document number
      const nextItem = await DocumentNumbering.getByDocIdType(DOC_NUMBERING_ID, null, req);
      if (nextItem) data.invoice_no = nextItem;

      const exchangeRate = data.exchange_rate;

      // 2) Insert header
      const id = await SpareInvoice.create(data, req, transaction);

      // 3) Insert items
      await SpareInvoiceItems.insertMultiple(id, data.items, userId, req, transaction);

      // 4) Handle freight / attachments / payment means / advance payment
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple('spare_invoice', id, data.freight_charges, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachmentIds = data.attachments_list.map(a => a.id);
        await Files.updateParentId('spare_invoice', id, attachmentIds, req, transaction);
      }
      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate('spare_invoice', id, data.payment_means, userId, req, transaction);
      }
      // (Optional) advance payment – uncomment if you have a spare_invoice_downpayment model
      // if (data.advance_payment) { ... }
      // Stock is no longer moved from here — Spare Delivery posts the stock/COGS
      // journal when the spares are actually sent out. This invoice only bills
      // for what a linked Spare Delivery already delivered. An invoice can span
      // several deliveries, so mark every distinct one its lines reference.
      const deliveryIdsToMark = new Set();
      if (data.spare_delivery_id) deliveryIdsToMark.add(Number(data.spare_delivery_id));
      (data.items || []).forEach(item => {
        if (item.base_type === 'spare_delivery' && item.base_id) {
          deliveryIdsToMark.add(Number(item.base_id));
        }
      });
      for (const deliveryId of deliveryIdsToMark) {
        // Only flag the delivery done once every one of its lines is fully
        // billed — a partial invoice must leave it pickable for the remainder.
        if (await SpareDelivery.isFullyInvoiced(deliveryId, req, transaction)) {
          await SpareDelivery.markInvoiced(deliveryId, id, userId, req, transaction);
        }
      }

      const subTotal = parseFloat(data.sub_total) || 0;
      const globalDiscount = parseFloat(data.discount) || 0;
      const taxAmount = parseFloat(data.tax) || 0;
      const freightAmount = parseFloat(data.freight) || 0;
      const specialDiscount = parseFloat(data.special_discount) || 0;
      const roundOff = parseFloat(data.round_off) || 0;

      // Cost/stock posting moved to Spare Delivery — this invoice only bills
      // for whatever items are on it.
      const netRevenueTotal = (data.items || [])
        .reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
      const netAmount = netRevenueTotal + taxAmount + freightAmount - specialDiscount + roundOff;

       if (netAmount !== 0) {
            const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const customerBP = await BusinessPartner.getById(data.customer_id, req);
      const customerControlAccount = customerBP?.accounts_receivable_id || null;
      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date,
        due_date: data.due_date || data.posting_date,
        document_date: data.posting_date,
        remarks: `Spare Invoice - ${data.name}`,
        origin: JOURNAL_ORIGIN,
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Spare Invoice - ${data.invoice_no}`,
        ref2: '', ref3: '',
        total_amount: netAmount,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // ── DEBIT: Customer account
      journalData.accounting.push({
        gl_account_id: data.customer_id,   // note: sales invoice uses customer_id here (kept same pattern)
        debit: netAmount,
        credit: null,
        tax_amount: taxAmount,
        gross_value: netAmount,
        bas_amount: subTotal - globalDiscount,
        remarks: 'customer',
        created_by: userId,
        debit_sc: convertToSupplierCurrency(netAmount, exchangeRate),
        control_account_id: customerControlAccount
      });

      // ── Round-off
      if (roundOff !== 0) {
        const accountResult = await pool.request()
          .input('account_name', sql.NVarChar, 'Round Off Expenses')
          .query(`SELECT id FROM chart_accounts WHERE account_name LIKE '%Round%' AND is_active = 1`);
        const roundOffAccountId = accountResult.recordset.length > 0 ? accountResult.recordset[0].id : 2316;
        const absRoundOff = Math.abs(roundOff);

        journalData.accounting.push({
          gl_account_id: roundOffAccountId,
          debit: roundOff > 0 ? null : absRoundOff,
          credit: roundOff > 0 ? absRoundOff : null,
          tax_amount: 0,
          gross_value: absRoundOff,
          bas_amount: absRoundOff,
          remarks: roundOff > 0 ? 'round-off-debit' : 'round-off-credit',
          created_by: userId,
          control_account_id: roundOffAccountId
        });
      }

      // ── Special discount
      if (specialDiscount > 0) {
        const accountResult = await pool.request()
          .input('account_name', sql.NVarChar, 'Customer Special Discounts')
          .query(`SELECT id FROM chart_accounts WHERE account_name = @account_name AND is_active = 1`);
        const specialDiscountAccountId = accountResult.recordset.length > 0 ? accountResult.recordset[0].id : 2311;

        journalData.accounting.push({
          gl_account_id: specialDiscountAccountId,
          debit: specialDiscount, credit: null,
          tax_amount: 0,
          gross_value: specialDiscount,
          bas_amount: specialDiscount,
          remarks: 'special-discount',
          created_by: userId,
          debit_sc: convertToSupplierCurrency(specialDiscount, exchangeRate),
          control_account_id: specialDiscountAccountId
        });
      }

      // ── Down payment
      if (data.down_payment && parseFloat(data.down_payment) !== 0) {
        const vendor = await BusinessPartner.getById(data.customer_id, req);
        const debit_account = vendor?.accounts_downpayment_id;
        if (!debit_account) {
          await transaction.rollback();
          return res.status(201).json({ status: 'error', message: 'Please set Business partner - Down Payment G/L Account.' });
        }
        journalData.accounting.push({
          gl_account_id: debit_account,
          debit: parseFloat(data.down_payment), credit: null,
          tax_amount: 0,
          gross_value: parseFloat(data.down_payment),
          bas_amount: parseFloat(data.down_payment),
          remarks: 'down payment',
          created_by: userId,
          debit_sc: convertToSupplierCurrency(parseFloat(data.down_payment), exchangeRate),
          control_account_id: debit_account
        });
      }

      // ── Freight revenue
      let freightProcessed = false;
      const freightAccount = data.freight_charges || [];
      if (freightAccount.length > 0) {
        for (const element of freightAccount) {
          const netAmountFreight = parseFloat(element.net_amount) || 0;
          if (!element.freight_id || netAmountFreight === 0) continue;
          freightProcessed = true;

          if (element.revenue_account_id) {
            journalData.accounting.push({
              gl_account_id: element.revenue_account_id,
              debit: null, credit: netAmountFreight,
              tax_amount: parseFloat(element.tax_amount) || 0,
              gross_value: parseFloat(element.gross_amount) || netAmountFreight,
              bas_amount: netAmountFreight,
              remarks: `freight-revenue-${element.freight_name}`,
              created_by: userId,
              credit_sc: convertToSupplierCurrency(netAmountFreight, exchangeRate),
              control_account_id: element.revenue_account_id
            });
          }
          if (element.output_gl_account_id && element.tax_amount && parseFloat(element.tax_amount) > 0) {
            journalData.accounting.push({
              gl_account_id: element.output_gl_account_id,
              debit: null, credit: parseFloat(element.tax_amount),
              tax_amount: parseFloat(element.tax_amount),
              gross_value: parseFloat(element.tax_amount),
              bas_amount: parseFloat(element.tax_amount),
              remarks: `freight-tax-output-${element.freight_name}`,
              created_by: userId,
              credit_sc: convertToSupplierCurrency(parseFloat(element.tax_amount), exchangeRate),
              control_account_id: element.output_gl_account_id
            });
          }
        }
      }

      if (!freightProcessed && freightAmount > 0) {
        const freightSetupResult = await pool.request()
          .input('id', sql.Int, 1)
          .query(`SELECT revenue_account_id FROM freight_setup WHERE id = @id AND is_active = 1`);
        if (freightSetupResult.recordset.length > 0) {
          const freightRevenueAccountId = freightSetupResult.recordset[0].revenue_account_id;
          journalData.accounting.push({
            gl_account_id: freightRevenueAccountId,
            debit: null, credit: freightAmount,
            tax_amount: 0,
            gross_value: freightAmount,
            bas_amount: freightAmount,
            remarks: 'freight-revenue',
            created_by: userId,
            credit_sc: convertToSupplierCurrency(freightAmount, exchangeRate),
            control_account_id: freightRevenueAccountId
          });
        }
      }

      // ── Revenue entries (CREDIT) from items
      const groupedAccounts = [];
      for (const element of data.items) {
        if (!element.item_id || element.item_id === '') continue;

        const [t1, t2, t3, t4, t5] = await Promise.all([
          CostProfitCenter.getTypeById(element.cost_head_1_type, element.cost_head_1, req),
          CostProfitCenter.getTypeById(element.cost_head_2_type, element.cost_head_2, req),
          CostProfitCenter.getTypeById(element.cost_head_3_type, element.cost_head_3, req),
          CostProfitCenter.getTypeById(element.cost_head_4_type, element.cost_head_4, req),
          CostProfitCenter.getTypeById(element.cost_head_5_type, element.cost_head_5, req)
        ]);

        const heads = [
          [element.cost_head_1_type, element.cost_head_1, t1],
          [element.cost_head_2_type, element.cost_head_2, t2],
          [element.cost_head_3_type, element.cost_head_3, t3],
          [element.cost_head_4_type, element.cost_head_4, t4],
          [element.cost_head_5_type, element.cost_head_5, t5]
        ];

        const credit_accountId = element.revenue_account_id;
        if (!credit_accountId) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: `Revenue G/L Account not set for item: ${element.item_name}`
          });
        }

        const ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
        const ledgerCreditAccountName = ledgerCreditAccount?.account_name;
        const requiredCreditType =
          (ledgerCreditAccountName !== 'Assets' &&
           ledgerCreditAccountName !== 'Liabilities' &&
           ledgerCreditAccountName !== 'Capital and Reserves')
            ? 'Cost Center' : 'Profit Center';

        const creditHeads = heads.map(([type, head, obj]) =>
          (obj.cost_type === requiredCreditType || obj.cost_type === 'Both')
            ? { type, head } : { type: null, head: null }
        );

        const netRevenueAmount = parseFloat(element.total) || 0;

        groupedAccounts.push({
          gl_account_id: credit_accountId,
          debit: 0,
          credit: netRevenueAmount,
          tax_amount: parseFloat(element.tax_amount) || 0,
          gross_value: netRevenueAmount,
          bas_amount: parseFloat(element.sub_total) || 0,
          remarks: 'revenue',
          created_by: userId,
          cost_head_1_type: creditHeads[0].type, cost_head_1: creditHeads[0].head,
          cost_head_2_type: creditHeads[1].type, cost_head_2: creditHeads[1].head,
          cost_head_3_type: creditHeads[2].type, cost_head_3: creditHeads[2].head,
          cost_head_4_type: creditHeads[3].type, cost_head_4: creditHeads[3].head,
          cost_head_5_type: creditHeads[4].type, cost_head_5: creditHeads[4].head,
          credit_sc: convertToSupplierCurrency(netRevenueAmount, exchangeRate),
          control_account_id: credit_accountId
        });
      }

      journalData.accounting.push(...groupByGLAccount(groupedAccounts));

      // ── Footer tax (CREDIT)
      if (taxAmount > 0) {
        let taxGroupInfo = null;
        let taxCodeId = null;

        const customerBillingAddresses = await BusinesspartnerAddress.getByBpId(
          data.customer_id, 'billing_address', req
        );
        const billingAddress = customerBillingAddresses?.find(a => a.is_default === 1)
                            || customerBillingAddresses?.[0];
        const stateId = billingAddress?.state_id;
        const stateName = billingAddress?.state_name;
        const isTamilNadu = stateId === 33 ||
          stateName?.toLowerCase() === 'tamilnadu' ||
          stateName?.toLowerCase() === 'tamil nadu';

        taxCodeId = isTamilNadu ? 3 : 7;
        taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          for (const element of data.items) {
            if (element.tax_code) {
              taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
              if (taxGroupInfo?.length) break;
            }
          }
        }
        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          const distinctTaxCodes = [...new Set(data.items.map(i => i.tax_code).filter(Boolean))];
          if (distinctTaxCodes.length) taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
        }

        if (taxGroupInfo?.length) {
          const splitTaxAmount = taxAmount / taxGroupInfo.length;
          for (const taxGroup of taxGroupInfo) {
            const taxAccountId = taxGroup.sales_tax_account_id;
            if (taxAccountId) {
              journalData.accounting.push({
                gl_account_id: taxAccountId,
                debit: null, credit: splitTaxAmount,
                tax_amount: splitTaxAmount,
                gross_value: splitTaxAmount,
                bas_amount: splitTaxAmount,
                remarks: `footer-tax-output-${taxGroup.tax_group || 'tax'}`,
                created_by: userId,
                credit_sc: convertToSupplierCurrency(splitTaxAmount, exchangeRate),
                control_account_id: taxAccountId
              });
            }
          }
        }
      }
      // ── Balance check
      const sumCredit = journalData.accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
      const sumDebit = journalData.accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);

      if (Math.abs(sumCredit - sumDebit) >= 0.01) {
        await transaction.rollback();
        return res.status(201).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sumCredit.toFixed(3)}) ≠ Debits (${sumDebit.toFixed(3)}).`
        });
      }

      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await SpareInvoice.updateJournalId(id, journalId, userId, req, transaction);
      }
    }else {
  console.log(`Skipping journal entry for Spare Invoice #${id} - total is 0.`);
}

      // ============================================================
      // 7) APPROVAL
      // ============================================================
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

      if (approvalDetails) {
        const approvalData = {
          document_type,
          document_id: id,
          template_id: approvalDetails.template_id,
          authorizer_id: approvalDetails.authorizer_ids,
          created_by: userId
        };
        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        approvalData.stage_id = stage_data[0]?.stage_id;

        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox && stage_data) {
          const document_ids = approvalInbox.id.toString();
          await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);

          const first_stage = stage_data[0];
          const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);

          if (stage_authorizer.length > 0) {
            const authorizerIds = stage_authorizer.map(i => i.authorizer_id);
            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
              approvalInbox.id, first_stage.stage_id, authorizerIds, userId, req, transaction
            );

            for (const element of stage_authorizer) {
              await Message.insert({
                from_id: userId,
                to_id: element.authorizer_id,
                subject: 'Request for Document Approval',
                message: 'Request for Document Approval in ' + document_type,
                sender_type: 'User',
                message_type: 'Approval',
                document_type: 'Approval',
                document_ids
              }, req, transaction);
            }
          }
        }
        await SpareInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // 8) Document numbering bump
      if (id){
        await ServiceCall.updateParentStatus(id, 'Closed', userId, req, transaction);
        await SpareDelivery.updateParentStatus(id, 'Closed', userId, req, transaction);
         await DocumentNumbering.updateNextNo(DOC_NUMBERING_ID, null, req, transaction);
      }
      await transaction.commit();
      console.log('Spare Invoice transaction committed.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({
        status: 'success',
        message: 'Spare Invoice created successfully',
        data: result1
      });
    });
  } catch (error) {
    console.error('Error in spare invoice create:', error);
    if (transaction) await transaction.rollback();
    return res.status(500).json({ status: 'error', message: error.message || 'Internal Server Error' });
  }
};


/* =========================================================================
   READ
   ========================================================================= */
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const rows = await SpareInvoice.getAll(req);
      res.status(200).json({ status: 'success', data: rows });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const header = await SpareInvoice.getById(id, req);
      if (!header) return res.status(404).json({ status: 'error', message: 'Spare Invoice not found' });

      const buyer = await Employee.getById(header.sales_emp_id, req);
      const owner = await Employee.getById(header.owner_id, req);
      const customer = await BusinessPartner.getById(header.customer_id, req);
      const contactPersons = await BPContactPerson.getByBpId(header.customer_id, req);
      customer.contactPersons = contactPersons;
      const bp_project = await BpProject.getById(header.bp_project_id, req);

      header.buyer = buyer;
      header.owner = owner || { last_name: '', first_name: '' };
      header.customer = customer;
      header.vendor = customer;
      header.bp_project = bp_project;

      header.items = await SpareInvoiceItems.getByInvoiceId(id, req);
      header.attachments_list = await Files.getByParentId('spare_invoice', id, req);
      header.freight_charges = await FreightCharges.getFreightCharges('spare_invoice', id, req);

      const payment_means = await PaymentMeans.getByBaseId('spare_invoice', id, req);
      if (payment_means) {
        payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
        payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
        payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
        payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
        payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
      }
      header.payment_means = payment_means;

      header.company = await CompanyDetails.getById(1, req);

      const journal_entry = await JournalEntry.getById(header.journal_id, req);
      header.journal_no = journal_entry?.ref1 || '';

      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const last = await SpareInvoice.getLastItem(req);
      const nextItem = last ? Number(last.invoice_no) + 1 : 1;
      res.status(200).json({ status: 'success', data: nextItem });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getDropdownData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);

      res.status(200).json({
        status: 'success',
        data: { warehouse_list, sales_emp_list, payment_terms_list, cost_center_list, uom_group_list, item_list, tax_group_list }
      });
    });
  } catch (error) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized', error: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = await SpareInvoice.getAllSearch(req.body, req);
      res.status(200).json({ status: 'success', data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_no } = req.body;
      const header = await SpareInvoice.getSearchDocumentNo(document_no, req);
      if (header) {
        header.owner = await Employee.getById(header.owner_id, req);
        const customer = await BusinessPartner.getById(header.customer_id, req);
        customer.contactPersons = await BPContactPerson.getByBpId(header.customer_id, req);
        header.customer = customer;
        header.bp_project = await BpProject.getById(header.bp_project_id, req);
        header.items = await SpareInvoiceItems.getByInvoiceId(header.id, req);
        header.attachments_list = await Files.getByParentId('spare_invoice', header.id, req);
        header.freight_charges = await FreightCharges.getFreightCharges('spare_invoice', header.id, req);
        const pm = await PaymentMeans.getByBaseId('spare_invoice', header.id, req);
        if (pm) {
          pm.check_accounts = await ChartAccount.getById(pm.check_gl_account_id, req);
          pm.bank_transfer_accounts = await ChartAccount.getById(pm.bank_transfer_gl_account_id, req);
          pm.cash_accounts = await ChartAccount.getById(pm.cash_gl_account_id, req);
          pm.check_details = await PmCheckDetails.getByParentId(pm.id, req);
          pm.credit_card = await PmCreditCardDetails.getByParentId(pm.id, req);
        }
        header.payment_means = pm;
        header.company = await CompanyDetails.getById(1, req);
      }
      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const body = req.body;
      let ids;
      if (Array.isArray(body)) ids = body;
      else if (body && typeof body === 'object' && body.id !== undefined) ids = [body.id];
      else if (typeof body === 'number' || typeof body === 'string') ids = [body];
      else ids = [];

      ids = ids.filter(id => id !== null && id !== undefined && id !== '' && !isNaN(id));
      if (!ids.length) return res.status(400).json({ status: 'error', message: 'No invoice id provided' });

      const parent_id = ids[0];
      const parentData = await SpareInvoice.getById(parent_id, req);
      const items = await SpareInvoiceItems.getBySelectedId(ids, req);

      res.status(200).json({ status: 'success', data: items, parentData });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const rows = await SpareInvoice.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: rows });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const row = await SpareInvoice.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: row });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllSearchDetails = async (req, res) => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const startDate = now.toISOString().slice(0, 10);

  const dataFilter = {
    search_based_on: '',
    search: '',
    startDate,
    endDate: new Date().toISOString().slice(0, 10),
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  return await SpareInvoice.getAllSearch(dataFilter, req);
};

/* =========================================================================
   UPDATE
   ========================================================================= */
const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      data.updated_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const oldParent = await SpareInvoice.getById(id, req);
      const oldItems = await SpareInvoiceItems.getByInvoiceId(id, req);
      oldParent.items = oldItems;

      // Soft-delete items
      if (data.items_to_delete?.length > 0) {
        for (const itemId of data.items_to_delete) {
          await SpareInvoiceItems.delete(itemId, req, transaction);
        }
      }

      await SpareInvoice.update(id, data, req, transaction);

      const activeItems = (data.items || []).filter(item =>
        !item.is_deleted || item.id === '' || item.id === null || item.id === undefined
      );
      await SpareInvoiceItems.insertMultiple(id, activeItems, userId, req, transaction);

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple('spare_invoice', id, data.freight_charges, userId, req, transaction);
      }
      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate('spare_invoice', id, data.payment_means, userId, req, transaction);
      }

      // Audit log
      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...spareInvoiceAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      if (changes.length > 0) {
        const { getISTDate } = require('../utils/documentAudit');
        const updatedAt = getISTDate();
        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);

        request.input('document_type', sql.NVarChar(100), document_type);
        request.input('document_no', sql.NVarChar(100), oldParent.invoice_no);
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

      await transaction.commit();

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Spare Invoice updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getLogByParentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const row = await SpareInvoice.getById(id, req);
      if (!row) return res.status(404).json({ status: 'error', message: 'Spare Invoice not found' });

      const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.invoice_no, req);
      res.status(200).json({ status: 'success', data: logs });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SpareInvoice.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Spare Invoice deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/* =========================================================================
   CANCEL
   ========================================================================= */
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      if (!req.body?.comment?.trim()) {
        return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
      }

      const { id } = req.params;
      const userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const incomingPay = await SpareInvoice.getById(id, req);

      if (incomingPay) {
        const items = await SpareInvoiceItems.getByInvoiceId(id, req);

        // Reverse stock for direct (non-internal) invoices
        if (!incomingPay.is_internal_reconsilation) {
          const directItems = items.filter(i =>
            i.item_id && (i.base_type === '' || i.base_type === null)
          );

          if (directItems.length > 0) {
            const originalStockRows = await Stocks.getByDocId(id, 'spare_invoice', req, transaction);

            const stockItemArr = directItems.map(item => {
              const original = originalStockRows?.find(
                s => s.item_id === item.item_id && Number(s.out_qty) > 0
              );
              return {
                bp_id: incomingPay.customer_id,
                bp_name: incomingPay.name,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                bin_id: item.bin_id,
                document_date: incomingPay.invoice_date,
                document_due_date: incomingPay.due_date,
                posting_date: incomingPay.posting_date,
                document_type: 'spare_invoice',
                document_id: id,
                document_no: incomingPay.invoice_no,
                in_qty: item.quantity,
                stock_price: original ? original.stock_price : item.unit_price,
                created_by: userId
              };
            });

            if (stockItemArr.length > 0) {
              await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
            }
          }
        }

        // Reverse journal
        const journalId = incomingPay.journal_id;
        if (journalId) {
          const accounting = await JournalEntryAccounting.getByParentId(journalId, req);

          const flip = (rows, fromField, toDebit) => rows.map(item => ({
            gl_account_id: item?.gl_account_id,
            debit: toDebit ? item[fromField] : null,
            credit: toDebit ? null : item[fromField],
            debit_sc: toDebit ? item.credit_sc : null,
            credit_sc: toDebit ? null : item.debit_sc,
            tax_amount: item.tax_amount,
            gross_value: Number(item?.gross_value),
            bas_amount: Number(item?.bas_amount),
            lc_currency_id: item.lc_currency_id,
            sc_currency_id: item.sc_currency_id,
            fc_currency_id: item.fc_currency_id,
            control_account_id: item.control_account_id,
            cost_head_1_type: item.cost_head_1_type, cost_head_1: item.cost_head_1,
            cost_head_2_type: item.cost_head_2_type, cost_head_2: item.cost_head_2,
            cost_head_3_type: item.cost_head_3_type, cost_head_3: item.cost_head_3,
            cost_head_4_type: item.cost_head_4_type, cost_head_4: item.cost_head_4,
            cost_head_5_type: item.cost_head_5_type, cost_head_5: item.cost_head_5,
            remarks: item.remarks,
            created_by: userId
          }));

          const reversalAccounting = [
            ...flip(accounting.filter(i => i.credit), 'credit', true),
            ...flip(accounting.filter(i => i.debit), 'debit', false)
          ];

          const sumCredit = reversalAccounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
          const sumDebit = reversalAccounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
          if (Math.abs(sumCredit - sumDebit) >= 0.01) {
            await transaction.rollback();
            return res.status(201).json({
              status: 'error',
              message: `Reversal journal unbalanced. Credits (${sumCredit.toFixed(2)}) ≠ Debits (${sumDebit.toFixed(2)}).`
            });
          }

          // Append the reversal lines to the SAME journal — no new journal_entry
          // row — so the journal shows the original lines followed by the reversal.
          await JournalEntryAccounting.insertMultiple(journalId, reversalAccounting, userId, req, transaction);

          const totalResult = await new sql.Request(transaction)
            .input('journal_id', sql.Int, journalId)
            .query(`SELECT SUM(debit) AS total_debit FROM journal_entry_accounting WHERE journal_id = @journal_id`);
          const newTotal = totalResult.recordset[0]?.total_debit || 0;

          await new sql.Request(transaction)
            .input('journal_id', sql.Int, journalId)
            .input('total_amount', sql.Decimal(18, 3), newTotal)
            .input('updated_by', sql.Int, userId)
            .query(`
              UPDATE journal_entry
              SET total_amount = @total_amount, updated_by = @updated_by
              WHERE id = @journal_id
            `);
        }
      }

      await SpareInvoice.cancelEntry(id, userId, req, transaction);

      // Cancelling this invoice may put a delivery back below "fully invoiced"
      // — re-check each delivery it referenced and un-flag it if so, so it's
      // selectable again in the "Copy From Spare Delivery" picker.
      const deliveryIdsToRecheck = new Set();
      if (incomingPay.spare_delivery_id) deliveryIdsToRecheck.add(Number(incomingPay.spare_delivery_id));
      (items || []).forEach(item => {
        if (item.base_type === 'spare_delivery' && item.base_id) {
          deliveryIdsToRecheck.add(Number(item.base_id));
        }
      });
      for (const deliveryId of deliveryIdsToRecheck) {
        if (!(await SpareDelivery.isFullyInvoiced(deliveryId, req, transaction))) {
          await SpareDelivery.unmarkInvoiced(deliveryId, userId, req, transaction);
        }
      }

      await transaction.commit();

      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Spare Invoice cancelled successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;
      await SpareInvoice.closeEntry(id, userId, req);
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Spare Invoice closed successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getById,
  getNextItem,
  getDropdownData,
  search,
  searchDocumentNo,
  getBySelectedId,
  getByCustomerId,
  getFirstLastNextPrevDocumentNo,
  update,
  deleteSE,
  cancelEntry,
  closeEntry,
  getLogByParentId
};