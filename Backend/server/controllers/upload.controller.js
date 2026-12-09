const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const multer = require('multer');
const Files = require('../models/Files');
const SalesOrderAttachments = require('../models/SalesOrderAttachments');
const ItemFiles = require('../models/ItemAttachments');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const Items = require('../models/Items');
const BusinessPartner = require('../models/BusinessPartner');
// Multer configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/') // Files will be stored in the 'uploads' directory
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname) // Keep the original file name
  }
});

const upload = multer({ storage: storage });

const uploadFile = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      upload.single('file')(req, res, (err) => {
        if (err) {
          return res.status(400).json({ status: 'error', message: err.message });
        }

        if (!req.file) {
          return res.status(400).json({ status: 'error', message: 'No files were uploaded.' });
        }
        const fileData = {
          filename: req.file.originalname,
          filepath: req.file.path,
          filetype: req.file.mimetype,
          size: req.file.size,
          user_id: userId
        };

        Files.insert(fileData, (err, result) => {
          if (err) {
            return res.status(500).json({ status: 'error', message: 'Error inserting file data into database.' });
          }

        }, req);
        res.status(200).json({ status: 'success', message: 'File uploaded successfully.' });
      });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
}

const uploadMultiFiles = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;

      upload.array('files', 10)(req, res, async (err) => {
        if (err) {
          return res.status(400).json({ status: 'error', message: err.message });
        }

        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ status: 'error', message: 'No files were uploaded.' });
        }

        const fileDataArray = req.files.map(file => ({
          filename: file.originalname,
          filepath: file.path,
          filetype: file.mimetype,
          size: file.size,
          user_id: userId
        }));

        // Insert file data into the database
        for (const fileData of fileDataArray) {
          try {
            await Files.insert(fileData, req);
          } catch (error) {
            console.error('Error inserting file data into database:', error);
            return res.status(500).json({ status: 'error', message: 'Error inserting file data into database.' });
          }
        }
        res.status(200).json({ status: 'success', message: 'File uploaded successfully.' });
        // Fetch all file data from the database
        // Files.getAll((err, files) => {
        //   if (err) {
        //     console.error('Error fetching file data:', err);
        //     return res.status(500).json({ status: 'error', message: 'Error fetching file data from database.' });
        //   }
        //   // Return the list of files along with success response
        //   res.status(200).json({ status: 'success', message: 'Files uploaded successfully.', files });
        // });
      });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
}


const deleteAttachment = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      var file_id = req.body.file_id;
      var item_id = req.body.item_id;
      var attach_type = req.body.attach_type;
      console.log("item_id:", item_id);
      Files.delete(file_id, req);
      // let result2;
      //   if(attach_type == "items")
      //   {
      //      // Delete item attachment
      //   await (await getConnection()).request().query(
      //     `DELETE FROM item_attachments WHERE id = '${file_id}'`
      //   );

      //   // Fetch updated attachments list
      //       result2 = await(await getConnection()).request().query(`SELECT * from item_attachments where item_id='${item_id}'`);

      //   }
      //   else if(attach_type == "businesspartner"){
      //      // Delete business partners attachment
      //   await (await getConnection()).request().query(
      //     `DELETE FROM businesspartners_attachments WHERE id = '${file_id}'`
      //   );

      //   // Fetch updated attachments list
      //       result2 = await(await getConnection()).request().query(`SELECT * from businesspartners_attachments where bp_id='${item_id}'`);

      //   } 
      //   else if(attach_type == "employee"){
      //     // Delete business partners attachment
      //  await (await getConnection()).request().query(
      //    `DELETE FROM employee_attachments WHERE id = '${file_id}'`
      //  );

      //  // Fetch updated attachments list
      //      result2 = await(await getConnection()).request().query(`SELECT * from employee_attachments where emp_id='${item_id}'`);

      //  } 

      const attachments_list = await Files.getByParentId(attach_type, item_id, req);

      console.log(' attachments_list:', attachments_list)
      res.status(200).json({ status: 'success', message: 'File deleted successfully.', attachments_list: attachments_list });


    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
}

const uploadItemFiles = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      var item_id = req.params.id;
      console.log("item_id:", item_id);
      upload.array('files', 10)(req, res, async (err) => {
        if (err) {
          return res.status(400).json({ status: 'error', message: err.message });
        }

        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ status: 'error', message: 'No files were uploaded.' });
        }

        const fileDataArray = req.files.map(file => ({
          item_id: item_id,
          filename: file.originalname,
          filepath: file.path,
          filetype: file.mimetype,
          size: file.size,
          user_id: userId
        }));

        // Insert file data into the database
        for (const fileData of fileDataArray) {
          try {
            await ItemFiles.insert(fileData, req);
          } catch (error) {
            console.error('Error inserting file data into database:', error);
            return res.status(500).json({ status: 'error', message: 'Error inserting file data into database.' });
          }
        }
        const result2 = await (await getConnection(req))
          .request()
          .query(
            `SELECT * from item_attachments as a where item_id='${item_id}'`
          );
        const attachments_list = result2.recordset;
        res.status(200).json({ status: 'success', message: 'File uploaded successfully.', attachments_list: attachments_list });
        // Fetch all file data from the database
        // Files.getAll((err, files) => {
        //   if (err) {
        //     console.error('Error fetching file data:', err);
        //     return res.status(500).json({ status: 'error', message: 'Error fetching file data from database.' });
        //   }
        //   // Return the list of files along with success response
        //   res.status(200).json({ status: 'success', message: 'Files uploaded successfully.', files });
        // });
      });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
}

const uploadAttachment = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      var item_id = req.params.id;
      var types = req.params.types;
      console.log("item_id:", item_id);
      console.log("types:", types);
      let filepath;

      const storage = multer.diskStorage({
        destination: function (req, file, cb) {
          //  let uploadPath =  'uploads/'+types;
          let uploadPath = path.join('uploads', types);
          // switch (req.params.types) {
          //   case 'items':
          //     uploadPath = path.join(uploadPath, 'items');
          //     break;
          //   case 'businesspartner':
          //     uploadPath = path.join(uploadPath, 'businesspartner');
          //     break;
          //   case 'employees':
          //     uploadPath = path.join(uploadPath, 'employees');
          //     break;
          //     case 'order_items':
          //       uploadPath = path.join(uploadPath, 'order_items');
          //       break;
          //   default:
          //     uploadPath = path.join(uploadPath, 'others');
          // }
          cb(null, uploadPath);


          // cb(null, filepath) // Files will be stored in the 'uploads' directory
        },
        filename: function (req, file, cb) {
          cb(null, file.originalname) // Keep the original file name
        }
      });
      const upload = multer({ storage: storage });
      upload.array('files', 10)(req, res, async (err) => {
        if (err) {
          return res.status(400).json({ status: 'error', message: err.message });
        }

        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ status: 'error', message: 'No files were uploaded.' });
        }

        const fileDataArray = req.files.map(file => ({
          item_id: item_id,
          filename: file.originalname,
          filepath: file.path,
          filetype: file.mimetype,
          size: file.size,
          user_id: userId
        }));
        console.log('fileDataArray:', fileDataArray)
        // Insert file data into the database
        for (const fileData of fileDataArray) {
          try {
            await Files.insert(fileData, types, item_id, req);
          } catch (error) {
            console.error('Error inserting file data into database:', error);
            return res.status(500).json({ status: 'error', message: 'Error inserting file data into database.' });
          }
        }

        //     let result2;
        //     if(types == "items")
        //     {
        //         result2 = await(await getConnection()).request().query(`SELECT * from item_attachments where item_id='${item_id}'`);

        //     }
        //     else if(types == "businesspartner"){
        //         result2 = await(await getConnection()).request().query(`SELECT * from businesspartners_attachments where bp_id='${item_id}'`);

        //     } else if(types == "employee"){
        //       result2 = await(await getConnection()).request().query(`SELECT * from employee_attachments where emp_id='${item_id}'`);

        //   } 
        //   else if(types == "order_items"){
        //     result2 = await(await getConnection()).request().query(`SELECT * from sales_orders_attachments where emp_id='${item_id}'`);

        // } 


        const attachments_list = await Files.getByParentId(types, item_id, req);
        console.log('attachments_list:', attachments_list);
        res.status(200).json({ status: 'success', message: 'File uploaded successfully.', attachments_list: attachments_list });

      });
    });
  } catch (error) {
    // Handle any errors from the verifyToken middleware
    console.error(error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
}

// const uploadAttachment = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const userId = req.user.id;
//       const item_id = req.params.id;
//       const types = req.params.types;

//       // Setup multer storage
//       const storage = multer.diskStorage({
//         destination: function (req, file, cb) {
//           const uploadPath = path.join('uploads', types);
//           cb(null, uploadPath);
//         },
//         filename: function (req, file, cb) {
//           cb(null, file.originalname);
//         }
//       });

//       // Allowed file types: PDF, Excel, Images, etc.
//       const allowedTypes = [
//         'application/pdf',
//         'application/vnd.ms-excel',
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//         'image/jpeg',
//         'image/png',
//         'image/gif'
//       ];

//       const fileFilter = (req, file, cb) => {
//         if (allowedTypes.includes(file.mimetype)) {
//           cb(null, true);
//         } else {
//           cb(new Error('Only PDF, Excel, and image files are allowed'), false);
//         }
//       };

//       const upload = multer({
//         storage: storage,
//         fileFilter: fileFilter,
//         limits: { fileSize: 10 * 1024 * 1024 } // 10 MB max
//       });

//       upload.array('files', 10)(req, res, async (err) => {
//         if (err) {
//           return res.status(400).json({ status: 'error', message: err.message });
//         }

//         if (!req.files || req.files.length === 0) {
//           return res.status(400).json({ status: 'error', message: 'No files were uploaded.' });
//         }

//         const fileDataArray = req.files.map(file => ({
//           item_id,
//           filename: file.originalname,
//           filepath: file.path,
//           filetype: file.mimetype,
//           size: file.size,
//           user_id: userId
//         }));

//         for (const fileData of fileDataArray) {
//           try {
//             await Files.insert(fileData, types, item_id, req);
//           } catch (error) {
//             console.error('Error inserting file data into database:', error);
//             return res.status(500).json({ status: 'error', message: 'Error inserting file data into database.' });
//           }
//         }

//         const attachments_list = await Files.getByParentId(types, item_id, req);
//         res.status(200).json({ status: 'success', message: 'File uploaded successfully.', attachments_list });
//       });
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(401).json({ status: 'error', message: 'Unauthorized' });
//   }
// };
const getPDFConvertJson = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const userId = req.user.id;
      const types = req.params.types || 'pdfconvert';

      // Use the upload middleware
      upload.single('file')(req, res, async (err) => {
        if (err) {
          console.error('Upload error:', err);
          return res.status(400).json({ status: 'error', message: err.message });
        }

        if (!req.file) {
          return res.status(400).json({ status: 'error', message: 'No file was uploaded.' });
        }

        try {
          // Convert PDF to JSON
          const conversionResult = await convertPdfToJson(req.file);
          let convertData = conversionResult?.data;


          if (convertData) {
            let customer_name = convertData?.metadata?.company_name;
            let customer = await BusinessPartner.getByPartnerName(customer_name, req);
            convertData.customer = customer;

            for (const element of convertData.line_items) {
              let item_no = element.part_number;
              itemData = await Items.getByItemNo(item_no, req);
              element.uom_code = itemData?.uom_group_id,
                element.item_id = itemData?.id;
            };


          }

         

          // Optional: Save file info to database if needed
          const fileData = {
            filename: req.file.originalname,
            filepath: req.file.path,
            filetype: req.file.mimetype,
            size: req.file.size,
            user_id: userId
          };

          // If you have a database insertion function
          // await Files.insert(fileData, types, null, req);

          const attachments_list = []; // Empty or add file data if needed

          // Clean up the uploaded file after processing (optional)
          try {
            fs.unlinkSync(req.file.path);
            console.log('Temporary file cleaned up:', req.file.path);
          } catch (cleanupError) {
            console.warn('Could not clean up file:', cleanupError.message);
          }

          res.status(200).json({
            status: 'success',
            message: 'File processed successfully.',
            data: convertData,
            attachments_list: attachments_list
          });

        } catch (conversionError) {
          console.error('Conversion error:', conversionError);

          // Clean up file on error
          try {
            fs.unlinkSync(req.file.path);
          } catch (cleanupError) {
            console.warn('Could not clean up file on error:', cleanupError.message);
          }

          res.status(500).json({
            status: 'error',
            message: conversionError.message || 'Failed to convert PDF'
          });
        }
      });
    });
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
}

// Function to call the external PDF conversion API
async function convertPdfToJson(file) {
  try {
    // Create form data
    const formData = new FormData();
    formData.append('file', fs.createReadStream(file.path), {
      filename: file.originalname,
      contentType: file.mimetype
    });

    // Make request to external API
    const response = await axios.post(
      'https://convertjsonapi.onrender.com/convert/po-pdf',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000 // 30 second timeout
      }
    );

    console.log('API Response:', response.data);
    const res = response.data
    if (res.success) {
      return res;
    } else {
      throw new Error(res.message || 'Failed to convert PDF');
    }
  } catch (error) {
    console.error('Error calling conversion API:', error.message);

    if (error.response) {
      // The request was made and the server responded with a status code
      console.error('API Response error:', error.response.status, error.response.data);
      throw new Error(`Conversion API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received:', error.request);
      throw new Error('Conversion API is not responding');
    } else {
      // Something happened in setting up the request
      throw new Error(`Error setting up conversion request: ${error.message}`);
    }
  }
}


////////////UPLOAD SO ATTACHEMNT
const uploadSalesOrderAttachment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user.id;

      const soStorage = multer.diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = path.join('uploads', 'sales_order');
          if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const ext      = path.extname(file.originalname);
          const baseName = path.basename(file.originalname, ext);
          cb(null, `${baseName}_${Date.now()}${ext}`);
        }
      });

      const soUpload = multer({
        storage: soStorage,
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
          const allowed = ['application/pdf','image/jpeg','image/jpg','image/png','image/gif'];
          allowed.includes(file.mimetype)
            ? cb(null, true)
            : cb(new Error('Only PDF, JPG, PNG, GIF allowed'));
        }
      });

      soUpload.single('file')(req, res, async (err) => {
        if (err)       return res.status(400).json({ status: 'error', message: err.message });
        if (!req.file) return res.status(400).json({ status: 'error', message: 'No file uploaded.' });

        const { document_no, document_type } = req.body;

        const fileData = {
          document_no,
          document_type: document_type || 'sales_order',
          filename:  req.file.filename,
          filepath:  req.file.path,
          filetype:  req.file.mimetype,
          size:      req.file.size,
          user_id:   userId
        };

        try {
          const inserted = await SalesOrderAttachments.insert(fileData, req);
          const list     = await SalesOrderAttachments.getByDocumentNo(document_no, req);

          res.status(200).json({
            status:  'success',
            message: 'File uploaded successfully.',
            data: {
              id:            inserted.id,
              document_type: document_type,
              file_name:     req.file.filename,
              file_path:     req.file.path
            },
            attachments_list: list
          });
        } catch (dbErr) {
          fs.unlink(req.file.path, () => {});
          res.status(500).json({ status: 'error', message: 'Error saving to database.' });
        }
      });
    });
  } catch (e) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
};

/////////Delete SO attachment//////////////
const deleteSalesOrderAttachment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const id = req.params.id;
      await SalesOrderAttachments.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Deleted.' });
    });
  } catch (e) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
};

////// Get SO attachments by document_no///////////////
const getSalesOrderAttachments = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_no } = req.params;
      const list = await SalesOrderAttachments.getByDocumentNo(document_no, req);
      res.status(200).json({ status: 'success', data: list });
    });
  } catch (e) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }
};

/////////DOWNLOAD SO ATTACHEMNT///////////////

const downloadAttachment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { file_id } = req.body;
      
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, file_id)
        .query(`SELECT * FROM sales_order_attachments WHERE id = @id`);
      
      const file = result.recordset[0];
      if (!file) {
        return res.status(404).json({ status: 'error', message: 'File not found in database' });
      }

     
      const cleanPath = file.filepath.replace(/\\/g, '/');
      
   
      const attempt1 = path.join(__dirname, '..', cleanPath);
      const attempt2 = path.join(__dirname, cleanPath);
      const attempt3 = path.resolve(cleanPath);

  

      
      let absolutePath = null;
      if (fs.existsSync(attempt1)) absolutePath = attempt1;
      else if (fs.existsSync(attempt2)) absolutePath = attempt2;
      else if (fs.existsSync(attempt3)) absolutePath = attempt3;

      if (!absolutePath) {
        return res.status(404).json({ 
          status: 'error', 
          message: 'File not found on server',
          debug: { __dirname, cleanPath, attempt1, attempt2, attempt3 }
        });
      }

      const fileBuffer = fs.readFileSync(absolutePath);
      const base64Data = fileBuffer.toString('base64');

      res.status(200).json({
        status: 'success',
        file_data: base64Data,
        filetype: file.filetype,
        filename: file.filename
      });
    });
  } catch (error) {
    console.error('Download error:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  uploadFile,
  uploadMultiFiles,
  uploadItemFiles,
  deleteAttachment,
  uploadAttachment,
  getPDFConvertJson,
  uploadSalesOrderAttachment,
  deleteSalesOrderAttachment,
  getSalesOrderAttachments,
  downloadAttachment
}


