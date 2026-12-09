const UserMenuAccess = require('../models/UserMenuAccess');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');
const sql = require('mssql');
const getConnection = require('../server');

class UsersMenuAccessController {
    // Create or update multiple user menu access entries
    static async insertOrUpdateMultiple(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const { id } = req.params;
                const created_by = req.user.id;
                const targetUser = await User.getById(id, req);
                const targetUserName = targetUser?.name || `User ID ${id}`;
                const menuAccessDataArray = req.body; // Expecting an array of objects in the request body
                const structuredMenu = flattenMenu(menuAccessDataArray);
                const oldAccess = await UserMenuAccess.getAllByUserId(id, req);
                console.log("structuredMenu:", structuredMenu);
                const changes = [];
                for (const newItem of structuredMenu) {
                    const oldItem = oldAccess.find(
                        item => Number(item.menu_id) === Number(newItem.menu_id)
                    );

                    const previousItem = oldItem || {
                        is_list: false,
                        is_addnew: false,
                        is_edit: false,
                        is_view: false,
                        is_fullaccess: false
                    };

                    const permissionFields = [
                        ['is_list', 'List'],
                        ['is_addnew', 'Add New'],
                        ['is_edit', 'Edit'],
                        ['is_view', 'View'],
                        ['is_fullaccess', 'Full Access']
                    ];

                    for (const [field, label] of permissionFields) {

                        const oldValue = Boolean(previousItem[field]);
                        const newValue = Boolean(newItem[field]);

                        if (oldValue !== newValue) {
                            changes.push(
                                `${newItem.menu_name} - ${label} changed from ${oldValue ? 'Yes' : 'No'} to ${newValue ? 'Yes' : 'No'}`
                            );
                        }
                    }
                }

                const results = await UserMenuAccess.insertOrUpdateMultiple(id, structuredMenu, created_by, req);
                if (changes.length > 0) {
                    const pool = await getConnection(req);
                    const request = pool.request();

                    const { getISTDate } = require('../utils/documentAudit');

                    const updatedAt = getISTDate();

                    const updatedByUser = await User.getById(created_by, req);

                    request.input('document_type', sql.NVarChar(100), 'Users Access');
                    request.input('document_no', sql.NVarChar(100), String(id));
                    request.input('updated_date', sql.Date, updatedAt);
                    request.input('updated_time', sql.Time, updatedAt);
                    request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                    request.input('user_id', sql.Int, created_by);
                    request.input(
                        'change_message',
                        sql.NVarChar(sql.MAX),
                        `User: ${targetUserName} | ${changes.join('; ')}`
                    );

                    await request.query(`
                    INSERT INTO document_edit_log
                    (
                        document_type,
                        document_no,
                        updated_date,
                        updated_time,
                        updated_by,
                        user_id,
                        change_message
                    )
                    VALUES
                    (
                        @document_type,
                        @document_no,
                        @updated_date,
                        @updated_time,
                        @updated_by,
                        @user_id,
                        @change_message
                    )
                `);
                }

                res.status(200).json({ status: 'success', message: 'User Menu Access updated successfully', data: results });
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Get user menu access by user ID
    // static async getByUserId(req, res) {
    //     try {
    //         await verifyToken(req, res, async () => {
    //             const { id } = req.params; // Expecting userId as a URL parameter
    //             const userMainMenu = await UserMenuAccess.getByUserId(id, 1, req);

    //             for (let index = 0; index < userMainMenu.length; index++) {
    //                 const element = userMainMenu[index];
    //                 const submenu = await UserMenuAccess.getByUserId(id, element.menu_id, req);
    //                 for (let index = 0; index < submenu.length; index++) {
    //                     const subelement = submenu[index];
    //                     const subsubmenu = await UserMenuAccess.getByUserId(id, subelement.menu_id, req);
    //                     subelement.submenu = subsubmenu;
    //                 }
    //                 element.submenu = submenu;
    //             }
    //             //const results = await UserMenuAccess.getByUserId(id, 1);
    //             // if (!results || results.length === 0) {
    //             //     return res.status(404).json({ success: false, message: 'No menu access found for this user' });
    //             // }
    //             res.status(200).json({ status: 'success', data: userMainMenu });
    //         });
    //     } catch (error) {
    //         res.status(500).json({ success: false, message: error.message });
    //     }
    // }

    static async getByUserId(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const { id } = req.params;

                const userMainMenu = await UserMenuAccess.getByUserId(id, 1, req);

                for (let index = 0; index < userMainMenu.length; index++) {
                    const element = userMainMenu[index];

                    const submenu = await UserMenuAccess.getByUserId(
                        id,
                        element.menu_id,
                        req
                    );

                    for (let index = 0; index < submenu.length; index++) {
                        const subelement = submenu[index];

                        const subsubmenu = await UserMenuAccess.getByUserId(
                            id,
                            subelement.menu_id,
                            req
                        );

                        subelement.submenu = subsubmenu;
                    }

                    element.submenu = submenu;
                }

                res.status(200).json({
                    status: 'success',
                    data: userMainMenu
                });
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }


    // Get all user menu access records
    static async getAll(req, res) {
        try {
            const results = await UserMenuAccess.getAll(req);
            res.status(200).json({ success: true, data: results });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Get user menu access by ID
    static async getById(req, res) {
        try {
            const { id } = req.params;
            const result = await UserMenuAccess.getById(id, req);
            if (!result) {
                return res.status(404).json({ success: false, message: 'User menu access not found' });
            }
            res.status(200).json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Delete user menu access by ID
    static async delete(req, res) {
        try {
            const { id } = req.params;
            const result = await UserMenuAccess.delete(id, req);
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ success: false, message: 'User menu access not found' });
            }
            res.status(200).json({ success: true, message: 'User menu access deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async getMenuSortingAccess(req, res) {
        try {
            await verifyToken(req, res, async () => {

                const { id } = req.params;

                const result = await UserMenuAccess.getMenuSortingAccess(id, req);
                const faqAccess = await UserMenuAccess.getFaqAccess(id, req);

                res.status(200).json({
                    status: 'success',
                    data: result,
                    faq_access: faqAccess
                });

            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    static async insertOrUpdateMenuSortingAccess(req, res) {
        try {
            await verifyToken(req, res, async () => {

                const { id } = req.params;
                const created_by = req.user.id;

                const data = req.body;
                console.log("menu_sorting_order:", data);
                const result =
                    await UserMenuAccess.insertOrUpdateMenuSortingAccess(
                        id,
                        data,
                        created_by,
                        req
                    );

                res.status(200).json({
                    status: 'success',
                    message: 'Menu Sorting Order access updated successfully',
                    data: result
                });

            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    static async insertOrUpdateSpareListAccess(req, res) {
        try {
            await verifyToken(req, res, async () => {

                const { id } = req.params;
                const created_by = req.user.id;

                const { menu_spare_list } = req.body;

                const result =
                    await UserMenuAccess.insertOrUpdateMenuSortingAccess(
                        id,
                        menu_spare_list,
                        created_by,
                        req
                    );

                res.status(200).json({
                    status: 'success',
                    message: 'Menu Sorting Order access updated successfully',
                    data: result
                });

            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }

    static async getUserMenuSortOrder(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const { id, parentId } = req.params;
                const result = await UserMenuAccess.getUserMenuSortOrder(id, parentId, req);
                res.status(200).json({ status: "success", data: result });
            });
        } catch (error) {
            res.status(500).json({ status: "error", message: error.message });
        }
    }

    static async getAllUserMenuSortOrder(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const result = await UserMenuAccess.getAllUserMenuSortOrder(req.params.id, req);
                res.status(200).json({ status: "success", data: result });
            });
        } catch (error) {
            res.status(500).json({ status: "error", message: error.message });
        }
    }

    static async saveUserMenuSortOrder(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const { id } = req.params;
                const result = await UserMenuAccess.saveUserMenuSortOrder(
                    id,
                    req.body,
                    req.user.id,
                    req
                );
                res.status(200).json({
                    status: "success",
                    message: "User menu sort order updated successfully",
                    data: result
                });
            });
        } catch (error) {
            res.status(500).json({ status: "error", message: error.message });
        }
    }



}

const flattenMenu = (menus) => {
    let flatArray = [];

    menus.forEach(menu => {
        // Push the main menu item
        flatArray.push({
            menu_id: menu.menu_id,
            menu_name: menu.menu_name,
            id: menu.id,
            user_id: menu.user_id,
            is_list: menu.is_list || menu.is_fullaccess,
            is_addnew: menu.is_addnew,
            is_edit: menu.is_edit,
            is_view: menu.is_view,
            is_fullaccess: menu.is_fullaccess,
            parent_id: menu.parent_id,
            menu_type: menu.menu_type
        });

        // Push submenu items if they exist
        if (menu.submenu && menu.submenu.length > 0) {
            menu.submenu.forEach(sub => {
                flatArray.push({
                    menu_id: sub.menu_id,
                    menu_name: sub.menu_name,
                    id: sub.id,
                    user_id: sub.user_id,
                    is_list: sub.is_list,
                    is_addnew: sub.is_addnew,
                    is_edit: sub.is_edit,
                    is_view: sub.is_view,
                    is_fullaccess: menu.is_fullaccess,
                    parent_id: sub.parent_id,
                    menu_type: sub.menu_type
                });

                if (sub.submenu && sub.submenu.length > 0) {
                    sub.submenu.forEach(subsub => {
                        flatArray.push({
                            menu_id: subsub.menu_id,
                            menu_name: subsub.menu_name,
                            id: subsub.id,
                            user_id: subsub.user_id,
                            is_list: subsub.is_list,
                            is_addnew: subsub.is_addnew,
                            is_edit: subsub.is_edit,
                            is_view: subsub.is_view,
                            is_fullaccess: sub.is_fullaccess,
                            parent_id: subsub.parent_id,
                            menu_type: subsub.menu_type
                        });
                    });
                }
            });
        }
    });

    return flatArray;
};


module.exports = UsersMenuAccessController;
