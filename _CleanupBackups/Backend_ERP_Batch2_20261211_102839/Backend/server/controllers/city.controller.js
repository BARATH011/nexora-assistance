const City = require("../models/City");
const User = require("../models/User");
const sql = require("mssql");
const getConnection = require("../server");

const getAllCity = async (req, res) => {
  try {
    const data = await City.getAll(req);
    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error fetching city list",
      error: error.message,
    });
  }
};

const getCityById = async (req, res) => {
  try {
    const data = await City.getById(req.params.id, req);
    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error fetching city",
      error: error.message,
    });
  }
};

const addCity = async (req, res) => {
  try {
    const body = {
      ...req.body,
      userId: req.user?.id || 1,
    };

    const isDuplicate = await City.checkDuplicate(body, req);
    if (isDuplicate) {
      return res.status(200).json({
        status: "error",
        message: "City already exists for the selected state",
      });
    }

    await City.insert(body, req);
    const data = await City.getAll(req);

    return res.status(200).json({
      status: "success",
      message: "City added successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error adding city",
      error: error.message,
    });
  }
};

const updateCity = async (req, res) => {
  try {
    const body = {
      ...req.body,
      id: req.params.id,
      userId: req.user?.id || 1,
    };
    const oldData = await City.getById(req.params.id, req);

    const isDuplicate = await City.checkDuplicate(body, req);
    if (isDuplicate) {
      return res.status(200).json({
        status: "error",
        message: "City already exists for the selected state",
      });
    }

    await City.update(req.params.id, body, req);
    const changes = [];

    if ((oldData?.city_name || '') !== (body?.city_name || '')) {
      changes.push(
        `City Name changed from ${oldData?.city_name || 'empty'} to ${body?.city_name || 'empty'}`
      );
    }

    if ((oldData?.code || '') !== (body?.code || '')) {
      changes.push(
        `Code changed from ${oldData?.code || 'empty'} to ${body?.code || 'empty'}`
      );
    }

    if ((oldData?.short_code || '') !== (body?.short_code || '')) {
      changes.push(
        `Short Code changed from ${oldData?.short_code || 'empty'} to ${body?.short_code || 'empty'}`
      );
    }

    if (Number(oldData?.state_id || 0) !== Number(body?.state_id || 0)) {
      changes.push(
        `State changed from ${oldData?.state_id || 'empty'} to ${body?.state_id || 'empty'}`
      );
    }

    if (Boolean(oldData?.is_active) !== Boolean(body?.is_active)) {
      changes.push(
        `Status changed from ${oldData?.is_active ? 'Active' : 'Inactive'} to ${body?.is_active ? 'Active' : 'Inactive'}`
      );
    }
    if (changes.length > 0) {
      const pool = await getConnection(req);
      const request = pool.request();

       const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

      const updatedByUser = await User.getById(body.userId, req);

      request.input('document_type', sql.NVarChar(100), 'City');
      request.input('document_no', sql.NVarChar(100), String(req.params.id));
      request.input('updated_date', sql.Date, updatedAt);
      request.input('updated_time', sql.Time, updatedAt);
      request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
      request.input('user_id', sql.Int, body.userId);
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
    const data = await City.getAll(req);

    return res.status(200).json({
      status: "success",
      message: "City updated successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Error updating city",
      error: error.message,
    });
  }
};

module.exports = {
  getAllCity,
  getCityById,
  addCity,
  updateCity,
};
