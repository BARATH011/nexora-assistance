const sql = require('mssql');
const getConnection = require('../server');

const Stocks = {
  tableName: 'stocks',

  async create(data, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      const result = await request
        .input('bp_id', sql.Int, data.bp_id)
        .input('bp_name', sql.NVarChar, data.bp_name)
        .input('item_id', sql.Int, data.item_id)
        .input('warehouse_id', sql.Int, data.warehouse_id)
        .input('bin_id', sql.Int, data.bin_id)
        .input('document_date', sql.Date, data.document_date)
        .input('document_due_date', sql.Date, data.document_due_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('document_type', sql.NVarChar, data.document_type)
        .input('document_id', sql.Int, data.document_id)
        .input('document_no', sql.NVarChar, data.document_no.toString() || '')
        .input('in_qty', sql.Float, data.in_qty)
        .input('out_qty', sql.Float, data.out_qty)
        .input('stock_price', sql.Float, data.stock_price)
        .input('inventory_account', sql.NVarChar, data.inventory_account)
        .input('inventory_offset_account', sql.NVarChar, data.inventory_offset_account)
        .input('stock_total', sql.Float, data.stock_total)
        .input('stock_available', sql.Float, data.stock_available)
        // .input('item_cost', sql.Float, data.item_cost || null)
        // .input('total_cost', sql.Float, data.total_cost || null)
        .input('item_cost', sql.Decimal(18, 3), data.item_cost || null)
        .input('total_cost', sql.Decimal(18, 3), data.total_cost || null)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, data.created_at)
        //  .input('updated_by', sql.Int, data.updated_by)
        // .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tableName} (
            bp_id, bp_name, item_id, warehouse_id, bin_id, document_date, document_due_date, posting_date, document_type,
            document_id, document_no, in_qty, out_qty, stock_price, inventory_account, inventory_offset_account,
            stock_total, stock_available, created_by, item_cost, total_cost
          ) OUTPUT inserted.id VALUES (
            @bp_id, @bp_name, @item_id, @warehouse_id, @bin_id, @document_date, @document_due_date, @posting_date, @document_type,
            @document_id, @document_no, @in_qty, @out_qty, @stock_price, @inventory_account, @inventory_offset_account,
            @stock_total, @stock_available, @created_by, @item_cost, @total_cost
          )
        `);

      return result.recordset[0].id;
    } catch (error) {
      console.error('Error creating stock:', error);
      throw error;
    }
  },

  async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tableName} ORDER BY id`);
      return result.recordset;
    } catch (error) {
      console.error('Error retrieving all stocks:', error);
      throw error;
    }
  },



  async getByDocId(id, type, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, id)
        .input('document_type', sql.NVarChar, type)
        .query(`SELECT * FROM ${this.tableName} WHERE document_id = @id and document_type=@document_type`);
      return result.recordset;
    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },

  async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },

  async getItemsByIds(data, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      let item_cont;

      if (data.item_id == "All") {
        item_cont = " and A.item_id IS NOT NULL";
      }
      else {
        request.input('itemIds', sql.Int, data.item_id);
        item_cont = " and A.item_id =@itemIds";
      }


      // let query = `SELECT  DISTINCT A.item_id, B.item_no, B.name, B.id,  0 as expanded,
      // 0 as showChildren FROM ${this.tableName} as A, items as B WHERE A.item_id=B.id AND A.item_id IN (${itemIds.map((id, index) => '@id' + index).join(', ')})`;
      let query = `SELECT  DISTINCT A.item_id, B.item_no, B.name, B.id,  0 as expanded,
        0 as showChildren FROM ${this.tableName} as A, items as B WHERE A.item_id=B.id  ${item_cont}`;
      // Bind the parameters dynamically
      // itemIds.forEach((id, index) => {
      //   request.input('id' + index, sql.Int, id);
      // });

      // Execute the query

      let result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },

  async getClosingStockBranch(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      // Use employee's own warehouse(s) only if no explicit filter was passed
      if ((!warehouse_id || warehouse_id === 'All' || warehouse_id === '') && employeeWarehouseId) {
        warehouse_id = employeeWarehouseId;
      }

      if (item_id === '' || item_id === null || item_id === undefined) {
        request.input('item_id', sql.Int, null);
      } else {
        request.input('item_id', sql.Int, item_id);
      }

      if (item_group_id === 'All' || item_group_id === null || item_group_id === undefined || item_group_id === '') {
        request.input('item_group_id', sql.Int, null);
      } else {
        request.input('item_group_id', sql.Int, item_group_id);
      }

      // warehouse_id may now be: null, 'All', a single id "5", or multiple "3,5"
      let warehouseIdCsv = null;
      if (warehouse_id && warehouse_id !== 'All' && warehouse_id !== '') {
        warehouseIdCsv = String(warehouse_id)
          .split(',')
          .map(v => v.trim())
          .filter(v => v && !isNaN(parseInt(v, 10)))
          .join(',');
        if (!warehouseIdCsv) warehouseIdCsv = null;
      }

      request.input('warehouse_id', sql.NVarChar, warehouseIdCsv);
      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      // Execute the query
      let query = `
   WITH LatestStock AS (
    SELECT 
        A.[id],
        A.[item_id],
        B.[item_no],
        B.[name] AS item_name,
        A.[warehouse_id],
        C.[warehouse_name],
        A.[document_date],
        A.[document_type],
        A.[document_id],
        A.[document_no],
        A.[in_qty],
        A.[out_qty],
        A.[stock_price],
        A.[stock_total],
        A.[stock_available],
        A.[total_cost],
        A.[item_cost],
        A.[project_id],
        ig.name as item_group_name,
        SUM(ISNULL(A.in_qty,0) - ISNULL(A.out_qty,0)) OVER (PARTITION BY A.item_id, A.warehouse_id) AS closing_qty,
        ROW_NUMBER() OVER (PARTITION BY A.item_id, A.warehouse_id ORDER BY A.document_date DESC, A.id DESC) AS rn
    FROM ${this.tableName} AS A 
    LEFT JOIN items AS B ON A.item_id = B.id 
    LEFT JOIN warehouses AS C ON A.warehouse_id = C.id 
    LEFT JOIN item_groups AS ig ON B.item_group_id = ig.id
	WHERE A.document_date <= @to_date
	AND ( @item_id IS NULL OR A.item_id = @item_id ) 
  AND ( @warehouse_id IS NULL OR A.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')) ) 
  AND (@item_group_id IS NULL OR B.item_group_id = @item_group_id) 
)
SELECT   [id],
         [item_no],
        [item_name],
         [warehouse_name],
        [document_date],
        [stock_price],
        [stock_total],
        [closing_qty] AS stock_available,
        [total_cost],
        [item_cost],
        [item_group_name]
        FROM LatestStock WHERE rn = 1;
`;
      console.log(query);
      let result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving closing stock branch:', error);
      throw error;
    }
  },

  async getWarehouesByIds(itemId, warehouse_id, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      request.input('item_id', sql.Int, itemId)
      let item_cont;

      if (warehouse_id == "All") {
        item_cont = " and A.warehouse_id IS NOT NULL";
      }
      else {
        request.input('warehouse_id', sql.Int, warehouse_id);
        item_cont = " and A.warehouse_id =" + warehouse_id;
      }

      // Execute the query
      let result = await request.query(`SELECT  DISTINCT A.warehouse_id, B.warehouse_code as code, B.warehouse_name as name, B.id,  0 as expanded,
        0 as showWchild FROM ${this.tableName} as A, warehouses as B WHERE A.warehouse_id=B.id AND A.item_id = @item_id ${item_cont} order by id`);
      console.log(`SELECT  DISTINCT A.warehouse_id, B.warehouse_code as code, B.warehouse_name as name, B.id,  0 as expanded,
            0 as showWchild FROM ${this.tableName} as A, warehouses as B WHERE A.warehouse_id=B.id AND A.item_id = @item_id ${item_cont} order by id`);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },
  async getStockById(item_id, warehouse_id, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      request.input('item_id', sql.Int, item_id);
      request.input('warehouse_id', sql.Int, warehouse_id)

      // Execute the query
      // Execute the query
      let result = await request.query(`
    SELECT  
      TOP 1 A.*, 
      (CASE 
        WHEN A.in_qty IS NOT NULL THEN A.in_qty 
        WHEN A.out_qty IS NOT NULL THEN CONCAT('-',A.out_qty) 
        ELSE 0 
      END) as quantity,
      (CASE 
        WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
        WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
        WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
        WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
        WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
        ELSE '' 
      END) as document,
      0 as expanded,
      0 as showChildren       
    FROM ${this.tableName} as A 
    WHERE A.warehouse_id=${warehouse_id} AND A.item_id=${item_id}  
    ORDER BY id DESC
  `);
      //   console.log(` SELECT  
      //   A.*, 
      //   (CASE 
      //     WHEN A.in_qty IS NOT NULL THEN A.in_qty 
      //     WHEN A.out_qty IS NOT NULL THEN CONCAT('-',A.out_qty) 
      //     ELSE 0 
      //   END) as quantity,
      //   (CASE 
      //     WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
      //     WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
      //     WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
      //     WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
      //     WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
      //     ELSE '' 
      //   END) as document,
      //   0 as expanded,
      //   0 as showChildren 
      // FROM ${this.tableName} as A 
      // WHERE A.warehouse_id=${warehouse_id} AND A.item_id=${item_id} 
      // ORDER BY id`);
      return result.recordset[0];

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },

  async getStockByItemIds(itemIds, warehouseIds, req) {
    if (!itemIds?.length || !warehouseIds?.length) return [];

    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Add itemIds as input parameters
      request.input('itemIds', sql.VarChar, itemIds.join(','));
      request.input('warehouseIds', sql.VarChar, warehouseIds.join(','));
      // let query = `
      //       SELECT  
      //           A.*, 
      //           (CASE 
      //               WHEN A.in_qty IS NOT NULL THEN A.in_qty 
      //               WHEN A.out_qty IS NOT NULL THEN CONCAT('-', A.out_qty) 
      //               ELSE 0 
      //           END) AS quantity,
      //           (CASE 
      //               WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
      //               WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
      //               WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
      //               WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
      //               WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
      //               ELSE '' 
      //           END) AS document,
      //           0 AS expanded,
      //           0 AS showChildren       
      //       FROM ${this.tableName} AS A 
      //       WHERE A.warehouse_id IN (SELECT value FROM STRING_SPLIT(@warehouseIds, ',')) 
      //       AND A.item_id IN (SELECT value FROM STRING_SPLIT(@itemIds, ','))  
      //       ORDER BY A.id DESC
      //   `;

      //     let query = `SELECT  
      //   A.item_id,
      //   A.warehouse_id,

      //   SUM(CASE 
      //       WHEN A.in_qty IS NOT NULL THEN A.in_qty 
      //       WHEN A.out_qty IS NOT NULL THEN -A.out_qty 
      //       ELSE 0 
      //   END) AS stock_available,
      //   AVG(A.item_cost) AS item_cost, 
      //   MAX(A.id) AS latest_transaction_id,
      //   (CASE 
      //       WHEN MAX(A.document_type) = 'purchase_receipt' THEN CONCAT('PRP ', MAX(A.document_no)) 
      //       WHEN MAX(A.document_type) = 'purchase_invoice' THEN CONCAT('PI ', MAX(A.document_no)) 
      //       WHEN MAX(A.document_type) = 'purchase_return' THEN CONCAT('PRT ', MAX(A.document_no)) 
      //       WHEN MAX(A.document_type) = 'sales_delivery' THEN CONCAT('SD ', MAX(A.document_no)) 
      //       WHEN MAX(A.document_type) = 'sales_invoice' THEN CONCAT('SI ', MAX(A.document_no)) 
      //       ELSE '' 
      //   END) AS latest_document

      // FROM ${this.tableName} AS A 
      //           WHERE A.warehouse_id IN (SELECT value FROM STRING_SPLIT(@warehouseIds, ',')) 
      //           AND A.item_id IN (SELECT value FROM STRING_SPLIT(@itemIds, ','))  

      //     GROUP BY A.item_id, A.warehouse_id
      //     ORDER BY A.item_id, A.warehouse_id ;`;

      let query = `SELECT  
            A.item_id,
            A.warehouse_id,

            (A.stock_available),
            (A.item_cost) AS item_cost, 
            (A.id) AS latest_transaction_id,
            '' as latest_document,
            C.name as item_name, C.item_no
            FROM ${this.tableName} AS A 
             Left join 
	          (Select Item_id,warehouse_id ,Max(id)idt from stocks Where item_id IN (SELECT value FROM STRING_SPLIT(@itemIds, ','))   group by Item_id,warehouse_id) AS B
            ON A.item_id = B.item_id and A.warehouse_id=B.warehouse_id
            LEFT JOIN items AS C ON A.item_id = C.id
            WHERE A.id =B.idt
            AND A.warehouse_id IN (SELECT value FROM STRING_SPLIT(@warehouseIds, ',')) 
            AND A.item_id IN (SELECT value FROM STRING_SPLIT(@itemIds, ','))  
             ;`;

      let result = await request.query(query);

      console.log("Executing SQL Query:", query);
      console.log("warehouseIds:", warehouseIds);
      console.log("itemIds:", itemIds);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stocks:', error);
      throw error;
    }
  },



  async getStockDetailsById(item_id, warehouse_id, from_date, to_date, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      if (item_id === 'All') {
        request.input('item_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('item_id', sql.Int, item_id);
      }

      if (warehouse_id === 'All') {
        request.input('warehouse_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('warehouse_id', sql.Int, warehouse_id);
      }
      request.input('from_date', sql.Date, from_date)
      request.input('to_date', sql.Date, to_date)
      // Execute the query
      // Execute the query
      let result = await request.query(`
    SELECT  
      A.*, 
      (CASE 
        WHEN A.in_qty IS NOT NULL THEN A.in_qty 
        WHEN A.out_qty IS NOT NULL THEN CONCAT('-',A.out_qty) 
        ELSE 0 
      END) as quantity,
      (CASE 
        WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
        WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
        WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
        WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
        WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
        WHEN A.document_type = 'material_receipt' THEN CONCAT('MR ', A.document_no) 
        WHEN A.document_type = 'material_issue' THEN CONCAT('MI ', A.document_no) 
         WHEN A.document_type = 'material_transfer' THEN CONCAT('MT ', A.document_no) 
        ELSE '' 
      END) as document,
      0 as expanded,
      0 as showChildren 
    FROM ${this.tableName} as A 
    WHERE  ( @item_id IS NULL OR A.item_id = @item_id  ) AND ( @warehouse_id IS NULL OR A.warehouse_id = @warehouse_id )  
    AND (A.document_date between @from_date and @to_date)
    ORDER BY A.id
  `);
      console.log(` SELECT  
  A.*, 
  (CASE 
    WHEN A.in_qty IS NOT NULL THEN A.in_qty 
    WHEN A.out_qty IS NOT NULL THEN CONCAT('-',A.out_qty) 
    ELSE 0 
  END) as quantity,
  (CASE 
    WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
    WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
    WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
    WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
    WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
    WHEN A.document_type = 'material_receipt' THEN CONCAT('MR ', A.document_no) 
    WHEN A.document_type = 'material_issue' THEN CONCAT('MI ', A.document_no) 
    
    ELSE '' 
  END) as document,
  0 as expanded,
  0 as showChildren 
FROM ${this.tableName} as A 
WHERE A.warehouse_id=${warehouse_id} AND A.item_id=${item_id} 
 AND (A.document_date between ${from_date} and ${to_date})
ORDER BY id`);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },
  async update(data, id, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      console.log('data', data);
      const result = await request
        .input('id', sql.Int, id)
        .input('bp_id', sql.Int, data.bp_id)
        .input('bp_name', sql.NVarChar(sql.MAX), data.bp_name)
        .input('item_id', sql.Int, data.item_id)
        .input('warehouse_id', sql.Int, data.warehouse_id)
        .input('bin_id', sql.Int, data.bin_id ?? null)
        .input('document_date', sql.Date, data.document_date)
        .input('document_due_date', sql.Date, data.document_due_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('document_type', sql.NVarChar, data.document_type)
        .input('document_id', sql.Int, data.document_id)
        .input('document_no', sql.NVarChar(50), data.document_no)
        .input('in_qty', sql.Float, data.in_qty ?? null)
        .input('stock_price', sql.Float, data.stock_price ?? null)
        .input('updated_by', sql.Int, data.updated_by ?? data.created_by)
        .query(`
        UPDATE ${this.tableName} SET
          bp_id = @bp_id,
          bp_name = @bp_name,
          warehouse_id = @warehouse_id,
          bin_id = @bin_id,
          document_date = @document_date,
          document_due_date = @document_due_date,
          posting_date = @posting_date,
          document_no = @document_no,
          in_qty = ISNULL(@in_qty, in_qty),
          stock_price = ISNULL(@stock_price, stock_price),
          updated_by = @updated_by,
          updated_at = GETDATE()
        WHERE item_id = @item_id AND document_type = @document_type AND document_id = @document_id
      `);
      return result.rowsAffected[0];
    } catch (error) {
      console.error('Error updating stock:', error);
      throw error;
    }
  },

  async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (error) {
      console.error('Error deleting stock:', error);
      throw error;
    }
  },
  async insertMultiple(dataItems, userId, req, transaction) {
    try {
      console.log("dataItems:", dataItems);
      const pool = await getConnection(req);

      for (const data of dataItems) {


        let checkRequest = (transaction ? new sql.Request(transaction) : pool.request())
          .input('item_id', sql.Int, data.item_id)
          .input('warehouse_id', sql.Int, data.warehouse_id)

        const checkResult = await checkRequest.query(`
                    SELECT TOP 1 stock_total, stock_available, item_cost, total_cost 
                    FROM ${this.tableName} 
                    WHERE item_id = @item_id AND warehouse_id = @warehouse_id
                    ORDER BY id DESC
                `);

        let old_stock = checkResult.recordset[0] || { stock_total: 0, stock_available: 0, item_cost: 0, total_cost: 0 };
        console.log("old_stock:", old_stock);
        let old_stock_total = parseFloat(old_stock.stock_total) || 0;
        let old_stock_available = parseFloat(old_stock.stock_available) || 0;
        let old_total_cost = parseFloat(old_stock.total_cost) || 0;
        let old_item_cost = parseFloat(old_stock.item_cost) || 0;
        let new_total_cost = 0;
        let new_item_cost = 0;
        let new_stock_total = 0;
        let new_stock_available = 0;

        if (data.in_qty != 0 && data.in_qty != null && data.in_qty !== "") {
          // new_stock_total = old_stock_total + parseFloat(data.in_qty);
          new_stock_available = old_stock_available + parseFloat(data.in_qty);
          new_stock_total = parseFloat(data.in_qty) * parseFloat(data.stock_price);
          // new_stock_total = total_cost;
          new_total_cost = old_total_cost + new_stock_total;
          new_item_cost = new_stock_available !== 0 ? new_total_cost / new_stock_available : old_item_cost;
          console.log("new_item_cost  = new_total_cost / new_stock_available :", new_total_cost, "/", new_stock_available)
        } else if (data.out_qty != 0 && data.out_qty != null && data.out_qty !== "") {
          //new_stock_total = old_stock_total - parseFloat(data.out_qty);
          new_stock_available = old_stock_available - parseFloat(data.out_qty);
          new_stock_total = parseFloat(data.out_qty) * parseFloat(data.stock_price);
          new_total_cost = old_total_cost !== 0 ? old_total_cost - new_stock_total : 0;
          new_item_cost = new_stock_available !== 0 ? new_total_cost / new_stock_available : old_item_cost;
        }
        new_item_cost = parseFloat(new_item_cost.toFixed(3));
        new_total_cost = parseFloat((new_stock_available * new_item_cost).toFixed(3));
        let request = (transaction ? new sql.Request(transaction) : pool.request())
          // await pool.request()
          .input('bp_id', sql.Int, data.bp_id)
          .input('bp_name', sql.NVarChar, data.bp_name)
          .input('item_id', sql.Int, data.item_id)
          .input('warehouse_id', sql.Int, data.warehouse_id)
          .input('bin_id', sql.Int, data.bin_id)
          .input('document_date', sql.Date, data.document_date)
          .input('document_due_date', sql.Date, data.document_due_date)
          .input('posting_date', sql.Date, data.posting_date)
          .input('document_type', sql.NVarChar, data.document_type)
          .input('document_id', sql.Int, data.document_id)
          .input('document_no', sql.NVarChar, data.document_no.toString())
          .input('in_qty', sql.Float, data.in_qty || 0)
          .input('out_qty', sql.Float, data.out_qty || 0)
          .input('stock_price', sql.Float, parseFloat(data.stock_price) || 0)
          .input('inventory_account', sql.NVarChar, data.inventory_account ? data.inventory_account.toString() : null)
          .input('inventory_offset_account', sql.NVarChar, data.inventory_offset_account ? data.inventory_offset_account.toString() : null)
          .input('stock_total', sql.Float, new_stock_total)
          .input('stock_available', sql.Float, new_stock_available)
          // .input('item_cost', sql.Float, new_item_cost || 0)
          // .input('total_cost', sql.Float, new_total_cost || 0)
          .input('item_cost', sql.Decimal(18, 3), new_item_cost || 0)
          .input('total_cost', sql.Decimal(18, 3), new_total_cost || 0)
          .input('created_by', sql.Int, data.created_by);
        console.log("new_item_cost:", new_item_cost)

        let query = `INSERT INTO ${this.tableName} (
                        bp_id, bp_name, item_id, warehouse_id, bin_id, document_date, document_due_date, posting_date, document_type,
                        document_id, document_no, in_qty, out_qty, stock_price, inventory_account, inventory_offset_account,
                        stock_total, stock_available, created_by, item_cost, total_cost
                    )   VALUES (
                        @bp_id, @bp_name, @item_id, @warehouse_id, @bin_id, @document_date, @document_due_date, @posting_date, @document_type,
                        @document_id, @document_no, @in_qty, @out_qty, @stock_price, @inventory_account, @inventory_offset_account,
                        @stock_total, @stock_available, @created_by, @item_cost, @total_cost
                    ); SELECT SCOPE_IDENTITY() AS id;`;
        let result = await request.query(query);

        //console.log("query",query);
      }

      return true;
    } catch (err) {
      console.error('Error creating stocks items:', err);
      throw new Error('Error creating stocks items');
    }
  },


  async getClosingStock(item_id, warehouse_id, item_group_id, from_date, to_date, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      if (item_id === '') {
        request.input('item_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('item_id', sql.Int, item_id);
      }

      if (item_group_id === 'All') {
        request.input('item_group_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('item_group_id', sql.Int, item_group_id);
      }

      if (warehouse_id === 'All') {
        request.input('warehouse_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('warehouse_id', sql.Int, warehouse_id);
      }

      request.input('from_date', sql.Date, from_date)
      request.input('to_date', sql.Date, to_date)
      // Execute the query
      let query = `
   WITH LatestStock AS (
    SELECT 
        A.[id],
        A.[item_id],
        B.[item_no],
        B.[name] AS item_name,
        A.[warehouse_id],
        C.[warehouse_name],
        A.[document_date],
        A.[document_type],
        A.[document_id],
        A.[document_no],
        A.[in_qty],
        A.[out_qty],
        A.[stock_price],
        A.[stock_total],
        A.[stock_available],
        A.[total_cost],
        A.[item_cost],
        A.[project_id],
        ig.name as item_group_name,
        ROW_NUMBER() OVER (PARTITION BY A.item_id ORDER BY A.document_date DESC, A.id DESC) AS rn
    FROM ${this.tableName} AS A 
    LEFT JOIN items AS B ON A.item_id = B.id 
    LEFT JOIN warehouses AS C ON A.warehouse_id = C.id 
    LEFT JOIN item_groups AS ig ON B.item_group_id = ig.id
	WHERE  (A.document_date between @from_date and @to_date)
	AND ( @item_id IS NULL OR A.item_id = @item_id  ) AND ( @warehouse_id IS NULL OR A.warehouse_id = @warehouse_id ) 
  AND (@item_group_id IS NULL OR B.item_group_id = @item_group_id) 
)
SELECT   [id],
         [item_no],
        [item_name],
         [warehouse_name],
        [document_date],
        [stock_price],
        [stock_total],
        [stock_available],
        [total_cost],
        [item_cost],
        [item_group_name]
        FROM LatestStock WHERE rn = 1;
 
`;
      console.log(query);
      // Execute the query
      let result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  },

  async getStockLedger(item_id, warehouse_id, from_date, to_date, voucher_name, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      // Set input parameters
      if (item_id === 'All') {
        request.input('item_id', sql.Int, null);
      } else {
        request.input('item_id', sql.Int, item_id);
      }

      if (voucher_name === 'All') {
        request.input('voucher_name', sql.NVarChar, null);
      } else {
        request.input('voucher_name', sql.NVarChar, voucher_name);
      }

      if (warehouse_id === 'All') {
        request.input('warehouse_id', sql.Int, null);
      } else {
        request.input('warehouse_id', sql.Int, warehouse_id);
      }

      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      // Complete query with all document types including open_stockbalance
      let query = `
      WITH LatestStock AS (
        SELECT 
          A.[id] as Stock_id,
          A.[item_id],
          B.[item_no],
          B.[name] AS item_name,
          A.[warehouse_id],
          C.[warehouse_name],

          -- Document Date: use credit_date for sales credit memos, otherwise the ledger posting date
          (CASE 
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN SCMH.credit_date
            ELSE A.document_date
          END) AS [document_date],

          A.[document_type],
          A.[document_id],
          A.[document_no],
          A.[in_qty],
          A.[out_qty],
          A.[stock_price],
          A.[stock_total],
          A.[stock_available],
          A.[total_cost],
          A.[item_cost],
          A.[project_id],
          B.[id],
          ig.name as item_group_name,
          
          -- Voucher Number Formatting
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PRP ', A.document_no) 
            WHEN A.document_type = 'purchase_invoice' THEN CONCAT('PI ', A.document_no) 
            WHEN A.document_type = 'purchase_return' THEN CONCAT('PRT ', A.document_no) 
            WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD ', A.document_no) 
            WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI ', A.document_no) 
            WHEN A.document_type = 'material_receipt' THEN CONCAT('MR ', A.document_no) 
            WHEN A.document_type = 'material_issue' THEN CONCAT('MI ', A.document_no)
            WHEN A.document_type = 'material_transfer' THEN CONCAT('MT ', A.document_no)
            WHEN A.document_type = 'open_stockbalance' THEN CONCAT('OSB ', A.document_no)
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN CONCAT('SCM ', A.document_no)
            ELSE A.document_no 
          END) AS voucher_no,

          -- Voucher Name
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN 'Purchase Receipt PO' 
            WHEN A.document_type = 'purchase_invoice' THEN 'Purchase Invoice'
            WHEN A.document_type = 'purchase_return' THEN 'Purchase Return'
            WHEN A.document_type = 'sales_delivery' THEN 'Sales Delivery'
            WHEN A.document_type = 'sales_invoice' THEN 'Sales Invoice'
            WHEN A.document_type = 'material_receipt' THEN 'Material Receipt'
            WHEN A.document_type = 'material_issue' THEN MI.issue_type
            WHEN A.document_type = 'material_transfer' THEN 'Material Transfer'
            WHEN A.document_type = 'open_stockbalance' THEN 'Opening Stock Balance'
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN 'Sales Credit Memo'
            ELSE A.document_type 
          END) AS voucher_name,

          -- Customer Name based on document type
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN BP_CR.name
            WHEN A.document_type = 'purchase_invoice' THEN BP_CI.name
            WHEN A.document_type = 'sales_delivery' THEN BP_SD.name
            WHEN A.document_type = 'sales_invoice' THEN BP_SI.name
            WHEN A.document_type = 'material_transfer' THEN BP_MT.name
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN BP_SCM.name
            ELSE NULL
          END) AS customer_name,

          -- City based on document type
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN COALESCE(C_CR.name, BA_CR.city)
            WHEN A.document_type = 'purchase_invoice' THEN COALESCE(C_CI.name, BA_CI.city)
            WHEN A.document_type = 'sales_delivery' THEN COALESCE(C_SD.name, BA_SD.city)
            WHEN A.document_type = 'sales_invoice' THEN COALESCE(C_SI.name, BA_SI.city)
            WHEN A.document_type = 'material_transfer' THEN COALESCE(C_MT.name, BA_MT.city)
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN COALESCE(C_SCM.name, BA_SCM.city)
            ELSE NULL
          END) AS city,

          -- Customer Order No (PO Number) based on document type
          (CASE 
            WHEN A.document_type = 'sales_delivery' THEN SDH.customer_order_no
            WHEN A.document_type = 'sales_invoice' THEN SIH.customer_order_no
            ELSE NULL
          END) AS customer_order_no,

          -- Remarks
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN PRI.remarks
            WHEN A.document_type = 'purchase_invoice' THEN PIN.remarks
            WHEN A.document_type = 'purchase_return' THEN PR.remarks
            WHEN A.document_type = 'sales_delivery' THEN SD.remarks
            WHEN A.document_type = 'sales_invoice' THEN SI.remarks
            WHEN A.document_type = 'material_receipt' THEN MR.remarks
            WHEN A.document_type = 'material_issue' THEN MII.remarks
            WHEN A.document_type = 'material_transfer' THEN MT.remarks
            WHEN A.document_type = 'open_stockbalance' THEN CONCAT('Opening Balance as on ', FORMAT(A.document_date, 'dd-MM-yyyy'))
            WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN COALESCE(SCMI.remarks, SCMH.remarks)
            ELSE '' 
          END) AS remarks,

          -- Screen Type
          (CASE 
            WHEN A.document_type = 'purchase_receipt' THEN PRH.purchase_type
            WHEN A.document_type = 'purchase_invoice' THEN PIH.purchase_type
            WHEN A.document_type = 'sales_delivery' THEN SDH.sales_type
            WHEN A.document_type = 'sales_invoice' THEN SIH.sales_type
            ELSE '' 
          END) AS screen_type,
          
          -- Row Number for Partitioning by Item ID (now ordered by the corrected document_date)
          ROW_NUMBER() OVER (
            PARTITION BY A.item_id 
            ORDER BY 
              (CASE 
                WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN SCMH.credit_date
                ELSE A.document_date
              END) ASC, 
              A.id ASC
          ) AS rn

        FROM ${this.tableName} AS A 
        LEFT JOIN items AS B ON A.item_id = B.id 
        LEFT JOIN warehouses AS C ON A.warehouse_id = C.id 
        LEFT JOIN item_groups AS ig ON B.item_group_id = ig.id 
        
        -- Purchase Receipt joins
        LEFT JOIN purchase_receipt AS PRH ON PRH.id = A.document_id AND A.document_type = 'purchase_receipt'
        LEFT JOIN businesspartners AS BP_CR ON BP_CR.id = PRH.vendor_id AND A.document_type = 'purchase_receipt'
        LEFT JOIN businesspartners_address AS BA_CR ON BA_CR.bp_id = BP_CR.id AND BA_CR.address_type = 'billing_address' AND A.document_type = 'purchase_receipt'
        LEFT JOIN city AS C_CR ON C_CR.id = BA_CR.city_id AND A.document_type = 'purchase_receipt'
        
        -- Purchase Invoice joins
        LEFT JOIN purchase_invoice AS PIH ON PIH.id = A.document_id AND A.document_type = 'purchase_invoice'
        LEFT JOIN businesspartners AS BP_CI ON BP_CI.id = PIH.vendor_id AND A.document_type = 'purchase_invoice'
        LEFT JOIN businesspartners_address AS BA_CI ON BA_CI.bp_id = BP_CI.id AND BA_CI.address_type = 'billing_address' AND A.document_type = 'purchase_invoice'
        LEFT JOIN city AS C_CI ON C_CI.id = BA_CI.city_id AND A.document_type = 'purchase_invoice'
        
        -- Sales Delivery joins
        LEFT JOIN sales_delivery AS SDH ON SDH.id = A.document_id AND A.document_type = 'sales_delivery'
        LEFT JOIN businesspartners AS BP_SD ON BP_SD.id = SDH.customer_id AND A.document_type = 'sales_delivery'
        OUTER APPLY (
  SELECT TOP 1 x.city_id, x.city
  FROM businesspartners_address x
  WHERE x.bp_id = BP_SD.id
    AND x.address_type = 'billing_address'
    AND A.document_type = 'sales_delivery'
  ORDER BY x.id
) AS BA_SD
        LEFT JOIN city AS C_SD ON C_SD.id = BA_SD.city_id AND A.document_type = 'sales_delivery'
        
        -- Sales Invoice joins
        LEFT JOIN sales_invoice AS SIH ON SIH.id = A.document_id AND A.document_type = 'sales_invoice'
        LEFT JOIN businesspartners AS BP_SI ON BP_SI.id = SIH.customer_id AND A.document_type = 'sales_invoice'
        LEFT JOIN businesspartners_address AS BA_SI ON BA_SI.bp_id = BP_SI.id AND BA_SI.address_type = 'billing_address' AND A.document_type = 'sales_invoice'
        LEFT JOIN city AS C_SI ON C_SI.id = BA_SI.city_id AND A.document_type = 'sales_invoice'
        
        -- Material Transfer joins
        LEFT JOIN material_transfer AS MTH ON MTH.id = A.document_id AND A.document_type = 'material_transfer'
        LEFT JOIN businesspartners AS BP_MT ON BP_MT.id = MTH.vendor_id AND A.document_type = 'material_transfer'
        LEFT JOIN businesspartners_address AS BA_MT ON BA_MT.bp_id = BP_MT.id AND BA_MT.address_type = 'billing_address' AND A.document_type = 'material_transfer'
        LEFT JOIN city AS C_MT ON C_MT.id = BA_MT.city_id AND A.document_type = 'material_transfer'

        -- Sales Credit Memo joins
        LEFT JOIN sales_creditmemo AS SCMH 
          ON SCMH.id = A.document_id 
          AND A.document_type IN ('sales_creditmemo', 'sales_credit')
        LEFT JOIN businesspartners AS BP_SCM 
          ON BP_SCM.id = SCMH.customer_id 
          AND A.document_type IN ('sales_creditmemo', 'sales_credit')
        LEFT JOIN businesspartners_address AS BA_SCM 
          ON BA_SCM.bp_id = BP_SCM.id 
          AND BA_SCM.address_type = 'billing_address' 
          AND A.document_type IN ('sales_creditmemo', 'sales_credit')
        LEFT JOIN city AS C_SCM 
          ON C_SCM.id = BA_SCM.city_id 
          AND A.document_type IN ('sales_creditmemo', 'sales_credit')

        -- JOIN with sales_creditmemo_items for remarks
        LEFT JOIN sales_creditmemo_items AS SCMI 
          ON SCMI.creditmemo_id = A.document_id 
          AND SCMI.item_id = A.item_id 
          AND A.document_type IN ('sales_creditmemo', 'sales_credit')
        
        -- JOIN with purchase_receipt_items for remarks
        LEFT JOIN purchase_receipt_items AS PRI 
          ON PRI.receipt_id = A.document_id 
          AND PRI.item_id = A.item_id 
          AND A.document_type = 'purchase_receipt'
        
        -- JOIN with purchase_invoice_items for remarks
        LEFT JOIN purchase_invoice_items AS PIN 
          ON PIN.invoice_id = A.document_id 
          AND PIN.item_id = A.item_id 
          AND A.document_type = 'purchase_invoice'
        
        -- JOIN with purchase_return for remarks
        LEFT JOIN purchase_return AS PR 
          ON PR.id = A.document_id 
          AND A.document_type = 'purchase_return'
        
        -- JOIN with sales_delivery_items for remarks
        LEFT JOIN sales_delivery_items AS SD 
          ON SD.delivery_id = A.document_id 
          AND SD.item_id = A.item_id 
          AND A.document_type = 'sales_delivery'
        
        -- JOIN with sales_invoice_items for remarks
        LEFT JOIN sales_invoice_items AS SI 
          ON SI.invoice_id = A.document_id 
          AND SI.item_id = A.item_id 
          AND A.document_type = 'sales_invoice'
        
        -- JOIN with material_receipt for remarks
        LEFT JOIN material_receipt AS MR 
          ON MR.id = A.document_id 
          AND A.document_type = 'material_receipt'
        
        -- JOIN with material_issue for issue_type
        LEFT JOIN material_issue AS MI 
          ON MI.id = A.document_id 
          AND A.document_type = 'material_issue'
        
        -- JOIN with material_issue_items for remarks
        LEFT JOIN material_issue_items AS MII 
          ON MII.parent_id = A.document_id 
          AND MII.item_id = A.item_id 
          AND A.document_type = 'material_issue'
        
        -- JOIN with material_transfer for remarks
        LEFT JOIN material_transfer AS MT 
          ON MT.id = A.document_id 
          AND A.document_type = 'material_transfer'

        WHERE 
          (
            (CASE 
              WHEN A.document_type IN ('sales_creditmemo', 'sales_credit') THEN SCMH.credit_date
              ELSE A.document_date
            END) BETWEEN @from_date AND @to_date
          )
          AND (@item_id IS NULL OR A.item_id = @item_id)
          AND (@warehouse_id IS NULL OR A.warehouse_id = @warehouse_id)
          AND (B.item_listed LIKE '%1%' OR B.item_listed IS NULL OR B.item_listed = '')
      )
      SELECT 
        [id],
        [item_no],
        [item_name],
        [warehouse_name],
        [voucher_no],
        [in_qty],
        CASE WHEN in_qty IS NOT NULL AND in_qty > 0 THEN stock_price END AS received_price,
        CASE WHEN in_qty IS NOT NULL AND in_qty > 0 THEN in_qty * stock_price END AS received_value,
        [out_qty],
        CASE WHEN out_qty IS NOT NULL AND out_qty > 0 THEN stock_price END AS issued_price,
        CASE WHEN out_qty IS NOT NULL AND out_qty > 0 THEN out_qty * stock_price END AS issued_value,
        [document_type],
        [document_id],
        [document_date],
        [stock_available],
        [total_cost],
        [item_cost],
        [voucher_name],
        [item_group_name],
        [customer_name],
        [city],
        [customer_order_no],
        (CASE 
          WHEN screen_type = 'purchase' OR screen_type = 'sales' THEN 'Trading'
          WHEN screen_type = 'project' THEN 'Service'
          WHEN screen_type = 'internal purchase' THEN 'Internal Purchase'
          ELSE '' 
        END) AS screen_type,
        [remarks]
      FROM LatestStock 
      WHERE 1 = 1 
        AND (@voucher_name IS NULL OR voucher_name = @voucher_name)
      ORDER BY item_name, document_date, id
    `;

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock ledger:', error);
      throw error;
    }
  },

  async getStockMovementReport(from_date, to_date, warehouse_id, item_id, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();


      if (warehouse_id === 'All' || !warehouse_id) {
        request.input('warehouse_id', sql.NVarChar, null);
      } else {
        request.input('warehouse_id', sql.NVarChar, String(warehouse_id));
      }
      if (item_id === 'All' || !item_id) {
        request.input('item_id', sql.NVarChar, null);
      } else {
        request.input('item_id', sql.NVarChar, String(item_id));
      }

      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      const query = `
  WITH OpeningBalances AS (
    SELECT 
      s.item_id,
      s.warehouse_id,
      s.stock_available as opening_balance_qty,
      s.item_cost as opening_item_cost,
      (s.stock_available * s.item_cost) as opening_stock_value,
      ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.document_date DESC, s.id DESC) as rn
    FROM stocks s
    WHERE s.document_date < @from_date
      AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      AND (@item_id IS NULL OR s.item_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@item_id, ',')))
  ),
  PeriodMovements AS (
    SELECT 
      s.item_id,
      s.warehouse_id,
      SUM(ISNULL(s.in_qty, 0)) as received_qty,
      SUM(ISNULL(s.out_qty, 0)) as issued_qty,
      SUM(CASE WHEN s.in_qty > 0 THEN s.in_qty * s.stock_price ELSE 0 END) as received_value,
      SUM(CASE WHEN s.out_qty > 0 THEN s.out_qty * s.stock_price ELSE 0 END) as issued_value,
      SUM(CASE 
        WHEN s.in_qty > 0 THEN s.in_qty * s.stock_price
        WHEN s.out_qty > 0 THEN s.out_qty * s.stock_price
        ELSE 0 
      END) as running_cost
    FROM stocks s
    WHERE s.document_date BETWEEN @from_date AND @to_date
      AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      AND (@item_id IS NULL OR s.item_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@item_id, ',')))
    GROUP BY s.item_id, s.warehouse_id
  ),
  CurrentStock AS (
    SELECT 
      s.item_id,
      s.warehouse_id,
      s.stock_available as current_balance_qty,
      s.item_cost as current_item_cost,
      s.total_cost as current_stock_value,
      ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.document_date DESC, s.id DESC) as rn
    FROM stocks s
    WHERE s.document_date <= @to_date
      AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      AND (@item_id IS NULL OR s.item_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@item_id, ',')))
  ),
  FinalData AS (
    SELECT 
      i.item_code,
      i.name as item_name, i.item_no,
      w.warehouse_name as warehouse,
      ISNULL(ob.opening_balance_qty, 0) as opening_balance_qty,
      ISNULL(pm.received_qty, 0) as received_qty,
      ISNULL(pm.issued_qty, 0) as issued_qty,
      ISNULL(cs.current_balance_qty, 0) as balance_qty,
      ISNULL(cs.current_item_cost, 0) as item_cost,
      ISNULL(pm.running_cost, 0) as running_cost,
      ISNULL(cs.current_stock_value, 0) as balance_stock_value,
      CASE 
        WHEN ISNULL(pm.received_qty, 0) + ISNULL(pm.issued_qty, 0) > 0 
        THEN ISNULL(pm.running_cost, 0) / (ISNULL(pm.received_qty, 0) + ISNULL(pm.issued_qty, 0))
        ELSE 0 
      END as average_rate
    FROM items i
    CROSS JOIN warehouses w
    LEFT JOIN OpeningBalances ob ON ob.item_id = i.id AND ob.warehouse_id = w.id AND ob.rn = 1
    LEFT JOIN PeriodMovements pm ON pm.item_id = i.id AND pm.warehouse_id = w.id
    LEFT JOIN CurrentStock cs ON cs.item_id = i.id AND cs.warehouse_id = w.id AND cs.rn = 1
    WHERE (@warehouse_id IS NULL OR w.id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      AND (ob.opening_balance_qty IS NOT NULL OR pm.received_qty IS NOT NULL OR pm.issued_qty IS NOT NULL)
      AND (@item_id IS NULL OR i.id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@item_id, ',')))
  )
  
  SELECT *
  FROM FinalData
  ORDER BY item_code, warehouse
`;

      const result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving detailed stock movement report:', error);
      throw error;
    }
  },

  ////////////////////////////////// New Stock Movement Reports BRANCH WISE FOR EMPLOYEE WITH WAREHOUSE FILTER AUTO SELECTED  //////////////////////////////////

  async getStockMovementReports(from_date, to_date, warehouse_id, status, req, employeeWarehouseId) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Use employee's own warehouse(s) only if no explicit filter was passed
      if ((!warehouse_id || warehouse_id === 'All' || warehouse_id === '') && employeeWarehouseId) {
        warehouse_id = employeeWarehouseId;
      }

      // warehouse_id may now be: null, 'All', a single id "5", or multiple "3,5"
      let warehouseIdCsv = null;
      if (warehouse_id && warehouse_id !== 'All' && warehouse_id !== '') {
        warehouseIdCsv = String(warehouse_id)
          .split(',')
          .map(v => v.trim())
          .filter(v => v && !isNaN(parseInt(v, 10)))
          .join(',');
        if (!warehouseIdCsv) warehouseIdCsv = null;
      }

      request.input('warehouse_id', sql.NVarChar, warehouseIdCsv);
      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      // new
      const query = `
  WITH StockBase AS (
    SELECT 
      B.item_no AS item_code,
      B.name AS item_name,
      IG.name AS item_group,
      C.warehouse_name AS warehouse,
      ISNULL(A.in_qty, 0) AS in_qty,
      ISNULL(A.out_qty, 0) AS out_qty,
      CASE 
        WHEN A.document_type = 'purchase_receipt' THEN 
          (SELECT name FROM purchase_receipt WHERE id = A.document_id)
        WHEN A.document_type = 'sales_delivery' THEN 
          (SELECT name FROM sales_delivery WHERE id = A.document_id)
        WHEN A.document_type = 'sales_invoice' THEN 
          (SELECT name FROM sales_invoice WHERE id = A.document_id)
        WHEN A.document_type = 'material_issue' THEN 
          (SELECT vendor_name FROM material_issue WHERE id = A.document_id)
        WHEN A.document_type = 'material_transfer' THEN 
          (SELECT name FROM material_transfer WHERE id = A.document_id)
        WHEN A.document_type = 'open_stockbalance' THEN 'Opening Balance'
        ELSE ''
      END AS customer_vendor,
      A.document_id,
      A.document_no,
      A.document_type,
      A.document_date,
      CASE 
        WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PR-', A.document_no)
        WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD-', A.document_no)
        WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI-', A.document_no)
        WHEN A.document_type = 'material_issue' THEN CONCAT('MI-', A.document_no)
        WHEN A.document_type = 'material_transfer' THEN CONCAT('MT-', A.document_no)
        WHEN A.document_type = 'material_receipt' THEN CONCAT('MR-', A.document_no)
        WHEN A.document_type = 'open_stockbalance' THEN CONCAT('OSB-', A.document_no)
        ELSE A.document_no
      END AS document_number_formatted,
      CASE 
        WHEN A.document_type = 'purchase_receipt' THEN 
          (SELECT vendor_id FROM purchase_receipt WHERE id = A.document_id)
        WHEN A.document_type = 'sales_delivery' THEN 
          (SELECT customer_id FROM sales_delivery WHERE id = A.document_id)
        WHEN A.document_type = 'sales_invoice' THEN 
          (SELECT customer_id FROM sales_invoice WHERE id = A.document_id)
        WHEN A.document_type = 'material_issue' THEN 
          (SELECT vendor_id FROM material_issue WHERE id = A.document_id)
        WHEN A.document_type = 'material_transfer' THEN 
          (SELECT from_warehouse_id FROM material_transfer WHERE id = A.document_id)
        ELSE NULL
      END AS document_reference_id,
      A.stock_available AS balance_qty,
      A.item_cost AS avg_rate,
      A.total_cost AS balance_value,
      A.warehouse_id,
      A.item_id,
      A.id AS stock_id
    FROM stocks A
    LEFT JOIN items B ON A.item_id = B.id
    LEFT JOIN warehouses C ON A.warehouse_id = C.id
    LEFT JOIN item_groups IG ON B.item_group_id = IG.id
    WHERE 
      A.document_date <= @to_date          -- from_date is applied later
      AND (@warehouse_id IS NULL OR A.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      AND (B.item_listed LIKE '%1%' OR B.item_listed IS NULL OR B.item_listed = '')
      AND (A.in_qty > 0 OR A.out_qty > 0)
  ),
  StockWithRunningBalance AS (
    SELECT 
      *,
      -- running closing stock in DATE order, independent of posting order
      SUM(in_qty - out_qty) OVER (
        PARTITION BY item_id, warehouse_id
        ORDER BY document_date, stock_id
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
      ) AS closing_stock
    FROM StockBase
  )
    SELECT 
    ROW_NUMBER() OVER (ORDER BY item_code, warehouse) AS s_no,
    item_code,
    item_code AS item_no,
    item_name,
    item_group,
    warehouse,
    warehouse_id,
    item_id,
    SUM(CASE WHEN document_date <  @from_date THEN in_qty - out_qty ELSE 0 END) AS opening_balance_qty,
    SUM(CASE WHEN document_date >= @from_date THEN in_qty ELSE 0 END)           AS received_qty,
    SUM(CASE WHEN document_date >= @from_date THEN out_qty ELSE 0 END)          AS issued_qty,
    SUM(in_qty - out_qty)                                                       AS balance_qty
  FROM StockBase
  GROUP BY item_id, item_code, item_name, item_group, warehouse_id, warehouse
  HAVING 
    SUM(CASE WHEN document_date < @from_date THEN in_qty - out_qty ELSE 0 END) <> 0
    OR SUM(CASE WHEN document_date >= @from_date THEN in_qty + out_qty ELSE 0 END) > 0
  ORDER BY item_code, warehouse
  `;

      //  Old One 
      // const query = `
      //   WITH OpeningBalances AS (
      //     -- Get the latest stock status before the report period for each item/warehouse
      //     SELECT 
      //       s.item_id,
      //       s.warehouse_id,
      //       s.stock_available as opening_balance_qty,
      //       s.item_cost as opening_item_cost,
      //       (s.stock_available * s.item_cost) as opening_stock_value,
      //       ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.document_date DESC, s.id DESC) as rn
      //     FROM stocks s
      //     WHERE s.document_date < @from_date
      //      AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      //   ),
      //   PeriodMovements AS (
      //     -- Aggregate all movements during the report period
      //     SELECT 
      //       s.item_id,
      //       s.warehouse_id,
      //       SUM(ISNULL(s.in_qty, 0)) as received_qty,
      //       SUM(ISNULL(s.out_qty, 0)) as issued_qty,
      //       SUM(CASE WHEN s.in_qty > 0 THEN s.in_qty * s.stock_price ELSE 0 END) as received_value,
      //       SUM(CASE WHEN s.out_qty > 0 THEN s.out_qty * s.stock_price ELSE 0 END) as issued_value,
      //       SUM(CASE 
      //         WHEN s.in_qty > 0 THEN s.in_qty * s.stock_price
      //         WHEN s.out_qty > 0 THEN s.out_qty * s.stock_price
      //         ELSE 0 
      //       END) as running_cost
      //     FROM stocks s
      //     WHERE s.document_date BETWEEN @from_date AND @to_date
      //       AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      //     GROUP BY s.item_id, s.warehouse_id
      //   ),
      //   CurrentStock AS (
      //     -- Get current stock status at the end of period
      //     SELECT 
      //       s.item_id,
      //       s.warehouse_id,
      //       s.stock_available as current_balance_qty,
      //       s.item_cost as current_item_cost,
      //       s.total_cost as current_stock_value,
      //       ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.document_date DESC, s.id DESC) as rn
      //     FROM stocks s
      //     WHERE s.document_date <= @to_date
      //       AND (@warehouse_id IS NULL OR s.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      //   ),
      //   FinalData AS (
      //     SELECT 
      //       i.item_code,
      //       i.name as item_name, i.item_no,
      //       w.warehouse_name as warehouse,
      //       ISNULL(ob.opening_balance_qty, 0) as opening_balance_qty,
      //       ISNULL(pm.received_qty, 0) as received_qty,
      //       ISNULL(pm.issued_qty, 0) as issued_qty,
      //       ISNULL(cs.current_balance_qty, 0) as balance_qty,
      //       ISNULL(cs.current_item_cost, 0) as item_cost,
      //       ISNULL(pm.running_cost, 0) as running_cost,
      //       ISNULL(cs.current_stock_value, 0) as balance_stock_value,
      //       CASE 
      //         WHEN ISNULL(pm.received_qty, 0) + ISNULL(pm.issued_qty, 0) > 0 
      //         THEN ISNULL(pm.running_cost, 0) / (ISNULL(pm.received_qty, 0) + ISNULL(pm.issued_qty, 0))
      //         ELSE 0 
      //       END as average_rate
      //     FROM items i
      //     CROSS JOIN warehouses w
      //     LEFT JOIN OpeningBalances ob ON ob.item_id = i.id AND ob.warehouse_id = w.id AND ob.rn = 1
      //     LEFT JOIN PeriodMovements pm ON pm.item_id = i.id AND pm.warehouse_id = w.id
      //     LEFT JOIN CurrentStock cs ON cs.item_id = i.id AND cs.warehouse_id = w.id AND cs.rn = 1
      //     WHERE (@warehouse_id IS NULL OR w.id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
      //       AND (ob.opening_balance_qty IS NOT NULL OR pm.received_qty IS NOT NULL OR pm.issued_qty IS NOT NULL)
      //   )

      //   SELECT *
      //   FROM FinalData
      //   ORDER BY item_code, warehouse
      // `;

      const result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving detailed stock movement report:', error);
      throw error;
    }
  },

  ///////////////////////////////////STOCK IN - OUT /////////////////////////////////////////////



  // async getStocksInOut(item_id, warehouse_id, item_group_id, from_date, to_date, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const request = await pool.request();

  //     // Set input parameters
  //     if (item_id === 'All' || item_id === null || item_id === 'null' || item_id === '') {
  //       request.input('item_id', sql.Int, null);
  //     } else {
  //       request.input('item_id', sql.Int, item_id);
  //     }

  //     if (warehouse_id === 'All' || warehouse_id === null || warehouse_id === 'null' || warehouse_id === '') {
  //       request.input('warehouse_id', sql.Int, null);
  //     } else {
  //       request.input('warehouse_id', sql.Int, warehouse_id);
  //     }

  //     if (item_group_id === '' || item_group_id === null || item_group_id === 'null') {
  //       request.input('item_group_id', sql.Int, null);
  //     } else {
  //       request.input('item_group_id', sql.Int, item_group_id);
  //     }

  //     request.input('from_date', sql.Date, from_date);
  //     request.input('to_date', sql.Date, to_date);

  //     const query = `
  //       SELECT 
  //         ROW_NUMBER() OVER (ORDER BY B.item_no, A.document_date, A.id) AS s_no,
  //         B.item_no AS item_code,
  //         B.name AS item_name,
  //         IG.name AS item_group,
  //         C.warehouse_name AS warehouse,
  //         -- Show In Qty only for IN transactions
  //         CASE 
  //           WHEN A.document_type IN ('purchase_receipt', 'material_receipt', 'open_stockbalance') 
  //           THEN A.in_qty 
  //           ELSE 0 
  //         END AS in_qty,
  //         -- Show Out Qty only for OUT transactions
  //         CASE 
  //           WHEN A.document_type IN ('material_issue', 'sales_delivery', 'sales_invoice', 'material_transfer') 
  //           THEN A.out_qty 
  //           ELSE 0 
  //         END AS out_qty,
  //         -- Customer/Vendor based on document type
  //         CASE 
  //           WHEN A.document_type = 'purchase_receipt' THEN 
  //             (SELECT name FROM purchase_receipt WHERE id = A.document_id)
  //           WHEN A.document_type = 'sales_delivery' THEN 
  //             (SELECT name FROM sales_delivery WHERE id = A.document_id)
  //           WHEN A.document_type = 'sales_invoice' THEN 
  //             (SELECT name FROM sales_invoice WHERE id = A.document_id)
  //           WHEN A.document_type = 'material_issue' THEN 
  //             (SELECT vendor_name FROM material_issue WHERE id = A.document_id)
  //           WHEN A.document_type = 'material_transfer' THEN 
  //             (SELECT name FROM material_transfer WHERE id = A.document_id)
  //           WHEN A.document_type = 'open_stockbalance' THEN 'Opening Balance'
  //           ELSE ''
  //         END AS customer_vendor,
  //         -- Document Details
  //         A.document_id,
  //         A.document_no,
  //         A.document_type,
  //         A.document_date,
  //         -- Format document number with prefix based on type
  //         CASE 
  //           WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PR-', A.document_no)
  //           WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD-', A.document_no)
  //           WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI-', A.document_no)
  //           WHEN A.document_type = 'material_issue' THEN CONCAT('MI-', A.document_no)
  //           WHEN A.document_type = 'material_transfer' THEN CONCAT('MT-', A.document_no)
  //           WHEN A.document_type = 'material_receipt' THEN CONCAT('MR-', A.document_no)
  //           WHEN A.document_type = 'open_stockbalance' THEN CONCAT('OSB-', A.document_no)
  //           ELSE A.document_no
  //         END AS document_number_formatted,
  //         -- Document reference details for better traceability
  //         CASE 
  //           WHEN A.document_type = 'purchase_receipt' THEN 
  //             (SELECT vendor_id FROM purchase_receipt WHERE id = A.document_id)
  //           WHEN A.document_type = 'sales_delivery' THEN 
  //             (SELECT customer_id FROM sales_delivery WHERE id = A.document_id)
  //           WHEN A.document_type = 'sales_invoice' THEN 
  //             (SELECT customer_id FROM sales_invoice WHERE id = A.document_id)
  //           WHEN A.document_type = 'material_issue' THEN 
  //             (SELECT vendor_id FROM material_issue WHERE id = A.document_id)
  //           WHEN A.document_type = 'material_transfer' THEN 
  //             (SELECT from_warehouse_id FROM material_transfer WHERE id = A.document_id)
  //           ELSE NULL
  //         END AS document_reference_id,
  //         -- Stock details
  //         A.stock_available AS balance_qty,
  //         A.item_cost AS avg_rate,
  //         A.total_cost AS balance_value,
  //         A.warehouse_id,
  //         A.item_id
  //       FROM stocks A
  //       LEFT JOIN items B ON A.item_id = B.id
  //       LEFT JOIN warehouses C ON A.warehouse_id = C.id
  //       LEFT JOIN item_groups IG ON B.item_group_id = IG.id
  //       WHERE 
  //         (A.document_date BETWEEN @from_date AND @to_date)
  //         AND (@item_id IS NULL OR A.item_id = @item_id)
  //         AND (@warehouse_id IS NULL OR A.warehouse_id = @warehouse_id)
  //         AND (@item_group_id IS NULL OR B.item_group_id = @item_group_id)
  //         AND (B.item_listed LIKE '%1%' OR B.item_listed IS NULL OR B.item_listed = '')
  //         AND (A.in_qty > 0 OR A.out_qty > 0)
  //       ORDER BY B.item_no, A.document_date, A.id
  //     `;

  //     // Execute the query
  //     let result = await request.query(query);
  //     return result.recordset;

  //   } catch (error) {
  //     console.error('Error retrieving stocks in/out report:', error);
  //     throw error;
  //   }
  // }

  async getStocksInOut(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      // Use employee's own warehouse(s) only if no explicit filter was passed
      if ((!warehouse_id || warehouse_id === 'All' || warehouse_id === '') && employeeWarehouseId) {
        warehouse_id = employeeWarehouseId;
      }

      // Set input parameters
      if (item_id === 'All' || item_id === null || item_id === 'null' || item_id === '' || item_id === undefined || isNaN(parseInt(item_id, 10))) {
        request.input('item_id', sql.Int, null);
      } else {
        request.input('item_id', sql.Int, parseInt(item_id, 10));
      }

      let warehouseIdCsv = null;
      if (warehouse_id && warehouse_id !== 'All' && warehouse_id !== '') {
        warehouseIdCsv = String(warehouse_id)
          .split(',')
          .map(v => v.trim())
          .filter(v => v && !isNaN(parseInt(v, 10)))
          .join(',');
        if (!warehouseIdCsv) warehouseIdCsv = null;
      }

      request.input('warehouse_id', sql.NVarChar, warehouseIdCsv);

      if (item_group_id === '' || item_group_id === null || item_group_id === 'null' || item_group_id === undefined || isNaN(parseInt(item_group_id, 10))) {
        request.input('item_group_id', sql.Int, null);
      } else {
        request.input('item_group_id', sql.Int, parseInt(item_group_id, 10));
      }

      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      const query = `
      WITH StockWithRunningBalance AS (
        SELECT 
          ROW_NUMBER() OVER (ORDER BY B.item_no, A.document_date, A.id) AS s_no,
          B.item_no AS item_code,
          B.name AS item_name,
          IG.name AS item_group,
          C.warehouse_name AS warehouse,
          CASE 
            WHEN A.document_type IN ('purchase_receipt', 'material_receipt', 'open_stockbalance', 'material_transfer', 'sales_credit')
            THEN ISNULL(A.in_qty, 0)
            ELSE 0 
          END AS in_qty,
          CASE 
            WHEN A.document_type IN ('material_issue', 'sales_delivery', 'sales_invoice', 'material_transfer', 'purchase_creditmemo')
            THEN ISNULL(A.out_qty, 0)
            ELSE 0 
          END AS out_qty,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN 
              (SELECT name FROM purchase_receipt WHERE id = A.document_id)
            WHEN A.document_type = 'sales_delivery' THEN 
              (SELECT name FROM sales_delivery WHERE id = A.document_id)
            WHEN A.document_type = 'sales_invoice' THEN 
              (SELECT name FROM sales_invoice WHERE id = A.document_id)
            WHEN A.document_type = 'material_issue' THEN 
              (SELECT vendor_name FROM material_issue WHERE id = A.document_id)
            WHEN A.document_type = 'material_transfer' THEN 
              (SELECT name FROM material_transfer WHERE id = A.document_id)
            WHEN A.document_type = 'open_stockbalance' THEN 'Opening Balance'
            ELSE ''
          END AS customer_vendor,
          A.document_id,
          A.document_no,
          A.document_type,
          A.document_date,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PR-', A.document_no)
            WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD-', A.document_no)
            WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI-', A.document_no)
            WHEN A.document_type = 'material_issue' THEN CONCAT('MI-', A.document_no)
            WHEN A.document_type = 'material_transfer' THEN CONCAT('MT-', A.document_no)
            WHEN A.document_type = 'material_receipt' THEN CONCAT('MR-', A.document_no)
            WHEN A.document_type = 'open_stockbalance' THEN CONCAT('OSB-', A.document_no)
            ELSE A.document_no
          END AS document_number_formatted,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN 
              (SELECT vendor_id FROM purchase_receipt WHERE id = A.document_id)
            WHEN A.document_type = 'sales_delivery' THEN 
              (SELECT customer_id FROM sales_delivery WHERE id = A.document_id)
            WHEN A.document_type = 'sales_invoice' THEN 
              (SELECT customer_id FROM sales_invoice WHERE id = A.document_id)
            WHEN A.document_type = 'material_issue' THEN 
              (SELECT vendor_id FROM material_issue WHERE id = A.document_id)
            WHEN A.document_type = 'material_transfer' THEN 
              (SELECT from_warehouse_id FROM material_transfer WHERE id = A.document_id)
            ELSE NULL
          END AS document_reference_id,
          A.stock_available AS balance_qty,
          A.item_cost AS avg_rate,
          A.total_cost AS balance_value,
          A.warehouse_id,
          A.item_id,
          -- Use LAG window function to get previous stock_available for same item and warehouse
          ISNULL(LAG(A.stock_available) OVER (
            PARTITION BY A.item_id, A.warehouse_id 
            ORDER BY A.document_date, A.id
          ), 0) AS opening_stock,
          -- Include A.id for ordering in the outer query
          A.id AS stock_id
        FROM stocks A
        LEFT JOIN items B ON A.item_id = B.id
        LEFT JOIN warehouses C ON A.warehouse_id = C.id
        LEFT JOIN item_groups IG ON B.item_group_id = IG.id
        WHERE
          (@item_id IS NULL OR A.item_id = @item_id)
          AND (@warehouse_id IS NULL OR A.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
          AND (@item_group_id IS NULL OR B.item_group_id = @item_group_id)
          AND (@item_id IS NOT NULL OR (B.item_listed LIKE '%1%' OR B.item_listed IS NULL OR B.item_listed = ''))
          AND (A.in_qty > 0 OR A.out_qty > 0)
      )
      SELECT 
        s_no,
        item_code,
        item_name,
        item_group,
        warehouse,
        in_qty,
        out_qty,
        customer_vendor,
        document_id,
        document_no,
        document_type,
        document_date,
        document_number_formatted,
        document_reference_id,
        balance_qty,
        avg_rate,
        balance_value,
        warehouse_id,
        item_id,
        (ISNULL(balance_qty, 0) - in_qty + out_qty) AS opening_stock,
        ISNULL(balance_qty, 0) AS closing_stock
      FROM StockWithRunningBalance
      WHERE document_date BETWEEN @from_date AND @to_date
      ORDER BY item_code, stock_id
    `;

      let result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stocks in/out report:', error);
      throw error;
    }
  },

  async getStocksInOutBranch(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      // Use employee's own warehouse(s) only if no explicit filter was passed
      if ((!warehouse_id || warehouse_id === 'All' || warehouse_id === '') && employeeWarehouseId) {
        warehouse_id = employeeWarehouseId;
      }

      // Set input parameters
      if (item_id === 'All' || item_id === null || item_id === 'null' || item_id === '' || item_id === undefined || isNaN(parseInt(item_id, 10))) {
        request.input('item_id', sql.Int, null);
      } else {
        request.input('item_id', sql.Int, parseInt(item_id, 10));
      }

      let warehouseIdCsv = null;
      if (warehouse_id && warehouse_id !== 'All' && warehouse_id !== '') {
        warehouseIdCsv = String(warehouse_id)
          .split(',')
          .map(v => v.trim())
          .filter(v => v && !isNaN(parseInt(v, 10)))
          .join(',');
        if (!warehouseIdCsv) warehouseIdCsv = null;
      }

      request.input('warehouse_id', sql.NVarChar, warehouseIdCsv);

      if (item_group_id === '' || item_group_id === null || item_group_id === 'null' || item_group_id === undefined || isNaN(parseInt(item_group_id, 10))) {
        request.input('item_group_id', sql.Int, null);
      } else {
        request.input('item_group_id', sql.Int, parseInt(item_group_id, 10));
      }

      request.input('from_date', sql.Date, from_date);
      request.input('to_date', sql.Date, to_date);

      const query = `
      WITH StockWithRunningBalance AS (
        SELECT 
          ROW_NUMBER() OVER (ORDER BY B.item_no, A.document_date, A.id) AS s_no,
          B.item_no AS item_code,
          B.name AS item_name,
          IG.name AS item_group,
          C.warehouse_name AS warehouse,
          CASE 
            WHEN A.document_type IN ('purchase_receipt', 'material_receipt', 'open_stockbalance', 'material_transfer', 'sales_credit')
            THEN ISNULL(A.in_qty, 0)
            ELSE 0 
          END AS in_qty,
          CASE 
            WHEN A.document_type IN ('material_issue', 'sales_delivery', 'sales_invoice', 'material_transfer', 'purchase_creditmemo')
            THEN ISNULL(A.out_qty, 0)
            ELSE 0 
          END AS out_qty,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN 
              (SELECT name FROM purchase_receipt WHERE id = A.document_id)
            WHEN A.document_type = 'sales_delivery' THEN 
              (SELECT name FROM sales_delivery WHERE id = A.document_id)
            WHEN A.document_type = 'sales_invoice' THEN 
              (SELECT name FROM sales_invoice WHERE id = A.document_id)
            WHEN A.document_type = 'material_issue' THEN 
              (SELECT vendor_name FROM material_issue WHERE id = A.document_id)
            WHEN A.document_type = 'material_transfer' THEN 
              (SELECT name FROM material_transfer WHERE id = A.document_id)
            WHEN A.document_type = 'open_stockbalance' THEN 'Opening Balance'
            ELSE ''
          END AS customer_vendor,
          A.document_id,
          A.document_no,
          A.document_type,
          A.document_date,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN CONCAT('PR-', A.document_no)
            WHEN A.document_type = 'sales_delivery' THEN CONCAT('SD-', A.document_no)
            WHEN A.document_type = 'sales_invoice' THEN CONCAT('SI-', A.document_no)
            WHEN A.document_type = 'material_issue' THEN CONCAT('MI-', A.document_no)
            WHEN A.document_type = 'material_transfer' THEN CONCAT('MT-', A.document_no)
            WHEN A.document_type = 'material_receipt' THEN CONCAT('MR-', A.document_no)
            WHEN A.document_type = 'open_stockbalance' THEN CONCAT('OSB-', A.document_no)
            ELSE A.document_no
          END AS document_number_formatted,
          CASE 
            WHEN A.document_type = 'purchase_receipt' THEN 
              (SELECT vendor_id FROM purchase_receipt WHERE id = A.document_id)
            WHEN A.document_type = 'sales_delivery' THEN 
              (SELECT customer_id FROM sales_delivery WHERE id = A.document_id)
            WHEN A.document_type = 'sales_invoice' THEN 
              (SELECT customer_id FROM sales_invoice WHERE id = A.document_id)
            WHEN A.document_type = 'material_issue' THEN 
              (SELECT vendor_id FROM material_issue WHERE id = A.document_id)
            WHEN A.document_type = 'material_transfer' THEN 
              (SELECT from_warehouse_id FROM material_transfer WHERE id = A.document_id)
            ELSE NULL
          END AS document_reference_id,
          A.stock_available AS balance_qty,
          A.item_cost AS avg_rate,
          A.total_cost AS balance_value,
          A.warehouse_id,
          A.item_id,
          -- Use LAG window function to get previous stock_available for same item and warehouse
          ISNULL(LAG(A.stock_available) OVER (
            PARTITION BY A.item_id, A.warehouse_id 
            ORDER BY A.document_date, A.id
          ), 0) AS opening_stock,
          -- Include A.id for ordering in the outer query
          A.id AS stock_id
        FROM stocks A
        LEFT JOIN items B ON A.item_id = B.id
        LEFT JOIN warehouses C ON A.warehouse_id = C.id
        LEFT JOIN item_groups IG ON B.item_group_id = IG.id
        WHERE
          (@item_id IS NULL OR A.item_id = @item_id)
          AND (@warehouse_id IS NULL OR A.warehouse_id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@warehouse_id, ',')))
          AND (@item_group_id IS NULL OR B.item_group_id = @item_group_id)
          AND (@item_id IS NOT NULL OR (B.item_listed LIKE '%1%' OR B.item_listed IS NULL OR B.item_listed = ''))
          AND (A.in_qty > 0 OR A.out_qty > 0)
      )
      SELECT 
        s_no,
        item_code,
        item_name,
        item_group,
        warehouse,
        in_qty,
        out_qty,
        customer_vendor,
        document_id,
        document_no,
        document_type,
        document_date,
        document_number_formatted,
        document_reference_id,
        balance_qty,
        avg_rate,
        balance_value,
        warehouse_id,
        item_id,
        (ISNULL(balance_qty, 0) - in_qty + out_qty) AS opening_stock,
        ISNULL(balance_qty, 0) AS closing_stock
      FROM StockWithRunningBalance
      WHERE document_date BETWEEN @from_date AND @to_date
      ORDER BY item_code, stock_id
    `;

      let result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stocks in/out branch report:', error);
      throw error;
    }
  },

  async getItemWiseSalesReport({ fromDate, toDate, itemId, itemNo, itemGroupId }, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      request.input('fromDate', sql.Date, fromDate);
      request.input('toDate', sql.Date, toDate);

      if (itemId && itemId !== 'All' && !isNaN(parseInt(itemId, 10))) {
        request.input('item_id', sql.Int, parseInt(itemId, 10));
      } else {
        request.input('item_id', sql.Int, null);
      }

      if (itemNo && (!itemId || itemId === 'All' || isNaN(parseInt(itemId, 10)))) {
        request.input('item_no', sql.NVarChar, String(itemNo).trim());
      } else {
        request.input('item_no', sql.NVarChar, null);
      }

      if (itemGroupId && itemGroupId !== 'All' && !isNaN(parseInt(itemGroupId, 10))) {
        request.input('item_group_id', sql.Int, parseInt(itemGroupId, 10));
      } else {
        request.input('item_group_id', sql.Int, null);
      }

      const query = `
        WITH LatestStockBeforeDate AS (
          SELECT 
            s.item_id,
            s.warehouse_id,
            s.stock_available,
            s.item_cost,
            s.total_cost,
            ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.document_date DESC, s.id DESC) AS rn
          FROM stocks s
          WHERE s.document_date < @fromDate
            OR (s.document_date = @fromDate AND s.document_type = 'open_stockbalance')
        ),
        OpeningStockSummary AS (
          SELECT 
            item_id,
            SUM(ISNULL(stock_available, 0)) AS opening_stock,
            SUM(COALESCE(NULLIF(total_cost, 0), stock_available * ISNULL(item_cost, 0), 0)) AS opening_value
          FROM LatestStockBeforeDate
          WHERE rn = 1
          GROUP BY item_id
        ),
        PurchaseReceiptsMonthly AS (
          SELECT 
            pri.item_id,
            MONTH(COALESCE(NULLIF(pr.receipt_date, ''), NULLIF(pr.posting_date, ''), pr.created_at)) AS doc_month,
            SUM(ISNULL(pri.quantity, 0)) AS qty,
            SUM(COALESCE(pri.total, pri.quantity * pri.unit_price, 0) * CASE WHEN ISNULL(pr.exchange_rate, 0) > 0 THEN pr.exchange_rate ELSE 1 END) AS val
          FROM purchase_receipt_items pri
          INNER JOIN purchase_receipt pr ON pri.receipt_id = pr.id
          WHERE CAST(COALESCE(NULLIF(pr.receipt_date, ''), NULLIF(pr.posting_date, ''), pr.created_at) AS DATE) >= @fromDate
            AND CAST(COALESCE(NULLIF(pr.receipt_date, ''), NULLIF(pr.posting_date, ''), pr.created_at) AS DATE) <= @toDate
            AND (pr.status IS NULL OR pr.status NOT IN ('Cancelled', 'Draft'))
            AND (pr.is_active = 1 OR pr.is_active IS NULL)
          GROUP BY pri.item_id,
                   MONTH(COALESCE(NULLIF(pr.receipt_date, ''), NULLIF(pr.posting_date, ''), pr.created_at))
        ),
        PurchaseCreditMonthly AS (
          SELECT 
            pcmi.item_id,
            MONTH(COALESCE(NULLIF(pcm.credit_date, ''), NULLIF(pcm.posting_date, ''), pcm.created_at)) AS doc_month,
            SUM(ISNULL(pcmi.quantity, 0)) AS qty,
            SUM(COALESCE(pcmi.total, pcmi.quantity * pcmi.unit_price, 0) * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS val
          FROM purchase_creditmemo_items pcmi
          INNER JOIN purchase_creditmemo pcm ON pcmi.creditmemo_id = pcm.id
          WHERE CAST(COALESCE(NULLIF(pcm.credit_date, ''), NULLIF(pcm.posting_date, ''), pcm.created_at) AS DATE) >= @fromDate
            AND CAST(COALESCE(NULLIF(pcm.credit_date, ''), NULLIF(pcm.posting_date, ''), pcm.created_at) AS DATE) <= @toDate
            AND (pcm.status IS NULL OR pcm.status NOT IN ('Cancelled', 'Draft'))
            AND (pcm.is_active = 1 OR pcm.is_active IS NULL)
          GROUP BY pcmi.item_id,
                   MONTH(COALESCE(NULLIF(pcm.credit_date, ''), NULLIF(pcm.posting_date, ''), pcm.created_at))
        ),
        SalesDeliveryMonthly AS (
          SELECT 
            sdi.item_id,
            MONTH(COALESCE(NULLIF(sd.delivery_date, ''), NULLIF(sd.posting_date, ''), sd.created_at)) AS doc_month,
            SUM(ISNULL(sdi.quantity, 0)) AS qty,
            SUM(COALESCE(sdi.total, sdi.quantity * sdi.unit_price, 0) * CASE WHEN ISNULL(sd.exchange_rate, 0) > 0 THEN sd.exchange_rate ELSE 1 END) AS val
          FROM sales_delivery_items sdi
          INNER JOIN sales_delivery sd ON sdi.delivery_id = sd.id
          WHERE CAST(COALESCE(NULLIF(sd.delivery_date, ''), NULLIF(sd.posting_date, ''), sd.created_at) AS DATE) >= @fromDate
            AND CAST(COALESCE(NULLIF(sd.delivery_date, ''), NULLIF(sd.posting_date, ''), sd.created_at) AS DATE) <= @toDate
            AND (sd.status IS NULL OR sd.status NOT IN ('Cancelled', 'Draft'))
            AND (sd.is_active = 1 OR sd.is_active IS NULL)
            AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
          GROUP BY sdi.item_id,
                   MONTH(COALESCE(NULLIF(sd.delivery_date, ''), NULLIF(sd.posting_date, ''), sd.created_at))
        ),
        SalesCreditMonthly AS (
          SELECT 
            scmi.item_id,
            MONTH(COALESCE(NULLIF(scm.credit_date, ''), NULLIF(scm.posting_date, ''), scm.created_at)) AS doc_month,
            SUM(ISNULL(scmi.quantity, 0)) AS qty,
            SUM(COALESCE(scmi.total, scmi.quantity * scmi.unit_price, 0) * CASE WHEN ISNULL(scm.exchange_rate, 0) > 0 THEN scm.exchange_rate ELSE 1 END) AS val
          FROM sales_creditmemo_items scmi
          INNER JOIN sales_creditmemo scm ON scmi.creditmemo_id = scm.id
          WHERE CAST(COALESCE(NULLIF(scm.credit_date, ''), NULLIF(scm.posting_date, ''), scm.created_at) AS DATE) >= @fromDate
            AND CAST(COALESCE(NULLIF(scm.credit_date, ''), NULLIF(scm.posting_date, ''), scm.created_at) AS DATE) <= @toDate
            AND (scm.status IS NULL OR scm.status NOT IN ('Cancelled', 'Draft'))
            AND (scm.is_active = 1 OR scm.is_active IS NULL)
            AND (scmi.is_deleted = 0 OR scmi.is_deleted IS NULL)
          GROUP BY scmi.item_id,
                   MONTH(COALESCE(NULLIF(scm.credit_date, ''), NULLIF(scm.posting_date, ''), scm.created_at))
        ),
        MonthlyMovementsCombined AS (
          SELECT item_id, doc_month, qty AS pur_qty, val AS pur_val, 0 AS sal_qty, 0 AS sal_val
          FROM PurchaseReceiptsMonthly
          WHERE item_id IS NOT NULL
          UNION ALL
          SELECT item_id, doc_month, -qty AS pur_qty, -val AS pur_val, 0 AS sal_qty, 0 AS sal_val
          FROM PurchaseCreditMonthly
          WHERE item_id IS NOT NULL
          UNION ALL
          SELECT item_id, doc_month, 0 AS pur_qty, 0 AS pur_val, qty AS sal_qty, val AS sal_val
          FROM SalesDeliveryMonthly
          WHERE item_id IS NOT NULL
          UNION ALL
          SELECT item_id, doc_month, 0 AS pur_qty, 0 AS pur_val, -qty AS sal_qty, -val AS sal_val
          FROM SalesCreditMonthly
          WHERE item_id IS NOT NULL
        ),
        MonthlyPivoted AS (
          SELECT 
            item_id,
            -- April (4)
            ROUND(SUM(CASE WHEN doc_month = 4 THEN pur_qty ELSE 0 END), 0) AS apr_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 4 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS apr_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 4 THEN sal_qty ELSE 0 END), 0) AS apr_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 4 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS apr_sales_val,

            -- May (5)
            ROUND(SUM(CASE WHEN doc_month = 5 THEN pur_qty ELSE 0 END), 0) AS may_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 5 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS may_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 5 THEN sal_qty ELSE 0 END), 0) AS may_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 5 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS may_sales_val,

            -- June (6)
            ROUND(SUM(CASE WHEN doc_month = 6 THEN pur_qty ELSE 0 END), 0) AS jun_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 6 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS jun_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 6 THEN sal_qty ELSE 0 END), 0) AS jun_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 6 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS jun_sales_val,

            -- July (7)
            ROUND(SUM(CASE WHEN doc_month = 7 THEN pur_qty ELSE 0 END), 0) AS jul_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 7 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS jul_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 7 THEN sal_qty ELSE 0 END), 0) AS jul_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 7 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS jul_sales_val,

            -- August (8)
            ROUND(SUM(CASE WHEN doc_month = 8 THEN pur_qty ELSE 0 END), 0) AS aug_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 8 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS aug_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 8 THEN sal_qty ELSE 0 END), 0) AS aug_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 8 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS aug_sales_val,

            -- September (9)
            ROUND(SUM(CASE WHEN doc_month = 9 THEN pur_qty ELSE 0 END), 0) AS sep_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 9 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS sep_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 9 THEN sal_qty ELSE 0 END), 0) AS sep_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 9 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS sep_sales_val,

            -- October (10)
            ROUND(SUM(CASE WHEN doc_month = 10 THEN pur_qty ELSE 0 END), 0) AS oct_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 10 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS oct_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 10 THEN sal_qty ELSE 0 END), 0) AS oct_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 10 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS oct_sales_val,

            -- November (11)
            ROUND(SUM(CASE WHEN doc_month = 11 THEN pur_qty ELSE 0 END), 0) AS nov_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 11 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS nov_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 11 THEN sal_qty ELSE 0 END), 0) AS nov_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 11 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS nov_sales_val,

            -- December (12)
            ROUND(SUM(CASE WHEN doc_month = 12 THEN pur_qty ELSE 0 END), 0) AS dec_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 12 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS dec_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 12 THEN sal_qty ELSE 0 END), 0) AS dec_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 12 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS dec_sales_val,

            -- January (1)
            ROUND(SUM(CASE WHEN doc_month = 1 THEN pur_qty ELSE 0 END), 0) AS jan_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 1 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS jan_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 1 THEN sal_qty ELSE 0 END), 0) AS jan_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 1 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS jan_sales_val,

            -- February (2)
            ROUND(SUM(CASE WHEN doc_month = 2 THEN pur_qty ELSE 0 END), 0) AS feb_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 2 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS feb_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 2 THEN sal_qty ELSE 0 END), 0) AS feb_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 2 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS feb_sales_val,

            -- March (3)
            ROUND(SUM(CASE WHEN doc_month = 3 THEN pur_qty ELSE 0 END), 0) AS mar_purchase_qty,
            CAST(SUM(CASE WHEN doc_month = 3 THEN pur_val ELSE 0 END) AS DECIMAL(18,2)) AS mar_purchase_val,
            ROUND(SUM(CASE WHEN doc_month = 3 THEN sal_qty ELSE 0 END), 0) AS mar_sales_qty,
            CAST(SUM(CASE WHEN doc_month = 3 THEN sal_val ELSE 0 END) AS DECIMAL(18,2)) AS mar_sales_val,

            -- Period Totals
            ROUND(SUM(pur_qty), 0) AS total_purchase_qty,
            CAST(SUM(pur_val) AS DECIMAL(18,2)) AS total_purchase_val,
            ROUND(SUM(sal_qty), 0) AS total_sales_qty,
            CAST(SUM(sal_val) AS DECIMAL(18,2)) AS total_sales_val
          FROM MonthlyMovementsCombined
          GROUP BY item_id
        )
        SELECT 
          ROW_NUMBER() OVER (ORDER BY i.item_no) AS s_no,
          i.id AS item_id,
          i.item_no,
          i.name AS item_name,
          ISNULL(ig.name, '') AS item_group,
          CAST(ROUND(ISNULL(os.opening_stock, 0), 0) AS BIGINT) AS opening_stock,
          CAST(ISNULL(os.opening_value, 0) AS DECIMAL(18,2)) AS opening_value,

          CAST(ISNULL(mp.apr_purchase_qty, 0) AS BIGINT) AS apr_purchase_qty,
          ISNULL(mp.apr_purchase_val, 0) AS apr_purchase_val,
          CAST(ISNULL(mp.apr_sales_qty, 0) AS BIGINT) AS apr_sales_qty,
          ISNULL(mp.apr_sales_val, 0) AS apr_sales_val,

          CAST(ISNULL(mp.may_purchase_qty, 0) AS BIGINT) AS may_purchase_qty,
          ISNULL(mp.may_purchase_val, 0) AS may_purchase_val,
          CAST(ISNULL(mp.may_sales_qty, 0) AS BIGINT) AS may_sales_qty,
          ISNULL(mp.may_sales_val, 0) AS may_sales_val,

          CAST(ISNULL(mp.jun_purchase_qty, 0) AS BIGINT) AS jun_purchase_qty,
          ISNULL(mp.jun_purchase_val, 0) AS jun_purchase_val,
          CAST(ISNULL(mp.jun_sales_qty, 0) AS BIGINT) AS jun_sales_qty,
          ISNULL(mp.jun_sales_val, 0) AS jun_sales_val,

          CAST(ISNULL(mp.jul_purchase_qty, 0) AS BIGINT) AS jul_purchase_qty,
          ISNULL(mp.jul_purchase_val, 0) AS jul_purchase_val,
          CAST(ISNULL(mp.jul_sales_qty, 0) AS BIGINT) AS jul_sales_qty,
          ISNULL(mp.jul_sales_val, 0) AS jul_sales_val,

          CAST(ISNULL(mp.aug_purchase_qty, 0) AS BIGINT) AS aug_purchase_qty,
          ISNULL(mp.aug_purchase_val, 0) AS aug_purchase_val,
          CAST(ISNULL(mp.aug_sales_qty, 0) AS BIGINT) AS aug_sales_qty,
          ISNULL(mp.aug_sales_val, 0) AS aug_sales_val,

          CAST(ISNULL(mp.sep_purchase_qty, 0) AS BIGINT) AS sep_purchase_qty,
          ISNULL(mp.sep_purchase_val, 0) AS sep_purchase_val,
          CAST(ISNULL(mp.sep_sales_qty, 0) AS BIGINT) AS sep_sales_qty,
          ISNULL(mp.sep_sales_val, 0) AS sep_sales_val,

          CAST(ISNULL(mp.oct_purchase_qty, 0) AS BIGINT) AS oct_purchase_qty,
          ISNULL(mp.oct_purchase_val, 0) AS oct_purchase_val,
          CAST(ISNULL(mp.oct_sales_qty, 0) AS BIGINT) AS oct_sales_qty,
          ISNULL(mp.oct_sales_val, 0) AS oct_sales_val,

          CAST(ISNULL(mp.nov_purchase_qty, 0) AS BIGINT) AS nov_purchase_qty,
          ISNULL(mp.nov_purchase_val, 0) AS nov_purchase_val,
          CAST(ISNULL(mp.nov_sales_qty, 0) AS BIGINT) AS nov_sales_qty,
          ISNULL(mp.nov_sales_val, 0) AS nov_sales_val,

          CAST(ISNULL(mp.dec_purchase_qty, 0) AS BIGINT) AS dec_purchase_qty,
          ISNULL(mp.dec_purchase_val, 0) AS dec_purchase_val,
          CAST(ISNULL(mp.dec_sales_qty, 0) AS BIGINT) AS dec_sales_qty,
          ISNULL(mp.dec_sales_val, 0) AS dec_sales_val,

          CAST(ISNULL(mp.jan_purchase_qty, 0) AS BIGINT) AS jan_purchase_qty,
          ISNULL(mp.jan_purchase_val, 0) AS jan_purchase_val,
          CAST(ISNULL(mp.jan_sales_qty, 0) AS BIGINT) AS jan_sales_qty,
          ISNULL(mp.jan_sales_val, 0) AS jan_sales_val,

          CAST(ISNULL(mp.feb_purchase_qty, 0) AS BIGINT) AS feb_purchase_qty,
          ISNULL(mp.feb_purchase_val, 0) AS feb_purchase_val,
          CAST(ISNULL(mp.feb_sales_qty, 0) AS BIGINT) AS feb_sales_qty,
          ISNULL(mp.feb_sales_val, 0) AS feb_sales_val,

          CAST(ISNULL(mp.mar_purchase_qty, 0) AS BIGINT) AS mar_purchase_qty,
          ISNULL(mp.mar_purchase_val, 0) AS mar_purchase_val,
          CAST(ISNULL(mp.mar_sales_qty, 0) AS BIGINT) AS mar_sales_qty,
          ISNULL(mp.mar_sales_val, 0) AS mar_sales_val,

          CAST(ISNULL(mp.total_purchase_qty, 0) AS BIGINT) AS total_purchase_qty,
          ISNULL(mp.total_purchase_val, 0) AS total_purchase_val,
          CAST(ISNULL(mp.total_sales_qty, 0) AS BIGINT) AS total_sales_qty,
          ISNULL(mp.total_sales_val, 0) AS total_sales_val,

          CAST((ISNULL(os.opening_stock, 0) + ISNULL(mp.total_purchase_qty, 0) - ISNULL(mp.total_sales_qty, 0)) AS BIGINT) AS closing_stock,
          CAST((ISNULL(os.opening_value, 0) + ISNULL(mp.total_purchase_val, 0) - ISNULL(mp.total_sales_val, 0)) AS DECIMAL(18,2)) AS closing_value

        FROM items i
        LEFT JOIN item_groups ig ON i.item_group_id = ig.id
        LEFT JOIN OpeningStockSummary os ON i.id = os.item_id
        LEFT JOIN MonthlyPivoted mp ON i.id = mp.item_id
        WHERE (
          (@item_id IS NOT NULL AND i.id = @item_id)
          OR (@item_no IS NOT NULL AND @item_id IS NULL AND (i.item_no = @item_no OR i.item_no LIKE '%' + @item_no + '%'))
          OR (@item_id IS NULL AND @item_no IS NULL)
        )
        AND (@item_group_id IS NULL OR i.item_group_id = @item_group_id)
        AND (
          @item_id IS NOT NULL
          OR @item_no IS NOT NULL
          OR (
            ISNULL(os.opening_stock, 0) <> 0 
            OR ISNULL(os.opening_value, 0) <> 0
            OR ISNULL(mp.total_purchase_qty, 0) <> 0
            OR ISNULL(mp.total_purchase_val, 0) <> 0
            OR ISNULL(mp.total_sales_qty, 0) <> 0
            OR ISNULL(mp.total_sales_val, 0) <> 0
          )
        )
        ORDER BY i.item_no;
      `;

      let result = await request.query(query);
      return result.recordset;

    } catch (error) {
      console.error('Error in Stocks.getItemWiseSalesReport:', error);
      throw error;
    }
  }

};
module.exports = Stocks;
