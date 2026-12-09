 const sql = require('mssql');
const getConnection = require('../server');

class BusinesspartnerAddress {
    static tablename = 'businesspartners_address';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error getting all contact persons:', err);
            throw new Error('Error getting all contact persons');
        }
    }

    // static async getByBpId(bp_id, address_type, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         let result = await pool.request()
    //             .input('bp_id', sql.Int, bp_id)
    //             .input('address_type', sql.NVarChar, address_type)
    //             .query(`SELECT A.*,(SELECT name FROM states WHERE id =A.state_id) as state_name, (SELECT short_code FROM states WHERE id =A.state_id) as state_code, (SELECT name FROM country WHERE id =A.country_id) as country_name FROM ${this.tablename} AS A where A.bp_id =@bp_id AND A.address_type = @address_type`);
    //         //console.log(`SELECT * FROM ${this.tablename} where bp_id =${bp_id} AND address_type = ${address_type}`)
    //         return result.recordset;
    //     } catch (err) {
    //         console.error('Error getting all contact persons:', err);
    //         throw new Error('Error getting all contact persons');
    //     }
    // }

    static async getByBpId(bp_id, address_type, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('bp_id', sql.Int, bp_id)
                .input('address_type', sql.NVarChar, address_type)
                .query(`SELECT A.*,
                    (SELECT name FROM states WHERE id = A.state_id) as state_name, 
                    (SELECT short_code FROM states WHERE id = A.state_id) as state_code, 
                    (SELECT name FROM country WHERE id = A.country_id) as country_name,
                    (SELECT name FROM city WHERE id = A.city_id) as city_name
                    FROM ${this.tablename} AS A 
                    WHERE A.bp_id = @bp_id AND A.address_type = @address_type`);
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
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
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
                .input('address_type', sql.NVarChar, data.address_type)
                .input('address', sql.NVarChar, data.address)
                .input('is_default', sql.TinyInt, data.is_default)
                .input('zip_code', sql.NVarChar, data.zip_code)
                .input('country_id', sql.Int, data.country_id)
              .input('city_id', sql.Int, data.city_id ? parseInt(data.city_id) : null)
                .input('state_id', sql.Int, data.state_id)
                // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                //.input('created_at', sql.DateTime, data.created_at)
                .query(`
                    INSERT INTO ${this.tablename} (
                        bp_id, address_type, address, is_default,   created_by, zip_code, country_id, city_id, state_id
                    ) VALUES (
                        @bp_id, @address_type, @address, @is_default,  @created_by, @zip_code, @country_id, @city_id, @state_id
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
                .input('address_type', sql.NVarChar, data.address_type)
                .input('address', sql.NVarChar, data.address)
                .input('is_default', sql.TinyInt, data.is_default)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('zip_code', sql.NVarChar, data.zip_code)
                .input('country_id', sql.Int, data.country_id)
                .input('city_id', sql.Int, data.city_id ? parseInt(data.city_id) : null)
                .input('state_id', sql.Int, data.state_id)
                //.input('updated_at', sql.DateTime, data.updated_at)
                .query(`
                    UPDATE ${this.tablename} SET
                        bp_id = @bp_id,
                        address_type = @address_type,
                        
                        address = @address,
                         zip_code = @zip_code,
                         country_id = @country_id,
                         city_id = @city_id,
                         state_id = @state_id,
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
    static async insertMultiple(bp_id, contactPersons, userId, req, transaction) {
        try {

            const pool = await getConnection(req);
            for (const data of contactPersons) {
                // Check if contact person exists
                let checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM ${this.tablename} WHERE id = @id
                    `);
                //let  request = await pool.request();
                let request = transaction ? new sql.Request(transaction) : pool.request();
                request.input('bp_id', sql.Int, bp_id);
                request.input('id', sql.Int, data.id);
                request.input('zip_code', sql.NVarChar, data.zip_code)
                request.input('country_id', sql.Int, data.country_id)

              request.input('city_id', sql.Int, data.city_id ? parseInt(data.city_id) : null);
                request.input('state_id', sql.Int, data.state_id)
                request.input('address_type', sql.NVarChar, data.address_type);
                request.input('address', sql.NVarChar, data.address);
                request.input('is_default', sql.TinyInt, data.is_default);
                request.input('created_by', sql.Int, userId);
                if (checkResult.recordset.length > 0) {
                    // If contact person exists, update the record

                    await request.query(`
                            UPDATE ${this.tablename} SET
                                address_type = @address_type,
                                bp_id = @bp_id,
                               
                                address = @address,
                                zip_code = @zip_code,
                                country_id = @country_id,
                                city_id = @city_id,
                                state_id = @state_id,
                                is_default = @is_default,
                                
                                updated_by = @created_by
                            WHERE id = @id
                        `);
                } else {
                    // If contact person does not exist, insert a new record

                    await request.query(`
                            INSERT INTO ${this.tablename} (
                                bp_id, address_type, address, is_default, created_by, zip_code, country_id, city_id, state_id
                            ) VALUES (
                                @bp_id, @address_type, @address, @is_default, @created_by, @zip_code, @country_id, @city_id, @state_id
                            )
                        `);
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating address:', err);
            throw new Error('Error creating address');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting address: ${error.message}`);
        }
    }

  static async getByBpIdWithDetails(bp_id, req) {
    try {
        const pool = await getConnection(req);
        let result = await pool.request()
            .input('bp_id', sql.Int, bp_id)
            .query(`
                SELECT DISTINCT
                    bpa.id,
                    bpa.bp_id,
                    bpa.address_type,
                    bpa.address,
                    bpa.is_default,
                    bpa.is_active,
                    bpa.zip_code,
                    bpa.created_by,
                    bpa.created_at,
                    bpa.updated_by,
                    bpa.updated_at,
                    c.id AS city_id,
                    c.code AS city_code,
                    c.name AS city_name,
                    c.short_code AS city_short_code,
                    c.is_active AS city_is_active,
                    s.id AS state_id,
                    s.code AS state_code,
                    s.name AS state_name,
                    s.short_code AS state_short_code,
                    s.is_active AS state_is_active,
                    s.country_id AS state_country_id,
                    cnt.id AS country_id,
                    cnt.name AS country_name,
                    cnt.is_active AS country_is_active
                FROM ${this.tablename} bpa
                LEFT JOIN city c ON c.id = bpa.city_id
                LEFT JOIN states s ON s.id = bpa.state_id
                LEFT JOIN country cnt ON cnt.id = bpa.country_id
                WHERE bpa.bp_id = @bp_id
                ORDER BY bpa.is_default DESC, bpa.id ASC
            `);
        
        // Transform into nested objects
        const addresses = result.recordset.map(address => ({
            id: address.id,
            bp_id: address.bp_id,
            address_type: address.address_type,
            address: address.address,
            is_default: address.is_default,
            is_active: address.is_active,
            zip_code: address.zip_code,
            created_by: address.created_by,
            created_at: address.created_at,
            updated_by: address.updated_by,
            updated_at: address.updated_at,
            city: address.city_id ? {
                id: parseInt(address.city_id),
                code: address.city_code,
                name: address.city_name,
                short_code: address.city_short_code,
                is_active: address.city_is_active
            } : null,
            state: address.state_id ? {
                id: parseInt(address.state_id),
                code: address.state_code,
                name: address.state_name,
                short_code: address.state_short_code,
                is_active: address.state_is_active,
                country_id: address.state_country_id ? parseInt(address.state_country_id) : null
            } : null,
            country: address.country_id ? {
                id: parseInt(address.country_id),
                name: address.country_name,
                is_active: address.country_is_active
            } : null
        }));
        
        return addresses;
    } catch (err) {
        console.error('Error getting addresses with details:', err);
        throw new Error('Error getting addresses with details');
    }
}
}

module.exports = BusinesspartnerAddress;
