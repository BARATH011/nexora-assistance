// models/City.js
const getConnection = require("../server");
const sql = require("mssql");

class City {
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT 
          c.id,
          c.code,
          c.short_code,
          c.name AS city_name,
          c.state_id,
          s.name AS state_name,
          s.country_id,
          co.name AS country_name,
          c.is_active,
          c.created_by,
          c.created_at,
          c.updated_by,
          c.updated_at
        FROM city c
        LEFT JOIN states s ON s.id = c.state_id
        LEFT JOIN country co ON co.id = s.country_id
        ORDER BY c.id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching cities: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("id", sql.Int, id).query(`
          SELECT 
            c.id,
            c.name AS city_name,
            c.code,
            c.short_code,
            c.state_id,
            s.country_id,
            c.is_active
          FROM city c
          LEFT JOIN states s ON s.id = c.state_id
          WHERE c.id = @id
        `);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching city by ID: ${error.message}`);
    }
  }

  static async getByStateId(state_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("state_id", sql.Int, state_id)
        .query(`
          SELECT 
            id,
            code,
            short_code,
            name AS city_name,
            state_id,
            is_active
          FROM city
          WHERE state_id = @state_id
          ORDER BY name ASC
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching cities by state ID: ${error.message}`);
    }
  }

  static async insert(
    { city_name, code, short_code, state_id, is_active, userId },
    req,
  ) {
    try {
      const pool = await getConnection(req);
      const formattedCityName = this.formatCityName(city_name);

      const result = await pool
        .request()
        .input("name", sql.NVarChar, formattedCityName)
        .input("code", sql.NVarChar, code || null)
        .input("short_code", sql.NVarChar, short_code || null)
        .input("state_id", sql.Int, state_id)
        .input(
          "is_active",
          sql.TinyInt,
          is_active !== undefined ? is_active : 1,
        )
        .input("user_id", sql.Int, userId).query(`
          INSERT INTO city (name, code, short_code, state_id, is_active, created_by, created_at)
          VALUES (@name, @code, @short_code, @state_id, @is_active, @user_id, GETDATE())
        `);

      return result;
    } catch (error) {
      throw new Error(`Error inserting city into database: ${error.message}`);
    }
  }

  static async update(
    id,
    { city_name, code, short_code, state_id, is_active, userId },
    req,
  ) {
    try {
      const pool = await getConnection(req);
      const formattedCityName = this.formatCityName(city_name);

      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("name", sql.NVarChar, formattedCityName)
        .input("code", sql.NVarChar, code || null)
        .input("short_code", sql.NVarChar, short_code || null)
        .input("state_id", sql.Int, state_id)
        .input(
          "is_active",
          sql.TinyInt,
          is_active !== undefined ? is_active : 1,
        )
        .input("user_id", sql.Int, userId).query(`
          UPDATE city
          SET name = @name,
              code = @code,
              short_code = @short_code,
              state_id = @state_id,
              is_active = @is_active,
              updated_by = @user_id,
              updated_at = GETDATE()
          WHERE id = @id
        `);

      return result;
    } catch (error) {
      throw new Error(`Error updating city: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query("DELETE FROM city WHERE id = @id");
      return result;
    } catch (error) {
      throw new Error(`Error deleting city: ${error.message}`);
    }
  }

  static async toggleStatus(id, is_active, userId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("is_active", sql.TinyInt, is_active)
        .input("user_id", sql.Int, userId).query(`
          UPDATE city
          SET is_active = @is_active,
              updated_by = @user_id,
              updated_at = GETDATE()
          WHERE id = @id
        `);
      return result;
    } catch (error) {
      throw new Error(`Error updating city status: ${error.message}`);
    }
  }

  static formatCityName(city_name) {
    if (!city_name || typeof city_name !== "string") return city_name;

    return city_name
      .trim()
      .toLowerCase()
      .split(" ")
      .filter((word) => word)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
      SELECT id, name, state_id
      FROM city
      WHERE is_active = 1
      ORDER BY name ASC
    `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching city dropdown: ${error.message}`);
    }
  }

  static async checkDuplicate({ city_name, state_id, id }, req) {
    try {
      const pool = await getConnection(req);
      const formattedCityName = this.formatCityName(city_name);

      const request = pool
        .request()
        .input("name", sql.NVarChar, formattedCityName)
        .input("state_id", sql.Int, state_id);

      let query = `
        SELECT TOP 1 id
        FROM city
        WHERE name = @name
          AND state_id = @state_id
      `;

      if (id) {
        request.input("id", sql.Int, id);
        query += ` AND id <> @id`;
      }

      const result = await request.query(query);
      return result.recordset.length > 0;
    } catch (error) {
      throw new Error(`Error checking duplicate city: ${error.message}`);
    }
  }
}

module.exports = City;
