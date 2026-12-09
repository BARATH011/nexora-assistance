const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const User = require('../models/User');
const Branch = require('../models/Branch');
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const multer = require('multer');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');


exports.create = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const usersData = req.body;
            usersData.branch_id = usersData.branch
                .filter(branch => branch.branch_id)  // Keep only valid branch_id values
                .map(branch => branch.branch_id)    // Extract branch_id values
                .join(',');

            usersData.default_company_id = usersData.branch
                .find(branch => branch.is_default)?.branch_id || null;
            console.log('comp_id:', usersData.default_company_id);

            const nextItem = await DocumentNumbering.getByDocIdType(11, '', req);
            if (nextItem) {
                usersData.code = nextItem;
            }



            const password = await bcrypt.hash(usersData.password, HASH_SALT);
            usersData.password = password;
            const user_id = await User.create(usersData, req);
            await UsersBranch.insertOrUpdateMultiple(user_id, usersData.branch, req);
            if (user_id) {
                await DocumentNumbering.updateNextNo(11, '', req);
            }
            const result1 = getAllDetails(req);
            res.status(201).json({ status: 'success', message: 'User created successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error creating users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const users = await User.getById(id, req);
            if (users) {
                const emp = await Employee.getById(users.emp_id, req);
                if (emp) {
                    console.log("emp:", emp.name);
                    users.emp_name = emp.name
                    users.mobile = emp.mobile_no;
                }
                const userBranch = await UsersBranch.getByUserId(users.id, req);
                users.branch = userBranch || [{ id: '', branch_id: '', branch_code: '', branch_name: '' }];
            }
            // let branch_id = users.branch_id;
            // if (branch_id && branch_id !== "") {
            //     let branchIds = branch_id.split(',');
            //     users.branch_id = branchIds;
            // }


            if (!users) {
                return res.status(404).json({ status: 'error', message: 'User not found' });
            }
            res.status(200).json({ status: 'success', data: users });
        });
    } catch (error) {
        console.error('Error fetching users by ID:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

async function getAllDetails(req) {
    const users = await User.getAll(req);
    if (users) {
        for (let i = 0; i < users.length; i++) {
            const element = users[i];
            const department = await Department.getById(element.department_id, req);
            element.department = department;
            let branch_id = element.branch_id;
            let branchName = "";
            if (branch_id && branch_id !== "") {
                let branchIds = branch_id.split(',');
                branchName = await Branch.getNameByIds(branchIds, req);
            }

            element.branch = branchName;
        }
    }
    return users;
}
exports.getAll = async (req, res) => {
    try {
        const users = await getAllDetails(req);
        res.status(200).json({ status: 'success', data: users });
    } catch (error) {
        console.error('Error fetching all users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const usersData = req.body;
            const oldData = await User.getById(id, req);
            usersData.branch_id = usersData.branch
                .filter(branch => branch.branch_id)  // Keep only valid branch_id values
                .map(branch => branch.branch_id)    // Extract branch_id values
                .join(',');
            usersData.default_company_id = usersData.branch
                .find(branch => branch.is_default)?.branch_id || null;
            console.log('comp_id:', usersData.default_company_id);
           // const password = await bcrypt.hash(usersData.password, HASH_SALT);

           // usersData.password = password;
            const result = await User.update(id, usersData, req);
            const changes = [];
            const compareFields = [
                ['name', 'Name'],
                ['email', 'Email'],
                ['user_type', 'User Type'],
                ['is_active', 'Status'],
                ['code', 'Code'],
                ['emp_id', 'Employee'],
                ['department_id', 'Department'],
                ['branch_id', 'Branch'],
                ['is_super_user', 'Super User'],
                ['default_company_id', 'Default Company']
            ];

            for (const [field, label] of compareFields) {
                const oldValue = oldData?.[field] ?? '';
                const newValue = usersData?.[field] ?? '';

                if (String(oldValue) !== String(newValue)) {
                    let oldDisplay = oldValue;
                    let newDisplay = newValue;

                    if (field === 'is_active' || field === 'is_super_user') {
                        oldDisplay = oldValue ? 'Yes' : 'No';
                        newDisplay = newValue ? 'Yes' : 'No';
                    }

                    changes.push(
                        `${label} changed from ${oldDisplay || 'empty'} to ${newDisplay || 'empty'}`
                    );
                }
            }
            if (changes.length > 0) {
                const pool = await getConnection(req);
                const request = pool.request();

                 const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

                const updatedByUser = await User.getById(req.user.id, req);

                request.input('document_type', sql.NVarChar(100), 'Users');
                request.input('document_no', sql.NVarChar(100), String(id));
                request.input('updated_date', sql.Date, updatedAt);
                request.input('updated_time', sql.Time, updatedAt);
                request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
                request.input('user_id', sql.Int, req.user.id);
                request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));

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
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ status: 'error', message: 'User not found or no changes made' });
            }
            await UsersBranch.insertOrUpdateMultiple(id, usersData.branch, req);
            const result1 = await getAllDetails(req);
            res.status(200).json({ status: 'success', message: 'User updated successfully', data: result1 });
        });
    } catch (error) {
        console.error('Error updating users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await User.delete(id, req);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ status: 'error', message: 'User not found' });
        }
        res.status(200).json({ status: 'success', message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.deleteUserBranch = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await UsersBranch.delete(id, req);

        res.status(200).json({ status: 'success', message: 'User Branch deleted successfully' });
    } catch (error) {
        console.error('Error deleting users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const branch_list = await Branch.getAllDropDown(req);
            const department_list = await Department.getAllDropDown(req);
            const employee_list = await Employee.getAllDropDown(req);
            var data = {

                branch_list,
                department_list,
                employee_list
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}

exports.changepassword = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            //const settingsObject = req.body; // The request body containing settings data
            // console.log("settingsObject:", req.body); 

            const id = req.user.id;

            const newpassword = req.body.password;
            const password = await bcrypt.hash(newpassword, HASH_SALT);
            //const { old_password } = req.body;
            //const { new_password } = req.body;
            //const { password } = req.body;
            //let password = req.password.id;


            //password = await bcrypt.hash(password, HASH_SALT);

            console.log(password)
            //let { password } = req.body;
            // Hash the password before save it.
            //password = await bcrypt.hash(password, HASH_SALT);
            const result = await User.changepassword(id, password, req);

            if (!result) {
                return res.status(404).json({ status: 'error', message: 'Password not Updated, Error' });
            }
            res.status(200).json({ status: 'success', message: 'Password Update Successfully' });
        });
    }

    catch (error) {
        console.error('Error updating users:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};


exports.chkpassword = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const id = req.user.id;
            //const result = await User.chkpassword(id,oldpassword);

            console.log('id:', req.body);
            const getPassword = req.body.old_password;

            //console.log('id:', id);  // Debug statement
            console.log('getPassword:', getPassword);  // Debug statement
            //console.log('HASH_SALT:', HASH_SALT);  // Debug statement
            const user = await User.getById(id, req);

            if (!user || !(await correctPassword(getPassword, user.password))) {
                console.log('getPassword:', getPassword);
                //throw new Error('Incorrect username or password');
                return res.status(404).json({ status: 'error', message: 'Old Password not Match, Error' });
            }
            else {
                res.status(200).json({ status: 'success', message: 'Old Password Correct' });
            }


        });

    } catch (error) {
        console.error('Old Password not Match:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
};

async function correctPassword(candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);
}


exports.getprofile = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const id = req.user.id;

            const result = await User.getprofile(id, req);

            if (!result) {
                return res.status(404).json({ status: 'error', message: 'Profile Details not Get, Error' });
            }
            res.status(200).json({ status: 'success', message: 'Profile Details', data: result });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}


const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/profile_img/') // Files will be stored in the 'uploads' directory
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname) // Keep the original file name
    }
});

const upload = multer({ storage: storage });
// Controller to update a settings
exports.uploadimage = async (req, res) => {

    try {

        await verifyToken(req, res, async () => {
            const settingsObject = req.body; // The request body containing settings data
            console.log("settingsObject:", req.body);
            const userId = req.user.id; // Assuming the user's ID is stored in the `req.user` after token verification

            // Use multer to handle file uploads
            upload.single('file')(req, res, async (err) => {
                if (err) {
                    return res.status(400).json({ status: 'error', message: err.message });
                }

                if (req.file) {
                    const filename = req.file.originalname;
                    const filepath = req.file.path;

                    // Update the 'app_logo' setting with the new file path
                    await User.uploadprofile({ profile_url: filepath, id: userId }, req);
                }


            });

            // Update other settings (excluding the file)
            // await Promise.all(
            //     Object.keys(settingsObject)
            //       .filter(key => key !== 'file')  // Exclude the 'file' key from the updates
            //       .map(async key => {
            //         console.log("Updating setting:", { profile_url: settingsObject[key], id: userId });
            //         await User.uploadprofile({ profile_url: settingsObject[key], id: userId });
            //       })
            //   );



            // Fetch updated settings

            const result = await User.getprofile(userId, req);


            res.status(200).json({ status: 'success', message: 'Profile Image updated successfully', data: result });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update Profile Image' });
    }
};

exports.updateUserCompany = async (req, res) => {

    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;

            await User.updateUserCompany(userId, data.company_id, req);
            const result = await User.getById(userId, req);

            res.status(200).json({ status: 'success', message: 'Default Company updated successfully', company_id: data.company_id });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update Profile Image' });
    }
};


exports.uploadSignature = async (req, res) => {

    try {

        await verifyToken(req, res, async () => {
            const settingsObject = req.body; // The request body containing settings data
            console.log("settingsObject:", req.body);
            const userId = req.user.id; // Assuming the user's ID is stored in the `req.user` after token verification

            // Use multer to handle file uploads
            upload.single('file')(req, res, async (err) => {
                if (err) {
                    return res.status(400).json({ status: 'error', message: err.message });
                }

                if (req.file) {
                    const filename = req.file.originalname;
                    const filepath = req.file.path;

                    // Update the 'app_logo' setting with the new file path
                    await User.uploadSignature({ signature: filepath, id: userId }, req);
                }


            });

            // Update other settings (excluding the file)
            // await Promise.all(
            //     Object.keys(settingsObject)
            //       .filter(key => key !== 'file')  // Exclude the 'file' key from the updates
            //       .map(async key => {
            //         console.log("Updating setting:", { profile_url: settingsObject[key], id: userId });
            //         await User.uploadprofile({ profile_url: settingsObject[key], id: userId });
            //       })
            //   );



            // Fetch updated settings

            const result = await User.getprofile(userId, req);


            res.status(200).json({ status: 'success', message: 'Signature Image updated successfully', data: result });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update Profile Image' });
    }
};
