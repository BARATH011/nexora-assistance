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
const ChartAccount = require('../models/ChartAccount');
 
const create = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
          const data = req.body;
          let userId = req.user.id;
          data.created_by = userId; // Assuming you have user authentication middleware
          console.log("data:", data);
          data.journal_no = data.id;
          const id = await JournalEntry.create(data, req);
          const result2 = await JournalEntryAccounting.insertMultiple(id, data.items, userId, req);
        
          const result1 = await JournalEntry.getAll(req);
          res.status(201).json({ status: 'success', message: 'Journal entry created successfully', data: result1});
      });
    } catch (error) {
      return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
  };

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const journalEntry = await JournalEntry.getAll(req);
        res.status(200).json({ status: 'success', data: journalEntry });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
        const { id } = req.params;
        const salesOrder = await JournalEntry.getById(id, req);
        const bp_project = await BpProject.getById(salesOrder.bp_project_id, req);
        salesOrder.bp_project = bp_project;
        const items = await JournalEntryAccounting.getByParentId(id, req);
        for (let index = 0; index < items.length; index++) {
            const element = items[index];
            console.log("element", element);
            
            const remarksText = (element.remarks || "").toLowerCase();
            const isSameControlAccount = element.control_account_id != null
                && Number(element.control_account_id) === Number(element.gl_account_id);
          if (!isSameControlAccount && (remarksText.includes("vendor") || remarksText.includes("customer") || remarksText.includes("Customer") || remarksText.includes("supplier") || remarksText.includes("client")))
            {
                const accounts = await BusinessPartner.getById(element.gl_account_id, req);
                console.log("accounts", accounts);
                
                let account_no = accounts?.code;
                let account_name = accounts?.name;
                element.account_no = account_no;
                element.account_name = account_name;
            }
            else
            {
                const glAccount = await ChartAccount.getById(element.gl_account_id, req);
                console.log("glAccount", glAccount);

                let account_no = glAccount?.account_no;
                let account_name = glAccount?.account_name;
                element.account_no = account_no;
                element.account_name = account_name;
            }
           
        }
        salesOrder.items = items;
        
        if (salesOrder) {
        res.status(200).json({ status: 'success', data: salesOrder });
        } else {
        res.status(404).json({ status: 'error', message: 'Purchase Order not found' });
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
          const salesOrder = await JournalEntry.getLastItem( req);
          let nextItem = 1;
          if (salesOrder) {
           nextItem =  salesOrder.journal_no+1;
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
    await PurchaseOrder.delete(id, req);
    await PurchaseOrderItems.delete(id, req);
    const result = await PurchaseOrder.getAll(req);
    res.status(200).json({ status: 'success', message: 'Purchase Order deleted successfully', data:result });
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
    await PurchaseOrderItems.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Purchase order items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


 

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
        const salesOrder = await PurchaseOrder.getByCustomerId(id, req);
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
        
        const items = await PurchaseOrderItems.getBySelectedId(orderIds, req);
        
        if (items) {
        res.status(200).json({ status: 'success', data: items });
        } else {
        res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
        }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      let userId = req.user.id;
      data.updated_by = userId // Assuming you have user authentication middleware
      const result = await JournalEntry.update(id, data, req);
        const result2 = await JournalEntryAccounting.insertMultiple(id, data.items, userId, req);
        
      
      const result1 = await JournalEntry.getAll(req);
      res.status(201).json({ status: 'success', message: 'Journal entry updated successfully', data: result1});
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  };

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

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JournalEntry.getAllSearch(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

// Cancel a Direct Journal (origin = 'JE'). Posts a brand new journal entry
// that reverses (flips debit/credit of) the original journal's accounting
// lines, then marks the original journal Cancelled with the given reason.
// The original journal entry itself is never modified/deleted.
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const cancelReason = (req.body?.comment || '').trim();

      if (!cancelReason) {
        return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
      }

      const journal = await JournalEntry.getById(id, req);
      if (!journal) {
        return res.status(404).json({ status: 'error', message: 'Journal entry not found' });
      }
      if (journal.origin !== 'JE') {
        return res.status(400).json({ status: 'error', message: 'Only a Direct Journal entry can be cancelled.' });
      }
      if (journal.status === 'Cancelled') {
        return res.status(400).json({ status: 'error', message: 'This journal entry is already cancelled.' });
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      try {
        const accounting = await JournalEntryAccounting.getByParentId(id, req);

        const flip = (rows, fromField, toDebit) => rows.map(item => ({
          gl_account_id: item?.gl_account_id,
          debit: toDebit ? item[fromField] : null,
          credit: toDebit ? null : item[fromField],
          debit_sc: toDebit ? item.credit_sc : null,
          credit_sc: toDebit ? null : item.debit_sc,
          debit_fc: toDebit ? item.credit_fc : null,
          credit_fc: toDebit ? null : item.debit_fc,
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
          branch_id: item.branch_id,
          remarks: item.remarks,
          created_by: userId
        }));

        const debitAccount = flip(accounting.filter(item => item.credit), 'credit', true);
        const creditAccount = flip(accounting.filter(item => item.debit), 'debit', false);
        const reversalAccounting = [...debitAccount, ...creditAccount];

        const sum_of_credit = reversalAccounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
        const sum_of_debit = reversalAccounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
        if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
          });
        }

        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

        const newJournalData = {
          ...journal,
          id: null,
          journal_no: next_journal_no,
          origin: 'JE',
          origin_no: id,
          posting_date: new Date(),
          document_date: new Date(),
          remarks: `Direct Journal - Cancelled (Reversal of Journal #${journal.journal_no})`,
          status: 'Open',
          created_by: userId
        };

        const newJournalId = await JournalEntry.create(newJournalData, req, transaction);
        await JournalEntryAccounting.insertMultiple(newJournalId, reversalAccounting, userId, req, transaction);

        await JournalEntry.cancelEntry(id, userId, req, transaction);
        await transaction.commit();

        const result1 = await JournalEntry.getAll(req);
        res.status(200).json({ status: 'success', message: 'Journal entry cancelled successfully', data: result1 });
      } catch (err) {
        await transaction.rollback();
        return res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── GL LEDGER BY ACCOUNT ────────────────────────────────────────────────────


  // ─── GL LEDGER BY ACCOUNT ────────────────────────────────────────────────────

const getLedgerByAccount = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { account_id } = req.params;
            const { bp_id, bp_type } = req.query;
            const { from_date, to_date } = req.query;

            const pool = await getConnection(req);

            // ── Get account details ────────────────────────────────────────
            const accountResult = await pool.request()
                .input('account_id', sql.BigInt, account_id)
                .query(`
                    SELECT account_no, account_name
                    FROM   chart_accounts
                    WHERE  id = @account_id
                `);
            const accountInfo = accountResult.recordset[0] || {};

            // ── Build ledger request ───────────────────────────────────────
            const ledgerRequest = pool.request()
                .input('gl_account_id', sql.BigInt, account_id);

            let dateFilter = '';
            if (from_date) {
                ledgerRequest.input('from_date', sql.Date, from_date);
                dateFilter += ' AND CAST(je.posting_date AS DATE) >= @from_date ';
            }
            if (to_date) {
                ledgerRequest.input('to_date', sql.Date, to_date);
                dateFilter += ' AND CAST(je.posting_date AS DATE) <= @to_date ';
            }

            let contraDateFilter = '';
if (from_date) {
    contraDateFilter += ' AND CAST(c.posting_date AS DATE) >= @from_date ';
}
if (to_date) {
    contraDateFilter += ' AND CAST(c.posting_date AS DATE) <= @to_date ';
}

         // ── Resolve the BP's actual control account (AR/AP) ─────────────
let bpFilter = '';
if (bp_id && bp_type) {
    const bpData = await BusinessPartner.getById(bp_id, req);
    const bpControlAccountId = bpData
        ? (bp_type === 'vendor'
            ? (bpData.accounts_receivable_id || null)
            : (bpData.accounts_receivable_id || null))
        : null;
console.log('bpControlAccountId:', bpControlAccountId);
    if (bpControlAccountId) {
        ledgerRequest.input('bp_id', sql.BigInt, bp_id);
        ledgerRequest.input('bp_control_account_id', sql.BigInt, bpControlAccountId);

        // Only match lines where:
        //   gl_account_id      = the BP itself
        //   control_account_id = the BP's receivable/payable account
        bpFilter = `AND jea.gl_account_id = @bp_id
                     AND jea.control_account_id = @bp_control_account_id`;
    }
}

            const ledgerResult = await ledgerRequest.query(`
                ;WITH lines AS (
                    SELECT
                        je.posting_date,
                         je.document_date,
                          je.journal_no AS trans_no, 
                        je.origin,
                        je.origin_no,

                        STUFF((
    SELECT DISTINCT ', ' + COALESCE(
        CAST(ca2.account_no AS NVARCHAR(50)),
        CAST(bp2.code AS NVARCHAR(50))
    )
    FROM   journal_entry_accounting jea2
    LEFT JOIN chart_accounts     ca2 ON ca2.id = jea2.gl_account_id
    LEFT JOIN businesspartners   bp2 ON bp2.id = jea2.gl_account_id
    WHERE  jea2.journal_id    = jea.journal_id
    AND    jea2.gl_account_id <> @gl_account_id
    FOR XML PATH('')
), 1, 2, '') AS offset_account,
                        ISNULL(
                            CAST(jea.remarks AS NVARCHAR(MAX)),
                            CAST(je.remarks  AS NVARCHAR(MAX))
                        ) AS details,

                        CAST(je.remarks AS NVARCHAR(MAX)) AS header_remarks, 

                        ISNULL(jea.gross_value, 0) AS [C/D (LC)],
                        ISNULL(jea.debit,  0) AS debit_lc,
                        ISNULL(jea.credit, 0) AS credit_lc,

                        ca_ctrl.account_no AS bp_account_code,

                        je.id  AS journal_id,
                        jea.id AS line_id

                    FROM   journal_entry_accounting jea
                    JOIN   journal_entry            je
                          ON je.id = jea.journal_id
                    LEFT JOIN chart_accounts        ca_ctrl
                          ON ca_ctrl.id = jea.control_account_id

                  WHERE  (jea.control_account_id = @gl_account_id
                          OR (jea.gl_account_id = @gl_account_id
                              ${bpFilter ? '' : 'AND (jea.control_account_id IS NULL OR jea.control_account_id = jea.gl_account_id)'}))
                  AND    je.is_active = 1
                  ${bpFilter}
                  ${dateFilter}

                    UNION ALL

    SELECT
        c.posting_date,
         c.document_date,
        c.contra_no AS trans_no,
        c.origin,
        c.origin_no,

        STUFF((
            SELECT DISTINCT ', ' + CAST(ca4.account_no AS NVARCHAR(50))
            FROM   contra_accounting caa2
            LEFT JOIN chart_accounts ca4 ON ca4.id = caa2.gl_account_id
            WHERE  caa2.contra_id     = caa.contra_id
            AND    caa2.gl_account_id <> @gl_account_id
            FOR XML PATH('')
        ), 1, 2, '') AS offset_account,
        CAST(caa.remarks AS NVARCHAR(MAX)) AS details,
        CAST(c.remarks AS NVARCHAR(MAX)) AS header_remarks,

        ISNULL(caa.gross_value, 0) AS [C/D (LC)],
        ISNULL(caa.debit,  0) AS debit_lc,
        ISNULL(caa.credit, 0) AS credit_lc,

        ca_gl.account_no AS bp_account_code,

        c.id   AS journal_id,
        caa.id AS line_id

    FROM   contra_accounting caa
    JOIN   contra            c ON c.id = caa.contra_id
    LEFT JOIN chart_accounts ca_gl ON ca_gl.id = caa.gl_account_id

    WHERE  caa.gl_account_id = @gl_account_id
    AND    c.is_active = 1
    ${contraDateFilter}
                ),

                numbered AS (
                    SELECT
                        ROW_NUMBER() OVER (
                            ORDER BY posting_date ASC, journal_id ASC, line_id ASC
                        ) AS [#],
                        posting_date       AS [Posting Date],
                        document_date      AS [Document Date],
                        trans_no           AS [Trans No],
                        origin             AS [Origin],
                        origin_no          AS [Origin No],
                        offset_account     AS [Offset Account],
                        details            AS [Details],
                        header_remarks      AS [Header Remarks], 
                        [C/D (LC)],
                        debit_lc,
                        credit_lc,
                        bp_account_code,
                        journal_id,
                        line_id
                    FROM lines
                ),

                running AS (
                    SELECT
                        n.[#],
                        n.[Posting Date],
                        n.[Document Date],
                        n.[Trans No],
                        n.[Origin],
                        n.[Origin No],
                        n.[Offset Account],
                        n.[Details],
                        n.[Header Remarks], 
                        n.[C/D (LC)],
                        n.debit_lc           AS [Debit (LC)],
                        n.credit_lc          AS [Credit (LC)],
                        n.bp_account_code    AS [BP/Account Code],
                        (
                            SELECT SUM(ISNULL(n2.debit_lc, 0) - ISNULL(n2.credit_lc, 0))
                            FROM   numbered n2
                            WHERE  n2.[#] <= n.[#]
                        ) AS [Cumulative Balance (LC)]
                    FROM numbered n
                )

                SELECT
                    [#],
                    [Posting Date],
                    [Document Date],
                    [Trans No],
                    [Origin],
                    [Origin No],
                    [Offset Account],
                    [Details],
                    [C/D (LC)],
                    [Cumulative Balance (LC)],
                    [Debit (LC)],
                    [Credit (LC)],
                    [BP/Account Code],
                    [Header Remarks]
                FROM running
                ORDER BY [#];
            `);

            res.status(200).json({
                status: 'success',
                data: {
                    account_no:   accountInfo.account_no   || '',
                    account_name: accountInfo.account_name || '',
                    bp_id:        bp_id   || null,
                    bp_type:      bp_type || null,
                    records:      ledgerResult.recordset
                }
            });
        });
    } catch (error) {
        console.error('Error fetching GL ledger:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
   create,
//   getDropdownData,
  getBySelectedId,
  getByCustomerId,
  getAll,
  getById,
   update,
  deleteP,
  deleteItem,
  getNextItem,
  search,
  getLedgerByAccount,
  cancelEntry
};