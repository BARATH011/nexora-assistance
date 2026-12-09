//const { verifySignUp } = require("../middleware");

const controller = require('../controllers/reports.controller');


module.exports = function (app) {
  app.post("/api/reports/getInvAuditReport", controller.getInvAuditReport);
  app.post('/api/reports/getPurhcaseOrderReport', controller.getPurhcaseOrderReport)
  app.post('/api/reports/getSalesOrderReport', controller.getSalesOrderReport)
  app.post('/api/reports/getSalesOrderRegisterReport', controller.getSalesOrderRegisterReport)
  app.post('/api/reports/getSalesEnquiryBranchReport', controller.getSalesEnquiryBranchReport)
  app.post('/api/reports/getSalesQuotationBranchReport', controller.getSalesQuotationBranchReport)
  app.post('/api/reports/getSalesOrderBranchReport', controller.getSalesOrderBranchReport)
  app.post('/api/reports/getSalesOrderConsolidateReport', controller.getSalesOrderConsolidateReport)
  app.post('/api/reports/getSalesInvoiceBranchReport', controller.getSalesInvoiceBranchReport)
  app.post('/api/reports/getSalesCreditBranchReport', controller.getSalesCreditBranchReport)
  app.post('/api/reports/getPurchaseCreditReport', controller.getPurchaseCreditReport)
  app.post('/api/reports/getPurchaseInvoiceReport', controller.getPurchaseInvoiceReport)
  app.post('/api/reports/getPurchaseInvoiceDetailedReport', controller.getPurchaseInvoiceDetailedReport)
  app.get('/api/reports/getDropdownData', controller.getDropdownData)
  app.post('/api/reports/getBalanceSheet', controller.getBalanceSheet)
  app.post('/api/reports/getExpenditure', controller.getExpenditure)
  app.post('/api/reports/getExpenditure/Branchwise', controller.getExpenditure_branchwise)
  app.post('/api/reports/getExpenditureConsolidate', controller.getExpenditureConsolidate)
  app.post('/api/reports/getExpenditureConsolidateBranchwise', controller.getExpenditureConsolidateBranchwise)
  app.post('/api/reports/getTrialBalance', controller.getTrialBalance)
  app.post('/api/reports/getProfitLossStatement', controller.getProfitLossStatement)
  // app.post("/api/salesenquiry",  controller.getBySelectedId);
  // app.get("/api/salesenquiry/:id",  controller.getById);
  // app.post("/api/salesenquiry/add", controller.create);
  // app.post("/api/salesenquiry/update/:id", controller.update);
  app.post("/api/reports/serialnoTranscationReport", controller.serialnoTranscationReport);
  app.post("/api/reports/batchnoTranscationReport", controller.batchnoTranscationReport);
  app.post("/api/reports/relationshipMapPurchase", controller.relationshipMapPurchase);
  app.post("/api/reports/relationshipMapSales", controller.relationshipMapSales);
  app.post("/api/reports/fleet-history-reports", controller.getFleetHistoryReport);
  app.post("/api/reports/vehicle-equipment-reports", controller.getVehicleEquipmentReport);
  app.post("/api/reports/vehicle-jobcard-reports", controller.getVehicleJobcardReport);
  app.post("/api/reports/job-costing-reports", controller.getJobCostingReport);
  app.post("/api/reports/bank-transfer-reports", controller.getBankTransferReport);
  app.post('/api/reports/getLPOYearlySummary', controller.getLPOYearlySummary)
  app.post('/api/reports/getLPOMonthlySummary', controller.getLPOMonthlySummary)
  app.post('/api/reports/getLPODailySummary', controller.getLPODailySummary)
  app.post('/api/reports/getLPODetails', controller.getLPODetails)
  app.post('/api/reports/fuel-summary-reports', controller.getFuelSummaryReports)
  app.post('/api/reports/spareparts-usage-reports', controller.getSparepartsUsage)
  app.post('/api/reports/closing-stock-reports', controller.getClosingStockReport)
  app.post('/api/reports/closing-stock-branch-reports', controller.getClosingStockBranchReport)
  app.post('/api/reports/stock-ledger-reports', controller.getStockLedgerReport)
  app.post('/api/reports/material-pending-reports', controller.getMaterialPendingReport)
  app.post('/api/reports/vehicle-expense-reports', controller.getVehicleExpenseReports)
  app.post("/api/reports/vehicle-history-reports", controller.getVehicleHistoryReport);
  app.post("/api/reports/vehicle-history-reports_new", controller.getVehicleHistoryReportNew);
  app.post("/api/reports/jobcard-details-reports", controller.getJobcardDetailsReport);
  app.post("/api/reports/po-return-reports", controller.getPOReturnReport);
  app.post("/api/reports/sales-register-reports", controller.getSalesRegisterReport);
  app.post("/api/reports/purchase-register-reports", controller.getPurchaseRegisterReport);
  app.post('/api/reports/getdailywoItem-reports', controller.getdailywoItemReport);
  app.post('/api/reports/getwodaily-reports', controller.getwodaily);
  app.post('/api/reports/material-consolidated-reports', controller.getmaterialconsolidated);
  app.post('/api/reports/jobwork-consumption-report', controller.jobworkconsumptionreport);
  app.post('/api/reports/jobwork-outstanding-report', controller.jobworkoutstandingreport);
  app.post('/api/reports/getSaleEnquiryMonthlySummary', controller.getSaleEnquiryMonthlySummary);
  app.post('/api/reports/getSaleEnquiryMonthlyYearlySummary', controller.getSaleEnquiryMonthlyYearlySummary);
  app.post('/api/reports/getCustomerReceviableAging', controller.getCustomerReceviableAging);
  app.post('/api/reports/getSupplierReceviableAging', controller.getSupplierReceviableAging);
  app.post('/api/reports/getCustomerAging', controller.getCustomerAging);
  app.post('/api/reports/getSupplierAging', controller.getSupplierAging);
  app.post('/api/reports/getGeneralLedgerReport', controller.getGeneralLedgerReport)
  app.post('/api/reports/getStockMovementReport', controller.getStockMovementReport)
  // new stock movement report

  app.post('/api/reports/getStockMovementReports', controller.getStockMovementReports)
  app.post("/api/reports/getSalesEnquiryMonthlyReport", controller.getSalesEnquiryMonthlyReport);
  app.post(
    "/api/reports/getSalesQuotationReport",
    controller.getSalesQuotationReport,
  );

  app.post('/api/reports/stocks-in-out-report', controller.getStocksInOutReport);
  app.post('/api/reports/stocks-in-out-branch-report', controller.getStocksInOutBranchReport);
  app.post('/api/reports/stock-in-out-branch-report', controller.getStocksInOutBranchReport);
  app.post('/api/reports/employee-sales-report', controller.getEmployeeSalesReport);
  app.post('/api/reports/supplier-moving-report', controller.getSupplierMovingReport);
  app.post('/api/reports/executive-stock-report', controller.getExecutivestockReport);
  app.post('/api/reports/getClosedEnquiryCalls', controller.getClosedEnquiryCalls);
  app.post('/api/reports/getShowroomSourceWiseCombined', controller.getShowroomSourceWiseCombined);
  app.post('/api/reports/getIncomingPaymentsReport', controller.getIncomingPaymentsReport);
  app.post('/api/reports/getOutgoingPaymentsReport', controller.getOutgoingPaymentsReport);
  app.post('/api/reports/low-stock-alert-report', controller.getLowStockAlertReport);  
  app.post('/api/reports/getSalesOrderQtyReport', controller.getSalesOrderQtyReport);
  app.post('/api/reports/getGpReport', controller.getGrossProfitReport);
  app.post('/api/reports/employee-wise-consolidate-report', controller.getEmployeeWiseConsolidateReport);
  app.post('/api/reports/employee-monthly-sales-report', controller.getEmployeeMonthlySalesReport);
  app.post('/api/reports/purchase-consolidate-report', controller.getPurchaseConsolidateReport);

  // Service module reports
  app.post('/api/reports/service-call-reports', controller.getServiceCallReport);
  app.post('/api/reports/service-call-csr-document-reports', controller.getServiceCallCSRDocumentReport);
  app.post('/api/reports/service-call-csr-engineer-reports', controller.getServiceCallCSREngineerReport);
  app.post('/api/reports/service-pms-reports', controller.getServicePMSReport);
  app.post('/api/reports/service-pms-visit-reports', controller.getServicePMSVisitReport);
  app.post('/api/reports/service-amc-reports', controller.getServiceAMCReport);
  app.post('/api/reports/service-amc-item-reports', controller.getServiceAMCItemWiseReport);
  app.post('/api/reports/service-amc-installment-reports', controller.getServiceAMCInstallmentWiseReport);
  app.post('/api/reports/service-invoice-reports', controller.getServiceInvoiceReport);
  app.post('/api/reports/installation-request-reports', controller.getInstallationRequestReport);
  app.post('/api/reports/installation-request-items-reports', controller.getInstallationRequestItemsReport);
  app.post('/api/reports/installation-completion-reports', controller.getInstallationCompletionReport);
  app.post('/api/reports/installation-completion-items-reports', controller.getInstallationCompletionItemsReport);
  app.post('/api/reports/spare-request-reports', controller.getSpareRequestReport);
  app.post('/api/reports/spare-invoice-delivery-reports', controller.getSpareInvoiceDeliveryReport);
  app.post('/api/reports/spare-invoice-document-reports', controller.getSpareInvoiceDocumentReport);
  app.post('/api/reports/spare-invoice-item-reports', controller.getSpareInvoiceItemWiseReport);
  app.post('/api/reports/item-wise-sales-report', controller.getItemWiseSalesReport);
};
