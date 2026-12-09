import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PayrollRoutingModule } from './payroll-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from '../theme/shared/shared.module';
import { FindLeaveAppComponent } from './leave-application/find-leave-app/find-leave-app.component';


@NgModule({
  declarations: [
    FindLeaveAppComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    PayrollRoutingModule
  ]
})
export class PayrollModule { }
