const {
  fetchAllEnquiryProductCode,
  fetchEnquiryProductCodeById,
  createEnquiryProductCode,
  editEnquiryProductCode,
  fetchEnquiryProductCodeDropdown,
} = require("../models/enquiryProductCode");

const getAllEnquiryProductCode = async (req, res) => {
  try {
    const data = await fetchAllEnquiryProductCode(req);

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error fetching enquiry product code list",
      error: error.message,
    });
  }
};

const getEnquiryProductCodeById = async (req, res) => {
  try {
    const data = await fetchEnquiryProductCodeById(req.params.id, req);

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error fetching enquiry product code",
      error: error.message,
    });
  }
};

const addEnquiryProductCode = async (req, res) => {
  try {
    await createEnquiryProductCode(req.body, req);
    const data = await fetchAllEnquiryProductCode(req);

    return res.status(200).json({
      status: "success",
      message: "Enquiry Product Code added successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error adding enquiry product code",
      error: error.message,
    });
  }
};

const updateEnquiryProductCode = async (req, res) => {
  try {
    await editEnquiryProductCode(req.params.id, req.body, req);
    const data = await fetchAllEnquiryProductCode(req);

    return res.status(200).json({
      status: "success",
      message: "Enquiry Product Code updated successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error updating enquiry product code",
      error: error.message,
    });
  }
};
const getEnquiryProductCodeDropdown = async (req, res) => {
  try {
    const data = await fetchEnquiryProductCodeDropdown(req);
    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error fetching enquiry product code dropdown",
      error: error.message,
    });
  }
};

module.exports = {
  getAllEnquiryProductCode,
  getEnquiryProductCodeById,
  addEnquiryProductCode,
  updateEnquiryProductCode,
  getEnquiryProductCodeDropdown,
};
