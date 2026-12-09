const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class CostProfitCenter {
    static tablename = "cost_profit_center";

    constructor() {

    }

    static async create(costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('cost_type_id', sql.NVarChar, costCenterData.cost_type_id)
                .input('cost_head_id', sql.Int, costCenterData.cost_head_id)
                .input('cost_center_code', sql.VarChar, costCenterData.cost_center_code)
                .input('name', sql.VarChar, costCenterData.name || null)
                .input('sort_code', sql.VarChar, costCenterData.sort_code || null)
                .input('effective_from', sql.Date, costCenterData.effective_from || null)
                //.input('is_active', sql.TinyInt, costCenterData.is_active)
                .input('created_by', sql.Int, costCenterData.created_by)
                .query(`INSERT INTO ${this.tablename} (cost_type_id, cost_head_id, cost_center_code, name, sort_code, effective_from, created_by) 
                    VALUES (@cost_type_id, @cost_head_id, @cost_center_code, @name, @sort_code, @effective_from, @created_by)`);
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
                .query(`SELECT A.[id]
                    ,A.[cost_type_id]
                    ,A.[cost_head_id]
                    ,A.[cost_center_code]
                    ,A.[name]
                    ,A.[sort_code]
                    ,FORMAT(A.effective_from, 'yyyy-MM-dd') as effective_from
                    ,A.[is_active]  
                    ,(select name from cost_heads where id = A.cost_head_id) as cost_head_name
                   FROM ${this.tablename} AS A WHERE A.id = @id`);
            // console.log('cost_center',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by ID: ${error.message}`);
        }
    }



    static async getCostProfitCenterByType(type, req) {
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
                .query(`SELECT A.*, (select name FROM cost_heads where id = A.cost_head_id) as cost_head_name  FROM ${this.tablename} AS A`);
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
                .input('cost_type_id', sql.NVarChar, costCenterData.cost_type_id)
                .input('cost_head_id', sql.Int, costCenterData.cost_head_id)
                .input('cost_center_code', sql.VarChar, costCenterData.cost_center_code)
                .input('name', sql.VarChar, costCenterData.name)
                .input('sort_code', sql.VarChar, costCenterData.sort_code || null)
                .input('effective_from', sql.Date, costCenterData.effective_from || null)
                .input('is_active', sql.TinyInt, costCenterData.is_active || 1)
                .input('updated_by', sql.Int, costCenterData.updated_by)

                .query(`UPDATE ${this.tablename}
                        SET 
                        [cost_type_id] = @cost_type_id
                        ,[cost_head_id] = @cost_head_id
                        ,[cost_center_code] = @cost_center_code
                        ,[name] = @name
                        ,[sort_code] = @sort_code
                        ,[effective_from] = @effective_from
                        ,[is_active] = @is_active
                        ,[updated_by] = @updated_by
                        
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
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (cost_center_code = @code)`;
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

    static async getCostingByCostcenterProjectId(project_id, cost_center_id, req) {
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

            console.log(project_id, "--", cost_center_id)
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


    static async getCostingByProjectId(project_id, req) {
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
            return result.recordset[0] || {};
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

    static async getByCostHead(cost_head_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('cost_head_id', sql.Int, cost_head_id)
                .query(`SELECT * FROM ${this.tablename} where cost_head_id = @cost_head_id `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }

    static async getAllCostProfitDistribution(cost_head_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('cost_head_id', sql.Int, cost_head_id)
                .query(` 
                    (SELECT 'Cost Profit' as type, id, cost_center_code as code, name FROM ${this.tablename} WHERE is_active = 1 AND cost_head_id = @cost_head_id)
                    UNION ALL 
                    (SELECT 'Distribution Rule' as type, id, distribution_code as code, name FROM distribution_rules WHERE is_active = 1 AND cost_head_id = @cost_head_id)
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }


    static async getTypeById(cost_head_type, cost_head_id, req) {
        try {
            let query = ``;
            console.log("cost_head_type:",cost_head_type)
            if (cost_head_type == "Cost Profit") {
                query = `SELECT 
                                'Cost Profit' AS cost_head_type,
                                ch.cost_type,
                                cpc.cost_head_id
                            FROM cost_heads ch LEFT JOIN 
                                cost_profit_center cpc
                            ON cpc.cost_head_id = ch.id WHERE cpc.id = @cost_head_id`;
            }
            else if (cost_head_type == "Distribution Rule") {
                query = `SELECT 
                                'Cost Profit' AS cost_head_type,
                                 ch.cost_type,
                                 cpc.cost_head_id
                            FROM cost_heads ch LEFT JOIN 
                                distribution_rules cpc
                            ON cpc.cost_head_id = ch.id WHERE cpc.id = @cost_head_id`;
            }
            else {
                query = `select ''`;
            }
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('cost_head_id', sql.Int, cost_head_id)
                .query(query);
            console.log(result.recordset[0]);
            return result.recordset[0] || {};
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }
}

module.exports = CostProfitCenter;
