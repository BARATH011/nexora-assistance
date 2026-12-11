const getConnection = require('../server');
const sql = require('mssql');

class DocumentEditLog {
    static tablename = 'document_edit_log';

    // Shaped to match what ViewLogsComponent (src/app/view-logs) renders:
    // action, description, created_at, created_user.
    static async getByTypeAndDocNo(documentType, documentNo, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_type', sql.NVarChar(100), documentType)
                .input('document_no', sql.NVarChar(100), documentNo)
                .query(`
                    SELECT
                        'Update' AS action,
                        change_message AS description,
                        updated_date AS created_at,
                        updated_by AS created_user
                    FROM ${this.tablename}
                    WHERE document_type = @document_type AND document_no = @document_no
                    ORDER BY updated_date DESC, updated_time DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching document edit log: ${error.message}`);
        }
    }
}

module.exports = DocumentEditLog;
