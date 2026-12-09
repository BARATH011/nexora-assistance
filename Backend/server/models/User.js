const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');



class User {


    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('email', sql.NVarChar, data.email)
                .input('password', sql.NVarChar, data.password)
                .input('user_type', sql.Int, data.user_type || 1)

                .input('created_at', sql.DateTime, data.created_at || new Date())

                .input('code', sql.NVarChar, data.code  || null)
                .input('emp_id', sql.Int, data.emp_id  || null)
                .input('department_id', sql.Int, data.department_id  || null)
               // .input('branch_id', sql.NVarChar, data.branch_id.join(','))
               .input('branch_id', sql.NVarChar, data.branch_id || null)
                .input('default_company_id', sql.Int, data.default_company_id || null)
                .input('is_super_user', sql.Bit, data.is_super_user  || null)
                .query(`
              INSERT INTO users ([name], [email], [password], [user_type], [created_at],  [code], [emp_id], [department_id], [branch_id], [is_super_user], [default_company_id])
              VALUES (@name, @email, @password, @user_type,  @created_at,  @code, @emp_id, @department_id, @branch_id, @is_super_user, @default_company_id);
              SELECT SCOPE_IDENTITY() AS id
            `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating users: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM users WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching users by ID: ${error.message}`);
        }
    }

    static async getByIds(ids, req) {
        try {
            const pool = await getConnection(req);
            const query = `SELECT id, name FROM users WHERE id IN (${ids.join(',')})`;
            const result = await pool.request().query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching users: ${error.message}`);
        }
    }


    static async getNameByIds(userIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()


            let query = `SELECT name FROM users WHERE id IN (${userIds.map((id, index) => '@id' + index).join(', ')})
                            ORDER BY name`


            // Bind the parameters dynamically
            userIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;

        } catch (err) {
            console.error('Error fetching all users ID:', err);
            throw new Error('Error fetching all users ID');
        }
    }


    static async getEmpNameByIds(userIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()


            let query = `SELECT concat(first_name, ' ',last_name) as name from employee where id IN (SELECT emp_id FROM users WHERE id IN (${userIds.map((id, index) => '@id' + index).join(', ')}))
                             `


            // Bind the parameters dynamically
            userIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;

        } catch (err) {
            console.error('Error fetching all users ID:', err);
            throw new Error('Error fetching all users ID');
        }
    }


    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name FROM users');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query('SELECT * FROM users');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all userss: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, data.name)
                .input('email', sql.NVarChar, data.email)
               // .input('password', sql.NVarChar, data.password)
                .input('user_type', sql.Int, data.user_type)
                .input('is_active', sql.Bit, data.is_active)
                .input('updated_at', sql.DateTime, data.updated_at)
                .input('code', sql.NVarChar, data.code || null)
                .input('emp_id', sql.Int, data.emp_id || null)
                .input('department_id', sql.Int, data.department_id || null)
               // .input('branch_id', sql.NVarChar, data.branch_id.join(','))
               .input('branch_id', sql.NVarChar, data.branch_id || null)
                .input('is_super_user', sql.Bit, data.is_super_user  || null)
                .input('default_company_id', sql.Int, data.default_company_id || null)
                .query(`
                UPDATE users
                SET [name] = @name, [email] = @email,  [user_type] = @user_type, [is_active] = @is_active, 
                [updated_at] = @updated_at, [code] = @code, [emp_id] = @emp_id, [department_id] = @department_id, [branch_id] = @branch_id, 
                [is_super_user] = @is_super_user, default_company_id = @default_company_id
                WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating users: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM users WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error deleting users: ${error.message}`);
        }
    }


    static async changepassword(id, password, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('password', sql.NVarChar, password)
                .query(`
                UPDATE users
                SET  [password] = @password
                    
                WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating users: ${error.message}`);
        }
    }

    static async chkpassword(id, password, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('password', sql.NVarChar, password)
                .query('SELECT * FROM users WHERE password = @password and id= @id');
            console.log(`SELECT * FROM users WHERE password = ${password} and id= ${id}`)
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Old Password not Match: ${error.message}`);
        }



    }

    static async getprofile(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT a.name,
                       CONCAT(ISNULL(b.first_name, ''), ', ', ISNULL(b.middle_name, ''), ', ', ISNULL(b.last_name, '')) AS emp_name,
                       a.email,
                       a.code,
                       b.emp_no,
                       b.bank_account_no,
                       b.bank_branch,
                       b.position_id,
                       c.name AS Position_Name,
                       b.department_id,
                       d.name AS Department_Name,
                       b.dob,
                       a.profile_url,
                       a.signature,
                       CONVERT(varchar, DATEPART(day, b.dob)) + ' ' + DATENAME(month, b.dob) + ' ' + CONVERT(varchar, DATEPART(year, b.dob)) AS Birth_date
                FROM users AS a
                FULL JOIN employee AS b ON a.emp_id = b.id
                FULL JOIN positions AS c ON b.position_id = c.id
                FULL JOIN departments AS d ON b.department_id = d.id
                WHERE a.id = @id`);

            //console.log(`SELECT * FROM users WHERE password = ${password} and id= ${id}`)
            return result.recordset[0];
        } catch (error) {
            console.error('SQL error', error);
            throw error;
        }
    }


    static async uploadprofile({ id, profile_url }, req) {
        try {


            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('filename', sql.NVarChar, profile_url)
                .query(`
            UPDATE users
            SET  [profile_url] = @filename
                
            WHERE id = @id
            `);



            return result;
        } catch (error) {
            throw new Error(`Error updating in Profile Image: ${error.message}`);
        }
    }



    static async updateUserCompany(id, company_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('company_id', sql.Int, company_id)
                .query(`
            UPDATE users
            SET  default_company_id = @company_id
            WHERE id = @id
            `);

            return result;
        } catch (error) {
            throw new Error(`Error updating in Profile Image: ${error.message}`);
        }
    }


    
    static async uploadSignature({ id, signature }, req) {
        try {


            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('signature', sql.NVarChar, signature)
                .query(`
            UPDATE users
            SET  [signature] = @signature
                
            WHERE id = @id
            `);



            return result;
        } catch (error) {
            throw new Error(`Error updating in user signature Image: ${error.message}`);
        }
    }

}


module.exports = User;
