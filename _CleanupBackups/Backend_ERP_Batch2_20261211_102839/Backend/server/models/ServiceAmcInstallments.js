const getConnection = require('../server');
const sql = require('mssql');

class ServiceAmcInstallments {
    static tablename = 'service_amc_installments';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT ai.id, ai.amc_id, ai.s_no,
                      FORMAT(ai.installment_date, 'yyyy-MM-dd') AS installment_date,
                      FORMAT(ai.payment_date, 'yyyy-MM-dd') AS payment_date,
                      ai.amount_to_be_paid, ai.amount_paid, ai.payment_status,
                      ai.incoming_payment_id, ip.incoming_no AS incoming_payment_no,
                      ai.is_deleted, ai.created_by, ai.created_at, ai.updated_by, ai.updated_at
                    FROM ${this.tablename} ai
                    LEFT JOIN incoming_payments ip ON ip.id = ai.incoming_payment_id
                    WHERE ai.amc_id = @parent_id
                    AND (ai.is_deleted = 0 OR ai.is_deleted IS NULL)
                    ORDER BY ai.s_no, ai.id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching AMC installments by parent ID: ${error.message}`);
        }
    }

    // Open (unpaid/partially paid) installments for a customer, in the same
    // shape ServiceInvoice.getInvoiceByVendor returns, so the Incoming Payment
    // screen can merge them into its picker without any extra mapping.
    static async getByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`
                    SELECT ai.[id], ai.[id] as [invoice_id], a.[id] as [amc_id], a.[customer_id], '' as [transaction_type]
                      ,a.amc_no + ' / Inst ' + CAST(ai.s_no AS NVARCHAR(10)) as [document_no]
                      ,CAST(ai.s_no AS NVARCHAR(10)) + ' of ' + CAST(ISNULL(a.no_of_installments, 1) AS NVARCHAR(10)) as [installment]
                      ,ai.payment_status as [status]
                      ,'AMI' as [document_type]
                      ,FORMAT(ai.installment_date, 'yyyy-MM-dd') as [document_date]
                      ,'' as [arrears]
                      ,DATEDIFF(DAY, GETDATE(), ai.installment_date) AS overdue_days
                      ,ai.amount_to_be_paid as [sub_total]
                      ,ai.amount_to_be_paid as [total]
                      ,(ai.amount_to_be_paid - ISNULL(ai.amount_paid, 0)) as [balance_due]
                      ,'' as [blocked]
                      ,0 as [cash_discount_percent]
                      ,0 as [total_rounding]
                      ,(ai.amount_to_be_paid - ISNULL(ai.amount_paid, 0)) as [total_payment]
                      ,'' as [distr_rule]
                    FROM ${this.tablename} ai
                    INNER JOIN service_amc a ON a.id = ai.amc_id
                    WHERE a.customer_id = @vendor_id
                    AND (ai.is_deleted = 0 OR ai.is_deleted IS NULL)
                    AND (ai.amount_to_be_paid - ISNULL(ai.amount_paid, 0)) > 0
                    ORDER BY ai.installment_date
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching AMC installments by vendor: ${error.message}`);
        }
    }

    // Upserts the installment schedule sent from the AMC screen. Rows with an
    // id are updated (payment_status / incoming_payment_id are left alone —
    // those are only ever changed by updatePayments below); rows without one
    // are inserted. Mirrors ServiceAMCItems.insertMultiple.
    static async insertMultiple(amc_id, items, userId, req, transaction) {
        try {
            function safeNum(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
                    return defaultValue;
                }
                const parsed = Number(value);
                return isNaN(parsed) ? defaultValue : parsed;
            }

            function safeDate(value) {
                if (!value || value === 'null' || value === 'NaN-NaN-NaN') {
                    return null;
                }
                return value;
            }

            const pool = await getConnection(req);
            const insertedIds = [];

            for (let index = 0; index < items.length; index++) {
                const data = items[index];
                let request = transaction ? new sql.Request(transaction) : pool.request();

                request
                    .input('id', sql.Int, data.id || null)
                    .input('amc_id', sql.Int, amc_id)
                    .input('s_no', sql.Int, safeNum(data.s_no, index + 1))
                    .input('installment_date', sql.Date, safeDate(data.installment_date))
                    .input('payment_date', sql.Date, safeDate(data.payment_date))
                    .input('amount_to_be_paid', sql.Decimal(18, 5), safeNum(data.amount_to_be_paid, 0))
                    .input('amount_paid', sql.Decimal(18, 5), safeNum(data.amount_paid, 0))
                    .input('payment_status', sql.NVarChar(20), data.payment_status || 'Pending')
                    .input('created_by', sql.Int, userId)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date());

                let result;
                if (data.id) {
                    result = await request.query(`
                        UPDATE ${this.tablename} SET
                            s_no = @s_no,
                            installment_date = @installment_date,
                            payment_date = @payment_date,
                            amount_to_be_paid = @amount_to_be_paid,
                            amount_paid = @amount_paid,
                            payment_status = @payment_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                    `);
                    insertedIds.push(data.id);
                } else {
                    result = await request.query(`
                        INSERT INTO ${this.tablename} (
                            amc_id, s_no, installment_date, payment_date,
                            amount_to_be_paid, amount_paid, payment_status,
                            created_by, created_at, updated_by, updated_at
                        ) VALUES (
                            @amc_id, @s_no, @installment_date, @payment_date,
                            @amount_to_be_paid, @amount_paid, @payment_status,
                            @created_by, @created_at, @updated_by, @updated_at
                        );
                        SELECT SCOPE_IDENTITY() AS id;
                    `);
                    const newId = result.recordset[0].id;
                    insertedIds.push(newId);
                }
            }
            return insertedIds;
        } catch (error) {
            console.error('Error inserting/updating AMC installments:', error);
            throw new Error(`Error inserting/updating AMC installments: ${error.message}`);
        }
    }

    // Applies an Incoming Payment allocation to one installment row. Mirrors
    // ServiceInvoice.updatePayments: works off the snapshot of balance_due /
    // total_payment the picker already had, rather than re-reading the row.
    static async updatePayments(data, req, transaction) {
        try {
            const paid_amount = Number(data.total_payment) || 0;
            const balance_amount = Number(data.balance_due) - paid_amount;
            const new_status = balance_amount <= 0 ? 'Paid' : (paid_amount > 0 ? 'Partial' : 'Pending');

            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, data.id)
                .input('paid_amount', sql.Decimal(18, 5), paid_amount)
                .input('payment_status', sql.NVarChar(20), new_status)
                .input('incoming_payment_id', sql.Int, data.incoming_payment_id || null)
                .input('payment_date', sql.Date, data.payment_date || new Date())
                .query(`UPDATE ${this.tablename} SET
                    amount_paid = ISNULL(amount_paid, 0) + @paid_amount,
                    payment_status = @payment_status,
                    incoming_payment_id = @incoming_payment_id,
                    payment_date = @payment_date
                WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating AMC installment payment: ${error.message}`);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();
            await request
                .input('id', sql.Int, id)
                .query(`UPDATE ${this.tablename} SET is_deleted = 1 WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting AMC installment: ${error.message}`);
        }
    }
}

module.exports = ServiceAmcInstallments;
