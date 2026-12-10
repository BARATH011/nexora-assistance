import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LeaveApplicationComponent } from './leave-application/leave-application.component';
import { AddLeaveAppComponent } from './leave-application/add-leave-app/add-leave-app.component';
import { LeaveRejoinComponent } from './leave-rejoin/leave-rejoin.component';
import { AddLeaveRejoinComponent } from './leave-rejoin/add-leave-rejoin/add-leave-rejoin.component';
import { DailyAttendanceComponent } from './daily-attendance/daily-attendance.component';
import { AddAttendanceSheetComponent } from './daily-attendance/add-attendance-sheet/add-attendance-sheet.component';
import { MonthlyAttendanceComponent } from './monthly-attendance/monthly-attendance.component';
import { AddMonthlyAttendanceComponent } from './monthly-attendance/add-monthly-attendance/add-monthly-attendance.component';
import { PayrollProcessComponent } from './payroll-process/payroll-process.component';
import { AddPayrollProcessComponent } from './payroll-process/add-payroll-process/add-payroll-process.component';
import { BankTransferReportsComponent } from './bank-transfer-reports/bank-transfer-reports.component';
import { FinalSettlementComponent } from './final-settlement/final-settlement.component';
import { AddFinalSettleComponent } from './final-settlement/add-final-settle/add-final-settle.component';
const routes: Routes = [
  { path: 'leave-app', component: LeaveApplicationComponent },
  { path: 'leave-app/add', component: AddLeaveAppComponent },
  { path: 'leave-app/edit/:id', component: AddLeaveAppComponent },
  { path: 'leave-rejoin', component: LeaveRejoinComponent },
  { path: 'leave-rejoin/add', component: AddLeaveRejoinComponent },
  { path: 'leave-rejoin/edit/:id', component: AddLeaveRejoinComponent },

  { path: 'daily-attendance', component: DailyAttendanceComponent },
  { path: 'daily-attendance/add', component: AddAttendanceSheetComponent },
  { path: 'daily-attendance/edit/:id', component: AddAttendanceSheetComponent },
  { path: 'monthly-attendance', component: MonthlyAttendanceComponent },
  { path: 'monthly-attendance/add', component: AddMonthlyAttendanceComponent },
  { path: 'monthly-attendance/edit/:id', component: AddMonthlyAttendanceComponent },

  { path: 'payroll-process', component: PayrollProcessComponent },
  { path: 'payroll-process/add', component: AddPayrollProcessComponent },
  { path: 'payroll-process/edit/:id', component: AddPayrollProcessComponent },
  
  { path: 'final-settlement', component: FinalSettlementComponent },
  { path: 'final-settlement/add', component: AddFinalSettleComponent },
  { path: 'final-settlement/edit/:id', component: AddFinalSettleComponent },

  { path: 'bank-transfer-reports', component: BankTransferReportsComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PayrollRoutingModule { }
