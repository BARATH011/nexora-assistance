const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class UserMenuAccess {
    static tablename = "users_menu_access";

    static async create(menuAccessData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, menuAccessData.user_id)
                .input('menu_id', sql.Int, menuAccessData.menu_id)
                .input('is_list', sql.Bit, menuAccessData.is_list || null)
                .input('is_addnew', sql.Bit, menuAccessData.is_addnew || null)
                .input('is_edit', sql.Bit, menuAccessData.is_edit || null)
                .input('is_view', sql.Bit, menuAccessData.is_view || null)
                .input('created_by', sql.Int, menuAccessData.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`INSERT INTO ${this.tablename} (user_id, menu_id, is_list, is_addnew, is_edit, is_view, created_by, created_at)
                        VALUES (@user_id, @menu_id, @is_list, @is_addnew, @is_edit, @is_view, @created_by, @created_at)`);
            return result;
        } catch (error) {
            throw new Error(`Error creating user menu access: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching user menu access by ID: ${error.message}`);
        }
    }

    static async getByUserId(userId, parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT ISNULL(B.menu_id, A.id) as menu_id, A.name as menu_name, B.id, B.user_id, B.is_list, B.is_addnew, B.is_edit, B.is_view, B.is_fullaccess, A.parent_id, A.type AS  menu_type   FROM menu_settings AS A LEFT JOIN (SELECT * FROM ${this.tablename} WHERE user_id = @user_id )as B  ON B.menu_id=A.id WHERE A.parent_id = @parent_id AND A.is_active = 1 ORDER BY A.id ASC`);
            //.query(`SELECT ISNULL(B.menu_id, A.id) as menu_id, A.name as menu_name, B.id, B.user_id, B.is_list, B.is_addnew, B.is_edit, B.is_view, A.parent_id   FROM menu_settings AS A LEFT JOIN (SELECT * FROM ${this.tablename} WHERE user_id = @user_id )as B  ON B.menu_id=A.id WHERE A.parent_id NOT IN (0)  ORDER BY A.id ASC`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching user menu access by user ID: ${error.message}`);
        }
    }

    static async getMenuByUserId(userId, parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .input('parent_id', sql.Int, parent_id)
                // .query(`SELECT  ISNULL(B.menu_id, A.id) as menu_id, ISNULL(A.current_name, A.name) as title, A.type, A.icon, A.url, B.id, B.user_id, B.is_list, B.is_addnew, B.is_edit, B.is_view, B.is_fullaccess, A.parent_id, A.type AS  menu_type   FROM menu_settings AS A LEFT JOIN (SELECT * FROM ${this.tablename} WHERE user_id = @user_id )as B  ON B.menu_id=A.id WHERE A.parent_id = @parent_id  AND B.is_list = 1 ORDER BY A.sort_order ASC`);
                .query(`SELECT  ISNULL(B.menu_id, A.id) as menu_id, ISNULL(A.current_name, A.name) as title, A.type, A.icon, A.url, B.id, B.user_id, B.is_list, B.is_addnew, B.is_edit, B.is_view, B.is_fullaccess, A.parent_id, A.type AS  menu_type   FROM menu_settings AS A LEFT JOIN (SELECT * FROM ${this.tablename} WHERE user_id = @user_id )as B  ON B.menu_id=A.id WHERE A.parent_id = @parent_id AND A.is_active = 1 AND ISNULL(A.url, '') <> '/settings/faq' AND (B.is_list = 1 OR (A.type = 'collapse' AND B.id IS NULL)) ORDER BY A.sort_order ASC`);
            //.query(`SELECT ISNULL(B.menu_id, A.id) as menu_id, A.name as menu_name, B.id, B.user_id, B.is_list, B.is_addnew, B.is_edit, B.is_view, B.is_fullaccess, A.parent_id   FROM menu_settings AS A LEFT JOIN (SELECT * FROM ${this.tablename} WHERE user_id = @user_id )as B  ON B.menu_id=A.id WHERE A.parent_id NOT IN (0) AND B.is_list = 1  ORDER BY A.id ASC`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching user menu access by user ID: ${error.message}`);
        }
    }

    static async update(id, updateData, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, updateData.updated_by)
                .input('updated_at', sql.DateTime, new Date());

            if (updateData.menu_id) request.input('menu_id', sql.Int, updateData.menu_id);
            if (updateData.is_list !== undefined) request.input('is_list', sql.Bit, updateData.is_list);
            if (updateData.is_addnew !== undefined) request.input('is_addnew', sql.Bit, updateData.is_addnew);
            if (updateData.is_edit !== undefined) request.input('is_edit', sql.Bit, updateData.is_edit);
            if (updateData.is_view !== undefined) request.input('is_view', sql.Bit, updateData.is_view);

            const query = `UPDATE ${this.tablename} SET 
                            menu_id = COALESCE(@menu_id, menu_id),
                            is_list = COALESCE(@is_list, is_list),
                            is_addnew = COALESCE(@is_addnew, is_addnew),
                            is_edit = COALESCE(@is_edit, is_edit),
                            is_view = COALESCE(@is_view, is_view),
                            updated_by = @updated_by,
                            updated_at = @updated_at
                          WHERE id = @id`;

            const result = await request.query(query);
            return result;
        } catch (error) {
            throw new Error(`Error updating user menu access: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting user menu access: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all user menu access: ${error.message}`);
        }
    }

    static async getAllByUserId(userId, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`
                    SELECT *
                    FROM ${this.tablename}
                    WHERE user_id = @user_id
                `);

            return result.recordset;
        } catch (error) {
            throw new Error(
                `Error fetching user menu access by user ID: ${error.message}`
            );
        }
    }


    static async insertOrUpdateMultiple(user_id, menuAccessDataArray, created_by, req) {
        try {
            const pool = await getConnection(req);
            const results = [];

            for (const menuAccessData of menuAccessDataArray) {
                const { menu_id, is_list, is_addnew, is_edit, is_view, is_fullaccess } = menuAccessData;
                if (menu_id == null) {
                    continue;
                }

                // Check if the record exists
                const existing = await pool.request()
                    .input('user_id', sql.Int, user_id)
                    .input('menu_id', sql.Int, menu_id)
                    .query(`SELECT * FROM ${this.tablename} WHERE user_id = @user_id AND menu_id = @menu_id`);

                if (existing.recordset.length > 0) {
                    // Update the existing record
                    const result = await pool.request()
                        .input('user_id', sql.Int, user_id)
                        .input('menu_id', sql.Int, menu_id)
                        .input('is_list', sql.Bit, is_list || null)
                        .input('is_addnew', sql.Bit, is_addnew || null)
                        .input('is_edit', sql.Bit, is_edit || null)
                        .input('is_view', sql.Bit, is_view || null)
                        .input('is_fullaccess', sql.Bit, is_fullaccess || null)
                        .input('updated_by', sql.Int, created_by)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`UPDATE ${this.tablename} SET 
                                    is_list = @is_list,
                                    is_addnew = @is_addnew,
                                    is_edit = @is_edit,
                                    is_view = @is_view,
                                    is_fullaccess = @is_fullaccess,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE user_id = @user_id AND menu_id = @menu_id`);


                    results.push({ status: 'updated', user_id, menu_id });
                } else {
                    // Insert new record
                    const result = await pool.request()
                        .input('user_id', sql.Int, user_id)
                        .input('menu_id', sql.Int, menu_id)
                        .input('is_list', sql.Bit, is_list || null)
                        .input('is_addnew', sql.Bit, is_addnew || null)
                        .input('is_edit', sql.Bit, is_edit || null)
                        .input('is_view', sql.Bit, is_view || null)
                        .input('is_fullaccess', sql.Bit, is_fullaccess || null)
                        .input('created_by', sql.Int, created_by)
                        .input('created_at', sql.DateTime, new Date())
                        .query(`INSERT INTO ${this.tablename} (user_id, menu_id, is_list, is_addnew, is_edit, is_view, is_fullaccess,  created_by, created_at)
                                VALUES (@user_id, @menu_id, @is_list, @is_addnew, @is_edit, @is_view, @is_fullaccess, @created_by, @created_at)`);

                    results.push({ status: 'inserted', user_id, menu_id });
                }
            }

            return results;
        } catch (error) {
            throw new Error(`Error inserting or updating user menu access: ${error.message}`);
        }
    }

    static async getFaqAccess(userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`SELECT B.is_list, B.is_addnew, B.is_edit, B.is_view, B.is_fullaccess
                        FROM menu_settings AS A
                        INNER JOIN ${this.tablename} AS B ON B.menu_id = A.id AND B.user_id = @user_id
                        WHERE A.url = '/settings/faq' AND A.is_active = 1`);
            return result.recordset[0] || null;
        } catch (error) {
            return null; // never break the existing menu sorting call
        }
    }
    static async getMenuSortingAccess(userId, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`
                    SELECT 
                        id,
                        user_id,
                        menu_sorting_order,
                        spare_list_access,
                        created_by,
                        created_at,
                        updated_by,
                        updated_at
                    FROM user_menu_sorting_access
                    WHERE user_id = @user_id
                `);

            return result.recordset[0] || null;

        } catch (error) {
            throw new Error(
                `Error fetching menu sorting access: ${error.message}`
            );
        }
    }

    static async insertOrUpdateMenuSortingAccess(
        userId,
        menuSortingOrder,
        createdBy,
        req
    ) {
        try {
            const pool = await getConnection(req);

            const existing = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`
                    SELECT id
                    FROM user_menu_sorting_access
                    WHERE user_id = @user_id
                `);

            if (existing.recordset.length > 0) {

                await pool.request()
                    .input('user_id', sql.Int, userId)
                    .input('menu_sorting_order', sql.Bit, menuSortingOrder.menu_sorting_order)
                    .input('spare_list_access', sql.Bit, menuSortingOrder.spare_list_access)
                    .input('updated_by', sql.Int, createdBy)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                        UPDATE user_menu_sorting_access
                        SET
                            menu_sorting_order = @menu_sorting_order,
                            spare_list_access = @spare_list_access,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE user_id = @user_id
                    `);

                return {
                    status: 'updated',
                    user_id: userId,
                    menu_sorting_order: menuSortingOrder
                };

            } else {

                await pool.request()
                    .input('user_id', sql.Int, userId)
                    .input('menu_sorting_order', sql.Bit, menuSortingOrder.menu_sorting_order)
                    .input('spare_list_access', sql.Bit, menuSortingOrder.spare_list_access)
                    .input('created_by', sql.Int, createdBy)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO user_menu_sorting_access
                        (
                            user_id,
                            menu_sorting_order,
                            created_by,
                            created_at,
                            spare_list_access
                        )
                        VALUES
                        (
                            @user_id,
                            @menu_sorting_order,
                            @created_by,
                            @created_at,
                            @spare_list_access
                        )
                    `);

                return {
                    status: 'inserted',
                    user_id: userId,
                    menu_sorting_order: menuSortingOrder
                };
            }

        } catch (error) {
            throw new Error(
                `Error saving menu sorting access: ${error.message}`
            );
        }
    }


    static async getUserMenuSortOrder(userId, parentId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("user_id", sql.Int, userId)
                .input("parent_id", sql.Int, parentId)
                .query(`
                SELECT menu_id,parent_id,sort_order
                FROM user_menu_sorting_order
                WHERE user_id=@user_id AND parent_id=@parent_id
                ORDER BY sort_order ASC
            `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching user menu sort order: ${error.message}`);
        }
    }

    static async getAllUserMenuSortOrder(userId, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input("user_id", sql.Int, userId)
            .query(`SELECT menu_id,parent_id,sort_order FROM user_menu_sorting_order WHERE user_id=@user_id ORDER BY parent_id,sort_order`);
        return result.recordset;
    }

    static async saveUserMenuSortOrder(userId, menuData, updatedBy, req) {
        try {
            const pool = await getConnection(req);

            for (const item of menuData) {
                await pool.request()
                    .input("user_id", sql.Int, userId)
                    .input("menu_id", sql.Int, item.id)
                    .input("parent_id", sql.Int, item.parent_id)
                    .input("sort_order", sql.Int, item.sort_order)
                    .input("updated_by", sql.Int, updatedBy)
                    .query(`
                    MERGE user_menu_sorting_order AS target
                    USING (
                        SELECT
                            @user_id AS user_id,
                            @menu_id AS menu_id
                    ) AS source
                    ON target.user_id=source.user_id
                    AND target.menu_id=source.menu_id
                    WHEN MATCHED THEN
                        UPDATE SET
                            parent_id=@parent_id,
                            sort_order=@sort_order,
                            updated_by=@updated_by,
                            updated_at=GETDATE()
                    WHEN NOT MATCHED THEN
                        INSERT(
                            user_id,
                            menu_id,
                            parent_id,
                            sort_order,
                            created_by,
                            created_at
                        )
                        VALUES(
                            @user_id,
                            @menu_id,
                            @parent_id,
                            @sort_order,
                            @updated_by,
                            GETDATE()
                        );
                `);
            }

            return true;
        } catch (error) {
            throw new Error(`Error saving user menu sort order: ${error.message}`);
        }
    }


    static async getUserMenuTree(userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('user_id', sql.Int, userId)
                .query(`
                WITH MenuTree AS (
                    SELECT A.id AS menu_id,A.parent_id
                    FROM menu_settings A
                    INNER JOIN ${this.tablename} B ON B.menu_id=A.id
                    WHERE B.user_id=@user_id AND (B.is_list=1 OR B.is_fullaccess=1)
                    UNION ALL
                    SELECT A.id,A.parent_id
                    FROM menu_settings A
                    INNER JOIN MenuTree P ON A.parent_id=P.menu_id
                )
                SELECT DISTINCT A.id AS menu_id,A.name AS menu_name,B.id,B.user_id,
                    ISNULL(B.is_list,1) AS is_list,ISNULL(B.is_addnew,0) AS is_addnew,
                    ISNULL(B.is_edit,0) AS is_edit,ISNULL(B.is_view,0) AS is_view,
                    ISNULL(B.is_fullaccess,1) AS is_fullaccess,A.parent_id,
                    A.type AS menu_type,A.sort_order
                FROM MenuTree T
                INNER JOIN menu_settings A ON A.id=T.menu_id
                LEFT JOIN ${this.tablename} B ON B.menu_id=A.id AND B.user_id=@user_id
                ORDER BY A.parent_id,A.sort_order,A.id
                OPTION (MAXRECURSION 100)
            `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching user menu tree: ${error.message}`);
        }
    }




}

module.exports = UserMenuAccess;
