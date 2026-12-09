const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
 

class CompanyDetails {
    static  tableName = 'company_details';
    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  company_name = @company_name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('company_name', sql.VarChar(sql.MAX), data.company_name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching Department by checkDuplicate: ${error.message}`);
        }
    }

    // Function to insert or update a company detail
    static async insertOrUpdate(companyDetails, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, companyDetails.id)
                .input('company_name', sql.NVarChar, companyDetails.company_name)
                .input('address', sql.NVarChar, companyDetails.address)
                .input('street_pobox', sql.NVarChar, companyDetails.street_pobox)
                .input('street_no', sql.NVarChar, companyDetails.street_no)
                .input('block', sql.NVarChar, companyDetails.block)
                .input('building_floor', sql.NVarChar, companyDetails.building_floor)
                .input('city', sql.NVarChar, companyDetails.city)
                .input('zip_code', sql.NVarChar, companyDetails.zip_code)
                .input('county', sql.NVarChar, companyDetails.county)
                .input('state_id', sql.Int, companyDetails.state_id)
                .input('country_id', sql.Int, companyDetails.country_id)
                .input('internet_address', sql.NVarChar, companyDetails.internet_address)
                .input('printing_header', sql.NVarChar, companyDetails.printing_header)
                .input('active_manage', sql.Bit, companyDetails.active_manage)
                .input('alias_name', sql.NVarChar, companyDetails.alias_name)
                .input('telephone1', sql.NVarChar, companyDetails.telephone1)
                .input('telephone2', sql.NVarChar, companyDetails.telephone2)
                .input('fax', sql.NVarChar, companyDetails.fax)
                .input('email', sql.NVarChar, companyDetails.email)
                .input('gln', sql.NVarChar, companyDetails.gln)
                .input('vat_no', sql.NVarChar, companyDetails.vat_no)
                .input('pan_no', sql.NVarChar, companyDetails.pan_no)
                .query(`
                    IF EXISTS (SELECT 1 FROM company_details WHERE id = @id)
                        UPDATE company_details
                        SET company_name = @company_name, address = @address, street_pobox = @street_pobox, 
                            street_no = @street_no, block = @block, building_floor = @building_floor,
                            city = @city, zip_code = @zip_code, county = @county, state_id = @state_id, country_id = @country_id,
                            internet_address = @internet_address, printing_header = @printing_header,
                            active_manage = @active_manage, alias_name = @alias_name, telephone1 = @telephone1,
                            telephone2 = @telephone2, fax = @fax, email = @email, gln = @gln, vat_no =@vat_no, pan_no = @pan_no
                        WHERE id = @id
                    ELSE
                        INSERT INTO company_details (company_name, address, street_pobox, street_no, block, building_floor,
                            city, zip_code, county, state_id, country_id, internet_address, printing_header, active_manage, 
                            alias_name, telephone1, telephone2, fax, email, gln, vat_no, pan_no)
                        VALUES (@company_name, @address, @street_pobox, @street_no, @block, @building_floor, @city, 
                            @zip_code, @county, @state_id, @country_id, @internet_address, @printing_header, @active_manage, 
                            @alias_name, @telephone1, @telephone2, @fax, @email, @gln, @vat_no, @pan_no);
                            SELECT SCOPE_IDENTITY() AS id;
                `);
                return companyDetails.id || result.recordset[0]?.id || null;         
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }


    

    static async updatePDFSetting({ pdf_header_file, pdf_footer_file, terms_condition, id }, req) {
        try {


            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('pdf_header_file', sql.NVarChar, pdf_header_file)
                .input('pdf_footer_file', sql.NVarChar, pdf_footer_file)
                .input('terms_condition', sql.NVarChar, terms_condition)

                .query(`
            UPDATE company_details
            SET  [pdf_header_file] = @pdf_header_file,
                 [pdf_footer_file] = @pdf_footer_file,
                 [terms_condition] = @terms_condition
                
            WHERE id = @id
            `);

           

            return result;
        } catch (error) {
            throw new Error(`Error updating in PDF Settings: ${error.message}`);
        }
    }
    // Function to get all company details
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query('SELECT * FROM company_details');
            return result.recordset;
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }

    // Function to get a company detail by id
    static async getById(id, req) {
  try {
    const pool = await getConnection(req);

    // 👇 Log the query string and parameter
    //console.log("📥 Input ID:", id);
    //console.log("🧾 SQL Query will be executed with parameter @id");

    const query = `
      SELECT 
          A.*,  
          CONCAT(
              ISNULL(A.address, ''), ', ',
              ISNULL(A.street_pobox, ''), ', ', 
              ISNULL(A.street_no, ''),   CHAR(13) + CHAR(10), 
              ISNULL(A.block, ''), ', ', 
              ISNULL(A.building_floor, ''),  CHAR(13) + CHAR(10),
              ISNULL(A.city, ''), ', ', 
              ISNULL(A.county, ''), ', ', 
              ISNULL(C.name, ''),  CHAR(13) + CHAR(10),
              ISNULL(B.name, ''), ' - ', 
              ISNULL(A.zip_code, ''),
              ISNULL(A.vat_no, ''),
              ISNULL(A.pan_no, '')
          ) AS full_address,

          (select name from country where id=A.country_id) as country_name,
            (select name from states where id=A.state_id) as state_name
      FROM 
          company_details AS A 
      LEFT JOIN 
          country AS B ON A.country_id = B.id
      LEFT JOIN 
          states AS C ON A.state_id = C.id
      WHERE 
          A.id = @id
    `;

   // console.log("🧾 SQL Query:\n", query);

    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(query);

    return result.recordset[0];
  } catch (error) {
    console.error('❌ SQL error:', error);
    throw error;
  }
}

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, company_name as name FROM company_details where 1=1');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
}

module.exports = CompanyDetails;
