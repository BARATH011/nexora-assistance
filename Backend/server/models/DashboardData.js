// models/DashboardData.js
// const getConnection = require('../server');
// const sql = require('mssql');

// class DashboardData {

//     static async getTotals(year, req) {
//         console.log("Received Parameters - Year:", year);
//         let pool;
    
//         try {
//             pool = await getConnection(req);
    
//             // Define queries for the current year totals as before
//             const totalJobcardCostPromise = pool.request().query(`
//                 SELECT SUM(total_jobcard_cost) as total 
//                 FROM jobcard 
//                 WHERE YEAR(document_date) = ${year} 
//                 AND status IN ('Open', 'Closed')
//             `);
    
//             const materialExpenseTotalPromise = pool.request().query(`
//                 SELECT SUM(total) as total 
//                 FROM material_issue 
//                 WHERE YEAR(document_date) = ${year} 
//                 AND status IN ('Open', 'Closed')
//             `);
    
//             const poTotalPromise = pool.request().query(`
//                 SELECT SUM(total) as total 
//                 FROM purchase_orders 
//                 WHERE YEAR(order_date) = ${year} 
//                 AND status IN ('Open', 'Closed')
//             `);
    
//             const topSuppliersPromise = pool.request().query(`
//                 SELECT po.vendor_id, bp.name as name, SUM(po.total) as total 
//                 FROM purchase_orders po
//                 JOIN businesspartners bp ON po.vendor_id = bp.id
//                 WHERE YEAR(po.order_date) = ${year} 
//                 AND po.status IN ('Open', 'Closed')
//                 GROUP BY po.vendor_id, bp.name
//                 ORDER BY total DESC
//                 OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY;
//             `);
            
//             const projectTotalsPromise = pool.request().query(`
//                 SELECT po.bp_project_id, bp.name, SUM(po.total) as total
//                 FROM purchase_orders po
//                 JOIN bp_project bp ON po.bp_project_id = bp.id
//                 WHERE YEAR(po.order_date) = ${year} 
//                 AND po.status IN ('Open', 'Closed')
//                 GROUP BY po.bp_project_id, bp.name
//                 ORDER BY total DESC;
//             `);
    
//             // Fetch previous year totals
//             const previousYear = year - 1;
//             const totalJobcardCostPrevPromise = pool.request().query(`
//                 SELECT SUM(total_jobcard_cost) as total 
//                 FROM jobcard 
//                 WHERE YEAR(document_date) = ${previousYear} 
//                 AND status IN ('Open', 'Closed')
//             `);
            
//             const materialExpenseTotalPrevPromise = pool.request().query(`
//                 SELECT SUM(total) as total 
//                 FROM material_issue 
//                 WHERE YEAR(document_date) = ${previousYear} 
//                 AND status IN ('Open', 'Closed')
//             `);
            
//             const poTotalPrevPromise = pool.request().query(`
//                 SELECT SUM(total) as total 
//                 FROM purchase_orders 
//                 WHERE YEAR(order_date) = ${previousYear} 
//                 AND status IN ('Open', 'Closed')
//             `);
    
         
//             const [
//                 totalJobcardCostResult,
//                 materialExpenseTotalResult,
//                 poTotalResult,
//                 topSuppliersResult,
//                 projectTotalsResult,
//                 totalJobcardCostPrevResult,
//                 materialExpenseTotalPrevResult,
//                 poTotalPrevResult
//             ] = await Promise.all([
//                 totalJobcardCostPromise,
//                 materialExpenseTotalPromise,
//                 poTotalPromise,
//                 topSuppliersPromise,
//                 projectTotalsPromise,
//                 totalJobcardCostPrevPromise,
//                 materialExpenseTotalPrevPromise,
//                 poTotalPrevPromise
//             ]);
    
//             // current year totals
//             const totalJobcardCost = totalJobcardCostResult.recordset[0]?.total || 0;
//             const materialExpenseTotal = materialExpenseTotalResult.recordset[0]?.total || 0;
//             const poTotal = poTotalResult.recordset[0]?.total || 0;
    
//             //  previous year totals
//             const totalJobcardCostPrev = totalJobcardCostPrevResult.recordset[0]?.total || 0;
//             const materialExpenseTotalPrev = materialExpenseTotalPrevResult.recordset[0]?.total || 0;
//             const poTotalPrev = poTotalPrevResult.recordset[0]?.total || 0;
    
//             // compare current and previous totals
//             const compareTotals = (current, previous) => {
//                 if (current > previous) return 'up';
//                 if (current < previous) return 'down';
//                 return 'same';
//             };
    
//             // Compare current and previous year totals
//             const totalJobcardCostRise = compareTotals(totalJobcardCost, totalJobcardCostPrev);
//             const materialExpenseTotalRise = compareTotals(materialExpenseTotal, materialExpenseTotalPrev);
//             const poTotalRise = compareTotals(poTotal, poTotalPrev);
    
//             const topSuppliers = topSuppliersResult.recordset;
    
//             const totalTopSuppliersSum = topSuppliers.reduce((sum, supplier) => sum + supplier.total, 0);
    
//             const suppliersWithPercentage = topSuppliers.map(supplier => ({
//                 vendor_id: supplier.vendor_id,
//                 name: supplier.name,
//                 total: supplier.total,
//                 percentage: totalTopSuppliersSum ? ((supplier.total / totalTopSuppliersSum) * 100) : 0
//             }));
    
//             const projectTotals = projectTotalsResult.recordset.map(project => ({
//                 bp_project_id: project.bp_project_id,
//                 name: project.name,
//                 total: project.total
//             }));
    
//             const highestProjectTotal = projectTotals.length > 0 ? Math.max(...projectTotals.map(p => p.total)) : 0;
    
//             const projectTotalsWithPercentage = projectTotals.map(project => ({
//                 bp_project_id: project.bp_project_id,
//                 name: project.name,
//                 total: project.total,
//                 percentage: highestProjectTotal ? ((project.total / highestProjectTotal) * 100) : 0 
//             }));
    
//             return {
//                 totalJobcardCost,
//                 materialExpenseTotal,
//                 poTotal,
//                 topSuppliers: suppliersWithPercentage,
//                 projectTotals: projectTotalsWithPercentage,
//                 totalJobcardCostRise,
//                 materialExpenseTotalRise,
//                 poTotalRise
//             };
//         } catch (error) {
//             console.error(`Error fetching totals: ${error.message}`);
//             throw new Error(`Error fetching totals: ${error.message}`);
//         } finally {
//             if (pool) {
//                 await pool.close(); 
//             }
//         }
//     }

//     static async getTotalsByMonthAndProject(year, month, projectCode, req) {
//         try {
//             const pool = await getConnection(req);
            
//             // Determine month number
//             const monthNumber = month !== 'All' ? month : 0;
//             console.log("monthNumber", monthNumber);
    
//             // Current month queries
//             const totalJobcardCostQuery = `
//                 SELECT SUM(total_jobcard_cost) as total 
//                 FROM jobcard 
//                 WHERE YEAR(document_date) = ${year} 
//                 ${month !== 'All' ? `AND MONTH(document_date) = ${monthNumber}` : ''}
//                 ${projectCode !== 'All' ? `AND project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             const materialExpenseTotalQuery = `
//                 SELECT SUM(total) as total 
//                 FROM material_issue 
//                 WHERE YEAR(document_date) = ${year} 
//                 ${month !== 'All' ? `AND MONTH(document_date) = ${monthNumber}` : ''}
//                 ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             const poTotalQuery = `
//                 SELECT SUM(total) as total 
//                 FROM purchase_orders 
//                 WHERE YEAR(order_date) = ${year} 
//                 ${month !== 'All' ? `AND MONTH(order_date) = ${monthNumber}` : ''}
//                 ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             // Queries for the previous month
//             const previousMonth = monthNumber === 1 ? 12 : monthNumber - 1; // Adjust for December.
//             const previousYear = monthNumber === 1 ? year - 1 : year;
    
//             const totalJobcardCostPrevQuery = `
//                 SELECT SUM(total_jobcard_cost) as total 
//                 FROM jobcard 
//                 WHERE YEAR(document_date) = ${previousYear} 
//                 AND MONTH(document_date) = ${previousMonth}
//                 ${projectCode !== 'All' ? `AND project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             const materialExpenseTotalPrevQuery = `
//                 SELECT SUM(total) as total 
//                 FROM material_issue 
//                 WHERE YEAR(document_date) = ${previousYear} 
//                 AND MONTH(document_date) = ${previousMonth}
//                 ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             const poTotalPrevQuery = `
//                 SELECT SUM(total) as total 
//                 FROM purchase_orders 
//                 WHERE YEAR(order_date) = ${previousYear} 
//                 AND MONTH(order_date) = ${previousMonth}
//                 ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''}
//                 AND status IN ('Open', 'Closed')
//             `;
    
//             const topSuppliersQuery = `
//     SELECT po.vendor_id, bp.name AS name, SUM(po.total) AS total
//     FROM purchase_orders po
//     JOIN businesspartners bp ON po.vendor_id = bp.id
//     WHERE YEAR(po.order_date) = ${year}
//     ${month !== 'All' ? `AND MONTH(po.order_date) = ${monthNumber}` : ''}
//     ${projectCode !== 'All' ? `AND po.bp_project_id = '${projectCode}'` : ''}
//     AND po.status IN ('Open', 'Closed')
//     GROUP BY po.vendor_id, bp.name
//     ORDER BY total DESC
//     OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY;
// `;

    
//             const projectTotalsQuery = `
//                 SELECT po.bp_project_id, bp.name, SUM(po.total) as total
//                 FROM purchase_orders po
//                 JOIN bp_project bp ON po.bp_project_id = bp.id
//                 WHERE YEAR(po.order_date) = ${year}
//                 ${month !== 'All' ? `AND MONTH(po.order_date) = ${monthNumber}` : ''}
//                 ${projectCode !== 'All' ? `AND po.bp_project_id = '${projectCode}'` : ''}
//                 AND po.status IN ('Open', 'Closed')
//                 GROUP BY po.bp_project_id, bp.name
//                 ORDER BY total DESC;
//             `;
    
//             // Execute all queries in parallel including previous month totals
//             const [
//                 totalJobcardCostResult,
//                 materialExpenseTotalResult,
//                 poTotalResult,
//                 totalJobcardCostPrevResult,
//                 materialExpenseTotalPrevResult,
//                 poTotalPrevResult,
//                 topSuppliersResult,
//                 projectTotalsResult,
//             ] = await Promise.all([
//                 pool.request().query(totalJobcardCostQuery),
//                 pool.request().query(materialExpenseTotalQuery),
//                 pool.request().query(poTotalQuery),
//                 pool.request().query(totalJobcardCostPrevQuery),
//                 pool.request().query(materialExpenseTotalPrevQuery),
//                 pool.request().query(poTotalPrevQuery),
//                 pool.request().query(topSuppliersQuery),
//                 pool.request().query(projectTotalsQuery),
//             ]);
    
//             // Calculate current month totals
//             const totalJobcardCost = totalJobcardCostResult.recordset[0]?.total || 0;
//             const materialExpenseTotal = materialExpenseTotalResult.recordset[0]?.total || 0;
//             const poTotal = poTotalResult.recordset[0]?.total || 0;
    
//             // Calculate previous month totals
//             const totalJobcardCostPrev = totalJobcardCostPrevResult.recordset[0]?.total || 0;
//             const materialExpenseTotalPrev = materialExpenseTotalPrevResult.recordset[0]?.total || 0;
//             const poTotalPrev = poTotalPrevResult.recordset[0]?.total || 0;
    
//             // Function to compare current and previous totals
//             const compareTotals = (current, previous) => {
//                 if (current > previous) return 'up';
//                 if (current < previous) return 'down';
//                 return 'same';
//             };
    
//             // Compare current and previous month totals
//             const totalJobcardCostRise = compareTotals(totalJobcardCost, totalJobcardCostPrev);
//             const materialExpenseTotalRise = compareTotals(materialExpenseTotal, materialExpenseTotalPrev);
//             const poTotalRise = compareTotals(poTotal, poTotalPrev);
    
//             const topSuppliers = topSuppliersResult.recordset;
//             const totalTopSuppliersSum = topSuppliers.reduce((sum, supplier) => sum + supplier.total, 0);
    
//             const suppliersWithPercentage = topSuppliers.map(supplier => ({
//                 vendor_id: supplier.vendor_id,
//                 name: supplier.name,
//                 total: supplier.total,
//                 percentage: totalTopSuppliersSum ? ((supplier.total / totalTopSuppliersSum) * 100) : 0,
//             }));
    
//             const projectTotals = projectTotalsResult.recordset.map(project => ({
//                 bp_project_id: project.bp_project_id,
//                 name: project.name,
//                 total: project.total,
//             }));
    
//             const highestProjectTotal = projectTotals.length > 0 ? Math.max(...projectTotals.map(p => p.total)) : 0;
    
//             const projectTotalsWithPercentage = projectTotals.map(project => ({
//                 bp_project_id: project.bp_project_id,
//                 name: project.name,
//                 total: project.total,
//                 percentage: highestProjectTotal ? ((project.total / highestProjectTotal) * 100) : 0,
//             }));
    
//             return {
//                 totalJobcardCost: totalJobcardCost,
//                 materialExpenseTotal: materialExpenseTotal,
//                 poTotal: poTotal,
//                 totalJobcardCostRise: totalJobcardCostRise,
//                 materialExpenseTotalRise: materialExpenseTotalRise,
//                 poTotalRise: poTotalRise,
//                 topSuppliers: suppliersWithPercentage,
//                 projectTotals: projectTotalsWithPercentage,
//             };
//         } catch (error) {
//             throw new Error(`Error fetching totals by month and project: ${error.message}`);
//         }
//     }
// }

// module.exports = DashboardData;




const getConnection = require('../server');
const sql = require('mssql');

class DashboardData {

    static async getTotals(year, req) {
        console.log("Received Parameters - Year:", year);
        let pool;

        try {
            pool = await getConnection(req);

            const previousYear = year - 1;
            const currentMonth = new Date().getMonth() + 1;

            const queries = [
                `SELECT SUM(total_jobcard_cost) as total FROM jobcard WHERE YEAR(document_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM material_issue WHERE YEAR(document_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total, COUNT(*) as count FROM purchase_orders WHERE YEAR(order_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT po.vendor_id, bp.name as name, SUM(po.total) as total FROM purchase_orders po JOIN businesspartners bp ON po.vendor_id = bp.id WHERE YEAR(po.order_date) = ${year} AND po.status IN ('Open', 'Closed') GROUP BY po.vendor_id, bp.name ORDER BY total DESC OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY`,
                `SELECT po.bp_project_id, bp.name, SUM(po.total) as total FROM purchase_orders po JOIN bp_project bp ON po.bp_project_id = bp.id WHERE YEAR(po.order_date) = ${year} AND po.status IN ('Open', 'Closed') GROUP BY po.bp_project_id, bp.name ORDER BY total DESC`,
                `SELECT SUM(total_jobcard_cost) as total FROM jobcard WHERE YEAR(document_date) = ${previousYear} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM material_issue WHERE YEAR(document_date) = ${previousYear} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM purchase_orders WHERE YEAR(order_date) = ${previousYear} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total, COUNT(*) as count FROM purchase_orders WHERE YEAR(order_date) = ${year} AND MONTH(order_date) = ${currentMonth} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM material_issue WHERE YEAR(document_date) = ${year} AND MONTH(document_date) = ${currentMonth} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total_jobcard_cost) as total FROM jobcard WHERE YEAR(document_date) = ${year} AND MONTH(document_date) = ${currentMonth} AND status IN ('Open', 'Closed')`,
                // Purchase Consolidate Report (pi & pcm)
                `SELECT SUM(ISNULL(CAST(pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pi.id) as count FROM purchase_invoice pi WHERE YEAR(pi.invoice_date) = ${year} AND ISNULL(pi.is_active, 1) = 1 AND ISNULL(pi.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pcm.total * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pcm.id) as count FROM purchase_creditmemo pcm WHERE YEAR(pcm.credit_date) = ${year} AND ISNULL(pcm.is_active, 1) = 1 AND ISNULL(pcm.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pi.id) as count FROM purchase_invoice pi WHERE YEAR(pi.invoice_date) = ${year} AND MONTH(pi.invoice_date) = ${currentMonth} AND ISNULL(pi.is_active, 1) = 1 AND ISNULL(pi.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pcm.total * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pcm.id) as count FROM purchase_creditmemo pcm WHERE YEAR(pcm.credit_date) = ${year} AND MONTH(pcm.credit_date) = ${currentMonth} AND ISNULL(pcm.is_active, 1) = 1 AND ISNULL(pcm.status, '') <> 'Cancelled'`,
                // Sales Enquiry (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_enquiry WHERE YEAR(enquiry_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_enquiry WHERE YEAR(enquiry_date) = ${year} AND MONTH(enquiry_date) = ${currentMonth} AND status IN ('Open', 'Closed')`,
                // Sales Quotation (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_quotation WHERE YEAR(quotation_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_quotation WHERE YEAR(quotation_date) = ${year} AND MONTH(quotation_date) = ${currentMonth} AND status IN ('Open', 'Closed')`,
                // Sales Orders (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_orders WHERE YEAR(order_date) = ${year} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_orders WHERE YEAR(order_date) = ${year} AND MONTH(order_date) = ${currentMonth} AND status IN ('Open', 'Closed')`
            ];

            const results = await Promise.all(queries.map(query => pool.request().query(query)));

            const [
                totalJobcardCostResult,
                materialExpenseTotalResult,
                poTotalResult,
                topSuppliersResult,
                projectTotalsResult,
                totalJobcardCostPrevResult,
                materialExpenseTotalPrevResult,
                poTotalPrevResult,
                monthlyPoResult,
                monthlyMaterialExpenseResult,
                monthlyJobcardCostResult,
                yearlyPurInvResult,
                yearlyPurCreditResult,
                monthlyPurInvResult,
                monthlyPurCreditResult,
                yearlyEnquiryResult,
                monthlyEnquiryResult,
                yearlyQuotationResult,
                monthlyQuotationResult,
                yearlyOrderResult,
                monthlyOrderResult
            ] = results;

            const extractTotal = res => res.recordset[0]?.total || 0;
            const extractCount = res => res.recordset[0]?.count || 0;
            const extractField = (res, field) => res?.recordset[0]?.[field] || 0;

            const totalJobcardCost = extractTotal(totalJobcardCostResult);
            const materialExpenseTotal = extractTotal(materialExpenseTotalResult);
            const poTotal = extractTotal(poTotalResult);

            const yearlyPoTotal = poTotal;
            const yearlyPoCount = extractCount(poTotalResult);
            const monthlyPoTotal = extractTotal(monthlyPoResult);
            const monthlyPoCount = extractCount(monthlyPoResult);

            const yearlyMaterialExpense = materialExpenseTotal;
            const monthlyMaterialExpense = extractTotal(monthlyMaterialExpenseResult);

            const yearlyJobcardCost = totalJobcardCost;
            const monthlyJobcardCost = extractTotal(monthlyJobcardCostResult);

            // Purchase Consolidate Report metrics
            const yearlyPurInvTotal = extractTotal(yearlyPurInvResult);
            const yearlyPurInvCount = extractCount(yearlyPurInvResult);
            const yearlyPurCreditTotal = extractTotal(yearlyPurCreditResult);
            const yearlyNetPurchase = Math.max(0, yearlyPurInvTotal - yearlyPurCreditTotal);

            const monthlyPurInvTotal = extractTotal(monthlyPurInvResult);
            const monthlyPurInvCount = extractCount(monthlyPurInvResult);
            const monthlyPurCreditTotal = extractTotal(monthlyPurCreditResult);
            const monthlyNetPurchase = Math.max(0, monthlyPurInvTotal - monthlyPurCreditTotal);

            // Sales Enquiry metrics (Open & Closed)
            const yearlyTotalEnquiryCount = extractField(yearlyEnquiryResult, 'total_count');
            const yearlyTotalEnquiryValue = extractField(yearlyEnquiryResult, 'total_value');
            const yearlyClosedEnquiryCount = extractField(yearlyEnquiryResult, 'closed_count');
            const yearlyClosedEnquiryValue = extractField(yearlyEnquiryResult, 'closed_value');

            const monthlyTotalEnquiryCount = extractField(monthlyEnquiryResult, 'total_count');
            const monthlyTotalEnquiryValue = extractField(monthlyEnquiryResult, 'total_value');
            const monthlyClosedEnquiryCount = extractField(monthlyEnquiryResult, 'closed_count');
            const monthlyClosedEnquiryValue = extractField(monthlyEnquiryResult, 'closed_value');

            // Sales Quotation metrics (Open & Closed)
            const yearlyTotalQuotationCount = extractField(yearlyQuotationResult, 'total_count');
            const yearlyTotalQuotationValue = extractField(yearlyQuotationResult, 'total_value');
            const yearlyClosedQuotationCount = extractField(yearlyQuotationResult, 'closed_count');
            const yearlyClosedQuotationValue = extractField(yearlyQuotationResult, 'closed_value');

            const monthlyTotalQuotationCount = extractField(monthlyQuotationResult, 'total_count');
            const monthlyTotalQuotationValue = extractField(monthlyQuotationResult, 'total_value');
            const monthlyClosedQuotationCount = extractField(monthlyQuotationResult, 'closed_count');
            const monthlyClosedQuotationValue = extractField(monthlyQuotationResult, 'closed_value');

            // Sales Orders metrics (Open & Closed)
            const yearlyTotalOrderCount = extractField(yearlyOrderResult, 'total_count');
            const yearlyTotalOrderValue = extractField(yearlyOrderResult, 'total_value');
            const yearlyClosedOrderCount = extractField(yearlyOrderResult, 'closed_count');
            const yearlyClosedOrderValue = extractField(yearlyOrderResult, 'closed_value');

            const monthlyTotalOrderCount = extractField(monthlyOrderResult, 'total_count');
            const monthlyTotalOrderValue = extractField(monthlyOrderResult, 'total_value');
            const monthlyClosedOrderCount = extractField(monthlyOrderResult, 'closed_count');
            const monthlyClosedOrderValue = extractField(monthlyOrderResult, 'closed_value');

            const totalJobcardCostPrev = extractTotal(totalJobcardCostPrevResult);
            const materialExpenseTotalPrev = extractTotal(materialExpenseTotalPrevResult);
            const poTotalPrev = extractTotal(poTotalPrevResult);

            const compareTotals = (current, previous) => current > previous ? 'up' : current < previous ? 'down' : 'same';

            const totalJobcardCostRise = compareTotals(totalJobcardCost, totalJobcardCostPrev);
            const materialExpenseTotalRise = compareTotals(materialExpenseTotal, materialExpenseTotalPrev);
            const poTotalRise = compareTotals(poTotal, poTotalPrev);

            const topSuppliers = topSuppliersResult.recordset;
            const totalTopSuppliersSum = topSuppliers.reduce((sum, supplier) => sum + supplier.total, 0);

            const suppliersWithPercentage = topSuppliers.map(supplier => ({
                vendor_id: supplier.vendor_id,
                name: supplier.name,
                total: supplier.total,
                percentage: totalTopSuppliersSum ? ((supplier.total / totalTopSuppliersSum) * 100) : 0
            }));

            const projectTotals = projectTotalsResult.recordset.map(project => ({
                bp_project_id: project.bp_project_id,
                name: project.name,
                total: project.total
            }));

            const highestProjectTotal = Math.max(...projectTotals.map(p => p.total), 0);

            const projectTotalsWithPercentage = projectTotals.map(project => ({
                ...project,
                percentage: highestProjectTotal ? ((project.total / highestProjectTotal) * 100) : 0 
            }));

            return {
                totalJobcardCost,
                materialExpenseTotal,
                poTotal,
                topSuppliers: suppliersWithPercentage,
                projectTotals: projectTotalsWithPercentage,
                totalJobcardCostRise,
                materialExpenseTotalRise,
                poTotalRise,
                yearly_po_total: yearlyPoTotal,
                yearly_po_count: yearlyPoCount,
                monthly_po_total: monthlyPoTotal,
                monthly_po_count: monthlyPoCount,
                yearly_material_expense: yearlyMaterialExpense,
                monthly_material_expense: monthlyMaterialExpense,
                yearly_jobcard_cost: yearlyJobcardCost,
                monthly_jobcard_cost: monthlyJobcardCost,
                // Purchase Consolidate Report
                yearly_purchase_invoice_total: yearlyPurInvTotal,
                yearly_net_purchase: yearlyNetPurchase,
                yearly_invoice_count: yearlyPurInvCount,
                monthly_purchase_invoice_total: monthlyPurInvTotal,
                monthly_net_purchase: monthlyNetPurchase,
                monthly_invoice_count: monthlyPurInvCount,
                // Sales Enquiry (Open & Closed)
                yearly_total_enquiry_count: yearlyTotalEnquiryCount,
                yearly_total_enquiry_value: yearlyTotalEnquiryValue,
                yearly_closed_enquiry_count: yearlyClosedEnquiryCount,
                yearly_closed_enquiry_value: yearlyClosedEnquiryValue,
                monthly_total_enquiry_count: monthlyTotalEnquiryCount,
                monthly_total_enquiry_value: monthlyTotalEnquiryValue,
                monthly_closed_enquiry_count: monthlyClosedEnquiryCount,
                monthly_closed_enquiry_value: monthlyClosedEnquiryValue,
                yearly_enquiry_total: yearlyTotalEnquiryValue,
                yearly_enquiry_count: yearlyTotalEnquiryCount,
                monthly_enquiry_total: monthlyTotalEnquiryValue,
                monthly_enquiry_count: monthlyTotalEnquiryCount,
                // Sales Quotation (Open & Closed)
                yearly_total_quotation_count: yearlyTotalQuotationCount,
                yearly_total_quotation_value: yearlyTotalQuotationValue,
                yearly_closed_quotation_count: yearlyClosedQuotationCount,
                yearly_closed_quotation_value: yearlyClosedQuotationValue,
                monthly_total_quotation_count: monthlyTotalQuotationCount,
                monthly_total_quotation_value: monthlyTotalQuotationValue,
                monthly_closed_quotation_count: monthlyClosedQuotationCount,
                monthly_closed_quotation_value: monthlyClosedQuotationValue,
                yearly_quotation_total: yearlyTotalQuotationValue,
                yearly_quotation_count: yearlyTotalQuotationCount,
                monthly_quotation_total: monthlyTotalQuotationValue,
                monthly_quotation_count: monthlyTotalQuotationCount,
                // Sales Orders (Open & Closed)
                yearly_total_order_count: yearlyTotalOrderCount,
                yearly_total_order_value: yearlyTotalOrderValue,
                yearly_closed_order_count: yearlyClosedOrderCount,
                yearly_closed_order_value: yearlyClosedOrderValue,
                monthly_total_order_count: monthlyTotalOrderCount,
                monthly_total_order_value: monthlyTotalOrderValue,
                monthly_closed_order_count: monthlyClosedOrderCount,
                monthly_closed_order_value: monthlyClosedOrderValue
            };
        } catch (error) {
            console.error(`Error fetching totals: ${error.message}`);
            throw new Error(`Error fetching totals: ${error.message}`);
        } finally {
            if (pool) await pool.close();
        }
    }

    static async getTotalsByMonthAndProject(year, month, projectCode, req) {
        let pool;
        try {
            pool = await getConnection(req);
            const monthNumber = month !== 'All' ? parseInt(month) : 0;
            const activeMonth = month !== 'All' ? parseInt(month) : (new Date().getMonth() + 1);

            const previousMonth = monthNumber === 1 ? 12 : monthNumber - 1;
            const previousYear = monthNumber === 1 ? year - 1 : year;

            const buildQuery = (table, field, yearVal, monthVal, projectField) => `
                SELECT SUM(${field}) as total
                FROM ${table}
                WHERE YEAR(document_date) = ${yearVal}
                ${month !== 'All' ? `AND MONTH(document_date) = ${monthVal}` : ''}
                ${projectCode !== 'All' ? `AND ${projectField} = '${projectCode}'` : ''}
                AND status IN ('Open', 'Closed')
            `;

            const buildOrderQuery = (table, joinTable, joinCondition, groupField, nameField, yearVal, dateField) => `
                SELECT ${groupField}, ${nameField} as name, SUM(${table}.total) as total
                FROM ${table}
                JOIN ${joinTable} ON ${joinCondition}
                WHERE YEAR(${table}.${dateField}) = ${yearVal}
                ${month !== 'All' ? `AND MONTH(${table}.${dateField}) = ${monthNumber}` : ''}
                ${projectCode !== 'All' ? `AND ${table}.bp_project_id = '${projectCode}'` : ''}
                AND ${table}.status IN ('Open', 'Closed')
                GROUP BY ${groupField}, ${nameField}
                ORDER BY total DESC
                ${table === 'purchase_orders' ? 'OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY' : ''};
            `;

            const queries = [
                buildQuery('jobcard', 'total_jobcard_cost', year, monthNumber, 'project_id'),
                buildQuery('material_issue', 'total', year, monthNumber, 'bp_project_id'),
                buildQuery('purchase_orders', 'total', year, monthNumber, 'bp_project_id').replace(/document_date/g, 'order_date'),
                buildQuery('jobcard', 'total_jobcard_cost', previousYear, previousMonth, 'project_id'),
                buildQuery('material_issue', 'total', previousYear, previousMonth, 'bp_project_id'),
                buildQuery('purchase_orders', 'total', previousYear, previousMonth, 'bp_project_id').replace(/document_date/g, 'order_date'),
                buildOrderQuery('purchase_orders', 'businesspartners', 'purchase_orders.vendor_id = businesspartners.id', 'purchase_orders.vendor_id', 'businesspartners.name', year, 'order_date'),
                buildOrderQuery('purchase_orders', 'bp_project', 'purchase_orders.bp_project_id = bp_project.id', 'purchase_orders.bp_project_id', 'bp_project.name', year, 'order_date'),

                `SELECT SUM(total) as total, COUNT(*) as count FROM purchase_orders WHERE YEAR(order_date) = ${year} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total, COUNT(*) as count FROM purchase_orders WHERE YEAR(order_date) = ${year} AND MONTH(order_date) = ${activeMonth} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM material_issue WHERE YEAR(document_date) = ${year} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total) as total FROM material_issue WHERE YEAR(document_date) = ${year} AND MONTH(document_date) = ${activeMonth} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total_jobcard_cost) as total FROM jobcard WHERE YEAR(document_date) = ${year} ${projectCode !== 'All' ? `AND project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT SUM(total_jobcard_cost) as total FROM jobcard WHERE YEAR(document_date) = ${year} AND MONTH(document_date) = ${activeMonth} ${projectCode !== 'All' ? `AND project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,

                // Purchase Consolidate Report (pi & pcm)
                `SELECT SUM(ISNULL(CAST(pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pi.id) as count FROM purchase_invoice pi WHERE YEAR(pi.invoice_date) = ${year} ${projectCode !== 'All' ? `AND pi.bp_project_id = '${projectCode}'` : ''} AND ISNULL(pi.is_active, 1) = 1 AND ISNULL(pi.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pcm.total * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pcm.id) as count FROM purchase_creditmemo pcm WHERE YEAR(pcm.credit_date) = ${year} ${projectCode !== 'All' ? `AND pcm.bp_project_id = '${projectCode}'` : ''} AND ISNULL(pcm.is_active, 1) = 1 AND ISNULL(pcm.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pi.id) as count FROM purchase_invoice pi WHERE YEAR(pi.invoice_date) = ${year} AND MONTH(pi.invoice_date) = ${activeMonth} ${projectCode !== 'All' ? `AND pi.bp_project_id = '${projectCode}'` : ''} AND ISNULL(pi.is_active, 1) = 1 AND ISNULL(pi.status, '') <> 'Cancelled'`,
                `SELECT SUM(ISNULL(CAST(pcm.total * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0)) as total, COUNT(DISTINCT pcm.id) as count FROM purchase_creditmemo pcm WHERE YEAR(pcm.credit_date) = ${year} AND MONTH(pcm.credit_date) = ${activeMonth} ${projectCode !== 'All' ? `AND pcm.bp_project_id = '${projectCode}'` : ''} AND ISNULL(pcm.is_active, 1) = 1 AND ISNULL(pcm.status, '') <> 'Cancelled'`,

                // Sales Enquiry (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_enquiry WHERE YEAR(enquiry_date) = ${year} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_enquiry WHERE YEAR(enquiry_date) = ${year} AND MONTH(enquiry_date) = ${activeMonth} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,

                // Sales Quotation (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_quotation WHERE YEAR(quotation_date) = ${year} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_quotation WHERE YEAR(quotation_date) = ${year} AND MONTH(quotation_date) = ${activeMonth} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,

                // Sales Orders (Open & Closed)
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_orders WHERE YEAR(order_date) = ${year} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`,
                `SELECT COUNT(*) as total_count, SUM(ISNULL(total, 0)) as total_value, COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_count, SUM(CASE WHEN status = 'Closed' THEN ISNULL(total, 0) ELSE 0 END) as closed_value FROM sales_orders WHERE YEAR(order_date) = ${year} AND MONTH(order_date) = ${activeMonth} ${projectCode !== 'All' ? `AND bp_project_id = '${projectCode}'` : ''} AND status IN ('Open', 'Closed')`
            ];

            const results = await Promise.all(queries.map(q => pool.request().query(q)));

            const [
                totalJobcardCostResult,
                materialExpenseTotalResult,
                poTotalResult,
                totalJobcardCostPrevResult,
                materialExpenseTotalPrevResult,
                poTotalPrevResult,
                topSuppliersResult,
                projectTotalsResult,
                yearlyPoResult,
                monthlyPoResult,
                yearlyMaterialResult,
                monthlyMaterialResult,
                yearlyJobcardResult,
                monthlyJobcardResult,
                yearlyPurInvResult,
                yearlyPurCreditResult,
                monthlyPurInvResult,
                monthlyPurCreditResult,
                yearlyEnquiryResult,
                monthlyEnquiryResult,
                yearlyQuotationResult,
                monthlyQuotationResult,
                yearlyOrderResult,
                monthlyOrderResult
            ] = results;

            const extractTotal = res => res.recordset[0]?.total || 0;
            const extractCount = res => res.recordset[0]?.count || 0;
            const extractField = (res, field) => res?.recordset[0]?.[field] || 0;

            const totalJobcardCost = extractTotal(totalJobcardCostResult);
            const materialExpenseTotal = extractTotal(materialExpenseTotalResult);
            const poTotal = extractTotal(poTotalResult);

            const yearlyPoTotal = extractTotal(yearlyPoResult);
            const yearlyPoCount = extractCount(yearlyPoResult);
            const monthlyPoTotal = extractTotal(monthlyPoResult);
            const monthlyPoCount = extractCount(monthlyPoResult);

            const yearlyMaterialExpense = extractTotal(yearlyMaterialResult);
            const monthlyMaterialExpense = extractTotal(monthlyMaterialResult);

            const yearlyJobcardCost = extractTotal(yearlyJobcardResult);
            const monthlyJobcardCost = extractTotal(monthlyJobcardResult);

            // Purchase Consolidate Report metrics
            const yearlyPurInvTotal = extractTotal(yearlyPurInvResult);
            const yearlyPurInvCount = extractCount(yearlyPurInvResult);
            const yearlyPurCreditTotal = extractTotal(yearlyPurCreditResult);
            const yearlyNetPurchase = Math.max(0, yearlyPurInvTotal - yearlyPurCreditTotal);

            const monthlyPurInvTotal = extractTotal(monthlyPurInvResult);
            const monthlyPurInvCount = extractCount(monthlyPurInvResult);
            const monthlyPurCreditTotal = extractTotal(monthlyPurCreditResult);
            const monthlyNetPurchase = Math.max(0, monthlyPurInvTotal - monthlyPurCreditTotal);

            // Sales Enquiry metrics (Open & Closed)
            const yearlyTotalEnquiryCount = extractField(yearlyEnquiryResult, 'total_count');
            const yearlyTotalEnquiryValue = extractField(yearlyEnquiryResult, 'total_value');
            const yearlyClosedEnquiryCount = extractField(yearlyEnquiryResult, 'closed_count');
            const yearlyClosedEnquiryValue = extractField(yearlyEnquiryResult, 'closed_value');

            const monthlyTotalEnquiryCount = extractField(monthlyEnquiryResult, 'total_count');
            const monthlyTotalEnquiryValue = extractField(monthlyEnquiryResult, 'total_value');
            const monthlyClosedEnquiryCount = extractField(monthlyEnquiryResult, 'closed_count');
            const monthlyClosedEnquiryValue = extractField(monthlyEnquiryResult, 'closed_value');

            // Sales Quotation metrics (Open & Closed)
            const yearlyTotalQuotationCount = extractField(yearlyQuotationResult, 'total_count');
            const yearlyTotalQuotationValue = extractField(yearlyQuotationResult, 'total_value');
            const yearlyClosedQuotationCount = extractField(yearlyQuotationResult, 'closed_count');
            const yearlyClosedQuotationValue = extractField(yearlyQuotationResult, 'closed_value');

            const monthlyTotalQuotationCount = extractField(monthlyQuotationResult, 'total_count');
            const monthlyTotalQuotationValue = extractField(monthlyQuotationResult, 'total_value');
            const monthlyClosedQuotationCount = extractField(monthlyQuotationResult, 'closed_count');
            const monthlyClosedQuotationValue = extractField(monthlyQuotationResult, 'closed_value');

            // Sales Orders metrics (Open & Closed)
            const yearlyTotalOrderCount = extractField(yearlyOrderResult, 'total_count');
            const yearlyTotalOrderValue = extractField(yearlyOrderResult, 'total_value');
            const yearlyClosedOrderCount = extractField(yearlyOrderResult, 'closed_count');
            const yearlyClosedOrderValue = extractField(yearlyOrderResult, 'closed_value');

            const monthlyTotalOrderCount = extractField(monthlyOrderResult, 'total_count');
            const monthlyTotalOrderValue = extractField(monthlyOrderResult, 'total_value');
            const monthlyClosedOrderCount = extractField(monthlyOrderResult, 'closed_count');
            const monthlyClosedOrderValue = extractField(monthlyOrderResult, 'closed_value');

            const totalJobcardCostPrev = extractTotal(totalJobcardCostPrevResult);
            const materialExpenseTotalPrev = extractTotal(materialExpenseTotalPrevResult);
            const poTotalPrev = extractTotal(poTotalPrevResult);

            const compareTotals = (current, previous) => current > previous ? 'up' : current < previous ? 'down' : 'same';

            const totalJobcardCostRise = compareTotals(totalJobcardCost, totalJobcardCostPrev);
            const materialExpenseTotalRise = compareTotals(materialExpenseTotal, materialExpenseTotalPrev);
            const poTotalRise = compareTotals(poTotal, poTotalPrev);

            const topSuppliers = topSuppliersResult.recordset;
            const totalTopSuppliersSum = topSuppliers.reduce((sum, supplier) => sum + supplier.total, 0);

            const suppliersWithPercentage = topSuppliers.map(supplier => ({
                vendor_id: supplier.vendor_id,
                name: supplier.name,
                total: supplier.total,
                percentage: totalTopSuppliersSum ? ((supplier.total / totalTopSuppliersSum) * 100) : 0,
            }));

            const projectTotals = projectTotalsResult.recordset.map(project => ({
                bp_project_id: project.bp_project_id,
                name: project.name,
                total: project.total,
            }));

            const highestProjectTotal = Math.max(...projectTotals.map(p => p.total), 0);

            const projectTotalsWithPercentage = projectTotals.map(project => ({
                ...project,
                percentage: highestProjectTotal ? ((project.total / highestProjectTotal) * 100) : 0,
            }));

            return {
                totalJobcardCost,
                materialExpenseTotal,
                poTotal,
                totalJobcardCostRise,
                materialExpenseTotalRise,
                poTotalRise,
                topSuppliers: suppliersWithPercentage,
                projectTotals: projectTotalsWithPercentage,
                yearly_po_total: yearlyPoTotal,
                yearly_po_count: yearlyPoCount,
                monthly_po_total: monthlyPoTotal,
                monthly_po_count: monthlyPoCount,
                yearly_material_expense: yearlyMaterialExpense,
                monthly_material_expense: monthlyMaterialExpense,
                yearly_jobcard_cost: yearlyJobcardCost,
                monthly_jobcard_cost: monthlyJobcardCost,
                // Purchase Consolidate Report
                yearly_purchase_invoice_total: yearlyPurInvTotal,
                yearly_net_purchase: yearlyNetPurchase,
                yearly_invoice_count: yearlyPurInvCount,
                monthly_purchase_invoice_total: monthlyPurInvTotal,
                monthly_net_purchase: monthlyNetPurchase,
                monthly_invoice_count: monthlyPurInvCount,
                // Sales Enquiry (Open & Closed)
                yearly_total_enquiry_count: yearlyTotalEnquiryCount,
                yearly_total_enquiry_value: yearlyTotalEnquiryValue,
                yearly_closed_enquiry_count: yearlyClosedEnquiryCount,
                yearly_closed_enquiry_value: yearlyClosedEnquiryValue,
                monthly_total_enquiry_count: monthlyTotalEnquiryCount,
                monthly_total_enquiry_value: monthlyTotalEnquiryValue,
                monthly_closed_enquiry_count: monthlyClosedEnquiryCount,
                monthly_closed_enquiry_value: monthlyClosedEnquiryValue,
                yearly_enquiry_total: yearlyTotalEnquiryValue,
                yearly_enquiry_count: yearlyTotalEnquiryCount,
                monthly_enquiry_total: monthlyTotalEnquiryValue,
                monthly_enquiry_count: monthlyTotalEnquiryCount,
                // Sales Quotation (Open & Closed)
                yearly_total_quotation_count: yearlyTotalQuotationCount,
                yearly_total_quotation_value: yearlyTotalQuotationValue,
                yearly_closed_quotation_count: yearlyClosedQuotationCount,
                yearly_closed_quotation_value: yearlyClosedQuotationValue,
                monthly_total_quotation_count: monthlyTotalQuotationCount,
                monthly_total_quotation_value: monthlyTotalQuotationValue,
                monthly_closed_quotation_count: monthlyClosedQuotationCount,
                monthly_closed_quotation_value: monthlyClosedQuotationValue,
                yearly_quotation_total: yearlyTotalQuotationValue,
                yearly_quotation_count: yearlyTotalQuotationCount,
                monthly_quotation_total: monthlyTotalQuotationValue,
                monthly_quotation_count: monthlyTotalQuotationCount,
                // Sales Orders (Open & Closed)
                yearly_total_order_count: yearlyTotalOrderCount,
                yearly_total_order_value: yearlyTotalOrderValue,
                yearly_closed_order_count: yearlyClosedOrderCount,
                yearly_closed_order_value: yearlyClosedOrderValue,
                monthly_total_order_count: monthlyTotalOrderCount,
                monthly_total_order_value: monthlyTotalOrderValue,
                monthly_closed_order_count: monthlyClosedOrderCount,
                monthly_closed_order_value: monthlyClosedOrderValue
            };
        } catch (error) {
            throw new Error(`Error fetching totals by month and project: ${error.message}`);
        } finally {
            if (pool) await pool.close();
        }
    }

    static async getUserNamedTopBoxes({ year, month, projectCode, userId, userEmpId, req }) {
        let pool;
        try {
            pool = await getConnection(req);
            const monthNumber = month !== 'All' ? parseInt(month, 10) : 0;
            const activeMonth = month !== 'All' ? parseInt(month, 10) : (new Date().getMonth() + 1);

            const enqCond = userEmpId
                ? `(se.sales_emp_id = ${userEmpId} OR se.executive_id = ${userEmpId} OR se.created_by = ${userId})`
                : `se.created_by = ${userId}`;
            const quotCond = userEmpId
                ? `(sq.sales_emp_id = ${userEmpId} OR sq.created_by = ${userId})`
                : `sq.created_by = ${userId}`;
            const ordCond = userEmpId
                ? `(so.sales_emp_id = ${userEmpId} OR so.created_by = ${userId})`
                : `so.created_by = ${userId}`;

            const queries = [
                // 0: Yearly Enquiry
                `SELECT COUNT(*) as total_count, SUM(ISNULL(se.total, 0)) as total_value,
                        COUNT(CASE WHEN se.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN se.status = 'Closed' THEN ISNULL(se.total, 0) ELSE 0 END) as closed_value
                 FROM sales_enquiry se
                 WHERE YEAR(se.enquiry_date) = ${year}
                   ${projectCode !== 'All' ? `AND se.bp_project_id = '${projectCode}'` : ''}
                   AND se.status IN ('Open', 'Closed')
                   AND ${enqCond}`,

                // 1: Monthly Enquiry
                `SELECT COUNT(*) as total_count, SUM(ISNULL(se.total, 0)) as total_value,
                        COUNT(CASE WHEN se.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN se.status = 'Closed' THEN ISNULL(se.total, 0) ELSE 0 END) as closed_value
                 FROM sales_enquiry se
                 WHERE YEAR(se.enquiry_date) = ${year}
                   AND MONTH(se.enquiry_date) = ${activeMonth}
                   ${projectCode !== 'All' ? `AND se.bp_project_id = '${projectCode}'` : ''}
                   AND se.status IN ('Open', 'Closed')
                   AND ${enqCond}`,

                // 2: Yearly Quotation
                `SELECT COUNT(*) as total_count, SUM(ISNULL(sq.total, 0)) as total_value,
                        COUNT(CASE WHEN sq.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN sq.status = 'Closed' THEN ISNULL(sq.total, 0) ELSE 0 END) as closed_value
                 FROM sales_quotation sq
                 WHERE YEAR(sq.quotation_date) = ${year}
                   ${projectCode !== 'All' ? `AND sq.bp_project_id = '${projectCode}'` : ''}
                   AND sq.status IN ('Open', 'Closed')
                   AND ${quotCond}`,

                // 3: Monthly Quotation
                `SELECT COUNT(*) as total_count, SUM(ISNULL(sq.total, 0)) as total_value,
                        COUNT(CASE WHEN sq.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN sq.status = 'Closed' THEN ISNULL(sq.total, 0) ELSE 0 END) as closed_value
                 FROM sales_quotation sq
                 WHERE YEAR(sq.quotation_date) = ${year}
                   AND MONTH(sq.quotation_date) = ${activeMonth}
                   ${projectCode !== 'All' ? `AND sq.bp_project_id = '${projectCode}'` : ''}
                   AND sq.status IN ('Open', 'Closed')
                   AND ${quotCond}`,

                // 4: Yearly Order
                `SELECT COUNT(*) as total_count, SUM(ISNULL(so.total, 0)) as total_value,
                        COUNT(CASE WHEN so.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN so.status = 'Closed' THEN ISNULL(so.total, 0) ELSE 0 END) as closed_value
                 FROM sales_orders so
                 WHERE YEAR(so.order_date) = ${year}
                   ${projectCode !== 'All' ? `AND so.bp_project_id = '${projectCode}'` : ''}
                   AND so.status IN ('Open', 'Closed')
                   AND ${ordCond}`,

                // 5: Monthly Order
                `SELECT COUNT(*) as total_count, SUM(ISNULL(so.total, 0)) as total_value,
                        COUNT(CASE WHEN so.status = 'Closed' THEN 1 END) as closed_count,
                        SUM(CASE WHEN so.status = 'Closed' THEN ISNULL(so.total, 0) ELSE 0 END) as closed_value
                 FROM sales_orders so
                 WHERE YEAR(so.order_date) = ${year}
                   AND MONTH(so.order_date) = ${activeMonth}
                   ${projectCode !== 'All' ? `AND so.bp_project_id = '${projectCode}'` : ''}
                   AND so.status IN ('Open', 'Closed')
                   AND ${ordCond}`
            ];

            const results = await Promise.all(queries.map(q => pool.request().query(q)));
            const extractField = (res, field) => res?.recordset[0]?.[field] || 0;

            // Target and Achieved logic for the employee
            let yearlyTarget = 0;
            let monthlyTarget = 0;
            let yearlyAchieved = 0;
            let monthlyAchieved = 0;

            if (userEmpId) {
                try {
                    const fyStart = `${year}-04-01`;
                    const fyEnd = `${year + 1}-03-31`;
                    const fyString = `${year}-${year + 1}`;
                    const yearStr = String(year);

                    const tReq = pool.request();
                    tReq.input('targetEmpId', sql.Int, userEmpId);
                    tReq.input('fyString', sql.VarChar, fyString);
                    tReq.input('yearStr', sql.VarChar, yearStr);
                    tReq.input('yearPattern', sql.VarChar, `%${yearStr}%`);
                    const tRes = await tReq.query(`
                        SELECT et.annual_target, et.monthly_target,
                               et.apr_target, et.may_target, et.jun_target, et.jul_target,
                               et.aug_target, et.sep_target, et.oct_target, et.nov_target,
                               et.dec_target, et.jan_target, et.feb_target, et.mar_target
                        FROM employee_targets et
                        WHERE et.employee_id = @targetEmpId
                          AND ISNULL(et.is_active, 1) = 1
                          AND ISNULL(et.is_deleted, 0) = 0
                          AND (et.financial_year = @fyString OR et.financial_year = @yearStr OR et.financial_year LIKE @yearPattern)
                    `);

                    const monthKeyMap = {
                        1: 'jan_target', 2: 'feb_target', 3: 'mar_target', 4: 'apr_target',
                        5: 'may_target', 6: 'jun_target', 7: 'jul_target', 8: 'aug_target',
                        9: 'sep_target', 10: 'oct_target', 11: 'nov_target', 12: 'dec_target'
                    };
                    const mKey = monthKeyMap[activeMonth];

                    (tRes.recordset || []).forEach(t => {
                        const annual = parseFloat(t.annual_target) || 0;
                        const baseMonthly = parseFloat(t.monthly_target) || 0;
                        yearlyTarget += annual > 0 ? annual : (baseMonthly * 12);

                        const mVal = parseFloat(t[mKey]);
                        if (!isNaN(mVal) && mVal > 0) {
                            monthlyTarget += mVal;
                        } else if (baseMonthly > 0) {
                            monthlyTarget += baseMonthly;
                        } else if (annual > 0) {
                            monthlyTarget += (annual / 12);
                        }
                    });

                    const aReq = pool.request();
                    aReq.input('achieveEmpId', sql.Int, userEmpId);
                    aReq.input('fyStart', sql.Date, fyStart);
                    aReq.input('fyEnd', sql.Date, fyEnd);
                    aReq.input('activeMonth', sql.Int, activeMonth);

                    const invRes = await aReq.query(`
                        SELECT 
                            SUM(ISNULL(CAST(si.total AS DECIMAL(18,2)), 0)) AS yearly_inv,
                            SUM(CASE WHEN MONTH(si.invoice_date) = @activeMonth THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS monthly_inv
                        FROM sales_invoice si
                        WHERE si.sales_emp_id = @achieveEmpId
                          AND ISNULL(si.is_active, 1) = 1
                          AND ISNULL(si.status, '') <> 'Cancelled'
                          AND si.invoice_date >= @fyStart AND si.invoice_date <= @fyEnd
                    `);

                    const scmRes = await aReq.query(`
                        SELECT 
                            SUM(ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0)) AS yearly_scm,
                            SUM(CASE WHEN MONTH(scm.credit_date) = @activeMonth THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS monthly_scm
                        FROM sales_creditmemo scm
                        WHERE scm.sales_emp_id = @achieveEmpId
                          AND ISNULL(scm.is_active, 1) = 1
                          AND ISNULL(scm.status, '') <> 'Cancelled'
                          AND scm.credit_date >= @fyStart AND scm.credit_date <= @fyEnd
                    `);

                    yearlyAchieved = (invRes.recordset?.[0]?.yearly_inv || 0) - (scmRes.recordset?.[0]?.yearly_scm || 0);
                    monthlyAchieved = (invRes.recordset?.[0]?.monthly_inv || 0) - (scmRes.recordset?.[0]?.monthly_scm || 0);
                } catch (tErr) {
                    console.error('Error fetching employee target/achieved in getUserNamedTopBoxes:', tErr);
                }
            }

            return {
                yearly_target: yearlyTarget,
                monthly_target: monthlyTarget,
                yearly_achieved: yearlyAchieved,
                monthly_achieved: monthlyAchieved,
                yearly_total_enquiry_count: extractField(results[0], 'total_count'),
                yearly_total_enquiry_value: extractField(results[0], 'total_value'),
                yearly_closed_enquiry_count: extractField(results[0], 'closed_count'),
                yearly_closed_enquiry_value: extractField(results[0], 'closed_value'),
                yearly_enquiry_total: extractField(results[0], 'total_value'),
                yearly_enquiry_count: extractField(results[0], 'total_count'),

                monthly_total_enquiry_count: extractField(results[1], 'total_count'),
                monthly_total_enquiry_value: extractField(results[1], 'total_value'),
                monthly_closed_enquiry_count: extractField(results[1], 'closed_count'),
                monthly_closed_enquiry_value: extractField(results[1], 'closed_value'),
                monthly_enquiry_total: extractField(results[1], 'total_value'),
                monthly_enquiry_count: extractField(results[1], 'total_count'),

                yearly_total_quotation_count: extractField(results[2], 'total_count'),
                yearly_total_quotation_value: extractField(results[2], 'total_value'),
                yearly_closed_quotation_count: extractField(results[2], 'closed_count'),
                yearly_closed_quotation_value: extractField(results[2], 'closed_value'),
                yearly_quotation_total: extractField(results[2], 'total_value'),
                yearly_quotation_count: extractField(results[2], 'total_count'),

                monthly_total_quotation_count: extractField(results[3], 'total_count'),
                monthly_total_quotation_value: extractField(results[3], 'total_value'),
                monthly_closed_quotation_count: extractField(results[3], 'closed_count'),
                monthly_closed_quotation_value: extractField(results[3], 'closed_value'),
                monthly_quotation_total: extractField(results[3], 'total_value'),
                monthly_quotation_count: extractField(results[3], 'total_count'),

                yearly_total_order_count: extractField(results[4], 'total_count'),
                yearly_total_order_value: extractField(results[4], 'total_value'),
                yearly_closed_order_count: extractField(results[4], 'closed_count'),
                yearly_closed_order_value: extractField(results[4], 'closed_value'),
                yearly_order_total: extractField(results[4], 'total_value'),
                yearly_order_count: extractField(results[4], 'total_count'),

                monthly_total_order_count: extractField(results[5], 'total_count'),
                monthly_total_order_value: extractField(results[5], 'total_value'),
                monthly_closed_order_count: extractField(results[5], 'closed_count'),
                monthly_closed_order_value: extractField(results[5], 'closed_value'),
                monthly_order_total: extractField(results[5], 'total_value'),
                monthly_order_count: extractField(results[5], 'total_count')
            };
        } catch (error) {
            throw new Error(`Error fetching user named top boxes: ${error.message}`);
        } finally {
            if (pool) await pool.close();
        }
    }


 static async getCustomerDueInfo(req) {
    try {
        const pool = await getConnection(req);
        
        //current date to next 7 days
        const currentDate = new Date();
        const sevenDaysLater = new Date();
        sevenDaysLater.setDate(currentDate.getDate() + 7);
        
    
        const currentDateStr = currentDate.toISOString().split('T')[0];
        const sevenDaysLaterStr = sevenDaysLater.toISOString().split('T')[0];
        
        const query = `
            SELECT 
                so.order_no as so_no,
                so.order_date as so_date,
                so.due_date as delivery_date,
                so.total,
                c.name as customer_name
            FROM sales_orders so
            INNER JOIN businesspartners c ON so.customer_id = c.id
            WHERE so.due_date IS NOT NULL 
                AND so.total > 0
                AND so.status NOT IN ('Cancelled', 'Closed')
                AND (
            
            (so.due_date >= '${currentDateStr}' AND so.due_date <= '${sevenDaysLaterStr}')
            OR 
            
            (so.due_date < '${currentDateStr}')
        )
            ORDER BY so.due_date ASC
        `;
        
        const result = await pool.request().query(query);
        return result.recordset;
        
    } catch (error) {
        console.error("Error fetching customer due info:", error);
        throw new Error(`Error fetching customer due information: ${error.message}`);
    }
}

  static async getCustomerOutstanding(req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      const userId = req?.user?.id || req?.body?.userId;
      let filterCondition = '';
      let isUser1Or21 = false;

      if (userId) {
        const currentUserId = Number(userId);

        // User IDs 1, 21, 22, 23 (and full access users 34, 35) bypass employee restriction
        if ([1, 21, 22, 23, 34, 35].includes(currentUserId)) {
          isUser1Or21 = true;
        } else {
          // Check department of the user
          const userQuery = `
            SELECT u.id, u.emp_id, u.department_id, d.name AS dept_name,
                   e.department_id AS emp_dept_id, ed.name AS emp_dept_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN employee e ON u.emp_id = e.id
            LEFT JOIN departments ed ON e.department_id = ed.id
            WHERE u.id = @checkUserId
          `;
          const userResult = await pool.request()
            .input('checkUserId', sql.Int, currentUserId)
            .query(userQuery);

          const userRow = userResult?.recordset?.[0];
          const deptName = (userRow?.dept_name || userRow?.emp_dept_name || '').trim().toLowerCase();
          const deptId = userRow?.department_id || userRow?.emp_dept_id;

          // If not Admin department, restrict to the employee handling the customer data
          if (deptName !== 'admin' && deptId !== 1016) {
            const userEmpId = userRow?.emp_id;
            if (userEmpId) {
              filterCondition = ` AND bp.sales_emp_id = @userEmpId`;
              request.input('userEmpId', sql.Int, userEmpId);
            } else {
              filterCondition = ` AND (bp.created_by = @currentUserId OR bp.sales_emp_id = -1)`;
              request.input('currentUserId', sql.Int, currentUserId);
            }
          }
        }
      }

      // Negative balance customers (green) are shown to users with complete customer outstanding access (1, 21, 22, 23, 34, 35)
      const balanceHavingCondition = isUser1Or21
        ? `HAVING ABS(ROUND(COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0), 2)) >= 0.01`
        : `HAVING ROUND(COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0), 2) >= 0.01`;

      const query = `
        SELECT 
          bp.id,
          bp.code,
          bp.name,
          bp.partner_type,
          ISNULL(bp.mobile, bp.telephone) AS contact_no,
          bp.email,
          COALESCE(NULLIF(RTRIM(LTRIM(CONCAT(ISNULL(emp.first_name, ''), ' ', ISNULL(emp.last_name, '')))), ''), '—') AS sales_employee,
          COALESCE(bd.name, bp.branch, '—') AS branch_name,
          CAST(ROUND(COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0), 2) AS DECIMAL(18, 2)) AS account_balance
        FROM businesspartners bp
        LEFT JOIN employee emp ON bp.sales_emp_id = emp.id
        LEFT JOIN branch_details bd ON bp.branch_showroom_id = bd.id
        LEFT JOIN journal_entry_accounting jea 
          ON jea.gl_account_id = bp.id 
          AND (bp.accounts_receivable_id IS NULL OR jea.control_account_id = bp.accounts_receivable_id)
        WHERE bp.is_active = 1 AND bp.partner_type = 'Customer' ${filterCondition}
        GROUP BY 
          bp.id, bp.code, bp.name, bp.partner_type, bp.mobile, bp.telephone, bp.email, 
          bp.accounts_receivable_id, emp.first_name, emp.last_name, bd.name, bp.branch
        ${balanceHavingCondition}
        ORDER BY account_balance DESC;
      `;
      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      console.error("Error fetching customer outstanding:", error);
      return [];
    }
  }

  static async getVendorOutstanding(req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      const userId = Number(req?.user?.id || req?.body?.userId);
      // Strictly only for user ID 1 and 21
      if (userId !== 1 && userId !== 21) {
        return [];
      }

      const query = `
        SELECT 
          bp.id,
          bp.code,
          bp.name,
          bp.partner_type,
          ISNULL(bp.mobile, bp.telephone) AS contact_no,
          bp.email,
          COALESCE(NULLIF(RTRIM(LTRIM(CONCAT(ISNULL(emp.first_name, ''), ' ', ISNULL(emp.last_name, '')))), ''), '—') AS sales_employee,
          COALESCE(bd.name, bp.branch, '—') AS branch_name,
          CAST(ROUND(COALESCE(SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)), 0), 2) AS DECIMAL(18, 2)) AS account_balance
        FROM businesspartners bp
        LEFT JOIN employee emp ON bp.sales_emp_id = emp.id
        LEFT JOIN branch_details bd ON bp.branch_showroom_id = bd.id
        LEFT JOIN journal_entry_accounting jea 
          ON jea.gl_account_id = bp.id 
          AND (bp.accounts_receivable_id IS NULL OR jea.control_account_id = bp.accounts_receivable_id)
        WHERE bp.is_active = 1 AND bp.partner_type <> 'Customer'
        GROUP BY 
          bp.id, bp.code, bp.name, bp.partner_type, bp.mobile, bp.telephone, bp.email, 
          bp.accounts_receivable_id, emp.first_name, emp.last_name, bd.name, bp.branch
        HAVING ABS(ROUND(COALESCE(SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)), 0), 2)) >= 0.01
        ORDER BY account_balance DESC;
      `;
      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      console.error("Error fetching vendor outstanding:", error);
      return [];
    }
  }

  static async getCardRecords(cardType, year, month, projectCode, req, userFilter = null) {
    let pool;
    try {
      pool = await getConnection(req);
      const monthNumber = month !== 'All' ? parseInt(month, 10) : 0;
      let query = '';

      switch (cardType) {
        case 'enquiry':
          const enqUserFilterClause = userFilter
            ? `AND (${userFilter.userEmpId ? `(se.sales_emp_id = ${userFilter.userEmpId} OR se.executive_id = ${userFilter.userEmpId} OR se.created_by = ${userFilter.userId})` : `se.created_by = ${userFilter.userId}`})`
            : '';
          query = `
            SELECT TOP 100
              se.id,
              se.enquiry_no as doc_no,
              se.enquiry_date as doc_date,
              c.code as customer_code,
              COALESCE(c.name, se.name, 'N/A') as customer_name,
              COALESCE(c.name, se.name, 'N/A') as party_name,
              COALESCE(RTRIM(LTRIM(CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')))), 'N/A') as executive_name,
              se.status,
              ISNULL(se.total, 0) as amount
            FROM sales_enquiry se
            LEFT JOIN businesspartners c ON se.customer_id = c.id
            LEFT JOIN employee e ON COALESCE(se.executive_id, se.sales_emp_id) = e.id
            WHERE YEAR(se.enquiry_date) = ${year}
              ${month !== 'All' ? `AND MONTH(se.enquiry_date) = ${monthNumber}` : ''}
              ${projectCode !== 'All' ? `AND se.bp_project_id = '${projectCode}'` : ''}
              AND se.status IN ('Open', 'Closed')
              ${enqUserFilterClause}
            ORDER BY se.enquiry_date DESC, se.id DESC
          `;
          break;

        case 'quotation':
          const quotUserFilterClause = userFilter
            ? `AND (${userFilter.userEmpId ? `(sq.sales_emp_id = ${userFilter.userEmpId} OR sq.created_by = ${userFilter.userId})` : `sq.created_by = ${userFilter.userId}`})`
            : '';
          query = `
            SELECT TOP 100
              sq.id,
              sq.quotation_no as doc_no,
              sq.quotation_date as doc_date,
              c.code as customer_code,
              COALESCE(c.name, sq.name, 'N/A') as customer_name,
              COALESCE(c.name, sq.name, 'N/A') as party_name,
              COALESCE(RTRIM(LTRIM(CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')))), 'N/A') as executive_name,
              sq.status,
              ISNULL(sq.total, 0) as amount
            FROM sales_quotation sq
            LEFT JOIN businesspartners c ON sq.customer_id = c.id
            LEFT JOIN employee e ON sq.sales_emp_id = e.id
            WHERE YEAR(sq.quotation_date) = ${year}
              ${month !== 'All' ? `AND MONTH(sq.quotation_date) = ${monthNumber}` : ''}
              ${projectCode !== 'All' ? `AND sq.bp_project_id = '${projectCode}'` : ''}
              AND sq.status IN ('Open', 'Closed')
              ${quotUserFilterClause}
            ORDER BY sq.quotation_date DESC, sq.id DESC
          `;
          break;

        case 'order':
          const ordUserFilterClause = userFilter
            ? `AND (${userFilter.userEmpId ? `(so.sales_emp_id = ${userFilter.userEmpId} OR so.created_by = ${userFilter.userId})` : `so.created_by = ${userFilter.userId}`})`
            : '';
          query = `
            SELECT TOP 100
              so.id,
              so.order_no as doc_no,
              so.order_date as doc_date,
              c.code as customer_code,
              COALESCE(c.name, so.name, 'N/A') as customer_name,
              COALESCE(c.name, so.name, 'N/A') as party_name,
              COALESCE(RTRIM(LTRIM(CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')))), 'N/A') as executive_name,
              so.status,
              ISNULL(so.total, 0) as amount
            FROM sales_orders so
            LEFT JOIN businesspartners c ON so.customer_id = c.id
            LEFT JOIN employee e ON so.sales_emp_id = e.id
            WHERE YEAR(so.order_date) = ${year}
              ${month !== 'All' ? `AND MONTH(so.order_date) = ${monthNumber}` : ''}
              ${projectCode !== 'All' ? `AND so.bp_project_id = '${projectCode}'` : ''}
              AND so.status IN ('Open', 'Closed')
              ${ordUserFilterClause}
            ORDER BY so.order_date DESC, so.id DESC
          `;
          break;

        case 'sales':
          const salesUserFilterClause = userFilter
            ? `AND (${userFilter.userEmpId ? `(si.sales_emp_id = ${userFilter.userEmpId} OR si.created_by = ${userFilter.userId})` : `si.created_by = ${userFilter.userId}`})`
            : '';
          query = `
            SELECT TOP 100
              si.id,
              si.invoice_no as doc_no,
              si.invoice_date as doc_date,
              c.code as customer_code,
              COALESCE(c.name, si.name, 'N/A') as customer_name,
              COALESCE(c.name, si.name, 'N/A') as party_name,
              COALESCE(RTRIM(LTRIM(CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')))), 'N/A') as executive_name,
              si.status,
              ISNULL(si.total, 0) as amount
            FROM sales_invoice si
            LEFT JOIN businesspartners c ON si.customer_id = c.id
            LEFT JOIN employee e ON si.sales_emp_id = e.id
            WHERE YEAR(si.invoice_date) = ${year}
              ${month !== 'All' ? `AND MONTH(si.invoice_date) = ${monthNumber}` : ''}
              ${projectCode !== 'All' ? `AND si.bp_project_id = '${projectCode}'` : ''}
              AND ISNULL(si.is_active, 1) = 1
              ${salesUserFilterClause}
            ORDER BY si.invoice_date DESC, si.id DESC
          `;
          break;

        case 'purchase':
          query = `
            SELECT TOP 100
              pi.id,
              pi.invoice_no as doc_no,
              pi.invoice_date as doc_date,
              bp.code as customer_code,
              COALESCE(bp.name, 'N/A') as customer_name,
              COALESCE(bp.name, 'N/A') as party_name,
              'N/A' as executive_name,
              pi.status,
              ISNULL(CAST(pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END AS DECIMAL(18,2)), 0) as amount
            FROM purchase_invoice pi
            LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
            WHERE YEAR(pi.invoice_date) = ${year}
              ${month !== 'All' ? `AND MONTH(pi.invoice_date) = ${monthNumber}` : ''}
              ${projectCode !== 'All' ? `AND pi.bp_project_id = '${projectCode}'` : ''}
              AND ISNULL(pi.is_active, 1) = 1
              AND ISNULL(pi.status, '') <> 'Cancelled'
            ORDER BY pi.invoice_date DESC, pi.id DESC
          `;
          break;

        case 'expense':
          query = `
            SELECT TOP 100
              jea.id,
              COALESCE(je.journal_no, CONCAT('JE-', je.id)) as doc_no,
              CAST(COALESCE(O.document_date, je.posting_date, je.created_at, jea.created_at) AS DATE) as doc_date,
              COALESCE(acc.account_no, 'N/A') as customer_code,
              COALESCE(acc.account_name, 'Indirect Expense') as customer_name,
              COALESCE(acc.account_name, 'Indirect Expense') as party_name,
              COALESCE(je.remarks, O.remarks, 'N/A') as executive_name,
              'Posted' as status,
              ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0) as amount
            FROM journal_entry_accounting jea
            INNER JOIN journal_entry je ON je.id = jea.journal_id
            INNER JOIN chart_accounts acc ON jea.gl_account_id = acc.id
            LEFT JOIN outgoing_payments O ON je.origin = 'OP' AND O.id = je.origin_no
            WHERE (acc.parent_id = 2190 OR acc.id = 2190 OR acc.parent_id IN (SELECT id FROM chart_accounts WHERE parent_id = 2190))
              AND YEAR(COALESCE(O.document_date, je.posting_date, je.created_at, jea.created_at)) = ${year}
              ${month !== 'All' ? `AND MONTH(COALESCE(O.document_date, je.posting_date, je.created_at, jea.created_at)) = ${monthNumber}` : ''}
              AND (ISNULL(jea.debit, 0) > 0 OR ISNULL(jea.credit, 0) > 0)
            ORDER BY COALESCE(O.document_date, je.posting_date, je.created_at, jea.created_at) DESC, jea.id DESC
          `;
          break;

        default:
          return [];
      }

      const result = await pool.request().query(query);
      return result.recordset || [];
    } catch (error) {
      console.error(`Error in getCardRecords (${cardType}):`, error.message);
      throw error;
    } finally {
      if (pool) await pool.close();
    }
  }
}

module.exports = DashboardData;