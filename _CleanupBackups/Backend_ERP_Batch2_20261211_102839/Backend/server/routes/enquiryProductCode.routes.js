module.exports = (app) => {
  const express = require("express");
  const router = express.Router();

  const {
    getAllEnquiryProductCode,
    getEnquiryProductCodeById,
    addEnquiryProductCode,
    updateEnquiryProductCode,
    getEnquiryProductCodeDropdown,
  } = require("../controllers/enquiryProductCode.controller");

  router.get("/", getAllEnquiryProductCode);
  router.get("/dropdown", getEnquiryProductCodeDropdown);
  router.get("/:id", getEnquiryProductCodeById);
  router.post("/add", addEnquiryProductCode);
  router.post("/update/:id", updateEnquiryProductCode);

  app.use("/api/enquiry-product-code", router);
};
