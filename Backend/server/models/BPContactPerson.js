const sql = require('mssql');
const getConnection = require('../server');

class BPContactPerson {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM bp_contact_person');
            return result.recordset;
        } catch (err) {
            console.error('Error getting all contact persons:', err);
            throw new Error('Error getting all contact persons');
        }
    }

static async getByBpId(bp_id, req) {
    try {
        const pool = await getConnection(req);

        const query = `
            SELECT *, CONCAT(first_name, ' ', last_name) AS name 
            FROM bp_contact_person 
            WHERE bp_id = @bp_id
        `;

        // Log the query and parameter value
        console.log('Executing SQL Query:', query);
        console.log('With Parameters:', { bp_id });

        let result = await pool.request()
            .input('bp_id', sql.Int, bp_id)
            .query(query);

        return result.recordset;
    } catch (err) {
        console.error('Error getting all contact persons:', err);
        throw new Error('Error getting all contact persons');
    }
}

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM bp_contact_person WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error getting contact person by id:', err);
            throw new Error('Error getting contact person by id');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('bp_id', sql.Int, data.bp_id)
                .input('contact_id', sql.NVarChar, data.contact_id)
                .input('first_name', sql.NVarChar, data.first_name)
                .input('last_name', sql.NVarChar, data.last_name)
                .input('title', sql.NVarChar, data.title)
                .input('position', sql.NVarChar, data.position)
                .input('address', sql.NVarChar, data.address)
                .input('tel', sql.NVarChar, data.tel)
                .input('mobile', sql.NVarChar, data.mobile)
                .input('fax', sql.NVarChar, data.fax)
                .input('email', sql.NVarChar, data.email)
                .input('email_group_id', sql.NVarChar, data.email_group_id)
                .input('remarks', sql.Text, data.remarks)
                .input('password', sql.NVarChar, data.password)
                .input('birth_country_id', sql.Int, data.birth_country_id)
                .input('birth_city', sql.NVarChar, data.birth_city)
                .input('dob', sql.Date, data.dob)
                .input('gender', sql.NVarChar, data.gender)
                .input('profession', sql.NVarChar, data.profession)
                .input('is_default', sql.TinyInt, data.is_default)
               // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                //.input('created_at', sql.DateTime, data.created_at)
                .query(`
                    INSERT INTO bp_contact_person (
                        bp_id, contact_id, first_name, last_name, title, position, address, tel, mobile, fax, email,
                        email_group_id, remarks, password, birth_country_id, birth_city, dob, gender, profession,
                        is_default,   created_by
                    ) VALUES (
                        @bp_id, @contact_id, @first_name, @last_name, @title, @position, @address, @tel, @mobile, @fax, @email,
                        @email_group_id, @remarks, @password, @birth_country_id, @birth_city, @dob, @gender, @profession,
                        @is_default,  @created_by
                    )
                `);
            return result;
        } catch (err) {
            console.error('Error creating contact person:', err);
            throw new Error('Error creating contact person');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('bp_id', sql.Int, data.bp_id)
                .input('contact_id', sql.NVarChar, data.contact_id)
                .input('first_name', sql.NVarChar, data.first_name)
                .input('last_name', sql.NVarChar, data.last_name)
                .input('title', sql.NVarChar, data.title)
                .input('position', sql.NVarChar, data.position)
                .input('address', sql.NVarChar, data.address)
                .input('tel', sql.NVarChar, data.tel)
                .input('mobile', sql.NVarChar, data.mobile)
                .input('fax', sql.NVarChar, data.fax)
                .input('email', sql.NVarChar, data.email)
                .input('email_group_id', sql.NVarChar, data.email_group_id)
                .input('remarks', sql.Text, data.remarks)
                .input('password', sql.NVarChar, data.password)
                .input('birth_country_id', sql.Int, data.birth_country_id)
                .input('birth_city', sql.NVarChar, data.birth_city)
                .input('dob', sql.Date, data.dob)
                .input('gender', sql.NVarChar, data.gender)
                .input('profession', sql.NVarChar, data.profession)
                .input('is_default', sql.TinyInt, data.is_default)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                //.input('updated_at', sql.DateTime, data.updated_at)
                .query(`
                    UPDATE bp_contact_person SET
                        bp_id = @bp_id,
                        contact_id = @contact_id,
                        first_name = @first_name,
                        last_name = @last_name,
                        title = @title,
                        position = @position,
                        address = @address,
                        tel = @tel,
                        mobile = @mobile,
                        fax = @fax,
                        email = @email,
                        email_group_id = @email_group_id,
                        remarks = @remarks,
                        password = @password,
                        birth_country_id = @birth_country_id,
                        birth_city = @birth_city,
                        dob = @dob,
                        gender = @gender,
                        profession = @profession,
                        is_default = @is_default,
                        is_active = @is_active,
                        updated_by = @updated_by,
                       
                    WHERE id = @id
                `);
            return result;
        } catch (err) {
            console.error('Error updating contact person:', err);
            throw new Error('Error updating contact person');
        }
    }
    static async insertMultiple(bp_id,contactPersons, userId, req) {
        try {
            const pool = await getConnection(req);
            for (const data of contactPersons) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM bp_contact_person WHERE id = @id
                    `);
                   let  request = await pool.request();
                   request.input('bp_id', sql.Int, bp_id);
                   request.input('id', sql.Int, data.id);
                   request.input('contact_id', sql.NVarChar, data.contact_id);
                   request.input('first_name', sql.NVarChar, data.first_name);
                   request.input('last_name', sql.NVarChar, data.last_name);
                   request.input('title', sql.NVarChar, data.title);
                   request.input('position', sql.NVarChar, data.position);
                   request.input('address', sql.NVarChar, data.address);
                   request.input('tel', sql.NVarChar, data.tel);
                   request.input('mobile', sql.NVarChar, data.mobile);
                   request.input('fax', sql.NVarChar, data.fax);
                   request.input('email', sql.NVarChar, data.email);
                   request.input('email_group_id', sql.NVarChar, data.email_group_id);
                   request.input('remarks', sql.Text, data.remarks);
                   request.input('password', sql.NVarChar, data.password);
                   request .input('birth_country_id', sql.Int, data.birth_country_id);
                   request.input('birth_city', sql.NVarChar, data.birth_city);
                   request.input('dob', sql.Date, data.dob);
                   request.input('gender', sql.NVarChar, data.gender);
                   request.input('profession', sql.NVarChar, data.profession);
                   request.input('is_default', sql.TinyInt, data.is_default);
                   request.input('created_by', sql.Int, userId);
                if (checkResult.recordset.length > 0) {
                    // If contact person exists, update the record
                    
                    request.query(`
                            UPDATE bp_contact_person SET
                                contact_id = @contact_id,
                                bp_id = @bp_id,
                                first_name = @first_name,
                                last_name = @last_name,
                                title = @title,
                                position = @position,
                                address = @address,
                                tel = @tel,
                                mobile = @mobile,
                                fax = @fax,
                                email = @email,
                                email_group_id = @email_group_id,
                                remarks = @remarks,
                                password = @password,
                                birth_country_id = @birth_country_id,
                                birth_city = @birth_city,
                                dob = @dob,
                                gender = @gender,
                                profession = @profession,
                                is_default = @is_default,
                                
                                updated_by = @created_by
                            WHERE id = @id
                        `);
                } else {
                    // If contact person does not exist, insert a new record
                     
                         
                        request.query(`
                            INSERT INTO bp_contact_person (
                                bp_id, contact_id, first_name, last_name, title, position, address, tel, mobile, fax, email,
                                email_group_id, remarks, password, birth_country_id, birth_city, dob, gender, profession,
                                is_default, created_by
                            ) VALUES (
                                @bp_id, @contact_id, @first_name, @last_name, @title, @position, @address, @tel, @mobile, @fax, @email,
                                @email_group_id, @remarks, @password, @birth_country_id, @birth_city, @dob, @gender, @profession,
                                @is_default, @created_by
                            )
                        `);
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating contact person:', err);
            throw new Error('Error creating contact person');
        }
    }

     static async delete(id, req) {
        try {
          const pool = await getConnection(req);
          await pool.request()
            .input('id', sql.Int, id)
            .query(`DELETE FROM  bp_contact_person WHERE id = @id`);
        } catch (error) {
          throw new Error(`Error deleting address: ${error.message}`);
        }
      }
}

module.exports = BPContactPerson;
