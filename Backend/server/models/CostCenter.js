const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class CostCenter {
    static tablename = "cost_center";

    constructor(id, cost_center, name, owner_id, sort_code, dimension_id, costcenter_type_id, effective_from, effective_to, is_active, created_by, updated_by) {
        this.id = id;
        this.cost_center = cost_center;
        this.name = name;
        this.owner_id = owner_id;
        this.sort_code = sort_code;
        this.dimension_id = dimension_id;
        this.costcenter_type_id = costcenter_type_id;
        this.effective_from = effective_from;
        this.effective_to = effective_to;
        this.is_active = is_active;
        this.created_by = created_by;
        this.updated_by = updated_by;
    }

    static async create(costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('cost_center', sql.VarChar, costCenterData.cost_center)
                .input('name', sql.VarChar, costCenterData.name)
                .input('owner_id', sql.Int, costCenterData.owner_id)
                .input('sort_code', sql.VarChar, costCenterData.sort_code)
                .input('dimension_id', sql.Int, costCenterData.dimension_id)
                .input('costcenter_type_id', sql.Int, costCenterData.costcenter_type_id)
                .input('effective_from', sql.Date, costCenterData.effective_from)
                .input('effective_to', sql.Date, costCenterData.effective_to)
                //.input('is_active', sql.TinyInt, costCenterData.is_active)
                .input('created_by', sql.Int, costCenterData.created_by)
                .input('costcenter_category_id', sql.Int, costCenterData.costcenter_category_id)
            
                .query(`INSERT INTO ${this.tablename} (cost_center, name, owner_id, sort_code, dimension_id, costcenter_type_id, effective_from, effective_to, created_by, costcenter_category_id)
                        VALUES (@cost_center, @name, @owner_id, @sort_code, @dimension_id, @costcenter_type_id, @effective_from, @effective_to, @created_by, @costcenter_category_id)`);
            return result;
        } catch (error) {
            throw new Error(`Error creating ${this.tablename}: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT id, cost_center, name, owner_id, sort_code, dimension_id, costcenter_type_id, 
                   FORMAT(effective_from, 'yyyy-MM-dd') as effective_from, costcenter_category_id,
                   FORMAT(effective_to, 'yyyy-MM-dd') as effective_to, is_active FROM ${this.tablename} WHERE id = @id`);
            // console.log('cost_center',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by ID: ${error.message}`);
        }
    }

    

    static async getCostCenterByType(type, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type', sql.NVarChar, type)
                .query(`SELECT * FROM ${this.tablename} where costcenter_type_id = (select id from costcenter_type WHERE name = @type) `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT A.*, 
                    (select name from costcenter_type where id = A.costcenter_type_id ) as costcenter_type_name,
(select name from costcenter_category  where id = A.costcenter_category_id ) as costcenter_category_name  
                    FROM ${this.tablename} AS A`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error}`);
        }
    }

    static async update(id, costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('cost_center', sql.VarChar, costCenterData.cost_center)
                .input('name', sql.VarChar, costCenterData.name)
                .input('owner_id', sql.Int, costCenterData.owner_id)
                .input('sort_code', sql.VarChar, costCenterData.sort_code)
                .input('dimension_id', sql.Int, costCenterData.dimension_id)
                .input('costcenter_type_id', sql.Int, costCenterData.costcenter_type_id)
                .input('effective_from', sql.Date, costCenterData.effective_from)
                .input('effective_to', sql.Date, costCenterData.effective_to)
                .input('is_active', sql.TinyInt, costCenterData.is_active || 1)
                .input('updated_by', sql.Int, costCenterData.updated_by)
                .input('costcenter_category_id', sql.Int, costCenterData.costcenter_category_id || null)
                
                .query(`UPDATE ${this.tablename}
                        SET cost_center = @cost_center, name = @name, owner_id = @owner_id, sort_code = @sort_code, dimension_id = @dimension_id, costcenter_type_id = @costcenter_type_id,
                            effective_from = @effective_from, effective_to = @effective_to, is_active = @is_active, updated_by = @updated_by, costcenter_category_id = @costcenter_category_id
                        WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting ${this.tablename}: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
          let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (cost_center = @code)`;
          if (data.id) {
            query += ` AND id != @id`; // Exclude current record in case of update name = @name or 
          }
    
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('id', sql.Int, data.id || null)
            .input('code', sql.VarChar(sql.MAX), data.cost_center)
            .input('name', sql.VarChar(sql.MAX), data.name)
            .query(query);
          return result.recordset[0].count;
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
      }

    static async  getCostingByCostcenterProjectId(project_id,cost_center_id, req){
         try {
          let query = `
                    SELECT 
                        X.project_id, 
                        X.costcenter_id, 
                        X.contract_value, 
                        X.budget_cost, 
                        ISNULL(Y.total_committed_value, 0) AS total_committed_value, 
                        ISNULL(Z.total_utilized_value, 0) AS total_utilized_value, 
                        (ISNULL(Y.total_committed_value, 0) - ISNULL(Z.total_utilized_value, 0)) AS available_committed_cost, 
                        (ISNULL(X.budget_cost, 0) - ISNULL(Y.total_committed_value, 0)) AS balance_budget
                    FROM (
                        SELECT A.project_id, B.costcenter_id, B.total_cost AS budget_cost, A.contract_value 
                        FROM job_costing AS A 
                        LEFT JOIN job_costing_direct AS B ON A.id = B.jobcost_id
                        WHERE A.project_id = @project_id  
                        
                        UNION ALL
                        
                        SELECT A.project_id, B.costcenter_id, B.total_cost AS budget_cost, A.contract_value 
                        FROM job_costing AS A 
                        LEFT JOIN job_costing_indirect AS B ON A.id = B.jobcost_id
                        WHERE A.project_id = @project_id 
                    ) AS X
                    LEFT JOIN (
                        SELECT 
                            bp_project_id AS project_id, 
                            cost_center_id, 
                            SUM(ISNULL(Expr3, 0)) AS total_committed_value 
                        FROM vw_purchase_orders 
                        WHERE bp_project_id = @project_id 
                        GROUP BY bp_project_id, cost_center_id
                    ) AS Y ON X.project_id = Y.project_id AND X.costcenter_id = Y.cost_center_id
                    LEFT JOIN (
                        SELECT 
                            bp_project_id AS project_id, 
                            cost_center_id, 
                            SUM(ISNULL(Expr3, 0)) AS total_utilized_value 
                        FROM vw_purchase_invoice 
                        WHERE bp_project_id = @project_id 
                        GROUP BY bp_project_id, cost_center_id
                    ) AS Z ON X.project_id = Z.project_id AND X.costcenter_id = Z.cost_center_id WHERE X.costcenter_id = @cost_center_id`;
                            
    console.log(project_id, "--",cost_center_id)
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('project_id', sql.Int, project_id || null)
            .input('cost_center_id', sql.Int, cost_center_id)
            
            .query(query);
            console.log(result.recordset[0]);
          return result.recordset[0];
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }

  
    static async  getCostingByProjectId(project_id, req){
         try {
          let query = ` 
                      select X.id, X.contract_value, X. total_cost as total_budget_value, Y.total_committed_value, Z.total_utilized_value, P.total_billed_value,
					   (ISNULL(Y.total_committed_value, 0) - ISNULL(Z.total_utilized_value, 0)) AS available_committed_cost, 
                       (ISNULL(X.total_cost, 0) - ISNULL(Y.total_committed_value, 0)) AS balance_budget
					 
					 FROM job_costing AS X
					 LEFT JOIN (
                        SELECT 
                            bp_project_id AS project_id, 
                          
                            SUM(ISNULL(Expr3, 0)) AS total_committed_value 
                        FROM vw_purchase_orders 
                        WHERE bp_project_id =  @project_id
                        GROUP BY bp_project_id
                    ) AS Y ON X.project_id = Y.project_id 
					 LEFT JOIN (
                        SELECT 
                            bp_project_id AS project_id, 
                          
                            SUM(ISNULL(Expr3, 0)) AS total_utilized_value 
                        FROM vw_purchase_invoice 
                        WHERE bp_project_id = @project_id 
                        GROUP BY bp_project_id 
                    ) AS Z ON X.project_id = Z.project_id 
					 LEFT JOIN (
                        SELECT 
                            bp_project_id AS project_id, 
                           
                            SUM(ISNULL(sub_total, 0)) AS total_billed_value 
                        FROM vw_sales_invoice 
                        WHERE bp_project_id = @project_id 
                        GROUP BY bp_project_id 
                    ) AS P ON X.project_id = P.project_id  
					WHERE X.project_id =  @project_id `;
                                                
   
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('project_id', sql.Int, project_id || null)
            .query(query);
            console.log(result.recordset[0]);
          return result.recordset[0]||{};
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }

    
    static async getByIds(ids, req) {
        if (!ids || ids.length === 0) return [];
    
        try {
            const pool = await getConnection(req);
            
            // Convert array to a comma-separated string for SQL IN clause
            const idList = ids.join(',');
    
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE id IN (${idList})`);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vendors by IDs: ${error.message}`);
        }
    }
}

module.exports = CostCenter;
