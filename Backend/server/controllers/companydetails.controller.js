// controllers/countryController.js
const CompanyDetails = require('../models/CompanyDetails');
const { verifyToken } = require('../middleware/authJwt');

const multer = require('multer');
const express = require('express');
const app = express();
const bodyParser = require('body-parser');


// Use body-parser to parse JSON bodies into JS objects
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());



// Controller to get all company
const getAll = async (req, res) => {
    try {

        const company = await CompanyDetails.getAll(req);
        res.status(200).json({ status: 'success', data: company });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch company' });
    }
};

const getById = async (req, res) => {
    try {
        // const db_name = req.headers['x-database'];
        // console.log("db_name:comp", db_name)
        const { id } = req.params;
        const company = await CompanyDetails.getById(id, req);
        res.status(200).json({ status: 'success', data: company || {} });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to fetch company' });
    }
};



// Controller to add a new country
const addNew = async (req, res) => {
    try {
        const companyData = req.body;
        const { company_name } = req.body;
        if (!company_name) {
            return res.status(400).json({ status: 'error', message: 'Company name is required' });
        }

        const existingCompany = await CompanyDetails.checkDuplicate(companyData, req);
        if (existingCompany) {
            return res.status(201).json({
                status: 'error',
                message: `Company with name '${companyData.company_name}' already exists.`
            });
        }


        companyData.created_by = req.user.id;
        const result = await CompanyDetails.insertOrUpdate(companyData, req);
        const result2 = await CompanyDetails.getAll(req);
        res.status(201).json({ status: 'success', message: 'Company Details added successfully', data: result2 });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to add company details' });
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
  const updatePDFSetting = async (req, res) => {
    try {
      await verifyToken(req, res, async () => {
        const getItemID = req.body.itemId;
        const uploadFields = upload.fields([
          { name: 'pdf_header_file', maxCount: 1 },
          { name: 'pdf_footer_file', maxCount: 1 }
        ]);
  
        uploadFields(req, res, async (err) => {
          if (err) {
            return res.status(400).json({ status: 'error', message: err.message });
          }
  
          const userId = req.user.id;
          const itemId = req.body.itemId;
          const terms_condition = req.body.terms_condition;
  
          // Fetch existing settings
          const existingSettings = await CompanyDetails.getById(itemId, req);
  
          const pdf_header_file = req.files['pdf_header_file']
            ? req.files['pdf_header_file'][0].path
            : existingSettings.pdf_header_file;
  
          const pdf_footer_file = req.files['pdf_footer_file']
            ? req.files['pdf_footer_file'][0].path
            : existingSettings.pdf_footer_file;
  
          await CompanyDetails.updatePDFSetting({
            pdf_header_file: pdf_header_file,
            pdf_footer_file: pdf_footer_file,
            terms_condition: terms_condition,
            id: itemId
          }, req);
  
          // Fetch updated settings
          const result = await CompanyDetails.getById(getItemID, req);
  
          res.status(200).json({ status: 'success', message: 'PDF Settings updated successfully', data: result });
        });
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ status: 'error', message: 'Failed to update PDF Settings' });
    }
  };

// Controller to update a country
const update = async (req, res) => {
    try {

        const companyData = req.body;
        const existingCompany = await CompanyDetails.checkDuplicate(companyData, req);
        if (existingCompany) {
            return res.status(201).json({
                status: 'error',
                message: `Company with name '${companyData.company_name}' already exists.`
            });
        }
        companyData.updated_by = req.user.id;
        const result = await CompanyDetails.insertOrUpdate(companyData, req);

        const result2 = await CompanyDetails.getAll(req);
        res.status(200).json({ status: 'success', message: 'CompanyDetails updated successfully', data: result2 });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'Failed to update country' });
    }
};

module.exports = { getAll, addNew, getById, update, updatePDFSetting };
