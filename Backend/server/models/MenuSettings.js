const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MenuSettings {
   static tableName = 'menu_settings';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order, is_active FROM ${this.tableName} WHERE parent_id NOT IN (0,1)`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData: ${error.message}`);
        }
    }

    static async getMenuSettings(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order, is_active FROM ${this.tableName} WHERE id is not null order by id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData: ${error.message}`);
        }
    }

    static async getByParentId(parentId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parentId', sql.Int, parentId)
                .query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order FROM ${this.tableName} WHERE parent_id = @parentId AND is_active = 1 ORDER BY sort_order`);
              
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData by parent ID: ${error.message}`);
        }
    }
     
    static async getByCategoryId(categoryId,req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('categoryId', sql.Int, categoryId)
                .query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order, is_approval, is_serial_no, is_active FROM ${this.tableName}
                        WHERE category_id = @categoryId AND is_active = 1 ORDER BY ISNULL(current_name, name) ASC`);
               
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData by category ID: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order, 
                    is_approval,is_active,
                     is_serial_no FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching menuData by ID: ${error.message}`);
        }
    }

    static async getIdByName(name, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT id FROM ${this.tableName} WHERE name = @name`);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error fetching menuData by name: ${error.message}`);
        }
    }

    static async getTreeById(parentIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
    
            // Convert the array of parentIds into a comma-separated string
            const parentIdString = parentIds.join(',');
    
            // Construct dynamic SQL query
            const query = `
                SELECT *, 1 as showChildren FROM ${this.tableName} WHERE id IN (${parentIdString}) AND is_active = 1;
            `;
    console.log("query",query)
            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData by parent IDs: ${error.message}`);
        }
    }
    

   
    static async insert(menuData, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, menuData.title)
                .input('current_name', sql.NVarChar, menuData.title)
                .input('type', sql.NVarChar, menuData.type)
                .input('url', sql.NVarChar, menuData.url)
                .input('icon', sql.NVarChar, menuData.icon)
                .input('parent_id', sql.Int, menuData.parent_id)
                // .input('created_by', sql.Int, userId)
                .input('is_approval', sql.TinyInt, menuData.is_approval || false)
                .input('is_serial_no', sql.TinyInt, menuData.is_serial_no || false)
                .input('is_active', sql.TinyInt, menuData.is_active || 0)
                // Add other input parameters as needed
                .query(`INSERT INTO ${this.tableName} (name,current_name, type, url, icon, parent_id,  is_approval, is_serial_no, is_active) VALUES 
                (@name, @current_name, @type, @url, @icon, @parent_id, @is_approval, @is_serial_no, @is_active)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting menuData: ${error.message}`);
        }
    }
    static async update(menuData, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, menuData.id)
                .input('current_name', sql.NVarChar, menuData.title)
                .input('url', sql.NVarChar, menuData.url)
                .input('icon', sql.NVarChar, menuData.icon)
                .input('parent_id', sql.Int, menuData.parent_id)
                .input('is_approval', sql.TinyInt, menuData.is_approval || 0)
                .input('is_serial_no', sql.TinyInt, menuData.is_serial_no || 0)
                .input('is_active', sql.TinyInt, menuData.is_active || 0)
                .input('updated_by', sql.Int, userId)
                // Add other input parameters as needed
                .query(`UPDATE ${this.tableName} SET 
                    current_name = @current_name, 
                    url = @url,
                    icon = @icon,
                    parent_id = @parent_id,
                    updated_by = @updated_by ,
                    is_approval = @is_approval, 
                    is_serial_no = @is_serial_no,
                    is_active = @is_active  WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating menuData: ${error.message}`);
        }
    }
    static async getBySerialNo(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
               
                .query(`SELECT id,  ISNULL(current_name, name) as  title, type, icon, url, parent_id, sort_order, 
                    is_approval, 
                     is_serial_no, is_active FROM ${this.tableName}
                     WHERE is_serial_no = 1
                     AND is_active = 1
                      /* AND parent_id IN (
                        SELECT id
                        FROM menu_settings
                        WHERE parent_id IN (
                            SELECT id
                            FROM menu_settings
                            WHERE is_active = 1
                            AND parent_id = 1
                        )
                        AND is_active = 1
                     ) */
                     ORDER BY ISNULL(current_name, name) ASC`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData by ID: ${error.message}`);
        }
    }

    
    static async getParentChildList(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
               
                .query(`  SELECT 
                            child.id,
                            ISNULL(child.current_name, child.name) as title,
                            child.type,
                            child.icon,
                            child.url,
                            child.parent_id,
                            child.sort_order,
                            child.is_approval,
                            child.is_serial_no,
                            CASE 
                                 WHEN parent.parent_id=0  THEN 'Root Level'
                                ELSE ISNULL(parent.current_name, parent.name)
                            END as parent_name,
                             CASE 
                                 WHEN parent.parent_id=0 THEN  ISNULL(child.current_name, child.name)
                                ELSE ISNULL(parent.current_name, parent.name) + ' - ' + ISNULL(child.current_name, child.name)
                            END as name
                        FROM ${this.tableName} child
                        LEFT JOIN ${this.tableName} parent ON child.parent_id = parent.id
                        WHERE child.type = 'collapse'
                        AND (child.parent_id IN (SELECT id FROM ${this.tableName} WHERE parent_id = 1) 
                            OR child.parent_id = 1)
                        ORDER BY parent.sort_order, child.sort_order;`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching menuData by ID: ${error.message}`);
        }
    }

    static async updateSortOrder(menuData, userId, req) {
        try {
            const pool = await getConnection(req);

            for (const item of menuData) {

                const checkResult = await pool.request()
                    .input('id', sql.Int, item.id)
                    .query(`
                        SELECT id
                        FROM ${this.tableName}
                        WHERE id = @id
                    `);

                if (checkResult.recordset.length > 0) {
                    await pool.request()
                        .input('id', sql.Int, item.id)
                        .input('sort_order', sql.TinyInt, item.sort_order || 0)
                        .input('updated_by', sql.Int, userId)
                        .query(`
                            UPDATE ${this.tableName}
                            SET
                                sort_order = @sort_order,
                                updated_by = @updated_by
                            WHERE id = @id
                        `);
                }
            }

            return true;

        } catch (err) {
            console.error('Error updating menu sort order:', err);
            throw new Error('Error updating menu sort order');
        }
    }

}

module.exports = MenuSettings;
