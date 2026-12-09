import { SaleEnquiryMonthlyReportComponent } from './../reports/sale-enquiry-monthly-report/sale-enquiry-monthly-report.component';
import { Injectable, Type } from '@angular/core';
import { ActivatedRouteSnapshot, Route, Router } from '@angular/router';
import { LeaveApplicationComponent } from 'src/app/payroll/leave-application/leave-application.component';
import { LeaveRejoinComponent } from 'src/app/payroll/leave-rejoin/leave-rejoin.component';
import { DailyAttendanceComponent } from 'src/app/payroll/daily-attendance/daily-attendance.component';
import { MonthlyAttendanceComponent } from 'src/app/payroll/monthly-attendance/monthly-attendance.component';
import { PayrollProcessComponent } from 'src/app/payroll/payroll-process/payroll-process.component';
import { FinalSettlementComponent } from 'src/app/payroll/final-settlement/final-settlement.component';
import { AddPayrollProcessComponent } from 'src/app/payroll/payroll-process/add-payroll-process/add-payroll-process.component';
import DashboardComponent from '../demo/dashboard/dashboard.component';
import { NexoraAiChatbotComponent } from '../nexora-ai-chatbot/nexora-ai-chatbot.component';
import { DatabaseConnectionsComponent } from '../database-connections/database-connections.component';
import { DatameshExplorerComponent } from '../datamesh-explorer/datamesh-explorer.component';
import { OrdersComponent as SalesOrderComponent } from '../sales/orders/orders.component';
import { CategoryComponent } from '../maintenance/category/category.component';
import { EnquiryComponent as SalesEnquiryComponent } from '../sales/enquiry/enquiry.component';
import { EnquiryComponent as PurchaseEnquiryComponent } from '../purchase/enquiry/enquiry.component';
import { QuotationComponent as SalesQuotationComponent } from '../sales/quotation/quotation.component';
import { DeliveryComponent as SalesDeliveryComponent } from '../sales/delivery/delivery.component';
import { ReturnrequestComponent as SalesReturnrequestComponent } from '../sales/returnrequest/returnrequest.component';
import { ArInvoiceComponent as SalesInvoiceComponent } from '../sales/ar-invoice/ar-invoice.component';
import { AddinvoiceComponent as AddSalesInvoice } from '../sales/ar-invoice/addinvoice/addinvoice.component';
import { CreditmemoComponent as SalesCreditmemoComponent } from '../sales/creditmemo/creditmemo.component';
import { AddenquiryComponent as AddSalesenquiryComponent } from '../sales/enquiry/addenquiry/addenquiry.component';
import { DepartmentsComponent } from '../masters/departments/departments.component';
import { BranchComponent } from '../masters/branch/branch.component';
import { AddpartnerComponent } from '../masters/businesspartner/addpartner/addpartner.component';

import { QuotationComponent as PurchaseQuotationComponent } from '../purchase/quotation/quotation.component';
import { AddquoteComponent as PurchaseAddQuotationComponent } from '../purchase/quotation/addquote/addquote.component';
import { IndentComponent } from '../purchase/indent/indent.component';
import { AddindentComponent } from '../purchase/indent/addindent/addindent.component';
import { AddenquiryComponent } from '../purchase/enquiry/addenquiry/addenquiry.component';
import { MaintenanceCarriedoutComponent } from '../maintenance/maintenance-carriedout/maintenance-carriedout.component';
import { JobCardComponent } from '../maintenance/job-card/job-card.component';
import { AddJobCardComponent } from '../maintenance/job-card/add-job-card/add-job-card.component';
import { FuelDistributionComponent } from '../maintenance/fuel-distribution/fuel-distribution.component';
import { AddDistributionComponent } from '../maintenance/fuel-distribution/add-distribution/add-distribution.component';
import { VehicleComponent } from '../maintenance/vehicle/vehicle.component';
import { MaintenancePlanComponent } from '../maintenance/maintenance-plan/maintenance-plan.component';
import { LogSheetComponent } from '../maintenance/log-sheet/log-sheet.component';
import { MobilizationComponent } from '../maintenance/mobilization/mobilization.component';
import { ActivityComponent } from '../maintenance/activity/activity.component';
import { PmChecklistComponent } from '../maintenance/pm-checklist/pm-checklist.component';
import { AddMplanComponent } from '../maintenance/maintenance-plan/add-mplan/add-mplan.component';
import { AddMcarriedoutComponent } from '../maintenance/maintenance-carriedout/add-mcarriedout/add-mcarriedout.component';
import { ComparequoteComponent } from '../purchase/comparequote/comparequote.component';
import { AddcompareComponent } from '../purchase/comparequote/addcompare/addcompare.component';
import { OrdersComponent as PurhcaseOrdersComponent } from '../purchase/orders/orders.component';
import { AddorderComponent as AddPurchaseOrders } from '../purchase/orders/addorder/addorder.component';
//import { PurchaseReceiptComponent } from '../reports/purchase-receipt/purchase-receipt.component';
import { GoodsreceiptComponent } from '../purchase/goodsreceipt/goodsreceipt.component';
import { AddreceiptComponent } from '../purchase/goodsreceipt/addreceipt/addreceipt.component';
import { ApInvoiceComponent } from '../purchase/ap-invoice/ap-invoice.component';
import { AddinvoiceComponent as AddPurchaseInvoice } from '../purchase/ap-invoice/addinvoice/addinvoice.component';
import { CreditmemoComponent } from '../purchase/creditmemo/creditmemo.component';
import { AddcreditComponent as AddPurchaseCredit } from '../purchase/creditmemo/addcredit/addcredit.component';
import { GoodsreturnComponent } from '../purchase/goodsreturn/goodsreturn.component';
import { AddreturnComponent as AddPurchaseReturn } from '../purchase/goodsreturn/addreturn/addreturn.component';
import { BusinesspartnerComponent } from '../masters/businesspartner/businesspartner.component';
import { TankerFuelTransferComponent } from '../maintenance/tanker-fuel-transfer/tanker-fuel-transfer.component';
import { AddTankerFuelComponent } from '../maintenance/tanker-fuel-transfer/add-tanker-fuel/add-tanker-fuel.component';
import { FleetHistoryReportsComponent } from '../maintenance/fleet-history-reports/fleet-history-reports.component';
import { VehicleEquipmentReportsComponent } from '../maintenance/vehicle-equipment-reports/vehicle-equipment-reports.component';
import { FleetHistorydetailsReportsComponent } from '../maintenance/fleet-historydetails-reports/fleet-historydetails-reports.component';
import { FuelSummaryReportsComponent } from '../maintenance/fuel-summary-reports/fuel-summary-reports.component';
import { ItemsComponent } from '../masters/items/items.component';
import { AdditemComponent } from '../masters/items/additem/additem.component';

import { IssueComponent as MaterialIssue } from '../material/issue/issue.component';
import { AddissueComponent as AddMaterialIssue } from '../material/issue/addissue/addissue.component';
import { MreceiptComponent as MaterialReceipt } from '../material/mreceipt/mreceipt.component';
import { AddreceiptComponent as AddMaterialReceipt } from '../material/mreceipt/addreceipt/addreceipt.component';
import { TransferRequestComponent as MaterialTransferRequest } from '../material/transfer-request/transfer-request.component';
import { AddrequestComponent as AddMaterialTransferRequest } from '../material/transfer-request/addrequest/addrequest.component';
import { TransferComponent as MaterialTransfer } from '../material/transfer/transfer.component';
import { AddtransferComponent as AddMaterialTransfer } from '../material/transfer/addtransfer/addtransfer.component';
import { InventoryAuditComponent } from '../reports/inventory-audit/inventory-audit.component';
import { PoRegisterComponent } from '../reports/po-register/po-register.component';
import { SoRegisterComponent } from '../reports/so-register/so-register.component';
import { SparepartsUsageDetailsComponent } from '../reports/spareparts-usage-details/spareparts-usage-details.component';
import { LpoDailySummaryComponent } from '../reports/lpo-daily-summary/lpo-daily-summary.component';
import { LpoYearlySummaryComponent } from '../reports/lpo-yearly-summary/lpo-yearly-summary.component';
import { LpoMonthlySummaryComponent } from '../reports/lpo-monthly-summary/lpo-monthly-summary.component';
import { LpoDetailsComponent } from '../reports/lpo-details/lpo-details.component';
import { IncomingPaymentsComponent } from '../banking/incoming-payments/incoming-payments.component';
import { AddIncomingComponent } from '../banking/incoming-payments/add-incoming/add-incoming.component';
import { OutgoingPaymentsComponent } from '../banking/outgoing-payments/outgoing-payments.component';
import { AddOutgoingComponent } from '../banking/outgoing-payments/add-outgoing/add-outgoing.component';
import { BalanceSheetComponent } from '../reports/balance-sheet/balance-sheet.component';
import { ExpenditureReportComponent } from '../reports/expenditure-report/expenditure-report.component';
import { ExpenditureConsolidateReportComponent } from '../reports/expenditure-consolidate-report/expenditure-consolidate-report.component';
import { GpReportComponent } from '../reports/gp-report/gp-report.component';
import { ExpenditureBranchWiseReportComponent } from '../reports/expenditure-branchwise-report/expenditure-branchwise-report.component';
import { TrialBalanceComponent } from '../reports/trial-balance/trial-balance.component';
import { ProfitLossStatementComponent } from '../reports/profit-loss-statement/profit-loss-statement.component';
import { InboxComponent } from '../alertmanagement/inbox/inbox.component';
import { AlertSetupComponent } from '../alertmanagement/alert-setup/alert-setup.component';
import { JobEstimateComponent } from '../projectmanangement/job-estimate/job-estimate.component';
import { JobTransmittalSheetComponent } from '../projectmanangement/job-transmittal-sheet/job-transmittal-sheet.component';
import { JobCostingComponent } from '../projectmanangement/job-costing/job-costing.component';
import { JobCostingReportsComponent } from '../projectmanangement/job-costing-reports/job-costing-reports.component';
import { AddJobestimateComponent } from '../projectmanangement/job-estimate/add-jobestimate/add-jobestimate.component';
import { AddJobtransmittalComponent } from '../projectmanangement/job-transmittal-sheet/add-jobtransmittal/add-jobtransmittal.component';
import { AddJobcostingComponent } from '../projectmanangement/job-costing/add-jobcosting/add-jobcosting.component';
import { AddquoteComponent } from '../sales/quotation/addquote/addquote.component';
import { AddorderComponent } from '../sales/orders/addorder/addorder.component';
import { AdddeliveryComponent } from '../sales/delivery/adddelivery/adddelivery.component';
import { AddreturnComponent } from '../sales/returnrequest/addreturn/addreturn.component';
import { AddcreditComponent } from '../sales/creditmemo/addcredit/addcredit.component';
import { AddFinalSettleComponent } from '../payroll/final-settlement/add-final-settle/add-final-settle.component';
import { AddMonthlyAttendanceComponent } from '../payroll/monthly-attendance/add-monthly-attendance/add-monthly-attendance.component';
import { TaxInvoiceComponent } from '../reports/tax-invoice/tax-invoice.component';
import { DeliveryOrderComponent } from '../reports/delivery-order/delivery-order.component';
import { WebsettingsComponent } from '../settings/websettings/websettings.component';
import { ProfileComponent } from '../settings/profile/profile.component';
import { AddMobilizationComponent } from '../maintenance/mobilization/add-mobilization/add-mobilization.component';
import { AddLogSheetComponent } from '../maintenance/log-sheet/add-log-sheet/add-log-sheet.component';
import { AddempComponent } from '../masters/employees/addemp/addemp.component';
import { SalesOrderReportComponent } from '../reports/sales-order-report/sales-order-report.component';
import { PurchaseOrderComponent } from '../reports/purchase-order/purchase-order.component';
import { JobacardSheetComponent } from '../maintenance/jobacard-sheet/jobacard-sheet.component';
import { MaintenancecarriedSheetComponent } from '../maintenance/maintenancecarried-sheet/maintenancecarried-sheet.component';
import { TableListComponent } from '../settings/table-list/table-list.component';
import { PurchaseOrderPdfComponent } from '../reports/purchase-order-pdf/purchase-order-pdf.component';
import { MaterialPendingDeliveryReportComponent } from '../reports/material-pending-delivery-report/material-pending-delivery-report.component';
import { ClosingStockReportComponent } from '../reports/closing-stock-report/closing-stock-report.component';
import { StockLedgerReportComponent } from '../reports/stock-ledger-report/stock-ledger-report.component';
import { ServiceCallReportComponent } from '../reports/service-call-report/service-call-report.component';
import { ServiceCallCsrDocumentReportComponent } from '../reports/service-call-csr-document-report/service-call-csr-document-report.component';
import { ServiceCallCsrEngineerReportComponent } from '../reports/service-call-csr-engineer-report/service-call-csr-engineer-report.component';
import { ServicePmsReportComponent } from '../reports/service-pms-report/service-pms-report.component';
import { ServicePmsVisitReportComponent } from '../reports/service-pms-visit-report/service-pms-visit-report.component';
import { ServiceAmcReportComponent } from '../reports/service-amc-report/service-amc-report.component';
import { AmcItemWiseReportComponent } from '../reports/amc-item-wise-report/amc-item-wise-report.component';
import { AmcInstallmentWiseReportComponent } from '../reports/amc-installment-wise-report/amc-installment-wise-report.component';
import { ServiceInvoiceReportComponent } from '../reports/service-invoice-report/service-invoice-report.component';
import { InstallationRequestReportComponent } from '../reports/installation-request-report/installation-request-report.component';
import { InstallationRequestItemsReportComponent } from '../reports/installation-request-items-report/installation-request-items-report.component';
import { InstallationCompletionReportComponent } from '../reports/installation-completion-report/installation-completion-report.component';
import { InstallationCompletionItemsReportComponent } from '../reports/installation-completion-items-report/installation-completion-items-report.component';
import { SpareRequestReportComponent } from '../reports/spare-request-report/spare-request-report.component';
import { SpareInvoiceDeliveryReportComponent } from '../reports/spare-invoice-delivery-report/spare-invoice-delivery-report.component';
import { SpareInvoiceDocumentReportComponent } from '../reports/spare-invoice-document-report/spare-invoice-document-report.component';
import { SpareInvoiceItemWiseReportComponent } from '../reports/spare-invoice-item-wise-report/spare-invoice-item-wise-report.component';
import { VehicleExpenseReportsComponent } from '../maintenance/vehicle-expense-reports/vehicle-expense-reports.component';
import { JobcardDetailsReportsComponent } from '../maintenance/jobcard-details-reports/jobcard-details-reports.component';
import { WorkorderGenerationComponent } from '../production/workorder-generation/workorder-generation.component';
import { WorkorderComponent } from '../production/workorder/workorder.component';
import { MonthlyPlanComponent } from '../production/monthly-plan/monthly-plan.component';
import { DailyPlanComponent } from '../production/daily-plan/daily-plan.component';
import { MaterialRequistionComponent } from '../production/material-requistion/material-requistion.component';
import { ProductionIndentComponent } from '../production/production-indent/production-indent.component';
import { MaterialIssueComponent } from '../production/material-issue/material-issue.component';
import { WipComponent } from '../production/wip/wip.component';
import { ItemConversionComponent } from '../production/item-conversion/item-conversion.component';
import { RejectionEntryComponent } from '../production/rejection-entry/rejection-entry.component';
import { BillOfMaterialsComponent } from '../production/bill-of-materials/bill-of-materials.component';
import { AddWogComponent } from '../production/workorder-generation/add-wog/add-wog.component';
import { AddWoComponent } from '../production/workorder/add-wo/add-wo.component';
import { AddMonthlyplanComponent } from '../production/monthly-plan/add-monthlyplan/add-monthlyplan.component';
import { AddDailyplanComponent } from '../production/daily-plan/add-dailyplan/add-dailyplan.component';
import { AddmrComponent } from '../production/material-requistion/addmr/addmr.component';
import { AddpindentComponent } from '../production/production-indent/addpindent/addpindent.component';
import { AddmissueComponent } from '../production/material-issue/addmissue/addmissue.component';
import { AddWipComponent } from '../production/wip/add-wip/add-wip.component';
import { AddItemConversionComponent } from '../production/item-conversion/add-item-conversion/add-item-conversion.component';
import { AddRejectionComponent } from '../production/rejection-entry/add-rejection/add-rejection.component';
import { AddbomComponent } from '../production/bill-of-materials/addbom/addbom.component';
import { BankTransferReportsComponent } from '../payroll/bank-transfer-reports/bank-transfer-reports.component';
import { PoReturnReportsComponent } from '../reports/po-return-reports/po-return-reports.component';
import { CompRoutingComponent } from '../masters/comp-routing/comp-routing.component';
import { AddroutingComponent } from '../masters/comp-routing/addrouting/addrouting.component';
import { BankingReconcileComponent } from '../banking/banking-reconcile/banking-reconcile.component';
import { AddReconcileComponent } from '../banking/banking-reconcile/add-reconcile/add-reconcile.component';
import { JobOrderComponent } from '../sub-contract/job-order/job-order.component';
import { AddJobOrderComponent } from '../sub-contract/job-order/add-job-order/add-job-order.component';
import { JoborderAmendmentComponent } from '../sub-contract/joborder-amendment/joborder-amendment.component';
import { AddJobOrderAmendmentComponent } from '../sub-contract/joborder-amendment/add-job-order-amendment/add-job-order-amendment.component';
import { JobOrderDcComponent } from '../sub-contract/job-order-dc/job-order-dc.component';
import { AddJobOrderDcComponent } from '../sub-contract/job-order-dc/add-job-order-dc/add-job-order-dc.component';
import { UomConversionComponent } from '../masters/uom-conversion/uom-conversion.component';
import { AddConversionComponent } from '../masters/uom-conversion/add-conversion/add-conversion.component';
import { CrmActivityComponent } from '../crm/crm-activity/crm-activity.component';
import { CampaignComponent } from '../crm/campaign/campaign.component';
import { OpportunityComponent } from '../crm/opportunity/opportunity.component';
import { AddCrmactivityComponent } from '../crm/crm-activity/add-crmactivity/add-crmactivity.component';
import { AddCampaignComponent } from '../crm/campaign/add-campaign/add-campaign.component';
import { AddOpportunityComponent } from '../crm/opportunity/add-opportunity/add-opportunity.component';
import { PurchaseReturnPdfComponent } from '../reports/purchase-return-pdf/purchase-return-pdf.component';
import { ExcelUploadComponent } from '../settings/excel-upload/excel-upload.component';
import { SalesInvoicePdfComponent } from '../reports/sales-invoice-pdf/sales-invoice-pdf.component';
import { SalesOrderPdfComponent } from '../reports/sales-order-pdf/sales-order-pdf.component';
import { PurchaseInvoicePdfComponent } from '../reports/purchase-invoice-pdf/purchase-invoice-pdf.component';
import { DailyprodItemReportComponent } from '../reports/daily-prod-item-reports/daily-prod-item-reports.component';
import { DailyProductionComponent } from '../reports/daily-production/daily-production.component';
import { InspectionComponent } from '../quality/inspection/inspection.component';
import { AddInspectionComponent } from '../quality/inspection/add-inspection/add-inspection.component';
import { InwardInspectionComponent } from '../quality/inward-inspection/inward-inspection.component';
import { AddInwardInspectionComponent } from '../quality/inward-inspection/add-inward-inspection/add-inward-inspection.component';
import { ParameterComponent } from '../quality/masters/parameter/parameter.component';
import { ControlplanComponent } from '../quality/masters/controlplan/controlplan.component';
import { AddControlPlanComponent } from '../quality/masters/controlplan/add-control-plan/add-control-plan.component';
import { JobCostingDetailsReportsComponent } from '../projectmanangement/job-costing-details-reports/job-costing-details-reports.component';
import { AddAdvancePaymentComponent as AddSalesAdvancePayment } from '../sales/advance-payment/add-advance-payment/add-advance-payment.component';
import { FindAdvancePaymentComponent } from '../sales/advance-payment/find-advance-payment/find-advance-payment.component';
import { AdvancePaymentComponent as SalesAdvancePayment } from '../sales/advance-payment/advance-payment.component';
import { AdvancePaymentComponent as PurchaseAdvancePayment } from '../purchase/advance-payment/advance-payment.component';
import { AddAdvancePaymentComponent as AddPurchaseAdvancePayment } from '../purchase/advance-payment/add-advance-payment/add-advance-payment.component';
import { MaterialConsolatedReportComponent } from '../reports/material-consolated-report/material-consolated-report.component';
import { CustomerReceiptComponent } from '../material/customer-receipt/customer-receipt.component';
import { AddCreceiptComponent } from '../material/customer-receipt/add-creceipt/add-creceipt.component';
import { JobworkMaterialreceiptComponent } from '../jobwork/jobwork-materialreceipt/jobwork-materialreceipt.component';
import { AddJobworkMaterialreceiptComponent } from '../jobwork/jobwork-materialreceipt/add-jobwork-materialreceipt/add-jobwork-materialreceipt.component';
import { JobworkMaterialreturnComponent } from '../jobwork/jobwork-materialreturn/jobwork-materialreturn.component';
import { AddJobworkMaterialreturnComponent } from '../jobwork/jobwork-materialreturn/add-jobwork-materialreturn/add-jobwork-materialreturn.component';
import { JobWorkOrderComponent } from '../jobwork/job-work-order/job-work-order.component';
import { AddJobWorkOrderComponent } from '../jobwork/job-work-order/add-job-work-order/add-job-work-order.component';
import { JobWorkDeliveryComponent } from '../jobwork/job-work-delivery/job-work-delivery.component';
import { AddJobWorkDeliveryComponent } from '../jobwork/job-work-delivery/add-job-work-delivery/add-job-work-delivery.component';
import { SaleEnquiryMonthlyYearlyReportComponent } from '../reports/sale-enquiry-monthly-yearly-report/sale-enquiry-monthly-yearly-report.component';
import { JobworkConsumptionReportComponent } from '../reports/jobwork-consumption-report/jobwork-consumption-report.component';
import { JobworkOutstandingReportComponent } from '../reports/jobwork-outstanding-report/jobwork-outstanding-report.component';
import { ExchangeRateComponent } from '../masters/exchange-rate/exchange-rate.component';
import { AddexchangeRateComponent } from '../masters/exchange-rate/addexchange-rate/addexchange-rate/addexchange-rate.component';
import { JobOrderGrnComponent } from '../sub-contract/job-order-grn/job-order-grn.component';
import { AddJobOrderGrnComponent } from '../sub-contract/job-order-grn/add-job-order-grn/add-job-order-grn.component';
import { AddGlAccountDeterminationComponent } from '../finance/gl-account-determination/add-gl-account-determination/add-gl-account-determination.component';
import { GlAccountDeterminationComponent } from '../finance/gl-account-determination/gl-account-determination.component';
import { AccounttypeComponent } from '../masters/accounttype/accounttype.component';
import { CostHeadsComponent } from '../masters/cost-heads/cost-heads.component';
import { AddHeadsComponent } from '../masters/cost-heads/add-heads/add-heads.component';
import { CostProfitCentersComponent } from '../masters/cost-profit-centers/cost-profit-centers.component';
import { AddCostProfitCenterComponent } from '../masters/cost-profit-centers/add-cost-profit-center/add-cost-profit-center.component';
import { DistributionRulesComponent } from '../masters/distribution-rules/distribution-rules.component';
import { AddRulesComponent } from '../masters/distribution-rules/add-rules/add-rules.component';
import { EmployeeTypeComponent } from '../masters/employee-type/employee-type.component';
import { CustomerReceivableAgingComponent } from '../reports/customer-receivable-aging/customer-receivable-aging.component';
import { SupplierAgingComponent } from '../reports/supplier-aging/supplier-aging.component';
import { SalesRegisterComponent } from '../reports/sales-register/sales-register.component';
import { PurchaseRegisterComponent } from '../reports/purchase-register/purchase-register.component';
import { GeneralLedgerComponent } from '../reports/general-ledger/general-ledger.component';
import { StockMovementComponent } from '../reports/stock-movement/stock-movement.component';
import { PaymentsChkComponent } from '../finance/payments-chk/payments-chk.component';
import { AddPaymentsChkComponent } from '../finance/payments-chk/add-payments-chk/add-payments-chk.component';
import { IncoTermsComponent } from '../masters/inco-terms/inco-terms.component';
import { AddIncoTermsComponent } from '../masters/inco-terms/add-inco-terms/add-inco-terms.component';
import { AddPurchaseReasonComponent } from '../masters/purchase-reason/add-purchase-reason/add-purchase-reason.component';
import { PurchaseReasonComponent } from '../masters/purchase-reason/purchase-reason.component';
import { InventoryCountingComponent } from '../finance/inventory-counting/inventory-counting.component';
import { AddInventoryCountingComponent } from '../finance/inventory-counting/add-inventory-counting/add-inventory-counting.component';
import { InstallReqComponent } from '../service/install-req/install-req.component';
import { AddInstallReqComponent } from '../service/install-req/add-install-req/add-install-req.component';
import { InstallAssignComponent } from '../service/install-assign/install-assign.component';
import { AddInstallAssignComponent } from '../service/install-assign/add-install-assign/add-install-assign.component';
import { PreInstallCheckComponent } from '../service/pre-install-check/pre-install-check.component';
import { AddPreInstallCheckComponent } from '../service/pre-install-check/add-pre-install-check/add-pre-install-check.component';
import { InstallCompletionComponent } from '../service/install-completion/install-completion.component';
import { AddInstallCompletionComponent } from '../service/install-completion/add-install-completion/add-install-completion.component';
import { ServiceTypeComponent } from '../service/service-type/service-type.component';
import { AddServiceTypeComponent } from '../service/service-type/add-service-type/add-service-type.component';
import { ServiceContractComponent } from '../service/service-contract/service-contract.component';
import { AddServiceContractComponent } from '../service/service-contract/add-service-contract/add-service-contract.component';
import { ServiceCallComponent } from '../service/service-call/service-call.component';
import { AddServiceCallComponent } from '../service/service-call/add-service-call/add-service-call.component';
import { EngineerAllocationComponent } from '../service/engineer-allocation/engineer-allocation.component';
import { AddEngineerAllocationComponent } from '../service/engineer-allocation/add-engineer-allocation/add-engineer-allocation.component';
import { ServiceExecutionComponent } from '../service/service-execution/service-execution.component';
import { AddServiceExecutionComponent } from '../service/service-execution/add-service-execution/add-service-execution.component';
import { SpareRequestComponent } from '../service/spare-request/spare-request.component';
import { AddSpareRequestComponent } from '../service/spare-request/add-spare-request/add-spare-request.component';
import { ServiceCompletionComponent } from '../service/service-completion/service-completion.component';
import { AddServiceCompletionComponent } from '../service/service-completion/add-service-completion/add-service-completion.component';
import { ServiceFeedbackComponent } from '../service/service-feedback/service-feedback.component';
import { AddServiceFeedbackComponent } from '../service/service-feedback/add-service-feedback/add-service-feedback.component';
import { CustomerComplaintComponent } from '../service/customer-complaint/customer-complaint.component';
import { AddCustomerComplaintComponent } from '../service/customer-complaint/add-customer-complaint/add-customer-complaint.component';
import { AddCorrectiveActionComponent } from '../service/corrective-action/add-corrective-action/add-corrective-action.component';
import { CorrectiveActionComponent } from '../service/corrective-action/corrective-action.component';
import { StockOpeningComponent } from '../finance/stock-opening/stock-opening.component';
import { AddStockOpeningComponent } from '../finance/stock-opening/add-stock-opening/add-stock-opening.component';
import { GlOpeningComponent } from '../finance/gl-opening/gl-opening.component';
import { AddGlOpeningComponent } from '../finance/gl-opening/add-gl-opening/add-gl-opening.component';
import { ContraComponent } from '../finance/contra/contra.component';
import { AddContraComponent } from '../finance/contra/add-contra/add-contra.component';
import { ColorSettingsComponent } from '../settings/color-settings/color-settings.component';
import { LandedcostComponent } from '../purchase/landedcost/landedcost.component';
import { AddLandedcostComponent } from '../purchase/landedcost/add-landedcost/add-landedcost.component';
import { CustomerOpeningComponent } from '../finance/customer-opening/customer-opening.component';
import { AddCustomerOpeningComponent } from '../finance/customer-opening/add-customer-opening/add-customer-opening.component';
import { BpGroupComponent } from '../masters/bp-group/bp-group.component';
import { HsnCodeComponent } from '../masters/hsn-code/hsn-code.component';
import { BpOpeningComponent } from '../finance/bp-opening/bp-opening.component';
import { AddBpOpeningComponent } from '../finance/bp-opening/add-bp-opening/add-bp-opening.component';
import { BranchDetailsComponent } from '../masters/branch-details/branch-details.component';
import { AddBranchComponent } from '../masters/branch-details/add-branch/add-branch.component';
import { SourceComponent } from '../masters/source/source.component';
import { CityComponent } from '../masters/city/city.component';
import { EnquiryProductCodeComponent } from '../masters/enquiry-product-code/enquiry-product-code.component';
import { SalesQuotationReportComponent } from '../reports/sales-quotation-report/sales-quotation-report.component';
import { StocksInOutComponent } from '../reports/stocks-in-out/stocks-in-out.component';
import { SalesDeliveryReportComponent } from '../reports/sales-delivery-report/sales-delivery-report.component';
import { SalesInvoiceReportComponent } from '../reports/sales-invoice-report/sales-invoice-report.component';
import { EmpSalesReportComponent } from '../reports/emp-sales-report/emp-sales-report.component';
import { SupplierMovingReportComponent } from '../reports/supplier-moving-report/supplier-moving-report.component';
import { ExecutiveStockReportComponent } from '../reports/executive-stock-report/executive-stock-report.component';
import { InternalReconciliationComponent } from '../finance/internal-reconciliation/internal-reconciliation.component';
import { SalesOrderRegisterReportComponent } from '../reports/sales-order-register-report/sales-order-register-report.component';
import { StockMovementReportComponent } from '../reports/stock-movement-report/stock-movement-report.component';
import { EnquiryClosedCallsComponent } from '../reports/enquiry-closed-calls/enquiry-closed-calls.component';
import { PurchaseInvoiceReportComponent } from '../reports/purchase-invoice-report/purchase-invoice-report.component';
import { ShowroomSourceWiseCombinedComponent } from '../reports/showroom-source-wise-combined/showroom-source-wise-combined.component';
import { CustomerAgingReportComponent } from '../reports/customer-aging-report/customer-aging-report.component';
import { IncomingPaymentsReportComponent } from '../reports/incoming-payments-report/incoming-payments-report.component';
import { OutgoingPaymentsReportComponent } from '../reports/outgoing-payments-report/outgoing-payments-report.component';
import { LowStockAlertReportComponent } from '../reports/low-stock-alert-report/low-stock-alert-report.component';
import { SalesOrderQtyReportComponent } from '../reports/sales-order-qty-report/sales-order-qty-report.component';
import { AddserviceinvoiceComponent } from '../service/service-invoice/add-service-invoice/add-service-invoice.component'
import { ServiceInvoiceComponent } from '../service/service-invoice/service-invoice.component';
import { PMSComponent } from '../service/pms/pms.component';
import { AddPmsComponent } from '../service/pms/add-pms/add-pms.component';
import { AmcComponent } from '../service/amc/amc.component';
import { AddAmcComponent } from '../service/amc/add-amc/add-amc.component';
import { SpareInvoiceComponent } from '../service/spare-invoice/spare-invoice.component';
import { AddSpareInvoiceComponent } from '../service/spare-invoice/add-spare-invoice/add-spare-invoice.component';
import { SalesCreditMemoReportComponent } from '../reports/sales-credit-memo-report-report/sales-credit-memo-report.component';
import { PurchaseServiceInvoiceComponent } from '../purchase/service-invoice/service-invoice.component';
import { AddServiceInvoiceComponent } from '../purchase/service-invoice/add-service-invoice/add-service-invoice.component';
import { SalesCreditMemoDocwiseReportComponent } from '../reports/sales-credit-memo-docwise-report/sales-credit-memo-docwise-report.component';
import { EmployeeWiseConsolidateReportComponent } from '../reports/employee-wise-consolidate-report/employee-wise-consolidate-report.component';
import { TargetComponent } from '../masters/target/target.component';
import { AddTargetComponent } from '../masters/target/add-target/add-target.component';
import { EmployeeMonthlySalesReportComponent } from '../reports/employee-monthly-sales-report/employee-monthly-sales-report.component';
import { SalesEnquiryBranchReportComponent } from '../reports/sales-enquiry-branch-report/sales-enquiry-branch-report.component';
import { SalesQuotationBranchReportComponent } from '../reports/sales-quotation-branch-report/sales-quotation-branch-report.component';
import { SalesOrderBranchReportComponent } from '../reports/sales-order-branch-report/sales-order-branch-report.component';
import { SalesCreditmemoBranchReportComponent } from '../reports/sales-creditmemo-branch-report/sales-creditmemo-branch-report.component';
import { SalesInvoiceBranchReportComponent } from '../reports/sales-invoice-branch-report/sales-invoice-branch-report.component';
import { PurchaseCreditmemoReportComponent } from '../reports/purchase-creditmemo-report/purchase-creditmemo-report.component';
import { PurchaseInvoiceDetailedReportComponent } from '../reports/purchase-invoice-detailed-report/purchase-invoice-detailed-report.component';
import { PurchaseConsolidateReportComponent } from '../reports/purchase-consolidate-report/purchase-consolidate-report.component';
import { SpareDeliveryComponent } from '../service/spare-delivery/spare-delivery.component';
import { AddSpareDeliveryComponent } from '../service/spare-delivery/add-spare-delivery/add-spare-delivery.component';
import { ExpenditureConsolidateBranchWiseReportComponent } from '../reports/expenditure-consolidate-branch-wise-report/expenditure-consolidate-branch-wise-report.component';
import { SalesOrderConsolidateReportComponent } from '../reports/sales-order-consolidate-report/sales-order-consolidate-report.component';
import { ClosingStockBranchReportComponent } from '../reports/closing-stock-branch-report/closing-stock-branch-report.component';
import { ContraReportComponent } from '../reports/contra-report/contra-report.component';
import { ItemWiseSalesReportComponent } from '../reports/item-wise-sales-report/item-wise-sales-report.component';
import { StockInOutBranchReportComponent } from '../reports/stock-in-out-branch-report/stock-in-out-branch-report.component';
import { FaqComponent } from '../settings/faq/faq.component';
@Injectable({
  providedIn: 'root',
})
export class RouteResolverService {
  constructor(private router: Router) { }

  async getComponentFromRoutename(route: string): Promise<Type<any>> {
    switch (route) {
      case 'dashboard':
        return DashboardComponent;
      case 'nexora-assistance':
        return NexoraAiChatbotComponent;
      case 'databases':
        return DatabaseConnectionsComponent;
      case 'datamesh':
        return DatameshExplorerComponent;
      case 'branch':
        return BranchComponent;
      case 'inco-terms':
        return IncoTermsComponent;
      case 'departments':
        return DepartmentsComponent;
      case 'employee-type':
        return EmployeeTypeComponent;
      case 'hsn-code':
        return HsnCodeComponent;
      case 'target':
        return TargetComponent;

      default:
        throw new Error('Unknown route: ' + route);
    }
  }

  // getComponentFromRoute(key: string): any {
  //   // Strip prefixes like 'masters/' from the key
  //   const cleanedKey = this.cleanKey(key);
  //   console.log('  found for key:', this.router.config.length);
  //   // Search through the route configuration
  //   const routeConfig = this.findRouteConfig(this.router.config, cleanedKey);
  //   if (routeConfig?.component) {
  //     console.log('Resolved Component:', routeConfig.component.name);
  //     return routeConfig.component;
  //   }

  //   console.error('No component found for key:', cleanedKey);
  //   return null;
  // }

  // // Recursive function to find a matching route
  // private findRouteConfig(routes: Route[], key: string): Route | null {
  //   let fullpath1 = "";
  //   for (const route of routes) {
  //     const fullPath = this.getFullPath(route);
  //     fullpath1 = fullpath1+"---"+fullPath;
  //    // console.log("fullPath:",fullPath)
  //     if (fullPath === key && route.component) {
  //       return route; // Found the matching route
  //     }

  //     // Check child routes recursively
  //     if (route.children) {
  //       const childMatch = this.findRouteConfig(route.children, key);
  //       if (childMatch) {
  //         return childMatch;
  //       }
  //     }
  //   }
  //   console.log("fullPath:",fullpath1)
  //   return null;
  // }

  // Main function to get the component for a given key (route)
  async getComponentFromRoute(key: string): Promise<any> {
    const cleanedKey = this.cleanKey(key); // Clean the key to match route paths
    console.log('Key to resolve:', cleanedKey);

    // Resolve all routes (including lazy-loaded ones)
    const allRoutes = await this.resolveAllRoutes();
    // console.log('Resolved Routes:', allRoutes);

    // Find the matching route
    const routeConfig = this.findRouteConfig(allRoutes, cleanedKey);

    if (routeConfig?.component) {
      // console.log('Resolved Component:', routeConfig.component.name);
      return routeConfig.component;
    } else {
      let component: any;

      switch (cleanedKey) {
        case 'dashboard':
          component = DashboardComponent;
          break;
        case 'nexora-assistance':
          component = NexoraAiChatbotComponent;
          break;
        case 'databases':
          component = DatabaseConnectionsComponent;
          break;
        case 'datamesh':
          component = DatameshExplorerComponent;
          break;
        /*------------------Master Module-------------------------------*/
        case 'items':
          component = ItemsComponent;
          break;
        case 'items/add':
          component = AdditemComponent;
          break;
        case 'items/edit':
          component = AdditemComponent;
          break;
        case 'businesspartner':
          component = BusinesspartnerComponent;
          break;
        case 'businesspartner/add':
          component = AddpartnerComponent;
          break;
        case 'businesspartner/edit':
          component = AddpartnerComponent;
          break;
        case 'employees/add':
          component = AddempComponent;
          break;
        case 'employees/edit':
          component = AddempComponent;
          break;

        case 'target':
        case 'masters/target':
          component = TargetComponent;
          break;
        case 'target/add':
        case 'masters/target/add':
          component = AddTargetComponent;
          break;
        case 'target/edit':
        case 'masters/target/edit':
          component = AddTargetComponent;
          break;

        case 'uom-conversion':
          component = UomConversionComponent;
          break;
        case 'uom-conversion/add':
          component = AddConversionComponent;
          break;
        case 'uom-conversion/edit':
          component = AddConversionComponent;
          break;

        case 'exchange-rates':
          component = ExchangeRateComponent;
          break;
        case 'exchange-rates/add':
          component = AddexchangeRateComponent;
          break;
        case 'exchange-rates/edit':
          component = AddexchangeRateComponent;
          break;

        case 'accounttype':
          component = AccounttypeComponent;
          break;

        case 'master/gl-account-determination':
          component = GlAccountDeterminationComponent;
          break;

        case 'master/gl-account-determination/add':
          component = AddGlAccountDeterminationComponent;
          break;

        case 'master/gl-account-determination/edit':
          component = AddGlAccountDeterminationComponent;
          break;

        case 'master/inco-terms':
          component = IncoTermsComponent;
          break;

        case 'master/inco-terms/add':
          component = AddIncoTermsComponent;
          break;

        case 'master/inco-terms/edit':
          component = AddIncoTermsComponent;
          break;

        case 'master/purchase-reason':
          component = PurchaseReasonComponent;
          break;

        case 'masters/source':
          component = SourceComponent;
          break;

        case 'masters/enquiry-product-code':
          component = EnquiryProductCodeComponent;
          break;


        case 'master/city':
          component = CityComponent;
          break;


        case 'master/purchase-reason/add':
          component = AddPurchaseReasonComponent;
          break;

        case 'master/purchase-reason/edit':
          component = AddPurchaseReasonComponent;
          break;

        case 'bp-group':
          component = BpGroupComponent;
          break;

        case 'cost-heads':
          component = CostHeadsComponent;
          break;
        case 'cost-heads/add':
          component = AddHeadsComponent;
          break;
        case 'cost-heads/edit':
          component = AddHeadsComponent;
          break;

        case 'cost-profit-centers':
          component = CostProfitCentersComponent;
          break;
        case 'cost-profit-centers/add':
          component = AddCostProfitCenterComponent;
          break;
        case 'cost-profit-centers/edit':
          component = AddCostProfitCenterComponent;
          break;
        case 'distribution-rules':
          component = DistributionRulesComponent;
          break;
        case 'distribution-rules/add':
          component = AddRulesComponent;
          break;
        case 'distribution-rules/edit':
          component = AddRulesComponent;
          break;

        case 'branch-details':
          component = BranchDetailsComponent;
          break;
        case 'branch-details/add':
          component = AddBranchComponent;
          break;
        case 'branch-details/edit':
          component = AddBranchComponent;
          break;

        /*------------------------CRM---------------------------------------- */
        case 'crm/activity':
          component = CrmActivityComponent;
          break;
        case 'crm/activity/add':
          component = AddCrmactivityComponent;
          break;
        case 'crm/activity/edit':
          component = AddCrmactivityComponent;
          break;
        case 'crm/campaign':
          component = CampaignComponent;
          break;
        case 'crm/campaign/add':
          component = AddCampaignComponent;
          break;
        case 'crm/campaign/edit':
          component = AddCampaignComponent;
          break;
        case 'crm/opportunity':
          component = OpportunityComponent;
          break;
        case 'crm/opportunity/add':
          component = AddOpportunityComponent;
          break;
        case 'crm/opportunity/edit':
          component = AddOpportunityComponent;
          break;
        // case "crm/opportunity-stage":
        //   component = OpportunityComponent;
        //   break;
        // case "crm/opportunity-stage/add":
        //   component = AddOpportunityComponent;
        //   break;
        // case "crm/opportunity-stage/edit":
        //   component = AddOpportunityComponent;
        //   break;

        /*------------------Finance Payment Module-------------------------------*/
        case '/payments/incoming':
          component = IncomingPaymentsComponent;
          break;
        case 'payments/incoming/add':
          component = AddIncomingComponent;
          break;
        case 'payments/incoming/edit':
          component = AddIncomingComponent;
          break;
        case '/payments/outgoing':
          component = OutgoingPaymentsComponent;
          break;
        case 'payments/outgoing/add':
          component = AddOutgoingComponent;
          break;
        case 'payments/outgoing/edit':
          component = AddOutgoingComponent;
          break;
        case '/payments/reconcile':
          component = BankingReconcileComponent;
          break;
        case 'payments/reconcile/add':
          component = AddReconcileComponent;
          break;

        case 'payments-chk':
          component = PaymentsChkComponent;
          break;
        case 'finance/payments-chk/add':
          component = AddPaymentsChkComponent;
          break;
        case 'payments-chk/edit':
          component = AddPaymentsChkComponent;
          break;

        case 'inventory-counting':
          component = InventoryCountingComponent;
          break;
        case 'inventory-counting/add':
          component = AddInventoryCountingComponent;
          break;
        case 'inventory-counting/edit':
          component = AddInventoryCountingComponent;
          break;

        case 'stock-opening':
          component = StockOpeningComponent;
          break;
        case 'stock-opening/add':
          component = AddStockOpeningComponent;
          break;
        case 'stock-opening/edit':
          component = AddStockOpeningComponent;
          break;

        case 'bp-opening':
          component = BpOpeningComponent;
          break;
        case 'bp-opening/add':
          component = AddBpOpeningComponent;
          break;
        case 'bp-opening/edit':
          component = AddBpOpeningComponent;
          break;

        case 'gl-account-determination':
          component = GlAccountDeterminationComponent;
          break;

        case 'gl-account-determination/add':
          component = AddGlAccountDeterminationComponent;
          break;

        case 'gl-account-determination/edit':
          component = AddGlAccountDeterminationComponent;
          break;


        case 'customer-opening':
          component = CustomerOpeningComponent;
          break;
        case 'customer-opening/add':
          component = AddCustomerOpeningComponent;
          break;
        case 'customer-opening/edit':
          component = AddCustomerOpeningComponent;
          break;

        case 'gl-opening':
          component = GlOpeningComponent;
          break;
        case 'gl-opening/add':
          component = AddGlOpeningComponent;
          break;
        case 'gl-opening/edit':
          component = AddGlOpeningComponent;
          break;
        case 'internal-reconciliation':
          component = InternalReconciliationComponent;
          break;


        case 'contra':
          component = ContraComponent;
          break;
        case 'contra/add':
          component = AddContraComponent;
          break;
        case 'contra/edit':
          component = AddContraComponent;
          break;

        /*------------------Payroll Module---------------  selvi ----------------*/
        case 'payroll/leave-app':
          component = LeaveApplicationComponent;
          break;
        case 'payroll/bank-transfer-reports':
          component = BankTransferReportsComponent;
          break;
        case 'payroll/leave-rejoin':
          component = LeaveRejoinComponent;
          break;
        case 'payroll/daily-attendance':
          component = DailyAttendanceComponent;
          break;
        case 'payroll/monthly-attendance':
          component = MonthlyAttendanceComponent;
          break;
        case 'payroll/monthly-attendance/add':
          component = AddMonthlyAttendanceComponent;
          break;
        case 'payroll/monthly-attendance/edit':
          component = AddMonthlyAttendanceComponent;
          break;
        case 'payroll/payroll-process':
          component = PayrollProcessComponent;
          break;
        case 'payroll/payroll-process/add':
          component = AddPayrollProcessComponent;
          break;
        case 'payroll/payroll-process/edit':
          component = AddPayrollProcessComponent;
          break;
        case 'payroll/final-settlement':
          component = FinalSettlementComponent;
          break;
        case 'payroll/final-settlement/add':
          component = AddFinalSettleComponent;
          break;
        case 'payroll/final-settlement/edit':
          component = AddFinalSettleComponent;
          break;

        /*------------------Purchase  Module-------------------------------*/
        case '/purchase/indent':
          component = IndentComponent;
          break;
        case 'purchase/indent/add':
          component = AddindentComponent;
          break;
        case 'purchase/indent/edit':
          component = AddindentComponent;
          break;

        case '/purchase/enquiry':
          component = PurchaseEnquiryComponent;
          break;
        case 'purchase/enquiry/add':
          component = AddenquiryComponent;
          break;
        case 'purchase/enquiry/edit':
          component = AddenquiryComponent;
          break;

        case 'purchase/serviceinvoice':
          component = PurchaseServiceInvoiceComponent;
          break;
        case 'purchase/serviceinvoice/add':
          component = AddServiceInvoiceComponent;
          break;
        case 'purchase/serviceinvoice/edit':
          component = AddServiceInvoiceComponent;
          break;

        case '/purchase/quotation':
          component = PurchaseQuotationComponent;
          break;
        case 'purchase/quotation/add':
          component = PurchaseAddQuotationComponent;
          break;
        case 'purchase/quotation/edit':
          component = PurchaseAddQuotationComponent;
          break;
        case '/purchase/comparequotation':
          component = ComparequoteComponent;
          break;
        case 'purchase/comparequotation/add':
          component = AddcompareComponent;
          break;
        case 'purchase/comparequotation/edit':
          component = AddcompareComponent;
          break;
        case '/purchase/orders':
          component = PurhcaseOrdersComponent;
          break;

        case 'purchase/orders/add':
          component = AddPurchaseOrders;
          break;
        case 'purchase/orders/edit':
          component = AddPurchaseOrders;
          break;
        case '/purchase/receipt':
          component = GoodsreceiptComponent;
          break;
        case 'purchase/receipt/add':
          component = AddreceiptComponent;
          break;
        case 'purchase/receipt/edit':
          component = AddreceiptComponent;
          break;
        case '/purchase/invoice':
          component = ApInvoiceComponent;
          break;
        case 'purchase/invoice/add':
          component = AddPurchaseInvoice;
          break;
        case 'purchase/invoice/edit':
          component = AddPurchaseInvoice;
          break;
        case '/purchase/creditmemo':
          component = CreditmemoComponent;
          break;
        case 'purchase/creditmemo/add':
          component = AddPurchaseCredit;
          break;
        case 'purchase/creditmemo/edit':
          component = AddPurchaseCredit;
          break;
        case '/purchase/return':
          component = GoodsreturnComponent;
          break;
        case 'purchase/return/add':
          component = AddPurchaseReturn;
          break;
        case 'purchase/return/edit':
          component = AddPurchaseReturn;
          break;

        case '/purchase/advancepay':
          component = PurchaseAdvancePayment;
          break;
        case 'purchase/advancepay/add':
          component = AddPurchaseAdvancePayment;
          break;
        case 'purchase/advancepay/edit':
          component = AddPurchaseAdvancePayment;
          break;


        case '/purchase/landedcost':
          component = LandedcostComponent;
          break;
        case 'purchase/landedcost/add':
          component = AddLandedcostComponent;
          break;
        case 'purchase/landedcost/edit':
          component = AddLandedcostComponent;
          break;

        /*------------------Sales Module-------------------------------*/

        case 'sales/enquiry':
          component = SalesEnquiryComponent;
          break;

        case 'sales/enquiry/add':
          component = AddSalesenquiryComponent;
          break;
        case 'sales/enquiry/edit':
          component = AddSalesenquiryComponent;
          break;

        case 'sales/quotation':
          component = SalesQuotationComponent;
          break;
        case 'sales/quotation/add':
          component = AddquoteComponent;
          break;
        case 'sales/quotation/edit':
          component = AddquoteComponent;
          break;
        case 'sales/orders':
          component = SalesOrderComponent;
          break;
        case 'sales/orders/add':
          component = AddorderComponent;
          break;
        case 'sales/orders/edit':
          component = AddorderComponent;
          break;
        case '/sales/delivery':
          component = SalesDeliveryComponent;
          break;
        case 'sales/delivery/add':
          component = AdddeliveryComponent;
          break;
        case 'sales/delivery/edit':
          component = AdddeliveryComponent;
          break;
        case '/sales/returnrequest':
          component = SalesReturnrequestComponent;
          break;
        case 'sales/returnrequest/add':
          component = AddreturnComponent;
          break;
        case 'sales/returnrequest/edit':
          component = AddreturnComponent;
          break;
        case '/sales/invoice':
          component = SalesInvoiceComponent;
          break;
        case 'sales/invoice/add':
          component = AddSalesInvoice;
          break;
        case 'sales/invoice/edit':
          component = AddSalesInvoice;
          break;
        case '/sales/credit':
          component = SalesCreditmemoComponent;
          break;
        case 'sales/credit/add':
          component = AddcreditComponent;
          break;
        case 'sales/credit/edit':
          component = AddcreditComponent;
          break;

        case '/sales/advance-payment':
          component = SalesAdvancePayment;
          break;
        case 'sales/advance-payment/add':
          component = AddSalesAdvancePayment;
          break;

        case 'sales/advance-payment/edit':
          component = AddSalesAdvancePayment;
          break;

        case 'sales/advance-payment/find':
          component = FindAdvancePaymentComponent;
          break;

        /*------------------Fleet Maintainence Module-------------------------------*/
        case 'maintenance/category':
          component = CategoryComponent;
          break;
        case 'maintenance/activity':
          component = ActivityComponent;
          break;

        case 'maintenance/vehicles':
          component = VehicleComponent;
          break;
        case 'maintenance/pm-checklist':
          component = PmChecklistComponent;
          break;

        case 'maintenance/maintenance-plan':
          component = MaintenancePlanComponent;
          break;
        case 'maintenance/maintenance-plan/add':
          component = AddMplanComponent;
          break;
        case 'maintenance/maintenance-plan/edit':
          component = AddMplanComponent;
          break;

        case 'maintenance/maintenance-carried':
          component = MaintenanceCarriedoutComponent;
          break;
        case 'maintenance/maintenance-carried/add':
          component = AddMcarriedoutComponent;
          break;
        case 'maintenance/maintenance-carried/edit':
          component = AddMcarriedoutComponent;
          break;
        case 'maintenance/job-card':
          component = JobCardComponent;
          break;
        case 'maintenance/job-card/add':
          component = AddJobCardComponent;
          break;
        case 'maintenance/job-card/edit':
          component = AddJobCardComponent;
          break;
        case 'maintenance/log-sheet':
          component = LogSheetComponent;
          break;
        case 'maintenance/log-sheet/add':
          component = AddLogSheetComponent;
          break;
        case 'maintenance/log-sheet/edit':
          component = AddLogSheetComponent;
          break;
        case 'maintenance/mobilization':
          component = MobilizationComponent;
          break;
        case 'maintenance/mobilization/add':
          component = AddMobilizationComponent;
          break;
        case 'maintenance/mobilization/edit':
          component = AddMobilizationComponent;
          break;
        case 'maintenance/tanker-fuel-transfer':
          component = TankerFuelTransferComponent;
          break;
        case 'maintenance/tanker-fuel-transfer/add':
          component = AddTankerFuelComponent;
          break;
        case 'maintenance/tanker-fuel-transfer/edit':
          component = AddTankerFuelComponent;
          break;

        case 'maintenance/fuel-distribution':
          component = FuelDistributionComponent;
          break;
        case 'maintenance/fuel-distribution/add':
          component = AddDistributionComponent;
          break;
        case 'maintenance/fuel-distribution/edit':
          component = AddDistributionComponent;
          break;
        case 'maintenance/fleet-history-reports':
          component = FleetHistoryReportsComponent;
          break;
        case 'maintenance/vehicle-equipment-reports':
          component = VehicleEquipmentReportsComponent;
          break;
        case 'maintenance/fleet-details-reports':
          component = FleetHistorydetailsReportsComponent;
          break;
        case 'maintenance/fuel-summary-reports':
          component = FuelSummaryReportsComponent;
          break;

        case '/maintenance/jobcard-sheet':
          component = JobacardSheetComponent;
          break;
        case '/maintenance/maintenancecarried-sheet':
          component = MaintenancecarriedSheetComponent;
          break;

        case 'maintenance/vehicle-expense-reports':
          component = VehicleExpenseReportsComponent;
          break;
        case 'maintenance/jobcard-details-reports':
          component = JobcardDetailsReportsComponent;
          break;

        /*------------------Material Module-------------------------------*/
        case 'material/receipt':
          component = MaterialReceipt;
          break;
        case 'material/receipt/add':
          component = AddMaterialReceipt;
          break;
        case 'material/receipt/edit':
          component = AddMaterialReceipt;
          break;
        case 'material/issue':
          component = MaterialIssue;
          break;
        case 'material/issue/add':
          component = AddMaterialIssue;
          break;
        case 'material/issue/edit':
          component = AddMaterialIssue;
          break;
        case 'material/transfer-request':
          component = MaterialTransferRequest;
          break;
        case 'material/transfer-request/add':
          component = AddMaterialTransferRequest;
          break;
        case 'material/transfer-request/edit':
          component = AddMaterialTransferRequest;
          break;
        case 'material/transfer':
          component = MaterialTransfer;
          break;
        case 'material/transfer/add':
          component = AddMaterialTransfer;
          break;

        case 'material/transfer/edit':
          component = AddMaterialTransfer;
          break;

        case 'material/customer-receipt':
          component = CustomerReceiptComponent;
          break;
        case 'material/customer-receipt/add':
          component = AddCreceiptComponent;
          break;
        case 'material/customer-receipt/edit':
          component = AddCreceiptComponent;
          break;
        /*------------------Reports Module-------------------------------*/

        case 'reports/inventory-audit':
          component = InventoryAuditComponent;
          break;
        case 'reports/po-register':
          component = PoRegisterComponent;
          break;
        case 'reports/so-register':
          component = SoRegisterComponent;
          break;

        case 'reports/enquiry-closed-calls':
          component = EnquiryClosedCallsComponent;
          break;

        case 'reports/showroom-source-wise-combined':
          component = ShowroomSourceWiseCombinedComponent;
          break;

        case 'reports/lpo-details':
          component = LpoDetailsComponent;
          break;
        case 'reports/lpo-monthly-summary':
          component = LpoMonthlySummaryComponent;
          break;
        case 'reports/lpo-yearly-summary':
          component = LpoYearlySummaryComponent;
          break;
        case 'reports/lpo-daily-summary':
          component = LpoDailySummaryComponent;
          break;
        case 'reports/spareparts-usage-details':
          component = SparepartsUsageDetailsComponent;
          break;
        case 'reports/balance-sheets':
          component = BalanceSheetComponent;
          break;
        case 'reports/expenditure-report':
          component = ExpenditureReportComponent;
          break;
        case 'reports/gp-report':
          component = GpReportComponent;
          break;
        case 'reports/branchwise-expenditure-report':
          component = ExpenditureBranchWiseReportComponent;
          break;
        case 'reports/customer-receivable-aging':
          component = CustomerReceivableAgingComponent;
          break;
        case 'reports/customer-aging-report':
          component = CustomerAgingReportComponent;
          break;
        case 'reports/incoming-payments-report':
          component = IncomingPaymentsReportComponent;
          break;
        case 'reports/outgoing-payments-report':
          component = OutgoingPaymentsReportComponent;
          break;
        case 'reports/supplier-aging':
          component = SupplierAgingComponent;
          break;
        case 'reports/sales-register':
          component = SalesRegisterComponent;
          break;
        case 'reports/purchase-register':
          component = PurchaseRegisterComponent;
          break;
        case 'reports/trial-balance':
          component = TrialBalanceComponent;
          break;
        case 'reports/profit-loss-statement':
          component = ProfitLossStatementComponent;
          break;
        case '/reports/tax-invoice':
          component = TaxInvoiceComponent;
          break;
        case '/reports/purchase-invoice':
          component = PurchaseInvoicePdfComponent;
          break;
        case '/reports/sales-invoice':
          component = SalesInvoicePdfComponent;
          break;
        case '/reports/delivery-order':
          component = DeliveryOrderComponent;
          break;
        case '/reports/sales-order':
          component = SalesOrderPdfComponent;
          break;
        // case '/reports/sales-order':
        //   component = SalesOrderReportComponent;
        //   break;
        case '/reports/purchase-order':
          component = PurchaseOrderPdfComponent;
          break;

        case 'reports/material-pending-reports':
          component = MaterialPendingDeliveryReportComponent;
          break;
        case 'reports/closing-stock-reports':
          component = ClosingStockReportComponent;
          break;
        case 'reports/stock-in-out-reports':
          component = StocksInOutComponent;
          break;
        case 'reports/stock-in-out-branch-report':
        case 'reports/stock-in-out-branch-reports':
          component = StockInOutBranchReportComponent;
          break;
        case 'reports/emp-sales-reports':
          component = EmpSalesReportComponent;
          break;

        case 'reports/supplier-moving-reports':
          component = SupplierMovingReportComponent;
          break;

        case 'reports/stock-ledger-reports':
          component = StockLedgerReportComponent;
          break;

        case 'reports/service-call-reports':
          component = ServiceCallReportComponent;
          break;

        case 'reports/service-call-csr-document-reports':
          component = ServiceCallCsrDocumentReportComponent;
          break;

        case 'reports/service-call-csr-engineer-reports':
          component = ServiceCallCsrEngineerReportComponent;
          break;

        case 'reports/service-pms-reports':
          component = ServicePmsReportComponent;
          break;

        case 'reports/service-pms-visit-reports':
          component = ServicePmsVisitReportComponent;
          break;

        case 'reports/service-amc-reports':
          component = ServiceAmcReportComponent;
          break;

        case 'reports/service-amc-item-reports':
          component = AmcItemWiseReportComponent;
          break;

        case 'reports/service-amc-installment-reports':
          component = AmcInstallmentWiseReportComponent;
          break;

        case 'reports/service-invoice-reports':
          component = ServiceInvoiceReportComponent;
          break;

        case 'reports/installation-request-reports':
          component = InstallationRequestReportComponent;
          break;

        case 'reports/installation-request-items-reports':
          component = InstallationRequestItemsReportComponent;
          break;

        case 'reports/installation-completion-reports':
          component = InstallationCompletionReportComponent;
          break;

        case 'reports/installation-completion-items-reports':
          component = InstallationCompletionItemsReportComponent;
          break;

        case 'reports/spare-request-reports':
          component = SpareRequestReportComponent;
          break;

        case 'reports/spare-invoice-document-reports':
          component = SpareInvoiceDocumentReportComponent;
          break;

        case 'reports/spare-invoice-item-reports':
          component = SpareInvoiceItemWiseReportComponent;
          break;

        case 'reports/spare-invoice-delivery-reports':
          component = SpareInvoiceDeliveryReportComponent;
          break;

        case 'reports/po-return-reports':
          component = PoReturnReportsComponent;
          break;

        case '/reports/purhcase-return':
          component = PurchaseReturnPdfComponent;
          break;

        case 'reports/daily-prod-item-reports':
          component = DailyprodItemReportComponent;
          break;

        case 'reports/daily-prod-reports':
          component = DailyProductionComponent;
          break;

        case 'reports/material-consoldated-report':
          component = MaterialConsolatedReportComponent;
          break;

        case 'reports/sale-enquiry-monthly-report':
          component = SaleEnquiryMonthlyReportComponent;
          break;
        case 'reports/sales-quotation-report':
          component = SalesQuotationReportComponent;
          break;
        case 'reports/sale-enquiry-monthly-yearly-report':
          component = SaleEnquiryMonthlyYearlyReportComponent;
          break;
        case 'reports/jobwork-consumption-report':
          component = JobworkConsumptionReportComponent;
          break;
        case 'reports/jobwork-outstanding-report':
          component = JobworkOutstandingReportComponent;
          break;

        case 'reports/general-ledger':
          component = GeneralLedgerComponent;
          break;

        case 'reports/stock-movement':
          component = StockMovementComponent;
          break;

        case 'reports/sales-delivery-report':
          component = SalesDeliveryReportComponent;
          break;

        case 'reports/sales-invoice-report':
          component = SalesInvoiceReportComponent;
          break;
        case 'reports/executive-stock-report':
          component = ExecutiveStockReportComponent;
          break;
        case 'reports/sales-order-register-report':
          component = SalesOrderRegisterReportComponent;
          break;

        case 'reports/stock-movement-report':
          component = StockMovementReportComponent;
          break;

        case 'reports/closing-stock-branch-report':
        case 'reports/closing-stock-branch-reports':
          component = ClosingStockBranchReportComponent;
          break;

        case 'reports/contra-report':
          component = ContraReportComponent;
          break;

        case 'reports/low-stock-alert-report':
          component = LowStockAlertReportComponent;
          break;

        case 'reports/sales-order-qty-report':
          component = SalesOrderQtyReportComponent;
          break;

        case 'reports/purchase-invoice-report':
          component = PurchaseInvoiceReportComponent;
          break;
        case 'reports/sales-credit-memo-report':
          component = SalesCreditMemoReportComponent;
          break;

        case 'reports/sales-credit-memo-docwise-report':
          component = SalesCreditMemoDocwiseReportComponent;
          break;

        case 'reports/employee-wise-consolidate-report':
          component = EmployeeWiseConsolidateReportComponent;
          break;

        case 'reports/employee-monthly-sales-report':
          component = EmployeeMonthlySalesReportComponent;
          break;

        case 'reports/sales-enquiry-branch-report':
          component = SalesEnquiryBranchReportComponent;
          break;

        case 'reports/sales-quotation-branch-report':
          component = SalesQuotationBranchReportComponent;
          break;

        case 'reports/sales-order-branch-report':
          component = SalesOrderBranchReportComponent;
          break;

        case 'reports/sales-invoice-branch-report':
          component = SalesInvoiceBranchReportComponent;
          break;

        case 'reports/sales-creditmemo-branch-report':
          component = SalesCreditmemoBranchReportComponent;
          break;

        case 'reports/purchase-creditmemo-report':
          component = PurchaseCreditmemoReportComponent;
          break;

        case 'reports/purchase-invoice-detailed-report':
          component = PurchaseInvoiceDetailedReportComponent;
          break;

        case 'reports/purchase-consolidate-report':
          component = PurchaseConsolidateReportComponent;
          break;

        case 'reports/expenditure-consolidated-report':
          component = ExpenditureConsolidateReportComponent;
          break;

        case 'reports/expenditure-consolidate-branch-wise-report':
          component = ExpenditureConsolidateBranchWiseReportComponent;
          break;

        case 'reports/sales-order-consolidate-report':
          component = SalesOrderConsolidateReportComponent;
          break;

        case 'reports/item-wise-sales-report':
          component = ItemWiseSalesReportComponent;
          break;
        /*------------------Service Module-------------------------------*/

        case 'service/install-req':
          component = InstallReqComponent;
          break;
        case 'service/install-req/add':
          component = AddInstallReqComponent;
          break;
        case 'service/install-req/edit':
          component = AddInstallReqComponent;
          break;

        case 'service/install-assign':
          component = InstallAssignComponent;
          break;
        case 'service/install-assign/add':
          component = AddInstallAssignComponent;
          break;
        case 'service/install-assign/edit':
          component = AddInstallAssignComponent;
          break;

        case 'service/pre-install-check':
          component = PreInstallCheckComponent;
          break;
        case 'service/pre-install-check/add':
          component = AddPreInstallCheckComponent;
          break;
        case 'service/pre-install-check/edit':
          component = AddPreInstallCheckComponent;
          break;

        case 'service/install-completion':
          component = InstallCompletionComponent;
          break;
        case 'service/install-completion/add':
          component = AddInstallCompletionComponent;
          break;
        case 'service/install-completion/edit':
          component = AddInstallCompletionComponent;
          break;

        case 'service/service-type':
          component = ServiceTypeComponent;
          break;
        case 'service/service-type/add':
          component = AddServiceTypeComponent;
          break;
        case 'service/service-type/edit':
          component = AddServiceTypeComponent;
          break;

        case 'service/service-invoice':
          component = ServiceInvoiceComponent;
          break;
        case 'service/service-invoice/add':
          component = AddserviceinvoiceComponent;
          break;
        case 'service/service-invoice/edit':
          component = AddserviceinvoiceComponent;
          break;
        case 'service/service-contract':
          component = ServiceContractComponent;
          break;

        case 'service/service-contract/add':
          component = AddServiceContractComponent;
          break;
        case 'service/service-contract/edit':
          component = AddServiceContractComponent;
          break;

        case 'service/service-call':
          component = ServiceCallComponent;
          break;
        case 'service/service-call/add':
          component = AddServiceCallComponent;
          break;
        case 'service/service-call/edit':
          component = AddServiceCallComponent;
          break;

        case 'service/engineer-allocation':
          component = EngineerAllocationComponent;
          break;
        case 'service/engineer-allocation/add':
          component = AddEngineerAllocationComponent;
          break;
        case 'service/engineer-allocation/edit':
          component = AddEngineerAllocationComponent;
          break;

        case 'service-execution':
          component = ServiceExecutionComponent;
          break;
        case 'service/service-execution/add':
          component = AddServiceExecutionComponent;
          break;
        case 'service/service-execution/edit':
          component = AddServiceExecutionComponent;
          break;

        case 'service/spare-request':
          component = SpareRequestComponent;
          break;
        case 'service/spare-request/add':
          component = AddSpareRequestComponent;
          break;
        case 'service/spare-request/edit':
          component = AddSpareRequestComponent;
          break;

        case 'service/pms':
          component = PMSComponent;
          break;
        case 'service/pms/add':
          component = AddPmsComponent;
          break;
        case 'service/pms/edit':
          component = AddPmsComponent;
          break;

        case 'service/amc':
          component = AmcComponent;
          break;
        case 'service/amc/add':
          component = AddAmcComponent;
          break;
        case 'service/amc/edit':
          component = AddAmcComponent;
          break;

        case 'service/service-completion':
          component = ServiceCompletionComponent;
          break;
        case 'service/service-completion/add':
          component = AddServiceCompletionComponent;
          break;
        case 'service/service-completion/edit':
          component = AddServiceCompletionComponent;
          break;

        case 'service/spare-delivery':
          component = SpareDeliveryComponent;
          break;
        case 'service/spare-delivery/add':
          component = AddSpareDeliveryComponent;
          break;
        case 'service/spare-delivery/edit':
          component = AddSpareDeliveryComponent;
          break;

        case 'service/spare-invoice':
          component = SpareInvoiceComponent;
          break;
        case 'service/spare-invoice/add':
          component = AddSpareInvoiceComponent;
          break;
        case 'service/spare-invoice/edit':
          component = AddSpareInvoiceComponent;
          break;

        case 'service/service-feedback':
          component = ServiceFeedbackComponent;
          break;
        case 'service/service-feedback/add':
          component = AddServiceFeedbackComponent;
          break;
        case 'service/service-feedback/edit':
          component = AddServiceFeedbackComponent;
          break;


        case 'service/customer-complaint':
          component = CustomerComplaintComponent;
          break;
        case 'service/customer-complaint/add':
          component = AddCustomerComplaintComponent;
          break;
        case 'service/customer-complaint/edit':
          component = AddCustomerComplaintComponent;
          break;

        case 'service/corrective-action':
          component = CorrectiveActionComponent;
          break;
        case 'service/corrective-action/add':
          component = AddCorrectiveActionComponent;
          break;
        case 'service/corrective-action/edit':
          component = AddCorrectiveActionComponent;
          break;
        /*------------------Message Module-------------------------------*/
        case '/messages/inbox':
          component = InboxComponent;
          break;
        case '/messages/alert-setup':
          component = AlertSetupComponent;
          break;
        /*------------------Project management Module-------------------------------*/
        case 'projectmanage/job-estimates':
          component = JobEstimateComponent;
          break;
        case 'projectmanage/job-estimates/add':
          component = AddJobestimateComponent;
          break;
        case 'projectmanage/job-estimates/edit':
          component = AddJobestimateComponent;
          break;
        case 'projectmanage/job-transmittal':
          component = JobTransmittalSheetComponent;
          break;
        case 'projectmanage/job-transmittal/add':
          component = AddJobtransmittalComponent;
          break;
        case 'projectmanage/job-transmittal/edit':
          component = AddJobtransmittalComponent;
          break;
        case 'projectmanage/job-costing':
          component = JobCostingComponent;
          break;
        case 'projectmanage/job-costing/add':
          component = AddJobcostingComponent;
          break;
        case 'projectmanage/job-costing/edit':
          component = AddJobcostingComponent;
          break;
        case 'projectmanage/job-costing-reports':
          component = JobCostingReportsComponent;
          break;
        case 'reports/job-costing-details':
          component = JobCostingDetailsReportsComponent;
          break;
        /*------------------Production Module(Manufacturing)-------------------------------*/
        case 'productions/bom':
          component = BillOfMaterialsComponent;
          break;
        case 'productions/bom/add':
          component = AddbomComponent;
          break;
        case 'productions/bom/edit':
          component = AddbomComponent;
          break;
        case 'comp-routing':
          component = CompRoutingComponent;
          break;
        case 'comp-routing/add':
          component = AddroutingComponent;
          break;
        case 'comp-routing/edit':
          component = AddroutingComponent;
          break;
        case 'productions/wog':
          component = WorkorderGenerationComponent;
          break;
        case 'productions/wog/add':
          component = AddWogComponent;
          break;
        case 'productions/wog/edit':
          component = AddWogComponent;
          break;
        case 'productions/wo':
          component = WorkorderComponent;
          break;
        case 'productions/wo/add':
          component = AddWoComponent;
          break;
        case 'productions/wo/edit':
          component = AddWoComponent;
          break;
        case 'productions/monthly-plan':
          component = MonthlyPlanComponent;
          break;
        case 'productions/monthly-plan/add':
          component = AddMonthlyplanComponent;
          break;
        case 'productions/monthly-plan/edit':
          component = AddMonthlyplanComponent;
          break;
        case 'productions/daily-plan':
          component = DailyPlanComponent;
          break;
        case 'productions/daily-plan/add':
          component = AddDailyplanComponent;
          break;
        case 'productions/daily-plan/edit':
          component = AddDailyplanComponent;
          break;
        case 'productions/mr-general':
          component = MaterialRequistionComponent;
          break;
        case 'productions/mr-general/add':
          component = AddmrComponent;
          break;
        case 'productions/mr-general/edit':
          component = AddmrComponent;
          break;
        case 'productions/mr-production':
          component = ProductionIndentComponent;
          break;
        case 'productions/mr-production/add':
          component = AddpindentComponent;
          break;
        case 'productions/mr-production/edit':
          component = AddpindentComponent;
          break;
        case 'productions/material-issue':
          component = MaterialIssueComponent;
          break;
        case 'productions/material-issue/add':
          component = AddmissueComponent;
          break;
        case 'productions/material-issue/edit':
          component = AddmissueComponent;
          break;
        case 'productions/wip':
          component = WipComponent;
          break;
        case 'productions/wip/add':
          component = AddWipComponent;
          break;
        case 'productions/wip/edit':
          component = AddWipComponent;
          break;
        case 'productions/item-conversion':
          component = ItemConversionComponent;
          break;
        case 'productions/item-conversion/add':
          component = AddItemConversionComponent;
          break;
        case 'productions/item-conversion/edit':
          component = AddItemConversionComponent;
          break;
        case 'productions/rejection-entry':
          component = RejectionEntryComponent;
          break;
        case 'productions/rejection-entry/add':
          component = AddRejectionComponent;
          break;
        case 'productions/rejection-entry/edit':
          component = AddRejectionComponent;
          break;

        /*------------------Job Work Module-------------------------------*/
        case 'jobwork/job-work-order':
          component = JobWorkOrderComponent;
          break;
        case 'jobwork/job-work-order/add':
          component = AddJobWorkOrderComponent;
          break;
        case 'jobwork/job-work-order/edit':
          component = AddJobWorkOrderComponent;
          break;
        case 'jobwork/job-work-delivery':
          component = JobWorkDeliveryComponent;
          break;
        case 'jobwork/job-work-delivery/add':
          component = AddJobWorkDeliveryComponent;
          break;
        case 'jobwork/job-work-delivery/edit':
          component = AddJobWorkDeliveryComponent;
          break;

        case 'jobwork/jobwork-materialreceipt':
          component = JobworkMaterialreceiptComponent;
          break;

        case 'jobwork/jobwork-materialreceipt/add':
          component = AddJobworkMaterialreceiptComponent;
          break;

        case 'jobwork/jobwork-materialreceipt/edit':
          component = AddJobworkMaterialreceiptComponent;
          break;

        case 'jobwork/jobwork-materialreturn':
          component = JobworkMaterialreturnComponent;
          break;

        case 'jobwork/jobwork-materialreturn/add':
          component = AddJobworkMaterialreturnComponent;
          break;

        case 'jobwork/jobwork-materialreturn/edit':
          component = AddJobworkMaterialreturnComponent;
          break;





        case 'jobwork/jobwork-consumption-report':
          component = JobworkConsumptionReportComponent;
          break;
        case 'jobwork/jobwork-outstanding-report':
          component = JobworkOutstandingReportComponent;
          break;

        /*------------------Settings Module-------------------------------*/
        case '/settings/websettings':
          component = WebsettingsComponent;
          break;
        case '/settings/profile':
          component = ProfileComponent;
          break;
        case '/settings/table-list':
          component = TableListComponent;
          break;

        case '/settings/excel-upload':
          component = ExcelUploadComponent;
          break;
        
        case '/settings/faq':
          component = FaqComponent;
          break;
        
        case '/settings/colors':
          component = ColorSettingsComponent;
          break;
        /*------------------Quality Module-------------------------------*/
        case 'quality/inspection':
          component = InspectionComponent;
          break;

        case 'quality/inspection/add':
          component = AddInspectionComponent;
          break;

        case 'quality/inspection/edit':
          component = AddInspectionComponent;
          break;


        case 'quality/inward-inspection':
          component = InwardInspectionComponent;
          break;

        case 'quality/inward-inspection/add':
          component = AddInwardInspectionComponent;
          break;

        case 'quality/inward-inspection/edit':
          component = AddInwardInspectionComponent;
          break;


        case 'quality/parameter':
          component = ParameterComponent;
          break;

        case 'quality/controlplan':
          component = ControlplanComponent;
          break;

        case 'quality/controlplan/add':
          component = AddControlPlanComponent;
          break;

        case 'quality/controlplan/edit':
          component = AddControlPlanComponent;
          break;

        /*----------------Sub Contract-----------*/
        case 'sub-contract/job-order':
          component = JobOrderComponent;
          break;

        case 'job-order/add':
          component = AddJobOrderComponent;
          break;

        case 'sub-contract/job-order/edit':
          component = AddJobOrderComponent;
          break;

        case 'sub-contract/joborder-amendment':
          component = JoborderAmendmentComponent;
          break;

        case 'joborder-amendment/add':
          component = AddJobOrderAmendmentComponent;
          break;
        case 'sub-contract/joborder-amendment/edit':
          component = AddJobOrderAmendmentComponent;
          break;

        case 'sub-contract/job-order-dc':
          component = JobOrderDcComponent;
          break;

        case 'job-order-dc/add':
          component = AddJobOrderDcComponent;
          break;

        case 'sub-contract/job-order-dc/edit':
          component = AddJobOrderDcComponent;
          break;

        case 'sub-contract/job-order-grn':
          component = JobOrderGrnComponent;
          break;

        case 'job-order-grn/add':
          component = AddJobOrderGrnComponent;
          break;

        case 'sub-contract/job-order-grn/edit':
          component = AddJobOrderGrnComponent;
          break;


        default:
          console.error('Component not found');
          return;
      }

      return component;
    }

    console.error('No component found for key:', cleanedKey);
    return null;
  }

  // Helper to resolve all routes (including lazy-loaded ones)
  private async resolveAllRoutes(): Promise<Route[]> {
    const routes = [...this.router.config]; // Start with root routes

    return await this.resolveLazyRoutes(routes);
  }

  // Recursively resolve lazy-loaded routes and children
  private async resolveLazyRoutes(routes: Route[]): Promise<Route[]> {
    const resolvedRoutes: Route[] = [...routes]; // Copy of current routes

    for (const route of routes) {
      // Handle lazy-loaded routes
      if (route.loadChildren && typeof route.loadChildren === 'function') {
        const module = await route.loadChildren();
        const childRoutes = (module as any)?.routes || [];
        resolvedRoutes.push(...childRoutes); // Add lazy-loaded child routes
      }

      // Handle child routes recursively
      if (route.children) {
        const childResolvedRoutes = await this.resolveLazyRoutes(
          route.children,
        );
        resolvedRoutes.push(...childResolvedRoutes);
      }
    }

    return resolvedRoutes;
  }

  // Find a matching route in the resolved list
  private findRouteConfig(routes: Route[], key: string): Route | null {
    for (const route of routes) {
      // Match the key with the route path
      if (route.path === key) {
        return route;
      }

      // Recursively search in child routes
      if (route.children) {
        const childMatch = this.findRouteConfig(route.children, key);
        if (childMatch) {
          return childMatch;
        }
      }
    }

    return null; // No match found
  }

  // Remove prefixes like 'masters/' from the key
  private cleanKey(key: string): string {
    // // Adjust the prefix here if needed
    key = key.startsWith('/dashboard') ? key.replace('/', '') : key;
    key = key.startsWith('/nexora-assistance') ? key.replace('/', '') : key;
    key = key.startsWith('/databases') ? key.replace('/', '') : key;
    key = key.startsWith('/datamesh') ? key.replace('/', '') : key;
    key = key.startsWith('/masters/') ? key.replace('/masters/', '') : key;
    key = key.startsWith('masters/') ? key.replace('masters/', '') : key;
    // key = key.startsWith('/sales/') ? key.replace('/sales/', '') : key;
    //  key = key.startsWith('sales/') ? key.replace('sales/', '') : key;
    // key = key.startsWith('/purchase/') ? key.replace('/purchase/', '') : key;
    // key = key.startsWith('purchase/') ? key.replace('purchase/', '') : key;
    // key = key.startsWith('/payments/') ? key.replace('/payments/', '') : key;
    // key = key.startsWith('payments/') ? key.replace('payments/', '') : key;
    // key = key.startsWith('/reports/') ? key.replace('/reports/', '') : key;
    // key = key.startsWith('reports/') ? key.replace('reports/', '') : key;
    key = key.startsWith('/finance/') ? key.replace('/finance/', '') : key;
    key = key.startsWith('finance/') ? key.replace('finance/', '') : key;

    //key = key.startsWith('/maintenance/') ? key.replace('/maintenance/', '') : key;
    //key = key.startsWith('maintenance/') ? key.replace('maintenance/', '') : key;
    // key = key.startsWith('/payroll/') ? key.replace('/payroll/', '') : key;
    // key = key.startsWith('payroll/') ? key.replace('payroll/', '') : key;

    key = key.startsWith('/approval/') ? key.replace('/approval/', '') : key;
    key = key.startsWith('approval/') ? key.replace('approval/', '') : key;

    //     key = key.startsWith('/service/') ? key.replace('/service/', '') : key;
    // key = key.startsWith('service/') ? key.replace('service/', '') : key;


    // key = key.startsWith('/sub-contract/')
    //   ? key.replace('/sub-contract/', '')
    //   : key;
    // key = key.startsWith('sub-contract/')
    //   ? key.replace('sub-contract/', '')
    //   : key;

    // key = key.startsWith('/quality/') ? key.replace('/quality/', '') : key;
    // key = key.startsWith('quality/') ? key.replace('quality/', '') : key;

    // key = key.startsWith('/jobwork/') ? key.replace('/jobwork/', '') : key;
    // key = key.startsWith('jobwork/') ? key.replace('jobwork/', '') : key;

    // key = key.startsWith('/messages/') ? key.replace('/messages/', '') : key;
    // key = key.startsWith('messages/') ? key.replace('messages/', '') : key;

    // key = key.startsWith('/productions/') ? key.replace('/productions/', '') : key;
    // key = key.startsWith('productions/') ? key.replace('productions/', '') : key;

    // key = key.startsWith('/projectmanage/') ? key.replace('/projectmanage/', '') : key;
    // key = key.startsWith('projectmanage/') ? key.replace('projectmanage/', '') : key;

    // key = key.startsWith('/material/') ? key.replace('/material/', '') : key;
    // key = key.startsWith('material/') ? key.replace('material/', '') : key;

    // Split the URL into parts
    const urlParts = key.split('/'); // ["quotation", "edit", "2"]
    console.log('urlParts.length:', key);
    if (
      key.startsWith('businesspartner/') ||
      key.startsWith('uom-conversion/') ||
      key.startsWith('items/') ||
      key.startsWith('employees/') ||
      key.startsWith('comp-routing/') ||
      key.startsWith('job-work-order/') ||
      key.startsWith('payments-chk/') ||
      key.startsWith('sub-contract/')
    ) {
      if (urlParts.length >= 3) {
        urlParts.pop(); // ["quotation", "edit"]
        // Concatenate back to form the new URL
        key = urlParts.join('/'); // "quotation/edit"
      }
    } else {
      // Remove the last value (e.g., "2")
      if (urlParts.length >= 4) {
        urlParts.pop(); // ["quotation", "edit"]
        // Concatenate back to form the new URL
        key = urlParts.join('/'); // "quotation/edit"
      }
    }

    return key;
  }

  // Build the full path of a route
  private getFullPath(route: Route): string {
    return route.path ? route.path : '';
  }
  // async getComponentFromRoute(key: string): Promise<any> {
  //   // Search through eager-loaded routes
  //   const routeConfig = this.findRouteConfig(this.router.config, key);
  //   console.log('routeConfig:', this.router.config,"---key:",key);
  //   if (routeConfig?.component) {
  //     console.log('Found Component (Eager):', routeConfig.component.name);
  //     return routeConfig.component;
  //   }

  //   // Search through active lazy-loaded routes
  //   const lazyRouteConfig = this.findRouteFromRouterState(key);
  //   if (lazyRouteConfig?.component) {
  //     console.log('Found Component (Lazy):', lazyRouteConfig.component.name);
  //     return lazyRouteConfig.component;
  //   }

  //   console.error('No component found for the given key or route.');
  //   return null;
  // }

  // private findRouteConfig(routes: Route[], key: string): Route | null {
  //   for (const route of routes) {
  //     const fullPath = this.getFullPath(route);

  //     if (fullPath === key && route.component) {
  //       return route; // Found the matching route
  //     }
  //     if (route.children) {
  //       const childMatch = this.findRouteConfig(route.children, key);
  //       if (childMatch) {
  //         return childMatch;
  //       }
  //     }
  //   }
  //   return null;
  // }

  // private findRouteFromRouterState(key: string): Route | null {
  //   const activatedRoutes = this.router.routerState.snapshot.root.children;

  //   for (const activatedRoute of activatedRoutes) {
  //     const routeConfig = activatedRoute.routeConfig; // Get routeConfig from snapshot
  //     if (routeConfig?.path === key && routeConfig?.component) {
  //       return routeConfig; // Found the matching lazy-loaded route
  //     }

  //     // Recursively check child routes
  //     const childMatch = this.findRouteFromActivatedRouteSnapshot(activatedRoute, key);
  //     if (childMatch) {
  //       return childMatch;
  //     }
  //   }
  //   return null;
  // }

  // private findRouteFromActivatedRouteSnapshot(route: ActivatedRouteSnapshot, key: string): Route | null {
  //   const routeConfig = route.routeConfig;
  //   if (routeConfig?.path === key && routeConfig?.component) {
  //     return routeConfig;
  //   }
  //   if (route.children) {
  //     for (const child of route.children) {
  //       const match = this.findRouteFromActivatedRouteSnapshot(child, key);
  //       if (match) {
  //         return match;
  //       }
  //     }
  //   }
  //   return null;
  // }

  // private getFullPath(route: Route): string {
  //   return route.path ? `/${route.path}` : '';
  // }
}
