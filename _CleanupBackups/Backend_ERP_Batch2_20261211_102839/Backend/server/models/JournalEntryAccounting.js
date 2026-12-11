const getConnection = require('../server');
const sql = require('mssql');
const BusinessPartner = require('./BusinessPartner');

class JournalEntryAccounting {
    static tablename = 'journal_entry_accounting';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching journal entry accounting records:', err);
            throw new Error('Error fetching journal entry accounting records');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching journal entry accounting record by ID:', err);
            throw new Error('Error fetching journal entry accounting record by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*, B.account_no, B.account_name,    C.account_no AS control_account_no,
                C.account_name AS control_account_name,
                    (CASE 
                            WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
                            WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
                            ELSE '' 
                        END) AS cost_head_1_code,
                        (CASE 
                            WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
                            WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
                            ELSE '' 
                        END) AS cost_head_2_code,
                        (CASE 
                            WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
                            WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
                            ELSE '' 
                        END) AS cost_head_3_code,
                        (CASE 
                            WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
                            WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
                            ELSE '' 
                        END) AS cost_head_4_code,
                        (CASE 
                            WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
                            WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
                            ELSE '' 
                        END) AS cost_head_5_code
                     FROM ${this.tablename} as A  LEFT JOIN chart_accounts AS B ON A.gl_account_id = B.id
            LEFT JOIN chart_accounts AS C ON A.control_account_id = C.id WHERE journal_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales delivery item by delivery_id ID:', err);
            throw new Error('Error fetching sales delivery item by delivery_id ID');
        }
    }
    static async deleteByParentId(journal_id, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('journal_id', sql.Int, journal_id)
                .query(`DELETE FROM ${this.tablename} WHERE journal_id = @journal_id`);
            return true;
        } catch (err) {
            console.error('Error deleting journal entry accounting records:', err);
            throw new Error('Error deleting journal entry accounting records');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('journal_id', sql.Int, data.journal_id)
                .input('gl_account_id', sql.Int, data.gl_account_id)
                .input('debit', sql.Float, data.debit)
                .input('credit', sql.Float, data.credit)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('gross_value', sql.Float, data.gross_value)
                .input('bas_amount', sql.Float, data.bas_amount)
                .input('remarks', sql.Text, data.remarks)
                .input('control_account_id', sql.Int, data.control_account_id || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('debit_sc', sql.Float, data.debit_sc || null)
                .input('credit_sc', sql.Float, data.credit_sc || null)
                       .input('debit_fc', sql.Float, data.debit_fc || null)
                .input('credit_fc', sql.Float, data.credit_fc || null)
                .input('branch_id', sql.Int, data.branch_id || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        journal_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, remarks, control_account_id,  debit_fc, credit_fc, branch_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @journal_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, @remarks, @control_account_id,  @debit_fc, @credit_fc, @branch_id, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating journal entry accounting record:', err);
            throw new Error('Error creating journal entry accounting record');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('journal_id', sql.Int, data.journal_id)
                .input('gl_account_id', sql.Int, data.gl_account_id)
                .input('debit', sql.Float, data.debit)
                .input('credit', sql.Float, data.credit)
                  .input('debit_fc', sql.Float, data.debit_fc || null)
                .input('credit_fc', sql.Float, data.credit_fc || null)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('gross_value', sql.Float, data.gross_value)
                .input('bas_amount', sql.Float, data.bas_amount)
                .input('remarks', sql.Text, data.remarks)
                .input('control_account_id', sql.Int, data.control_account_id || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE ${this.tablename} SET
                        journal_id = @journal_id,
                         gl_account_id = @gl_account_id,
                        gl_account_id = @gl_account_id,
                        debit = @debit,
                        credit = @credit,
                        tax_amount = @tax_amount,
                        gross_value = @gross_value,
                        bas_amount = @bas_amount,
                         debit_fc = @debit_fc,
                        credit_fc = @credit_fc,
                        branch_id = @branch_id,
                        remarks = @remarks,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating journal entry accounting record:', err);
            throw new Error('Error updating journal entry accounting record');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting journal entry accounting record:', err);
            throw new Error('Error deleting journal entry accounting record');
        }
    }

    // static async insertMultiple(journal_id, accountingItems, userId, req, transaction) {
    //     try {
    //         const pool = await getConnection(req);
    //         for (const data of accountingItems) {
    //             const checkResult = await pool.request()
    //                 .input('id', sql.Int, data.id)
    //                 .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

    //             if (data.gl_account_id != "") {
    //                 // let request = await pool.request();
    //                 let request = (transaction ? new sql.Request(transaction) : pool.request())
    //                 // const result = await pool.request()

    //                 request.input('id', sql.Int, data.id);
    //                 request.input('journal_id', sql.Int, journal_id);
    //                 request.input('gl_account_id', sql.Int, data.gl_account_id);
    //                 request.input('debit', sql.Float, data.debit || null);
    //                 request.input('credit', sql.Float, data.credit || null);
    //                 request.input('tax_amount', sql.Float, data.tax_amount || null);
    //                 request.input('gross_value', sql.Float, data.gross_value || null);
    //                 request.input('bas_amount', sql.Float, data.bas_amount || null);
    //                 request.input('remarks', sql.Text, data.remarks);
    //                  request.input('control_account_id', sql.Int, data.control_account_id || null);
    //                 request.input('created_by', sql.Int, userId);
    //                 request.input('created_at', sql.DateTime, data.created_at || new Date());
    //                 request.input('updated_by', sql.Int, userId);
    //                 request.input('updated_at', sql.DateTime, data.updated_at || new Date());
    //                 request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
    //                 request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
    //                 request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
    //                 request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
    //                 request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
    //                 request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
    //                 request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
    //                 request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
    //                 request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
    //                 request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
    //                 request.input('debit_sc', sql.Float, data.debit_sc || null);
    //                 request.input('credit_sc', sql.Float, data.credit_sc || null);
    //                 request.input('debit_fc', sql.Float, data.debit_fc || null);
    //                 request.input('credit_fc', sql.Float, data.credit_fc || null);

    //                 request.input('lc_currency_id', sql.Int, data.lc_currency_id || null);
    //                 request.input('sc_currency_id', sql.Int, data.sc_currency_id || null);



    //                 if (checkResult.recordset.length > 0 && data.gl_account_id != "") {
    //                     await request.query(`
    //                         UPDATE ${this.tablename} SET
    //                             journal_id = @journal_id,
    //                             gl_account_id = @gl_account_id,
    //                             debit = @debit,
    //                             credit = @credit,
    //                             tax_amount = @tax_amount,
    //                             gross_value = @gross_value,
    //                             bas_amount = @bas_amount,
    //                             remarks = @remarks,
    //                             control_account_id = @control_account_id,
    //                             updated_by = @updated_by,
    //                             updated_at = @updated_at,
    //                             cost_head_1 = @cost_head_1, 
    //                             cost_head_2 = @cost_head_2, 
    //                             cost_head_3 = @cost_head_3, 
    //                             cost_head_4 = @cost_head_4, 
    //                             cost_head_5 = @cost_head_5,
    //                             cost_head_1_type = @cost_head_1_type, 
    //                             cost_head_2_type = @cost_head_2_type, 
    //                             cost_head_3_type = @cost_head_3_type, 
    //                             cost_head_4_type = @cost_head_4_type, 
    //                             cost_head_5_type = @cost_head_5_type,
    //                             debit_sc = @debit_sc,
    //                             credit_sc = @credit_sc,
    //                             debit_fc = @debit_fc,
    //                             credit_fc = @credit_fc,
    //                             lc_currency_id = @lc_currency_id,
    //                             sc_currency_id = @sc_currency_id
    //                         WHERE id = @id
    //                     `);
    //                 } else {
    //                     await request.query(`
    //                         INSERT INTO ${this.tablename} (
    //                             journal_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, remarks, control_account_id, created_by, created_at,
    //                             cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
    //                             cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
    //                             debit_sc, credit_sc,  debit_fc, credit_fc, lc_currency_id, sc_currency_id
    //                         ) VALUES (
    //                             @journal_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, @remarks, @control_account_id, @created_by, @created_at,
    //                             @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
    //                             @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
    //                             @debit_sc, @credit_sc, @debit_fc, @credit_fc, @lc_currency_id, @sc_currency_id
    //                         )
    //                     `);
    //                 }
    //             }
    //         }
    //         return true;
    //     } catch (err) {
    //         console.error('Error creating journal entry accounting records:', err);
    //         throw new Error('Error creating journal entry accounting records');
    //     }
    // }

    ////WITH BP CONTROL ACCOUNT////////////////

//  static async insertMultiple(journal_id, accountingItems, userId, req, transaction) {
//     try {
//         const pool = await getConnection(req);
//         for (const data of accountingItems) {
//             const checkResult = await pool.request()
//                 .input('id', sql.Int, data.id)
//                 .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

//             if (data.gl_account_id != "") {
//                 let request = (transaction ? new sql.Request(transaction) : pool.request());
                
//                 // Determine control_account_id if it's a business partner
//                 let control_account_id = data.control_account_id || null;
                
//                 // ====== FIX FOR REMARKS ======
//                 console.log('🔍 Full item data:', JSON.stringify(data, null, 2));
//                 console.log('🔍 partner_type:', data.partner_type);
//                 console.log('🔍 type:', data.type);
//                 console.log('🔍 account_name:', data.account_name);
                
//                 let remarks = 'GL Account'; // Default
                
//                 // If partner_type exists, use it as remarks
//                 if (data.partner_type && data.partner_type !== '') {
//                     remarks = data.partner_type;
//                     console.log(`✅ Remarks set to partner_type: ${remarks}`);
//                 } 
//                 // If it's a business partner but no partner_type, check type
//                 else if (data.type === 'businesspartner') {
//                     remarks = 'Business Partner';
//                     console.log(`✅ Remarks set to: Business Partner`);
//                 }
//                 // For GL accounts, use account_name
//                 else if (data.account_name && data.account_name !== '') {
//                     remarks = data.account_name;
//                     console.log(`✅ Remarks set to account_name: ${remarks}`);
//                 }
                
//                 console.log('📝 Final remarks:', remarks);
//                 // ====== END FIX FOR REMARKS ======
                
//                 // If partner_id exists, fetch the appropriate control account
//                 if (data.partner_id && data.partner_type) {
//                     try {
//                         const partnerBP = await BusinessPartner.getById(data.partner_id, req);
                        
//                         if (partnerBP) {
//                             if (String(data.partner_type).toLowerCase() === 'customer') {
//                                 control_account_id = partnerBP.accounts_receivable_id;
//                                 console.log(`💰 Customer - Accounts Receivable ID: ${control_account_id}`);
//                             } else if (String(data.partner_type).toLowerCase() === 'vendor' || String(data.partner_type).toLowerCase() === 'supplier') {
//                                 control_account_id = partnerBP.accounts_payable_id;
//                                 console.log(`💰 Vendor - Accounts Payable ID: ${control_account_id}`);
//                             } else {
//                                 control_account_id = partnerBP.accounts_receivable_id || partnerBP.accounts_payable_id;
//                                 console.log(`💰 Default control account ID: ${control_account_id}`);
//                             }
//                         }
//                     } catch (err) {
//                         console.error('Error fetching business partner control account:', err);
//                     }
//                 }

//                 // Build the request with all parameters
//                 request.input('id', sql.Int, data.id);
//                 request.input('journal_id', sql.Int, journal_id);
//                 request.input('gl_account_id', sql.Int, data.gl_account_id);
//                 request.input('debit', sql.Float, data.debit || null);
//                 request.input('credit', sql.Float, data.credit || null);
//                 request.input('tax_amount', sql.Float, data.tax_amount || null);
//                 request.input('gross_value', sql.Float, data.gross_value || null);
//                 request.input('bas_amount', sql.Float, data.bas_amount || null);
//                 request.input('remarks', sql.NVarChar, remarks);
//                 request.input('control_account_id', sql.Int, control_account_id);
//                 request.input('created_by', sql.Int, userId);
//                 request.input('created_at', sql.DateTime, data.created_at || new Date());
//                 request.input('updated_by', sql.Int, userId);
//                 request.input('updated_at', sql.DateTime, data.updated_at || new Date());
//                 request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
//                 request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
//                 request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
//                 request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
//                 request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
//                 request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
//                 request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
//                 request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
//                 request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
//                 request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
//                 request.input('debit_sc', sql.Float, data.debit_sc || null);
//                 request.input('credit_sc', sql.Float, data.credit_sc || null);
//                 request.input('debit_fc', sql.Float, data.debit_fc || null);
//                 request.input('credit_fc', sql.Float, data.credit_fc || null);
//                 request.input('lc_currency_id', sql.Int, data.lc_currency_id || null);
//                 request.input('sc_currency_id', sql.Int, data.sc_currency_id || null);

//                 if (checkResult.recordset.length > 0 && data.gl_account_id != "") {
//                     await request.query(`
//                         UPDATE ${this.tablename} SET
//                             journal_id = @journal_id,
//                             gl_account_id = @gl_account_id,
//                             debit = @debit,
//                             credit = @credit,
//                             tax_amount = @tax_amount,
//                             gross_value = @gross_value,
//                             bas_amount = @bas_amount,
//                             remarks = @remarks,
//                             control_account_id = @control_account_id,
//                             updated_by = @updated_by,
//                             updated_at = @updated_at,
//                             cost_head_1 = @cost_head_1, 
//                             cost_head_2 = @cost_head_2, 
//                             cost_head_3 = @cost_head_3, 
//                             cost_head_4 = @cost_head_4, 
//                             cost_head_5 = @cost_head_5,
//                             cost_head_1_type = @cost_head_1_type, 
//                             cost_head_2_type = @cost_head_2_type, 
//                             cost_head_3_type = @cost_head_3_type, 
//                             cost_head_4_type = @cost_head_4_type, 
//                             cost_head_5_type = @cost_head_5_type,
//                             debit_sc = @debit_sc,
//                             credit_sc = @credit_sc,
//                             debit_fc = @debit_fc,
//                             credit_fc = @credit_fc,
//                             lc_currency_id = @lc_currency_id,
//                             sc_currency_id = @sc_currency_id
//                         WHERE id = @id
//                     `);
//                 } else {
//                     await request.query(`
//                         INSERT INTO ${this.tablename} (
//                             journal_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, remarks, control_account_id, created_by, created_at,
//                             cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
//                             cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
//                             debit_sc, credit_sc, debit_fc, credit_fc, lc_currency_id, sc_currency_id
//                         ) VALUES (
//                             @journal_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, @remarks, @control_account_id, @created_by, @created_at,
//                             @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
//                             @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
//                             @debit_sc, @credit_sc, @debit_fc, @credit_fc, @lc_currency_id, @sc_currency_id
//                         )
//                     `);
//                 }
//             }
//         }
//         return true;
//     } catch (err) {
//         console.error('Error creating journal entry accounting records:', err);
//         throw new Error('Error creating journal entry accounting records');
//     }
// }

////////with bp type and partner type////


static async insertMultiple(journal_id, accountingItems, userId, req, transaction) {
    try {
        const pool = await getConnection(req);
        for (const data of accountingItems) {
            const checkResult = await pool.request()
                .input('id', sql.Int, data.id)
                .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

            if (data.gl_account_id != "") {
                let request = (transaction ? new sql.Request(transaction) : pool.request());

                // ====== NORMALIZE PARTNER TYPE (handles both `partner_type` and `bp_type`) ======
                // Some payloads send `partner_type`, others send `bp_type`. Treat them as the same field.
                const rawPartnerType = data.partner_type || data.bp_type || '';
                const normalizedPartnerType = String(rawPartnerType).trim();

                console.log('🔍 Full item data:', JSON.stringify(data, null, 2));
                console.log('🔍 partner_type:', data.partner_type);
                console.log('🔍 bp_type:', data.bp_type);
                console.log('🔍 normalizedPartnerType:', normalizedPartnerType);
                console.log('🔍 type:', data.type);
                console.log('🔍 account_name:', data.account_name);

                // Determine control_account_id if it's a business partner
                // let control_account_id = data.control_account_id || null;
                // Determine control_account_id if it's a business partner
let control_account_id = data.control_account_id || data.gl_account_id || null;

                // ====== FIX FOR REMARKS ======
            let remarks = 'GL Account'; // Default

if (normalizedPartnerType !== '') {
    remarks = normalizedPartnerType;
    console.log(`✅ Remarks set to partner_type/bp_type: ${remarks}`);
}
else if (data.type === 'businesspartner') {
    remarks = 'Business Partner';
    console.log(`✅ Remarks set to: Business Partner`);
}
// ⬇️ NEW: preserve whatever remarks was already sent in the payload
else if (data.remarks && String(data.remarks).trim() !== '') {
    remarks = data.remarks;
    console.log(`✅ Remarks set to incoming data.remarks: ${remarks}`);
}
else if (data.account_name && data.account_name !== '') {
    remarks = data.account_name;
    console.log(`✅ Remarks set to account_name: ${remarks}`);
}

console.log('📝 Final remarks:', remarks);
                // ====== END FIX FOR REMARKS ======

                // If partner_id exists, fetch the appropriate control account
                if (data.partner_id && normalizedPartnerType !== '') {
                    try {
                        const partnerBP = await BusinessPartner.getById(data.partner_id, req);

                        if (partnerBP) {
                            const partnerTypeLower = normalizedPartnerType.toLowerCase();

                            if (partnerTypeLower === 'customer') {
                                control_account_id = partnerBP.accounts_receivable_id;
                                console.log(`💰 Customer - Accounts Receivable ID: ${control_account_id}`);
                            } else if (partnerTypeLower === 'vendor' || partnerTypeLower === 'supplier') {
                                control_account_id = partnerBP.accounts_receivable_id;
                                console.log(`💰 Vendor - Accounts Payable ID: ${control_account_id}`);
                            } else {
                                control_account_id = partnerBP.accounts_receivable_id || partnerBP.accounts_payable_id;
                                console.log(`💰 Default control account ID: ${control_account_id}`);
                            }

                            if (!control_account_id) {
                                console.warn(`⚠️ BP ${data.partner_id} (${normalizedPartnerType}) has no control account set on the master — control_account_id will fall back to gl_account_id (${data.gl_account_id})`);
                            }
                        }
                    } catch (err) {
                        console.error('Error fetching business partner control account:', err);
                    }
                }

                // Build the request with all parameters
                request.input('id', sql.Int, data.id);
                request.input('journal_id', sql.Int, journal_id);
                request.input('gl_account_id', sql.Int, data.gl_account_id);
                request.input('debit', sql.Float, data.debit || null);
                request.input('credit', sql.Float, data.credit || null);
                request.input('tax_amount', sql.Float, data.tax_amount || null);
                request.input('gross_value', sql.Float, data.gross_value || null);
                request.input('bas_amount', sql.Float, data.bas_amount || null);
                request.input('remarks', sql.NVarChar, remarks);
                request.input('control_account_id', sql.Int, control_account_id);
                request.input('created_by', sql.Int, userId);
                request.input('created_at', sql.DateTime, data.created_at || new Date());
                request.input('updated_by', sql.Int, userId);
                request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
                request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
                request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
                request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
                request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
                request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
                request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
                request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
                request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
                request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
                request.input('debit_sc', sql.Float, data.debit_sc || null);
                request.input('credit_sc', sql.Float, data.credit_sc || null);
                request.input('debit_fc', sql.Float, data.debit_fc || null);
                request.input('credit_fc', sql.Float, data.credit_fc || null);
                request.input('lc_currency_id', sql.Int, data.lc_currency_id || null);
                request.input('sc_currency_id', sql.Int, data.sc_currency_id || null);
                request.input('branch_id', sql.Int, data.branch_id || null);

                if (checkResult.recordset.length > 0 && data.gl_account_id != "") {
                    await request.query(`
                        UPDATE ${this.tablename} SET
                            journal_id = @journal_id,
                            gl_account_id = @gl_account_id,
                            debit = @debit,
                            credit = @credit,
                            tax_amount = @tax_amount,
                            gross_value = @gross_value,
                            bas_amount = @bas_amount,
                            remarks = @remarks,
                            control_account_id = @control_account_id,
                            updated_by = @updated_by,
                            updated_at = @updated_at,
                            cost_head_1 = @cost_head_1, 
                            cost_head_2 = @cost_head_2, 
                            cost_head_3 = @cost_head_3, 
                            cost_head_4 = @cost_head_4, 
                            cost_head_5 = @cost_head_5,
                            cost_head_1_type = @cost_head_1_type, 
                            cost_head_2_type = @cost_head_2_type, 
                            cost_head_3_type = @cost_head_3_type, 
                            cost_head_4_type = @cost_head_4_type, 
                            cost_head_5_type = @cost_head_5_type,
                            debit_sc = @debit_sc,
                            credit_sc = @credit_sc,
                            debit_fc = @debit_fc,
                            credit_fc = @credit_fc,
                            lc_currency_id = @lc_currency_id,
                            sc_currency_id = @sc_currency_id,
                            branch_id = @branch_id
                        WHERE id = @id
                    `);
                } else {
                    await request.query(`
                        INSERT INTO ${this.tablename} (
                            journal_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, remarks, control_account_id, created_by, created_at,
                            cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                            cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
                            debit_sc, credit_sc, debit_fc, credit_fc, lc_currency_id, sc_currency_id, branch_id
                        ) VALUES (
                            @journal_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, @remarks, @control_account_id, @created_by, @created_at,
                            @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                            @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
                            @debit_sc, @credit_sc, @debit_fc, @credit_fc, @lc_currency_id, @sc_currency_id, @branch_id
                        )
                    `);
                }
            }
        }
        return true;
    } catch (err) {
        console.error('Error creating journal entry accounting records:', err);
        throw new Error('Error creating journal entry accounting records');
    }
}

    static async updateReconcileStatus(accountingItems, userId, req, transaction) {
        try {

            const pool = await getConnection(req);
            for (const data of accountingItems) {
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.journal_line_id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                if (data.gl_account_id != "") {
                    // let request = await pool.request();
                    let request = (transaction ? new sql.Request(transaction) : pool.request())
                    // const result = await pool.request()

                    request.input('id', sql.Int, data.journal_line_id);
                    request.input('journal_id', sql.Int, data.journal_id);

                    request.input('reconcile_status', sql.NVarChar, data.reconcile_status || 'Reconcile');

                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());

                    if (checkResult.recordset.length > 0) {

                        await request.query(`
                            UPDATE ${this.tablename} SET
                                reconcile_status = @reconcile_status,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id AND  journal_id = @journal_id
                        `);
                    } else {
                        // await request.query(`
                        //     INSERT INTO ${this.tablename} (
                        //         journal_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, remarks, created_by, created_at
                        //     ) VALUES (
                        //         @journal_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, @remarks, @created_by, @created_at
                        //     )
                        // `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating journal entry accounting records:', err);
            throw new Error('Error creating journal entry accounting records');
        }
    }
}

module.exports = JournalEntryAccounting;