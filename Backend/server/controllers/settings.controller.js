// controllers/settingsController.js
const Country = require('../models/Country');
const { verifyToken } = require('../middleware/authJwt');
const Settings = require('../models/Settings');
const multer = require('multer');
const sql = require('mssql');
const getConnection = require('../server'); // Assuming you have a module to get the SQL connection
const path = require('path');
const fs = require('fs');
const MenuSettings = require('../models/MenuSettings');

// Controller to get all settings
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const settingsArray = await Settings.getAll(req);
            const settings = settingsArray.reduce((acc, item) => {
                acc[item.name] = item.current_value || item.default_value;
                return acc;
            }, {});
            res.status(200).json({ status: 'success', data: settings });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch settings' });
    }
};
//getTableList
const getTableList = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const Table_list = await Settings.getTableList(req);
            var data = {
                Table_list
            }
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch settings' });
    }
};

//getquerylist
const getquerylist = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const result = await Settings.getquerylist(req);

            res.status(200).json({ status: 'success', data: result });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch settings' });
    }
};


//getTable
const getTable = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const id = req.user.id;
            const Tableid = req.body.Tableid;
            const result = await Settings.getTable(Tableid, req);

            if (!result) {
                return res.status(404).json({ status: 'error', message: 'Table Details not Get, Error' });
            }
            res.status(200).json({ status: 'success', message: 'Table Details', data: result });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}


const getTableData = async (req, res) => {
    try {


        const tableName = req.body.tableName;

        //console.log(`Received query: ${query}`);


        const result = await Settings.getTableData(tableName, req);


        // if (!result) {

        // Extract column names
        //console.log('Column names:', result);
        res.status(200).json({ status: 'success', data: result });

        // }

    } catch (error) {
        console.error('SQL error', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch data' });
    }
}

//getdatalist
const getdatalist = async (req, res) => {
    try {
        const query = req.body.query;
        //console.log(`Received query: ${query}`);
        const result = await Settings.getdatalist(query, req);

        // if (!result) {
        // Extract column names
        //console.log('Column names:', result);
        res.status(200).json({ status: 'success', data: result });
        // }
    } catch (error) {
        console.error('SQL error', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch data' });
    }
}
//savequery
const savequery = async (req, res) => {
    try {
        const query = req.body.query;
        //console.log(`Received query: ${query}`);
        const result = await Settings.savequery(query, req);

        //if (!result) {
        // Extract column names
        //console.log('Column names:', result);
        res.status(200).json({ status: 'success', data: result });
        //}
    } catch (error) {
        console.error('SQL error', error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch data' });
    }
}

// Controller to add a new settings
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { cc_name } = req.body;
            if (!cc_name) {
                return res.status(400).json({ status: 'error', message: 'Credit Card name is required' });
            }
            const settingsData = req.body;
            const userId = req.user.id;
            const result = await Settings.insertOrUpdate(settingsData, userId, req);
            const result2 = await Settings.getAll();
            res.status(201).json({ status: 'success', message: 'Credit Card added successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to add settings' });
    }
};

// Controller to update a settings
const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const { cc_name } = req.body;
            if (!cc_name) {
                return res.status(400).json({ status: 'error', message: 'Credit Card name is required' });
            }
            const settingsData = req.body;
            const userId = req.user.id;

            settingsData.forEach(async (key, value) => {
                const result = await Settings.update({ key, value, userId }, req);
            });


            // if (result.rowsAffected[0] === 0) {
            //     return res.status(404).json({ status: 'error', message: 'Settings not found' });
            // }
            const result2 = await Settings.getAll(req);
            res.status(200).json({ status: 'success', message: 'Settings updated successfully', data: result2 });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update settings' });
    }
};
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/settings/') // Files will be stored in the 'uploads' directory
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname) // Keep the original file name
    }
});

const upload = multer({ storage: storage });
// Controller to update a settings
const updateGeneral = async (req, res) => {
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
                    await Settings.update({ name: 'app_logo', current_value: filepath, updated_by: userId }, req);
                }


            });

            // Update other settings (excluding the file)
            await Promise.all(
                Object.keys(settingsObject)
                    .filter(key => key !== 'file')  // Exclude the 'file' key from the updates
                    .map(async key => {
                        console.log("Updating setting:", { name: key, current_value: settingsObject[key], updated_by: userId });
                        await Settings.update({ name: key, current_value: settingsObject[key], updated_by: userId }, req);
                    })
            );

            // Fetch updated settings

            const settingsArray = await Settings.getAll(req);
            const settings = await settingsArray.reduce((acc, item) => {
                acc[item.name] = item.current_value;
                return acc;
            }, {});

            res.status(200).json({ status: 'success', message: 'Settings updated successfully', data: settings });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update settings' });
    }
};


// Controller to update a updatePDFSetting
const updatePDFSetting = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const settingsObject = req.body;
            const userId = req.user.id;

            // Define the fields for the file uploads
            const uploadFields = upload.fields([
                { name: 'pdf_header_file', maxCount: 1 },
                { name: 'pdf_footer_file', maxCount: 1 }
            ]);

            uploadFields(req, res, async (err) => {
                if (err) {
                    return res.status(400).json({ status: 'error', message: err.message });
                }

                // Handle pdf_header_file upload
                if (req.files['pdf_header_file']) {
                    const headerFilePath = req.files['pdf_header_file'][0].path;
                    await Settings.update({ name: 'pdf_header_image', current_value: headerFilePath, updated_by: userId }, req);
                }

                // Handle pdf_footer_file upload
                if (req.files['pdf_footer_file']) {
                    const footerFilePath = req.files['pdf_footer_file'][0].path;
                    await Settings.update({ name: 'pdf_footer_image', current_value: footerFilePath, updated_by: userId }, req);
                }

                // Update other settings after the file uploads
                await updateOtherSettings(settingsObject, userId, res, req);
            });

        });
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            res.status(500).json({ status: 'error', message: 'Failed to update settings' });
        }
    }
};

// Separate function to handle updating other settings
const updateOtherSettings = async (settingsObject, userId, res, req) => {
    try {
        const keys = Object.keys(settingsObject).filter(key => key !== 'file'); // Exclude 'file' key
        for (const key of keys) {
            console.log("test:", { name: key, current_value: settingsObject[key], updated_by: userId });
            await Settings.update({ name: key, current_value: settingsObject[key], updated_by: userId }, req);
        }


        const settingsArray = await Settings.getAll(req);
        const settings = settingsArray.reduce((acc, item) => {
            acc[item.name] = item.current_value || item.default_value;
            return acc;
        }, {});

        if (!res.headersSent) {
            res.status(200).json({ status: 'success', message: 'Settings updated successfully', data: settings });
        }
    } catch (error) {
        console.error(error);
        if (!res.headersSent) {
            res.status(500).json({ status: 'error', message: 'Failed to update settings' });
        }
    }


};

/*
const storage1 = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, 'uploads/excel/') // Files will be stored in the 'uploads' directory
    },
    filename: function (req, file, cb) {
      cb(null, file.originalname) // Keep the original file name
    }
  });
  
   const upload1 = multer({ storage1: storage1 });

*/
// Separate function to handle updating other settings
const uploadexcel = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const data = req.body.data;
            const tableName = req.body.tableName;



            console.log(tableName)

            let excelFilePath;
            if (tableName === 'items') {
                excelFilePath = path.join('uploads', 'excel', 'item_list.xlsx'); // Assign without redeclaring
                console.log('Excel file path:', excelFilePath);
            } else if (tableName === 'vehicles') {
                excelFilePath = path.join('uploads', 'excel', 'vehicle_list.xlsx'); // Assign without redeclaring
                console.log('Excel file path:', excelFilePath);
            }
            else if (tableName === 'machines') {
                excelFilePath = path.join('uploads', 'excel', 'machine_list.xlsx'); // Assign without redeclaring
                console.log('Excel file path:', excelFilePath);
            } else if (tableName === 'businesspartners') {
                excelFilePath = path.join('uploads', 'excel', 'bussinespartner_list.xlsx'); // Assign without redeclaring
                console.log('Excel file path:', excelFilePath);
            } else if (tableName === 'sales_invoice_items') {
                excelFilePath = path.join('uploads', 'excel', 'sales_invoice_items.xlsx');
                console.log('Excel file path:', excelFilePath);

            } else if (tableName === 'purchase_invoice_items') {
                excelFilePath = path.join('uploads', 'excel', 'purchase_invoice_items.xlsx');
                console.log('Excel file path:', excelFilePath);

            }  else if (tableName === 'bp_opening_balance') {
                excelFilePath = path.join('uploads', 'excel', 'bp_opening_balance.xlsx');
                console.log('Excel file path:', excelFilePath);

            }
             else if (tableName === 'item_groups_update') {
            
                excelFilePath = null;
                console.log('Item Groups Update - no Excel file required');
            }
             else {
                // Handle unsupported table names
                return res.status(400).json({ message: 'Unsupported table name' });
            }
            const result = await Settings.insertData(data, tableName, userId, excelFilePath, req);

            res.status(200).json({ message: 'Data uploaded successfully', result });
        });
    } catch (error) {
        console.error('Error uploading data:', error);
        res.status(500).json({ message: 'Failed to upload data' });
    }
};
const uploadexcelNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const userId = req.user.id;
            const data = req.body.data;
            const tableName = req.body.tableName;



            console.log(tableName)

            let excelFilePath;
            if (tableName === 'items') {
                excelFilePath = path.join('uploads', 'excel', 'item_list.xlsx'); // Assign without redeclaring
                console.log('Excel file path:', excelFilePath);
            } else {
                // Handle unsupported table names
                return res.status(400).json({ message: 'Unsupported table name' });
            }
            const result = await Settings.insertDataNew(req, data, tableName, userId, excelFilePath);

            res.status(200).json({ message: 'Data uploaded successfully', result });
        });
    } catch (error) {
        console.error('Error uploading data:', error);
        res.status(500).json({ message: 'Failed to upload data' });
    }
};


const getDefaultGLAccount = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {

            const glAccountSetting = await (await getConnection(req))
                .request()
                .query(`SELECT current_value FROM settings WHERE name = 'i_gl_account_id'`);

            let i_gl_account_id = null;

            if (glAccountSetting && glAccountSetting.recordset && glAccountSetting.recordset.length > 0) {
                i_gl_account_id = glAccountSetting.recordset[0].current_value;


                // if (i_gl_account_id && !isNaN(i_gl_account_id)) {
                //   i_gl_account_id = parseInt(i_gl_account_id);
                // }
            }

            res.status(200).json({
                status: 'success',
                data: {
                    i_gl_account_id: i_gl_account_id
                }
            });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch default GL account' });
    }
}

const downloadSample = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const tableName = req.body.tableName;

            // Map tableName -> sample file name in uploads/Sample Excel/
            const sampleFileMap = {
                'items': 'sample_items.xlsx',
                'vehicles': 'sample_vehicles.xlsx',
                'machines': 'sample_machines.xlsx',
                'businesspartners': 'sample_businesspartners.xlsx',
                'sales_invoice_items': 'sample_sales_invoice.xlsx',
                'purchase_invoice_items': 'sample_purchase_invoice.xlsx',
                'bp_opening_balance': 'sample_bp_opening_balance.xlsx',
                  'item_groups_update': 'download_Sample_item_groups_update.xlsx'
            };

            const fileName = sampleFileMap[tableName];
            if (!fileName) {
                return res.status(400).json({ message: `No sample file configured for "${tableName}"` });
            }

            const excelFilePath = path.join(__dirname, '..', 'uploads', 'Sample Excel', fileName);
            console.log(`[downloadSample] tableName="${tableName}", path="${excelFilePath}"`);

            if (!fs.existsSync(excelFilePath)) {
                return res.status(404).json({ message: `Sample file not found: ${fileName}` });
            }

            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

            res.sendFile(excelFilePath, (err) => {
                if (err) {
                    console.error('SendFile Error:', err);
                    return res.status(500).json({ message: 'Failed to send sample file', error: err.message });
                } else {
                    console.log(`[downloadSample] File sent: ${fileName}`);
                }
            });
        });
    } catch (error) {
        console.error('❌ Error in downloadSample:', error);
        res.status(500).json({ message: 'Failed to process download request', error: error.message });
    }
};

//downloadsample


const downloadSample_item = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const excelFilePath = path.join(__dirname, '..', 'uploads', 'excel', 'sampleitemmaster.xlsx');

            if (!fs.existsSync(excelFilePath)) {
                return res.status(404).json({ message: 'Sample file not found' });
            }

            // Use absolute path with sendFile for testing
            res.sendFile(excelFilePath, (err) => {
                if (err) {
                    console.error('SendFile Error:', err);
                    return res.status(500).json({ message: 'Failed to send sample file', error: err.message });
                } else {
                    console.log('File sent successfully!');
                }
            });
        });
    } catch (error) {
        console.error('❌ Error in downloadSample:', error);
        res.status(500).json({ message: 'Failed to process download request', error: error.message });
    }
};


const getDropdownData = async (req, res) => {
    try {
        // Call the verifyToken middleware to authenticate the request
        await verifyToken(req, res, async () => {
            const menu_parent_child_list = await MenuSettings.getParentChildList(req);
            const data = {
                menu_parent_child_list
            }
            res.status(200).json({ status: 'success', data: data });
        });
    }
    catch (error) {
        //res.status(500).json({ error: error.message });
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
}

const updateThemeSettings = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const themeData = req.body;
            const userId = req.user.id;

            // Prepare data for update
            const updateData = Object.keys(themeData)
                .filter(key => key !== 'file')
                .map(key => ({
                    name: key,
                    current_value: themeData[key]
                }));

            console.log("Updating settings:", updateData);

            // Create transaction and pass it to the method
            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // Call update method with transaction
            const results = await Settings.updateThemeSettings(updateData, userId, transaction);

            // Commit transaction
            await transaction.commit();
            console.log('Transaction committed successfully.');

            // Get updated settings
            const updatedSettings = await Settings.getAll(req);
            res.status(201).json({
                status: 'success',
                message: 'Theme Settings updated successfully',
                data: updatedSettings
            });
        });
    } catch (error) {
        if (transaction) {
            try {
                await transaction.rollback();
                console.log('Transaction rolled back due to error.');
            } catch (rollbackError) {
                console.error('Rollback failed:', rollbackError);
            }
        }
        console.error('Update failed:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update settings',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

const getThemesettings = async (req, res) => {
    try {
        // await verifyToken(req, res, async () => {
        //     const settingsArray = await Settings.getThemesettings(req);
        //     const settings = settingsArray.reduce((acc, item) => {
        //         acc[item.name] = item.current_value || item.default_value;
        //         return acc;
        //     }, {});
        //     res.status(200).json({ status: 'success', data: settings });
        // });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch settings' });
    }
};

module.exports = {
    getAll, addNew, update, updateGeneral,
    updatePDFSetting, getTableList, getTable,
    getTableData, getdatalist, savequery, getquerylist, uploadexcel,
    uploadexcelNew, downloadSample, getDropdownData, getDefaultGLAccount, updateThemeSettings, getThemesettings
};
