// models/Currency.js
const getConnection = require('../server');
const sql = require('mssql');

class Exchangerate {
    static tablename = 'exchange_rate';


    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT 
    A.exchange_rate,
    A.created_at,
    B.name
FROM ${this.tablename} A
LEFT JOIN currency B 
    ON B.id = A.currency_id;`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }

    
    static async getById(fromDate, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            //.input('id', sql.Int, id)
            .input('fromDate', sql.date, fromDate)
            //.query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            .query(`select * from currency A
                    left join ${this.tablename} B on B.currency_id=A.id
                    where B.created_at='2025-09-10'`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }

    static async getByDate(fromDate, req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('fromDate', sql.Date, fromDate)
      .query(`
        SELECT 
          A.id AS currency_id,
          A.code,
          A.name,
          B.exchange_rate,
          B.created_at,
          B.updated_at
        FROM currency A
        LEFT JOIN ${this.tablename} B 
          ON B.currency_id = A.id 
          AND CAST(B.created_at AS DATE) = @fromDate
      `);

    return result.recordset;
  } catch (error) {
    throw new Error(`Error fetching ${this.tablename} by date: ${error.message}`);
  }
}


 static async getConvertRate(currency_id, document_date, req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('currency_id', sql.Int, currency_id)
        .input('document_date', sql.Date, document_date)
      .query(`
        SELECT 
          A.id AS currency_id,
          A.code,
          A.name,
          B.exchange_rate,
          B.created_at,
          B.updated_at
        FROM currency A
        LEFT JOIN ${this.tablename} B 
          ON B.currency_id = A.id 
          WHERE CAST(B.created_at AS DATE) = @document_date
          AND B.currency_id = @currency_id
      `);

    return result.recordset[0];
  } catch (error) {
    throw new Error(`Error fetching ${this.tablename} by date: ${error.message}`);
  }
}


    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, currency_name,exchange_rate FROM ${this.tablename}`);
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }

// static async insertOrUpdateMultiple(fromDate, toDate, records, user_id, req) {
//   const pool = await getConnection(req);
//   const transaction = new sql.Transaction(pool);

//   try {
//     await transaction.begin();

//     const start = new Date(fromDate);
//     const end = new Date(toDate);

//     console.log('🟢 Exchange Rate Insert/Update Started');
//     console.log('From:', start.toISOString().split('T')[0], 'To:', end.toISOString().split('T')[0]);
//     console.log('Total Currencies:', records.length);

//     // Loop through each day between fromDate and toDate (inclusive)
//     for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
//       const currentDate = new Date(d); // clone for safety
//       const formattedDate = currentDate.toISOString().split('T')[0]; // YYYY-MM-DD

//       for (const record of records) {
//         const currencyId = record.currency_id;
//         const exchangeRate = (currencyId === 1) ? 1 : record.exchange_rate;

//         console.log('\n🔍 Checking:', { currencyId, formattedDate, exchangeRate });

//         const requestCheck = new sql.Request(transaction)
//           .input('currency_id', sql.Int, currencyId)
//           .input('created_at', sql.Date, formattedDate);

//         // Query to find if the record already exists for the date
//         const checkQuery = `
//           SELECT TOP 1 id, currency_id, created_at, exchange_rate
//           FROM ${this.tablename}
//           WHERE currency_id = @currency_id
//             AND CAST(created_at AS DATE) = @created_at
//         `;

//         console.log('🧠 Running Check Query:', checkQuery);
//         console.log('Params:', { currency_id: currencyId, created_at: formattedDate });

//         let checkResult = await requestCheck.query(checkQuery);

//         // If not found, try fallback comparison using DATEDIFF (for datetime precision mismatches)
//         if (checkResult.recordset.length === 0) {
//           console.log('⚠️ No match found — trying DATEDIFF fallback...');
//           const fallbackQuery = `
//             SELECT TOP 1 id, currency_id, created_at, exchange_rate
//             FROM ${this.tablename}
//             WHERE currency_id = @currency_id
//               AND DATEDIFF(day, created_at, @created_at) = 0
//           `;
//           checkResult = await requestCheck.query(fallbackQuery);
//         }

//         console.log('✅ Check Result Count:', checkResult.recordset.length);

//         const requestAction = new sql.Request(transaction);

//         if (checkResult.recordset.length > 0) {
//           // ✅ Update existing record
//           const existingId = checkResult.recordset[0].id;

//           await requestAction
//             .input('id', sql.Int, existingId)
//             .input('exchange_rate', sql.Decimal(18, 4), exchangeRate)
//             .input('updated_by', sql.Int, user_id)
//             .input('updated_at', sql.DateTime, new Date())
//             .query(`
//               UPDATE ${this.tablename}
//               SET exchange_rate = @exchange_rate,
//                   updated_by = @updated_by,
//                   updated_at = @updated_at
//               WHERE id = @id
//             `);

//           console.log(`✔ Updated currency_id=${currencyId} on ${formattedDate} (id=${existingId})`);
//         } else {
//           // ➕ Insert new record
//           await requestAction
//             .input('currency_id', sql.Int, currencyId)
//             .input('exchange_rate', sql.Decimal(18, 4), exchangeRate)
//             .input('created_by', sql.Int, user_id)
//             .input('created_at', sql.DateTime, currentDate)
//             .query(`
//               INSERT INTO ${this.tablename} 
//                 (currency_id, exchange_rate, created_by, created_at)
//               VALUES (@currency_id, @exchange_rate, @created_by, @created_at)
//             `);

//           console.log(`➕ Inserted new currency_id=${currencyId} on ${formattedDate}`);
//         }
//       }
//     }

//     await transaction.commit();
//     console.log('✅ Exchange rates successfully inserted/updated for the full date range.');
//   } catch (error) {
//     await transaction.rollback();
//     console.error('❌ Transaction failed:', error);
//     throw new Error(`Error inserting or updating exchange rates: ${error.message}`);
//   }
// }



static async insertOrUpdateMultiple(fromDate, toDate, records, user_id, req) {
  const pool = await getConnection(req);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    const start = new Date(fromDate);
    const end = new Date(toDate);

    console.log("🟢 Exchange Rate Insert/Update Started");
    console.log(`From: ${start.toISOString().split("T")[0]} To: ${end.toISOString().split("T")[0]}`);
    console.log(`Total Currencies: ${records.length}`);

    // ✅ Loop through all dates in the range (inclusive)
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const currentDate = new Date(d); // clone safely
      const formattedDate = currentDate.toISOString().split("T")[0]; // yyyy-mm-dd for logging

      console.log(`\n📅 Processing date: ${formattedDate}`);

      // Loop through each currency record
      for (const record of records) {
        const requestCheck = new sql.Request(transaction);

        // 🔍 Check if record already exists for this currency + date
        const checkQuery = `
          SELECT TOP 1 id
          FROM ${this.tablename}
          WHERE currency_id = @currency_id
            AND CAST(created_at AS DATE) = @created_at
        `;

        const checkResult = await requestCheck
          .input("currency_id", sql.Int, record.currency_id)
          .input("created_at", sql.Date, currentDate)
          .query(checkQuery);

        const requestAction = new sql.Request(transaction);

        if (checkResult.recordset.length > 0) {
          // ✅ Record exists → update it
          const existingId = checkResult.recordset[0].id;

          await requestAction
            .input("id", sql.Int, existingId)
            .input("exchange_rate", sql.Decimal(18, 4), record.exchange_rate)
            .input("updated_by", sql.Int, user_id)
            .input("updated_at", sql.DateTime, new Date())
            .query(`
              UPDATE ${this.tablename}
              SET exchange_rate = @exchange_rate,
                  updated_by = @updated_by,
                  updated_at = @updated_at
              WHERE id = @id
            `);

          console.log(`✔ Updated currency_id=${record.currency_id} on ${formattedDate} (id=${existingId})`);
        } else {
          // ❌ No record → insert new
          await requestAction
            .input("currency_id", sql.Int, record.currency_id)
            .input("exchange_rate", sql.Decimal(18, 4), record.exchange_rate)
            .input("created_by", sql.Int, user_id)
            .input("created_at", sql.DateTime, currentDate)
            .query(`
              INSERT INTO ${this.tablename} 
                (currency_id, exchange_rate, created_by, created_at)
              VALUES (@currency_id, @exchange_rate, @created_by, @created_at)
            `);

          console.log(`➕ Inserted new record for currency_id=${record.currency_id} on ${formattedDate}`);
        }
      }
    }

    await transaction.commit();
    console.log("✅ Exchange rates successfully inserted/updated for the full date range.");
  } catch (error) {
    await transaction.rollback();
    throw new Error(`Error inserting or updating exchange rates: ${error.message}`);
  }
}


// exchangerate.js
static async insertMultiple(fromDate, toDate, records, userId, req) {
  const pool = await getConnection(req);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    for (const record of records) {
      const request = new sql.Request(transaction);
      await request
        .input('currency_id', sql.Int, record.currency_id)
        .input('exchange_rate', sql.Decimal(18,2), record.exchange_rate)
        //.input('from_date', sql.Date, fromDate)
        //.input('to_date', sql.Date, toDate)
        .input('created_by', sql.Int, userId)
        .input('created_at', sql.DateTime, fromDate)
        .query(`
          INSERT INTO ${this.tablename} (currency_id, exchange_rate,  created_by, created_at)
          VALUES (@currency_id, @exchange_rate,  @created_by, @created_at)
        `);
    }

    await transaction.commit();
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}




static async updateMultiple(fromDate, toDate, records, userId, req) {
  const pool = await getConnection(req);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    for (const record of records) {
      const request = new sql.Request(transaction);
      await request
        .input('currency_id', sql.Int, record.currency_id)
        .input('exchange_rate', sql.Decimal(18, 2), record.exchange_rate)
        // .input('from_date', sql.Date, fromDate)
        // .input('to_date', sql.Date, toDate)
        .input('updated_by', sql.Int, userId)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE exchangerates
          SET exchange_rate = @exchange_rate,
            //  
              updated_by = @updated_by,
              updated_at = @updated_at
          WHERE currency_id = @currency_id
        `);
    }

    await transaction.commit();
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}


    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = Exchangerate;
