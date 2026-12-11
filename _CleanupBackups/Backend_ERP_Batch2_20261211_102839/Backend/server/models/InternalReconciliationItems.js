const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class InternalReconciliationItems {
    static tablename = 'internal_reconciliation_items';

    // Retrieve all items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Reconciliation items: ${error.message}`);
        }
    }

    // Retrieve items by parent ID
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT * FROM ${this.tablename} WHERE parent_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Reconciliation items by parent ID: ${error.message}`);
        }
    }

    // Delete items by parent ID
    static async deleteByParentId(parent_id, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`DELETE FROM ${this.tablename} WHERE parent_id = @parent_id`);
        } catch (error) {
            throw new Error(`Error deleting Reconciliation items: ${error.message}`);
        }
    }

//  static async insertMultiple(parent_id, items, req, transaction, total_reconciled = 0) {
//     try {
//         const pool = await getConnection(req);

//         // Find target item to carry the remaining balance (difference)
//         const diffAmount = Math.abs(parseFloat(total_reconciled || 0));
//         let targetItem = null;
//         if (diffAmount > 0) {
//             targetItem = items.find(item => (item.origin === 'OB' || item.origin === 'BP_OPENING') && parseFloat(item.credit || 0) > 0);
//             if (!targetItem) {
//                 targetItem = items.find(item => parseFloat(item.credit || 0) > 0);
//             }
//         }

//         // 1. Calculate total selected non-OB credit/debit amount
//         let totalSelectedCredit = 0;
//         for (const item of items) {
//             if (item.selected && item.origin !== 'OB') {
//                 totalSelectedCredit += Math.abs(parseFloat(item.amount_to_reconcile || 0));
//             }
//         }

//         const selectedOBItems = items.filter(item => item.selected && item.origin === 'OB');

//         // 2. OB-vs-OB reconciliation (no non-OB items involved)
//         if (totalSelectedCredit === 0 && selectedOBItems.length > 1) {
//             let negSum = 0;
//             let posSum = 0;
//             for (const obItem of selectedOBItems) {
//                 const val = parseFloat(obItem.balance_due || 0);
//                 if (val < 0) negSum += Math.abs(val);
//                 else posSum += Math.abs(val);
//             }
//             const obReconciliationAmount = Math.min(negSum, posSum);

//             let remainingNegCredit = obReconciliationAmount;
//             let remainingPosCredit = obReconciliationAmount;

//             for (const obItem of selectedOBItems) {
//                 const balance = parseFloat(obItem.balance_due || 0);
//                 const absBalance = Math.abs(balance);
//                 const originalSign = balance < 0 ? -1 : 1;

//                 let newBalance = balance;
//                 let newStatus = 'Open';

//                 if (balance < 0) {
//                     if (remainingNegCredit >= absBalance) {
//                         newBalance = 0;
//                         newStatus = 'Closed';
//                         remainingNegCredit -= absBalance;
//                     } else {
//                         newBalance = originalSign * (absBalance - remainingNegCredit);
//                         newStatus = 'Open';
//                         remainingNegCredit = 0;
//                     }
//                 } else {
//                     if (remainingPosCredit >= absBalance) {
//                         newBalance = 0;
//                         newStatus = 'Closed';
//                         remainingPosCredit -= absBalance;
//                     } else {
//                         newBalance = originalSign * (absBalance - remainingPosCredit);
//                         newStatus = 'Open';
//                         remainingPosCredit = 0;
//                     }
//                 }

//                 obItem.calculated_balance = newBalance;
//                 obItem.calculated_status = newStatus;
//             }
//         } else {
//             // Standard case: reconcile selected OB items against selected non-OB items
//             let remainingCredit = totalSelectedCredit;

//             for (const obItem of selectedOBItems) {
//                 const balance = parseFloat(obItem.balance_due || 0);
//                 const absBalance = Math.abs(balance);
//                 const originalSign = balance < 0 ? -1 : 1;

//                 let newBalance = balance;
//                 let newStatus = 'Open';

//                 if (remainingCredit >= absBalance) {
//                     newBalance = 0;
//                     newStatus = 'Closed';
//                     remainingCredit -= absBalance;
//                 } else {
//                     newBalance = originalSign * (absBalance - remainingCredit);
//                     newStatus = 'Open';
//                     remainingCredit = 0;
//                 }

//                 obItem.calculated_balance = newBalance;
//                 obItem.calculated_status = newStatus;
//             }
//         }

//         // ============================================================
//         // Process each item: insert reconciliation line + update source doc
//         // ============================================================
//         for (const item of items) {
//             const reconciledAmt = Math.abs(parseFloat(item.amount_to_reconcile || 0));

//             const request = transaction ? new sql.Request(transaction) : pool.request();
//             const insertRes = await request
//                 .input('parent_id', sql.Int, parent_id)
//                 .input('origin', sql.NVarChar, item.origin || null)
//                 .input('origin_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : null)
//                 .input('posting_date', sql.Date, item.posting_date || null)
//                 .input('amount', sql.Decimal(18, 3), item.amount || 0)
//                 .input('balance_due', sql.Decimal(18, 3), item.balance_due || 0)
//                 .input('amount_to_reconcile', sql.Decimal(18, 3), item.amount_to_reconcile || 0)
//                 .input('details', sql.NVarChar, item.details || null)
//                 .input('selected', sql.Bit, item.selected ? 1 : 0)
//                 .query(`
//                     INSERT INTO ${this.tablename} (
//                         [parent_id], [origin], [origin_no], [posting_date],
//                         [amount], [balance_due], [amount_to_reconcile],
//                         [details], [selected]
//                     )
//                     OUTPUT INSERTED.id
//                     VALUES (
//                         @parent_id, @origin, @origin_no, @posting_date,
//                         @amount, @balance_due, @amount_to_reconcile,
//                         @details, @selected
//                     )
//                 `);

//             const lineId = insertRes.recordset[0]?.id;
//             if (!lineId) continue;

//             // --------------------------------------------------------
//             // SALES INVOICE
//             // --------------------------------------------------------
//             if (item.origin === 'SI' || item.origin === 'Sales Invoice' || item.document_type === 'SI') {
//                 const req1 = transaction ? new sql.Request(transaction) : pool.request();
//                 await req1
//                     .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
//                     .input('base_id', sql.Int, parent_id)
//                     .input('base_line_id', sql.Int, lineId)
//                     .input('amt', sql.Decimal(18, 3), reconciledAmt)
//                     .query(`
//                         UPDATE sales_invoice
//                         SET is_internal_reconsilation = 1,
//                             base_id = @base_id,
//                             base_line_id = @base_line_id,
//                             balance_amount = ISNULL(balance_amount, total) - @amt,
//                             paid_amount = ISNULL(paid_amount, 0) + @amt,
//                             status = CASE WHEN (ISNULL(balance_amount, total) - @amt) <= 0 THEN 'Closed' ELSE status END
//                         WHERE invoice_no = @invoice_no
//                     `);
//             }

//             // --------------------------------------------------------
//             // PURCHASE INVOICE
//             // --------------------------------------------------------
//             else if (item.origin === 'PI' || item.origin === 'Purchase Invoice' || item.document_type === 'PI') {
//                 const req2 = transaction ? new sql.Request(transaction) : pool.request();
//                 await req2
//                     .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
//                     .input('base_id', sql.Int, parent_id)
//                     .input('base_line_id', sql.Int, lineId)
//                     .input('amt', sql.Decimal(18, 3), reconciledAmt)
//                     .query(`
//                         UPDATE purchase_invoice
//                         SET is_internal_reconsilation = 1,
//                             base_id = @base_id,
//                             base_line_id = @base_line_id,
//                             balance_amount = ISNULL(balance_amount, total) - @amt,
//                             paid_amount = ISNULL(paid_amount, 0) + @amt,
//                             status = CASE WHEN (ISNULL(balance_amount, total) - @amt) <= 0 THEN 'Closed' ELSE status END
//                         WHERE invoice_no = @invoice_no
//                     `);
//             }

//             // --------------------------------------------------------
//             // INCOMING PAYMENT — Payment on Account (journal-based)
//             // --------------------------------------------------------
//             if (item.journal_entry_accounting_id) {
//                 const isTarget = targetItem && targetItem.journal_entry_accounting_id === item.journal_entry_accounting_id;
//                 const hasCreditValue = parseFloat(item.credit || 0) > 0;
//                 const req3 = transaction ? new sql.Request(transaction) : pool.request();

//                 if (isTarget && hasCreditValue && diffAmount > 0) {
//                     await req3
//                         .input('jea_id', sql.Int, item.journal_entry_accounting_id)
//                         .input('base_id', sql.Int, parent_id)
//                         .input('base_line_id', sql.Int, lineId)
//                         .input('balance_amount', sql.Decimal(18, 3), diffAmount)
//                         .query(`
//                             UPDATE journal_entry_accounting
//                             SET is_internal_reconsilation = 0,
//                                 base_id = @base_id,
//                                 base_line_id = @base_line_id,
//                                 balance_amount = @balance_amount
//                             WHERE id = @jea_id
//                         `);
//                 } else {
//                     await req3
//                         .input('jea_id', sql.Int, item.journal_entry_accounting_id)
//                         .input('base_id', sql.Int, parent_id)
//                         .input('base_line_id', sql.Int, lineId)
//                         .query(`
//                             UPDATE journal_entry_accounting
//                             SET is_internal_reconsilation = 1,
//                                 base_id = @base_id,
//                                 base_line_id = @base_line_id,
//                                 balance_amount = 0
//                             WHERE id = @jea_id
//                         `);
//                 }
//             }
//             // --------------------------------------------------------
//             // INCOMING PAYMENT — Regular (incoming_payments table)
//             // --------------------------------------------------------
//             else if (item.origin === 'IP') {
//                 const req4 = transaction ? new sql.Request(transaction) : pool.request();
//                 await req4
//                     .input('ip_id', sql.Int, item.document_id || item.id)
//                     .input('amt', sql.Decimal(18, 3), reconciledAmt)
//                     .query(`
//                         UPDATE incoming_payments
//                         SET open_balance = ISNULL(open_balance, total_amount) - @amt,
//                             applied_amount = ISNULL(applied_amount, 0) + @amt,
//                             status = CASE WHEN (ISNULL(open_balance, total_amount) - @amt) <= 0 THEN 'Closed' ELSE status END
//                         WHERE id = @ip_id
//                     `);
//             }

//             // --------------------------------------------------------
//             // OUTGOING PAYMENT
//             // --------------------------------------------------------
//             if (item.origin === 'OP') {
//                 const req5 = transaction ? new sql.Request(transaction) : pool.request();
//                 await req5
//                     .input('op_id', sql.Int, item.document_id || item.id)
//                     .input('amt', sql.Decimal(18, 3), reconciledAmt)
//                     .query(`
//                         UPDATE outgoing_payments
//                         SET open_balance = ISNULL(open_balance, total_amount) - @amt,
//                             status = CASE WHEN (ISNULL(open_balance, total_amount) - @amt) <= 0 THEN 'Closed' ELSE status END
//                         WHERE id = @op_id
//                     `);
//             }

//             // --------------------------------------------------------
//             // OPENING BALANCE
//             // --------------------------------------------------------
//             if (item.origin === 'OB') {
//                 const req6 = transaction ? new sql.Request(transaction) : pool.request();

//                 const newBalance = item.calculated_balance !== undefined ? item.calculated_balance : 0;
//                 const newStatus = item.calculated_status !== undefined ? item.calculated_status : 'Closed';

//                 await req6
//                     .input('id', sql.Int, item.document_id || item.id)
//                     .input('reconcile_amt', sql.Decimal(18, 3), newBalance)
//                     .input('status', sql.NVarChar, newStatus)
//                     .query(`
//                         UPDATE bp_opening_items 
//                         SET balance_amount = @reconcile_amt,
//                             status = @status 
//                         WHERE id = @id
//                     `);

//                 const reconciledAmount = parseFloat(item.balance_due || 0) - parseFloat(newBalance);
//                 const req7 = transaction ? new sql.Request(transaction) : pool.request();
//                 await req7
//                     .input('id', sql.Int, item.document_id || item.id)
//                     .input('reconciled_amount', sql.Decimal(18, 3), reconciledAmount)
//                     .query(`
//                         UPDATE bp_opening 
//                         SET paid_amount = ISNULL(paid_amount, 0) + @reconciled_amount,
//                             balance_amount = ISNULL(balance_amount, 0) - @reconciled_amount
//                         WHERE id = (SELECT bp_opening_id FROM bp_opening_items WHERE id = @id)
//                     `);
//             }
//         }
//     } catch (error) {
//         throw new Error(`Error inserting multiple Reconciliation items: ${error.message}`);
//     }
// }

static async insertMultiple(parent_id, items, req, transaction, total_reconciled = 0) {
    try {
        const pool = await getConnection(req);

        // Classify debit-side vs credit-side (mirrors frontend isDebitSide())
        function isDebitSideItem(item, hasInvoiceSelected) {
            // IP/OP are settlement (credit-side) items ONLY when an actual
            // invoice (SI/PI) is present to be settled. If no invoice is
            // selected (e.g. netting a JE directly against an OP), fall
            // through to normal debit/credit classification below.
            if ((item.origin === 'IP' || item.origin === 'OP') && hasInvoiceSelected) return false;
            const debit = parseFloat(item.debit || 0);
            const credit = parseFloat(item.credit || 0);
            const balance = parseFloat(item.balance_due || 0);
            return debit > 0 || (credit === 0 && balance > 0);
        }

        // ============================================================
        // Compute REAL consumption for credit-side items (IP/OP) —
        // they only actually consume up to total debit-side demand,
        // any excess stays open on the source document.
        // ============================================================
        // const hasInvoiceSelected = items.some(item => item.selected && (item.origin === 'SI' || item.origin === 'PI'));
        const hasInvoiceSelected = items.some(item => item.selected && item.origin === 'SI');

        let totalDebitDemand = 0;
        for (const item of items) {
            if (item.selected && item.origin !== 'OB' && isDebitSideItem(item, hasInvoiceSelected)) {
                totalDebitDemand += Math.abs(parseFloat(item.amount_to_reconcile || 0));
            }
        }

        // A selected OB item with a positive balance_due behaves like a debit-side
        // document (money owed) when it's being settled directly by a credit-side
        // item (IP/OP/JE) with no invoice in the mix. Without this, such credit-side
        // items never register any actual consumption against the OB, so their
        // source table never gets marked reconciled/closed.
        for (const item of items) {
            if (item.selected && item.origin === 'OB') {
                const obBalance = parseFloat(item.balance_due || 0);
                if (obBalance > 0) {
                    totalDebitDemand += Math.abs(parseFloat(item.amount_to_reconcile || 0));
                }
            }
        }

        let remainingDebitDemand = totalDebitDemand;
        for (const item of items) {
            if (item.selected && item.origin !== 'OB' && !isDebitSideItem(item, hasInvoiceSelected)) {
                const declared = Math.abs(parseFloat(item.amount_to_reconcile || 0));
                const consumed = Math.min(remainingDebitDemand, declared);
                item.actual_consumed = parseFloat(consumed.toFixed(3));
                remainingDebitDemand = parseFloat((remainingDebitDemand - consumed).toFixed(3));
            }
        }

        // 1. Calculate total selected non-OB amount (for OB offsetting math)
        let totalSelectedCredit = 0;
        for (const item of items) {
            if (item.selected && item.origin !== 'OB') {
                totalSelectedCredit += Math.abs(parseFloat(item.amount_to_reconcile || 0));
            }
        }

        const selectedOBItems = items.filter(item => item.selected && item.origin === 'OB');

        // 2. OB-vs-OB reconciliation (no non-OB items involved)
        if (totalSelectedCredit === 0 && selectedOBItems.length > 1) {
            let negSum = 0;
            let posSum = 0;
            for (const obItem of selectedOBItems) {
                const val = parseFloat(obItem.balance_due || 0);
                if (val < 0) negSum += Math.abs(val);
                else posSum += Math.abs(val);
            }
            const obReconciliationAmount = Math.min(negSum, posSum);

            let remainingNegCredit = obReconciliationAmount;
            let remainingPosCredit = obReconciliationAmount;

            for (const obItem of selectedOBItems) {
                const balance = parseFloat(obItem.balance_due || 0);
                const absBalance = Math.abs(balance);
                const originalSign = balance < 0 ? -1 : 1;

                let newBalance = balance;
                let newStatus = 'Open';

                if (balance < 0) {
                    if (remainingNegCredit >= absBalance) {
                        newBalance = 0;
                        newStatus = 'Closed';
                        remainingNegCredit -= absBalance;
                    } else {
                        newBalance = originalSign * (absBalance - remainingNegCredit);
                        newStatus = 'Open';
                        remainingNegCredit = 0;
                    }
                } else {
                    if (remainingPosCredit >= absBalance) {
                        newBalance = 0;
                        newStatus = 'Closed';
                        remainingPosCredit -= absBalance;
                    } else {
                        newBalance = originalSign * (absBalance - remainingPosCredit);
                        newStatus = 'Open';
                        remainingPosCredit = 0;
                    }
                }

                obItem.calculated_balance = newBalance;
                obItem.calculated_status = newStatus;
            }
        } else {
            // Standard case: reconcile selected OB items against selected non-OB items
            let remainingCredit = totalSelectedCredit;

            for (const obItem of selectedOBItems) {
                const balance = parseFloat(obItem.balance_due || 0);
                const absBalance = Math.abs(balance);
                const originalSign = balance < 0 ? -1 : 1;

                let newBalance = balance;
                let newStatus = 'Open';

                if (remainingCredit >= absBalance) {
                    newBalance = 0;
                    newStatus = 'Closed';
                    remainingCredit -= absBalance;
                } else {
                    newBalance = originalSign * (absBalance - remainingCredit);
                    newStatus = 'Open';
                    remainingCredit = 0;
                }

                obItem.calculated_balance = newBalance;
                obItem.calculated_status = newStatus;
            }
        }

        // ============================================================
        // Process each item: insert reconciliation line + update source doc
        // ============================================================
        for (const item of items) {
            // Line item table always stores what the user DECLARED (for audit/display)
            const reconciledAmt = Math.abs(parseFloat(item.amount_to_reconcile || 0));
            // But source-document balance updates use ACTUAL consumption where computed
            const consumedAmt = item.actual_consumed !== undefined ? item.actual_consumed : reconciledAmt;

            const request = transaction ? new sql.Request(transaction) : pool.request();
            const insertRes = await request
                .input('parent_id', sql.Int, parent_id)
                .input('origin', sql.NVarChar, item.origin || null)
                .input('origin_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : null)
                .input('posting_date', sql.Date, item.posting_date || null)
                .input('amount', sql.Decimal(18, 3), item.amount || 0)
                .input('balance_due', sql.Decimal(18, 3), item.balance_due || 0)
                .input('amount_to_reconcile', sql.Decimal(18, 3), item.amount_to_reconcile || 0)
                .input('details', sql.NVarChar, item.details || null)
                .input('selected', sql.Bit, item.selected ? 1 : 0)
                .query(`
                    INSERT INTO ${this.tablename} (
                        [parent_id], [origin], [origin_no], [posting_date],
                        [amount], [balance_due], [amount_to_reconcile],
                        [details], [selected]
                    )
                    OUTPUT INSERTED.id
                    VALUES (
                        @parent_id, @origin, @origin_no, @posting_date,
                        @amount, @balance_due, @amount_to_reconcile,
                        @details, @selected
                    )
                `);

            const lineId = insertRes.recordset[0]?.id;
            if (!lineId) continue;

            // --------------------------------------------------------
            // Sync the audit line with the REAL amount consumed for
            // credit-side settlement items (IP/OP). Without this, the
            // line keeps the full amount the user declared even when
            // only part of it was actually applied against outstanding
            // debit-side demand — which makes getHistory's reconcile_status
            // calculation (SUM of amount_to_reconcile) overstate how much
            // of that document is really reconciled.
            // --------------------------------------------------------
            if (item.actual_consumed !== undefined && Math.abs(item.actual_consumed - reconciledAmt) > 0.001) {
                const reqSyncAmt = transaction ? new sql.Request(transaction) : pool.request();
                await reqSyncAmt
                    .input('line_id', sql.Int, lineId)
                    .input('actual_amt', sql.Decimal(18, 3), item.actual_consumed)
                    .query(`
                        UPDATE internal_reconciliation_items
                        SET amount_to_reconcile = @actual_amt
                        WHERE id = @line_id
                    `);
            }

            // --------------------------------------------------------
            // SALES INVOICE (debit-side — always fully consumed by declared amount)
            // --------------------------------------------------------
            if (item.origin === 'SI' || item.origin === 'Sales Invoice' || item.document_type === 'SI') {
                const req1 = transaction ? new sql.Request(transaction) : pool.request();
                await req1
                    .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('amt', sql.Decimal(18, 3), reconciledAmt)
                    .query(`
                        UPDATE sales_invoice
                        SET is_internal_reconsilation = 1,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            balance_amount = ISNULL(balance_amount, total) - @amt,
                            paid_amount = ISNULL(paid_amount, 0) + @amt,
                            status = CASE WHEN (ISNULL(balance_amount, total) - @amt) <= 0 THEN 'Closed' ELSE status END
                        WHERE invoice_no = @invoice_no
                    `);
            }

            // --------------------------------------------------------
            // PURCHASE INVOICE (debit-side for suppliers — same as SI)
            // --------------------------------------------------------
            else if (item.origin === 'PI' || item.origin === 'Purchase Invoice' || item.document_type === 'PI') {
                const req2 = transaction ? new sql.Request(transaction) : pool.request();
                await req2
                    .input('invoice_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('amt', sql.Decimal(18, 3), reconciledAmt)
                    .query(`
                        UPDATE purchase_invoice
                        SET is_internal_reconsilation = 1,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            balance_amount = ISNULL(balance_amount, total) - (@amt / ISNULL(exchange_rate, 1)),
                            paid_amount = ISNULL(paid_amount, 0) + (@amt / ISNULL(exchange_rate, 1)),
                            status = CASE WHEN (ISNULL(balance_amount, total) - (@amt / ISNULL(exchange_rate, 1))) <= 0 THEN 'Closed' ELSE status END
                        WHERE invoice_no = @invoice_no
                    `);
            }

               // --------------------------------------------------------
            // SALES CREDIT MEMO (credit-side - reduces customer balance)
            // --------------------------------------------------------
            else if (item.origin === 'SCM' || item.origin === 'Sales Credit Memo' || item.document_type === 'SCM' || item.origin === 'CM') {
                const reqSCM = transaction ? new sql.Request(transaction) : pool.request();
                await reqSCM
                    .input('credit_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('amt', sql.Decimal(18, 3), consumedAmt)
                    .query(`
                        UPDATE sales_creditmemo
                        SET is_internal_reconsilation = 1,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            balance_amount = ISNULL(balance_amount, total) - @amt,
                            paid_amount = ISNULL(paid_amount, 0) + @amt,
                            status = CASE 
                                WHEN (ISNULL(balance_amount, total) - @amt) <= 0.001 
                                THEN 'Closed' 
                                ELSE status 
                            END
                        WHERE credit_no = @credit_no
                    `);
            }

            // --------------------------------------------------------
            // PURCHASE CREDIT MEMO (credit-side for suppliers)
            // --------------------------------------------------------
            else if (item.origin === 'PCM' || item.origin === 'Purchase Credit Memo') {
                const reqPCM = transaction ? new sql.Request(transaction) : pool.request();
                await reqPCM
                    .input('credit_no', sql.NVarChar, item.origin_no ? item.origin_no.toString() : '')
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('amt', sql.Decimal(18, 3), consumedAmt)
                    .query(`
                        UPDATE purchase_creditmemo
                        SET is_internal_reconsilation = 1,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            balance_amount = ISNULL(balance_amount, total) - (@amt / ISNULL(exchange_rate, 1)),
                            paid_amount = ISNULL(paid_amount, 0) + (@amt / ISNULL(exchange_rate, 1)),
                            status = CASE 
                                WHEN (ISNULL(balance_amount, total) - (@amt / ISNULL(exchange_rate, 1))) <= 0.001 
                                THEN 'Closed' 
                                ELSE status 
                            END
                        WHERE credit_no = @credit_no
                    `);
            }

            // --------------------------------------------------------
            // INCOMING PAYMENT — Payment on Account (journal-based, credit-side)
            // --------------------------------------------------------
            if (item.journal_entry_accounting_id) {
                const originalBalance = Math.abs(parseFloat(item.balance_due || 0));
                const newBalance = parseFloat((originalBalance - consumedAmt).toFixed(3));
                const isFullyReconciled = newBalance <= 0.001;

                const req3 = transaction ? new sql.Request(transaction) : pool.request();
                await req3
                    .input('jea_id', sql.Int, item.journal_entry_accounting_id)
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('balance_amount', sql.Decimal(18, 3), isFullyReconciled ? 0 : newBalance)
                    .input('is_recon', sql.Bit, isFullyReconciled ? 1 : 0)
                    .query(`
                        UPDATE journal_entry_accounting
                        SET is_internal_reconsilation = @is_recon,
                            base_id = @base_id,
                            base_line_id = @base_line_id,
                            balance_amount = @balance_amount
                        WHERE id = @jea_id
                    `);
            }
            // --------------------------------------------------------
            // INCOMING PAYMENT — Regular (incoming_payments table, credit-side)
            // --------------------------------------------------------
            else if (item.origin === 'IP') {
                const req4 = transaction ? new sql.Request(transaction) : pool.request();
                const ipUpdateResult = await req4
                    .input('ip_id', sql.Int, item.document_id || item.id)
                    .input('amt', sql.Decimal(18, 3), consumedAmt)
                    .query(`
            UPDATE incoming_payments
            SET open_balance = ISNULL(open_balance, total_amount) - @amt,
                applied_amount = ISNULL(applied_amount, 0) + @amt,
                status = CASE WHEN (ISNULL(open_balance, total_amount) - @amt) <= 0 THEN 'Closed' ELSE status END
            OUTPUT INSERTED.status
            WHERE id = @ip_id
        `);

                const isFullyReconciled = ipUpdateResult.recordset[0]?.status === 'Closed';

                const req4b = transaction ? new sql.Request(transaction) : pool.request();
                await req4b
                    .input('ip_id', sql.Int, item.document_id || item.id)
                    .input('base_id', sql.Int, parent_id)
                    .input('base_line_id', sql.Int, lineId)
                    .input('is_recon', sql.Bit, isFullyReconciled ? 1 : 0)
                    .query(`
            UPDATE jea
            SET jea.is_internal_reconsilation = @is_recon,
                jea.base_id = @base_id,
                jea.base_line_id = @base_line_id
            FROM journal_entry_accounting jea
            INNER JOIN journal_entry je ON je.id = jea.journal_id
            WHERE je.origin = 'IP' AND je.origin_no = @ip_id
              AND jea.gl_account_id = (SELECT vendor_id FROM incoming_payments WHERE id = @ip_id)
        `);
            }
            // --------------------------------------------------------
            // OUTGOING PAYMENT (credit-side for suppliers — same FIFO logic)
            // --------------------------------------------------------
            if (item.origin === 'OP') {
                const req5 = transaction ? new sql.Request(transaction) : pool.request();
                console.log('OP UPDATE DEBUG:', { document_id: item.document_id, id: item.id, op_id: item.document_id || item.id, consumedAmt });
                const opUpdateResult = await req5
                    .input('op_id', sql.Int, item.document_id || item.id)
                    .input('amt', sql.Decimal(18, 3), consumedAmt)
                    .query(`
            UPDATE outgoing_payments
            SET open_balance = ISNULL(open_balance, total_amount) - @amt,
                status = CASE WHEN (ISNULL(open_balance, total_amount) - @amt) <= 0 THEN 'Closed' ELSE status END
            WHERE id = @op_id
        `);
                console.log('OP UPDATE ROWS AFFECTED:', opUpdateResult.rowsAffected);
            }

            // --------------------------------------------------------
            // OPENING BALANCE
            // --------------------------------------------------------
            if (item.origin === 'OB') {
                const req6 = transaction ? new sql.Request(transaction) : pool.request();

                const newBalance = item.calculated_balance !== undefined ? item.calculated_balance : 0;
                const newStatus = item.calculated_status !== undefined ? item.calculated_status : 'Closed';

                await req6
                    .input('id', sql.Int, item.document_id || item.id)
                    .input('reconcile_amt', sql.Decimal(18, 3), newBalance)
                    .query(`
                        UPDATE bp_opening_items 
                        SET opening_balance = @reconcile_amt
                        WHERE id = @id
                    `);

                // Correct the audit line to show what was ACTUALLY applied,
                // not what the user declared/selected on screen.
                const actualConsumed = parseFloat(item.balance_due || 0) - parseFloat(newBalance);
                const reqFix = transaction ? new sql.Request(transaction) : pool.request();
                await reqFix
                    .input('line_id', sql.Int, lineId)
                    .input('actual_amt', sql.Decimal(18, 3), actualConsumed)
                    .query(`
                        UPDATE internal_reconciliation_items
                        SET amount_to_reconcile = @actual_amt
                        WHERE id = @line_id
                    `);

                // const reconciledAmount = parseFloat(item.balance_due || 0) - parseFloat(newBalance);
                // const req7 = transaction ? new sql.Request(transaction) : pool.request();
                // await req7
                //     .input('id', sql.Int, item.document_id || item.id)
                //     .input('reconciled_amount', sql.Decimal(18, 3), reconciledAmount)
                //     .query(`
                //         UPDATE bp_opening 
                //         SET paid_amount = ISNULL(paid_amount, 0) + @reconciled_amount,
                //             balance_amount = ISNULL(balance_amount, 0) - @reconciled_amount
                //         WHERE id = (SELECT bp_opening_id FROM bp_opening_items WHERE id = @id)
                //     `);
                
                
                // Note: bp_opening (parent) has no paid_amount/balance_amount columns —
                // the reconciled balance is tracked per-line on bp_opening_items.opening_balance
                // (updated above via req6). Nothing to update at the parent level.
            }
        }
    } catch (error) {
        console.error('insertMultiple RAW ERROR:', error);
        console.error('insertMultiple ERROR STACK:', error.stack);
        if (error.originalError) {
            console.error('insertMultiple SQL ORIGINAL ERROR:', error.originalError);
        }
        throw new Error(`Error inserting multiple Reconciliation items: ${error.message}`);
    }
}
}

module.exports = InternalReconciliationItems;
