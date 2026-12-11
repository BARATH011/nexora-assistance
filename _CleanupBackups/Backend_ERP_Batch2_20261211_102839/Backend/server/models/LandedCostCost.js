const getConnection = require('../server');
const sql = require('mssql');

class LandedCostCost {
  static tablename = 'landcosts_cost';

  // cost_type: 'fixed' | 'variable'
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('landcost_id', sql.Int, data.landcost_id)
        .input('cost_type', sql.NVarChar, data.cost_type) // 'fixed' or 'variable'
        .input('landed_cost_id', sql.Int, data.landed_cost_id || null)
        .input('allocation_by', sql.NVarChar, data.allocation_by || null)
        .input('amount', sql.Float, data.amount || null)
       // .input('factor', sql.Float, data.factor || null)
        //.input('include_for_customs', sql.TinyInt, data.include_for_customs ? 1 : 0)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
            landcost_id, cost_type, landed_cost_id, allocation_by,
            amount, created_by
          ) VALUES (
            @landcost_id, @cost_type, @landed_cost_id, @allocation_by,
            @amount, @created_by
          ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating landcost cost: ${error.message}`);
    }
  }

  static async insertMultiple(landcost_id, costs, cost_type, userId, req, transaction) {
    try {
      for (const cost of costs) {
        if (cost.landed_cost_id || cost.amount) {
          cost.landcost_id = landcost_id;
          cost.cost_type = cost_type;
          cost.created_by = userId;
          await this.create(cost, req, transaction);
        }
      }
    } catch (error) {
      throw new Error(`Error inserting multiple landcost costs: ${error.message}`);
    }
  }

  static async getByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
            A.id, A.landcost_id, A.cost_type,
            A.landed_cost_id, A.allocation_by,
            A.amount, 
            A.created_by, A.created_at, A.updated_by, A.updated_at,
            LC.landed_costs AS landed_cost_name, LC.landed_costs AS landed_cost_description
          FROM ${this.tablename} AS A
          LEFT JOIN landed_costs AS LC ON LC.id = A.landed_cost_id
          WHERE A.landcost_id = @id AND A.is_active = 1
          ORDER BY A.cost_type, A.id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching landcost costs: ${error.message}`);
    }
  }

  static async getByParentIdAndType(id, cost_type, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('cost_type', sql.NVarChar, cost_type)
        .query(`SELECT
            A.id, A.landcost_id, A.cost_type,
            A.landed_cost_id, A.allocation_by,
            A.amount, 
            LC.landed_costs AS landed_cost_name
          FROM ${this.tablename} AS A
          LEFT JOIN landed_costs AS LC ON LC.id = A.landed_cost_id
          WHERE A.landcost_id = @id AND A.cost_type = @cost_type AND A.is_active = 1
          ORDER BY A.id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching landcost costs by type: ${error.message}`);
    }
  }

  static async deleteByParentId(landcost_id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('landcost_id', sql.Int, landcost_id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = GETDATE() WHERE landcost_id = @landcost_id`);
    } catch (error) {
      throw new Error(`Error deleting landcost costs: ${error.message}`);
    }
  }

  static async deleteByParentIdAndType(landcost_id, cost_type, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('landcost_id', sql.Int, landcost_id)
        .input('cost_type', sql.NVarChar, cost_type)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = GETDATE() WHERE landcost_id = @landcost_id AND cost_type = @cost_type`);
    } catch (error) {
      throw new Error(`Error deleting landcost costs by type: ${error.message}`);
    }
  }
}

module.exports = LandedCostCost;