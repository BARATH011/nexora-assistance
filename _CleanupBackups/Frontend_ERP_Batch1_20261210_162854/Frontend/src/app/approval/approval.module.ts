import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ApprovalRoutingModule } from './approval-routing.module';
import { ViewapprovalComponent } from './inbox/viewapproval/viewapproval.component';
import { SharedModule } from '../theme/shared/shared.module';
import { InboxComponent } from './inbox/inbox.component';


@NgModule({
  declarations: [
    ViewapprovalComponent,
    InboxComponent,
  ],
  imports: [
    CommonModule,
    SharedModule,
    ApprovalRoutingModule
  ]
})
export class ApprovalModule { }
