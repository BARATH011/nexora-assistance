import { SaleEnquiryMonthlyReportComponent } from './sale-enquiry-monthly-report/sale-enquiry-monthly-report.component';
import { SaleEnquiryMonthlyYearlyReportComponent } from './sale-enquiry-monthly-yearly-report/sale-enquiry-monthly-yearly-report.component';

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { ReportsRoutingModule } from './reports-routing.module';
import { SharedModule } from '../theme/shared/shared.module';
import { BatchnoTranscationReportComponent } from './batchno-transcation-report/batchno-transcation-report.component';
import { SerialnoTranscationReportComponent } from './serialno-transcation-report/serialno-transcation-report.component';
import { PoRegisterComponent } from './po-register/po-register.component';
import { SoRegisterComponent } from './so-register/so-register.component';
import { BalanceSheetComponent } from './balance-sheet/balance-sheet.component';
import { TrialBalanceComponent } from './trial-balance/trial-balance.component';
import { ProfitLossStatementComponent } from './profit-loss-statement/profit-loss-statement.component';
import { ReportFilterComponent } from './report-filter/report-filter.component';
import { LpoYearlySummaryComponent } from './lpo-yearly-summary/lpo-yearly-summary.component';
import { LpoMonthlySummaryComponent } from './lpo-monthly-summary/lpo-monthly-summary.component';
import { LpoDailySummaryComponent } from './lpo-daily-summary/lpo-daily-summary.component';
import { LpoDetailsComponent } from './lpo-details/lpo-details.component';
import { SparepartsUsageDetailsComponent } from './spareparts-usage-details/spareparts-usage-details.component';
import { TaxInvoiceComponent } from './tax-invoice/tax-invoice.component';
import { DeliveryOrderComponent } from './delivery-order/delivery-order.component';
import { ClosingStockReportComponent } from './closing-stock-report/closing-stock-report.component';
import { MaterialPendingDeliveryReportComponent } from './material-pending-delivery-report/material-pending-delivery-report.component';
import { StockLedgerReportComponent } from './stock-ledger-report/stock-ledger-report.component';
import { PoReturnReportsComponent } from './po-return-reports/po-return-reports.component';
import { DailyprodItemReportComponent } from './daily-prod-item-reports/daily-prod-item-reports.component';
import { DailyProductionComponent } from './daily-production/daily-production.component';
import { SalesInvoicePdfComponent } from './sales-invoice-pdf/sales-invoice-pdf.component';
import { SalesOrderPdfComponent } from './sales-order-pdf/sales-order-pdf.component';
import { MaterialConsolatedReportComponent } from './material-consolated-report/material-consolated-report.component';

import { JobworkOutstandingReportComponent } from './jobwork-outstanding-report/jobwork-outstanding-report.component';
import { JobworkConsumptionReportComponent } from './jobwork-consumption-report/jobwork-consumption-report.component';
import { CustomerReceivableAgingComponent } from './customer-receivable-aging/customer-receivable-aging.component';
import { SupplierAgingComponent } from './supplier-aging/supplier-aging.component';
import { SalesRegisterComponent } from './sales-register/sales-register.component';
import { PurchaseRegisterComponent } from './purchase-register/purchase-register.component';
import { GeneralLedgerComponent } from './general-ledger/general-ledger.component';
import { FindTransactionComponent } from './general-ledger/find-transaction/find-transaction.component';
import { StockMovementComponent } from './stock-movement/stock-movement.component';
import { SalesQuotationReportComponent } from './sales-quotation-report/sales-quotation-report.component';
import { StocksInOutComponent } from './stocks-in-out/stocks-in-out.component';
import { EmpSalesReportComponent } from './emp-sales-report/emp-sales-report.component';
import { SupplierMovingReportComponent } from './supplier-moving-report/supplier-moving-report.component';
import { ExpenditureReportComponent } from './expenditure-report/expenditure-report.component';
import { GpReportComponent } from './gp-report/gp-report.component';
import { ExpenditureBranchWiseReportComponent } from './expenditure-branchwise-report/expenditure-branchwise-report.component';




@NgModule({
  declarations: [
    FindTransactionComponent,
    ClosingStockReportComponent,
    MaterialPendingDeliveryReportComponent,
    StockLedgerReportComponent,
    DeliveryOrderComponent,
    SalesOrderPdfComponent,
    TaxInvoiceComponent,
    SalesInvoicePdfComponent,
    SparepartsUsageDetailsComponent,
    LpoDetailsComponent,
    LpoDailySummaryComponent,
    LpoMonthlySummaryComponent,
    LpoYearlySummaryComponent,
    ReportFilterComponent,
    BalanceSheetComponent,
    TrialBalanceComponent,
    ProfitLossStatementComponent,
    BatchnoTranscationReportComponent,
    SerialnoTranscationReportComponent,
    PoRegisterComponent,
    PoReturnReportsComponent,
    DailyprodItemReportComponent,
    DailyProductionComponent,
    MaterialConsolatedReportComponent,
    SaleEnquiryMonthlyReportComponent,
    SalesQuotationReportComponent,
    SaleEnquiryMonthlyYearlyReportComponent,
    JobworkOutstandingReportComponent,
    JobworkConsumptionReportComponent,
    GeneralLedgerComponent,
    CustomerReceivableAgingComponent,
    SupplierAgingComponent,
    SalesRegisterComponent,
    PurchaseRegisterComponent,
StocksInOutComponent,
EmpSalesReportComponent,
SupplierMovingReportComponent,
    StockMovementComponent,
    ExpenditureReportComponent,
    GpReportComponent,
    ExpenditureBranchWiseReportComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    ReportsRoutingModule,
  ],
})
export class ReportsModule {}
