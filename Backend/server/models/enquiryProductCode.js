const getConnection = require("../server");
const sql = require("mssql");

const fetchAllEnquiryProductCode = async (req) => {
  const pool = await getConnection(req);
  const result = await pool.request().query(`
    SELECT
      id,
      enquiry_product_code,
      enquiry_product_name,
      is_active
    FROM enquiry_product_code
    ORDER BY id DESC
  `);

  return result.recordset;
};

const fetchEnquiryProductCodeById = async (id, req) => {
  const pool = await getConnection(req);
  const result = await pool.request().input("id", sql.Int, id).query(`
    SELECT
      id,
      enquiry_product_code,
      enquiry_product_name,
      is_active
    FROM enquiry_product_code
    WHERE id = @id
  `);

  return result.recordset[0];
};

const createEnquiryProductCode = async (data, req) => {
  const pool = await getConnection(req);
  const result = await pool
    .request()
    .input("enquiry_product_code", sql.NVarChar(50), data.enquiry_product_code)
    .input("enquiry_product_name", sql.NVarChar(200), data.enquiry_product_name)
    .input("is_active", sql.Bit, data.is_active ? 1 : 0).query(`
      INSERT INTO enquiry_product_code (
        enquiry_product_code,
        enquiry_product_name,
        is_active
      )
      VALUES (
        @enquiry_product_code,
        @enquiry_product_name,
        @is_active
      )
    `);

  return result;
};

const editEnquiryProductCode = async (id, data, req) => {
  const pool = await getConnection(req);
  const result = await pool
    .request()
    .input("id", sql.Int, id)
    .input("enquiry_product_code", sql.NVarChar(50), data.enquiry_product_code)
    .input("enquiry_product_name", sql.NVarChar(200), data.enquiry_product_name)
    .input("is_active", sql.Bit, data.is_active ? 1 : 0).query(`
      UPDATE enquiry_product_code
      SET
        enquiry_product_code = @enquiry_product_code,
        enquiry_product_name = @enquiry_product_name,
        is_active = @is_active
      WHERE id = @id
    `);

  return result;
};
const fetchEnquiryProductCodeDropdown = async (req) => {
  const pool = await getConnection(req);
  const result = await pool.request().query(`
    SELECT
      id,
      enquiry_product_code,
      enquiry_product_name
    FROM enquiry_product_code
    WHERE is_active = 1
    ORDER BY enquiry_product_name ASC
  `);

  return result.recordset;
};

module.exports = {
  fetchAllEnquiryProductCode,
  fetchEnquiryProductCodeById,
  createEnquiryProductCode,
  editEnquiryProductCode,
  fetchEnquiryProductCodeDropdown,
};