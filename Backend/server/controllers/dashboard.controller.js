// controllers/dashboardController.js
const { verifyToken } = require("../middleware/authJwt");
const DashboardData = require("../models/DashboardData");
const getConnection = require('../server');
const Target = require("../models/Target");
const JournalEntry = require("../models/JournalEntry");
const ReportsController = require("./reports.controller");

// const getDashboardData = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       console.log("Request Body Dashboard:", req.body);

//       const { year, month, projectCode } = req.body;

//        const customerDueInfo = await DashboardData.getCustomerDueInfo(req);
     
//       // console.log("Received Parameters - Year:", year, "Month:", month, "Project Code:", projectCode);

//       if (!year) {
//         return res
//           .status(400)
//           .json({ status: "error", message: "Year is required." });
//       }

//       try {
//         let totalJobcardCost = 0,
//           materialExpenseTotal = 0,
//           poTotal = 0;

//         if (month === "All" && projectCode === "All") {
//         //  console.log("here");
         
          
//           const totals = await DashboardData.getTotals(year, req);
//           // console.log(totals, "totals");
//           totalJobcardCost = totals.totalJobcardCost;
//           materialExpenseTotal = totals.materialExpenseTotal;
//           poTotal = totals.poTotal;
//           topSuppliers = totals.topSuppliers;
//           projectByPo = totals.projectTotals;
//           totalJobcardCostRise = totals.totalJobcardCostRise;
//           materialExpenseTotalRise = totals.materialExpenseTotalRise;
//           poTotalRise = totals.poTotalRise
//         }
       

//         if (month === "All" && projectCode) {
//             const totals = await DashboardData.getTotalsByMonthAndProject(year, "All", projectCode, req);
//             totalJobcardCost = totals.totalJobcardCost;
//             materialExpenseTotal = totals.materialExpenseTotal;
//             poTotal = totals.poTotal;
//             topSuppliers = totals.topSuppliers;
//             projectByPo = totals.projectTotals;
//             totalJobcardCostRise = totals.totalJobcardCostRise;
//             materialExpenseTotalRise = totals.materialExpenseTotalRise;
//             poTotalRise = totals.poTotalRise

//         }

//         else if (projectCode === "All" && month) {
//             const totals = await DashboardData.getTotalsByMonthAndProject(year, month, projectCode, req);
//             totalJobcardCost = totals.totalJobcardCost;
//             materialExpenseTotal = totals.materialExpenseTotal;
//             poTotal = totals.poTotal;
//             topSuppliers = totals.topSuppliers;
//             projectByPo = totals.projectTotals;
//             totalJobcardCostRise = totals.totalJobcardCostRise;
//             materialExpenseTotalRise = totals.materialExpenseTotalRise;
//             poTotalRise = totals.poTotalRise
          
//         }
        
     
//         else if (month !== "All" && projectCode !== "All") {
//             const totals = await DashboardData.getTotalsByMonthAndProject(year, month, projectCode, req);
//             totalJobcardCost = totals.totalJobcardCost;
//             materialExpenseTotal = totals.materialExpenseTotal;
//             poTotal = totals.poTotal;
//             topSuppliers = totals.topSuppliers;
//             projectByPo = totals.projectTotals;
//             totalJobcardCostRise = totals.totalJobcardCostRise;
//             materialExpenseTotalRise = totals.materialExpenseTotalRise;
//             poTotalRise = totals.poTotalRise
//         }

//         else {
//           return res
//             .status(400)
//             .json({ status: "error", message: "Invalid filter parameters." });
//         }

//         return res.status(200).json({
//           status: "success",
//           data: {
//               total_jobcard_cost: parseFloat(totalJobcardCost).toFixed(3),
//               material_expense_total: parseFloat(materialExpenseTotal).toFixed(3),
//               po_total: parseFloat(poTotal).toFixed(3),
//               top_ten_suppliers: topSuppliers,
//               project_by_po: projectByPo,
//               totalJobcardCostRise,
//               materialExpenseTotalRise,
//               poTotalRise,
//             customer_due_info: customerDueInfo
//           },
//       });
//       } catch (error) {
//         console.error("DB Operation Error:", error);
//         res.status(500).json({ status: "error", message: error.message });
//       }
//     });
//   } catch (error) {
//     console.error("Token Verification Error:", error);
//     res.status(500).json({ status: "error", message: error.message });
//   }
// };




const FULL_ACCESS_USER_IDS = [1, 21, 34, 35];

// const getDashboardExtraData = async (req, year, employeeId = null, hasCompleteAccess = false) => {
//   const fromDate = `${year}-04-01`;
//   const toDate = `${year + 1}-03-31`;

const getDashboardExtraData = async (
  req,
  year,
  employeeId = null,
  hasCompleteAccess = false
) => {
  // Restricted users without an employee ID must not receive all employees' data.
  if (!hasCompleteAccess && !employeeId) {
    return {
      employee_monthly_sales_report: [],
      employee_targets: [],
      expenditure_consolidate: null
    };
  }

  const fromDate = `${year}-04-01`;
  const toDate = `${year + 1}-03-31`;

const reportReq = {
  headers: req.headers,
  body: {
    fromDate,
    toDate,
    sales_employee_id: employeeId || "All",
    branch_id: "All"
  }
};

  let employeeMonthlySales = [];
  let employeeTargets = [];
  let expenditureConsolidate = null;

  try {
    employeeMonthlySales =
      await ReportsController.getEmployeeMonthlySalesReportData(reportReq);
  } catch (error) {
    console.error("Dashboard monthly sales fetch error:", error);
  }

  try {
    employeeTargets = await Target.getAllForDashboard(
      employeeId ? { employee_id: employeeId } : {},
      req
    );
  } catch (error) {
    console.error("Dashboard employee targets fetch error:", error);
  }

  if (hasCompleteAccess) {
    try {
      expenditureConsolidate = await JournalEntry.getExpenditureConsolidate(
        {
          financialYear: `${year}-${year + 1}`,
          startDate: fromDate,
          endDate: toDate,
          branch_id: "All",
          periodType: "monthly"
        },
        req
      );
    } catch (error) {
      console.error("Dashboard expenditure fetch error:", error);
      expenditureConsolidate = { error: error.message };
    }
  }

  return {
    employee_monthly_sales_report: employeeMonthlySales,
    employee_targets: employeeTargets,
    expenditure_consolidate: expenditureConsolidate
  };
};

const getDashboardData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      console.log("Request Body Dashboard:", req.body);

      const currentUserId = Number(req.user?.id || req.body?.userId);
      const isSuperUser = req.user?.is_super_user === 1 || req.user?.is_super_user === true;
      const hasCompleteAccess = FULL_ACCESS_USER_IDS.includes(currentUserId) || isSuperUser;

      const { year, month, projectCode } = req.body;
      const selectedYear = year ? Number(year) : new Date().getFullYear();
      const selectedMonth = month || 'All';
      const selectedProjectCode = projectCode || 'All';

      const customerOutstanding = await DashboardData.getCustomerOutstanding(req);

      // ── For users other than 1, 21, 34, 35: show their named documents for top boxes ──
      if (!hasCompleteAccess) {
        let userEmpId = null;
        if (currentUserId) {
          let pool;
          try {
            pool = await getConnection(req);
            const userRes = await pool.request()
              .input('uid', currentUserId)
              .query('SELECT emp_id FROM users WHERE id = @uid');
            userEmpId = userRes.recordset?.[0]?.emp_id || null;
          } catch (uErr) {
            console.error('Error fetching user emp_id:', uErr);
          } finally {
            if (pool) await pool.close();
          }
        }

        const userNamedData = await DashboardData.getUserNamedTopBoxes({
          year: selectedYear,
          month: selectedMonth,
          projectCode: selectedProjectCode,
          userId: currentUserId,
          userEmpId,
          req
        });


        const dashboardExtraData = await getDashboardExtraData(
          req,
          selectedYear,
          userEmpId,
          false
        );

        return res.status(200).json({
          status: "success",
          data: {
            has_complete_dashboard_access: false,
            has_complete_customer_outstanding: [1, 21, 22, 23, 34, 35].includes(currentUserId),
            user_emp_id: userEmpId,
            is_admin_or_user_21: false,
            is_user_1_or_21: false,
            total_jobcard_cost: "0.000",
            material_expense_total: "0.000",
            po_total: "0.000",
            top_ten_suppliers: [],
            project_by_po: [],
            totalJobcardCostRise: 0,
            materialExpenseTotalRise: 0,
            poTotalRise: 0,
            customer_due_info: customerOutstanding,
            customer_outstanding: customerOutstanding,
            vendor_outstanding: [],
            yearly_po_total: 0,
            yearly_po_count: 0,
            monthly_po_total: 0,
            monthly_po_count: 0,
            yearly_material_expense: 0,
            monthly_material_expense: 0,
            yearly_jobcard_cost: 0,
            monthly_jobcard_cost: 0,
            yearly_purchase_invoice_total: 0,
            yearly_net_purchase: 0,
            yearly_invoice_count: 0,
            monthly_purchase_invoice_total: 0,
            monthly_net_purchase: 0,
            monthly_invoice_count: 0,
            ...dashboardExtraData,
            ...userNamedData
          },
        });
      }

      // ── Full Access Users (IDs: 1, 21, 34, 35, SuperUser): Complete Dashboard Data ──
      const customerDueInfo = await DashboardData.getCustomerDueInfo(req);
      const vendorOutstanding = await DashboardData.getVendorOutstanding(req);
      const dashboardExtraData = await getDashboardExtraData(
        req,
        selectedYear,
        null,
        true
      );

      if (!year) {
        return res
          .status(400)
          .json({ status: "error", message: "Year is required." });
      }

      try {
        let totalJobcardCost = 0,
          materialExpenseTotal = 0,
          poTotal = 0,
          topSuppliers = [],
          projectByPo = [],
          totalJobcardCostRise = 'same',
          materialExpenseTotalRise = 'same',
          poTotalRise = 'same',
          totals = {};

        if (month === "All" && projectCode === "All") {
          totals = await DashboardData.getTotals(year, req);
          totalJobcardCost = totals.totalJobcardCost;
          materialExpenseTotal = totals.materialExpenseTotal;
          poTotal = totals.poTotal;
          topSuppliers = totals.topSuppliers;
          projectByPo = totals.projectTotals;
          totalJobcardCostRise = totals.totalJobcardCostRise;
          materialExpenseTotalRise = totals.materialExpenseTotalRise;
          poTotalRise = totals.poTotalRise;
        } else if (month === "All" && projectCode) {
          totals = await DashboardData.getTotalsByMonthAndProject(year, "All", projectCode, req);
          totalJobcardCost = totals.totalJobcardCost;
          materialExpenseTotal = totals.materialExpenseTotal;
          poTotal = totals.poTotal;
          topSuppliers = totals.topSuppliers;
          projectByPo = totals.projectTotals;
          totalJobcardCostRise = totals.totalJobcardCostRise;
          materialExpenseTotalRise = totals.materialExpenseTotalRise;
          poTotalRise = totals.poTotalRise;
        } else if (projectCode === "All" && month) {
          totals = await DashboardData.getTotalsByMonthAndProject(year, month, projectCode, req);
          totalJobcardCost = totals.totalJobcardCost;
          materialExpenseTotal = totals.materialExpenseTotal;
          poTotal = totals.poTotal;
          topSuppliers = totals.topSuppliers;
          projectByPo = totals.projectTotals;
          totalJobcardCostRise = totals.totalJobcardCostRise;
          materialExpenseTotalRise = totals.materialExpenseTotalRise;
          poTotalRise = totals.poTotalRise;
        } else if (month !== "All" && projectCode !== "All") {
          totals = await DashboardData.getTotalsByMonthAndProject(year, month, projectCode, req);
          totalJobcardCost = totals.totalJobcardCost;
          materialExpenseTotal = totals.materialExpenseTotal;
          poTotal = totals.poTotal;
          topSuppliers = totals.topSuppliers;
          projectByPo = totals.projectTotals;
          totalJobcardCostRise = totals.totalJobcardCostRise;
          materialExpenseTotalRise = totals.materialExpenseTotalRise;
          poTotalRise = totals.poTotalRise;
        } else {
          return res
            .status(400)
            .json({ status: "error", message: "Invalid filter parameters." });
        }

        return res.status(200).json({
          status: "success",
          data: {
            ...dashboardExtraData,
              total_jobcard_cost: parseFloat(totalJobcardCost).toFixed(3),
              material_expense_total: parseFloat(materialExpenseTotal).toFixed(3),
              po_total: parseFloat(poTotal).toFixed(3),
              top_ten_suppliers: topSuppliers, 
              project_by_po: projectByPo,
              totalJobcardCostRise,
              materialExpenseTotalRise,
              poTotalRise,
              customer_due_info: customerOutstanding,
              customer_outstanding: customerOutstanding,
              vendor_outstanding: vendorOutstanding,
              is_user_1_or_21: true,
              has_complete_customer_outstanding: true,
              yearly_po_total: totals.yearly_po_total ?? poTotal,
              yearly_po_count: totals.yearly_po_count ?? 0,
              monthly_po_total: totals.monthly_po_total ?? 0,
              monthly_po_count: totals.monthly_po_count ?? 0,
              yearly_material_expense: totals.yearly_material_expense ?? materialExpenseTotal,
              monthly_material_expense: totals.monthly_material_expense ?? 0,
              yearly_jobcard_cost: totals.yearly_jobcard_cost ?? totalJobcardCost,
              monthly_jobcard_cost: totals.monthly_jobcard_cost ?? 0,
              yearly_purchase_invoice_total: totals.yearly_purchase_invoice_total ?? 0,
              yearly_net_purchase: totals.yearly_net_purchase ?? 0,
              yearly_invoice_count: totals.yearly_invoice_count ?? 0,
              monthly_purchase_invoice_total: totals.monthly_purchase_invoice_total ?? 0,
              monthly_net_purchase: totals.monthly_net_purchase ?? 0,
              monthly_invoice_count: totals.monthly_invoice_count ?? 0,
              yearly_total_enquiry_count: totals.yearly_total_enquiry_count ?? 0,
              yearly_total_enquiry_value: totals.yearly_total_enquiry_value ?? 0,
              yearly_closed_enquiry_count: totals.yearly_closed_enquiry_count ?? 0,
              yearly_closed_enquiry_value: totals.yearly_closed_enquiry_value ?? 0,
              monthly_total_enquiry_count: totals.monthly_total_enquiry_count ?? 0,
              monthly_total_enquiry_value: totals.monthly_total_enquiry_value ?? 0,
              monthly_closed_enquiry_count: totals.monthly_closed_enquiry_count ?? 0,
              monthly_closed_enquiry_value: totals.monthly_closed_enquiry_value ?? 0,
              yearly_enquiry_total: totals.yearly_enquiry_total ?? 0,
              yearly_enquiry_count: totals.yearly_enquiry_count ?? 0,
              monthly_enquiry_total: totals.monthly_enquiry_total ?? 0,
              monthly_enquiry_count: totals.monthly_enquiry_count ?? 0,
              yearly_total_quotation_count: totals.yearly_total_quotation_count ?? 0,
              yearly_total_quotation_value: totals.yearly_total_quotation_value ?? 0,
              yearly_closed_quotation_count: totals.yearly_closed_quotation_count ?? 0,
              yearly_closed_quotation_value: totals.yearly_closed_quotation_value ?? 0,
              monthly_total_quotation_count: totals.monthly_total_quotation_count ?? 0,
              monthly_total_quotation_value: totals.monthly_total_quotation_value ?? 0,
              monthly_closed_quotation_count: totals.monthly_closed_quotation_count ?? 0,
              monthly_closed_quotation_value: totals.monthly_closed_quotation_value ?? 0,
              yearly_quotation_total: totals.yearly_quotation_total ?? 0,
              yearly_quotation_count: totals.yearly_quotation_count ?? 0,
              monthly_quotation_total: totals.monthly_quotation_total ?? 0,
              monthly_quotation_count: totals.monthly_quotation_count ?? 0,
              yearly_total_order_count: totals.yearly_total_order_count ?? 0,
              yearly_total_order_value: totals.yearly_total_order_value ?? 0,
              yearly_closed_order_count: totals.yearly_closed_order_count ?? 0,
              yearly_closed_order_value: totals.yearly_closed_order_value ?? 0,
              monthly_total_order_count: totals.monthly_total_order_count ?? 0,
              monthly_total_order_value: totals.monthly_total_order_value ?? 0,
              monthly_closed_order_count: totals.monthly_closed_order_count ?? 0,
              monthly_closed_order_value: totals.monthly_closed_order_value ?? 0,
              yearly_order_total: totals.yearly_total_order_value ?? 0,
              yearly_order_count: totals.yearly_total_order_count ?? 0,
              monthly_order_total: totals.monthly_total_order_value ?? 0,
              monthly_order_count: totals.monthly_total_order_count ?? 0,
              is_admin_or_user_21: true,
              is_user_1_or_21: true,
              has_complete_customer_outstanding: true,
              has_complete_dashboard_access: true
          },
      });
      } catch (error) {
        console.error("DB Operation Error:", error); 
        res.status(500).json({ status: "error", message: error.message });
      }
    });
  } catch (error) {
    console.error("Token Verification Error:", error); 
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getDashboardCardDetails = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { cardType, year, month, projectCode } = req.body;
      if (!cardType || !year) {
        return res.status(400).json({ status: "error", message: "cardType and year are required." });
      }

      const currentUserId = Number(req.user?.id || req.body?.userId);
      const isSuperUser = req.user?.is_super_user === 1 || req.user?.is_super_user === true;
      const hasCompleteAccess = FULL_ACCESS_USER_IDS.includes(currentUserId) || isSuperUser;

      // Other users can only view records for top boxes: enquiry, quotation, order
      if (!hasCompleteAccess && !['enquiry', 'quotation', 'order', 'sales'].includes(cardType)) {
        return res.status(200).json({
          status: "success",
          data: []
        });
      }

      let userFilter = null;
      if (!hasCompleteAccess) {
        let userEmpId = null;
        if (currentUserId) {
          let pool;
          try {
            pool = await getConnection(req);
            const userRes = await pool.request()
              .input('uid', currentUserId)
              .query('SELECT emp_id FROM users WHERE id = @uid');
            userEmpId = userRes.recordset?.[0]?.emp_id || null;
          } catch (uErr) {
            console.error('Error fetching user emp_id for card details:', uErr);
          } finally {
            if (pool) await pool.close();
          }
        }
        userFilter = { userId: currentUserId, userEmpId };
      }

      try {
        const records = await DashboardData.getCardRecords(
          cardType,
          year,
          month || 'All',
          projectCode || 'All',
          req,
          userFilter
        );
        return res.status(200).json({
          status: "success",
          data: records
        });
      } catch (error) {
        console.error("Card Details Fetch Error:", error);
        return res.status(500).json({ status: "error", message: error.message });
      }
    });
  } catch (error) {
    console.error("Token Error:", error);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

module.exports = {
  getDashboardData,
  getDashboardCardDetails,
  getDashboardExtraData
};
