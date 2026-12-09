import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AlertmanagementRoutingModule } from './alertmanagement-routing.module';
import { SharedModule } from '../theme/shared/shared.module';
import { AlertSetupComponent } from './alert-setup/alert-setup.component';
import { AddsetupComponent } from './alert-setup/addsetup/addsetup.component';
import { FindqueryComponent } from './queries/findquery/findquery.component';
import { QueriesComponent } from './queries/queries.component';
import { AddqueryComponent } from './queries/addquery/addquery.component';
import { NotificationComponent } from './notification/notification.component';
import { InboxComponent } from './inbox/inbox.component';
import { ViewmsgComponent } from './inbox/viewmsg/viewmsg.component';


@NgModule({
  declarations: [
    ViewmsgComponent,
    InboxComponent,
    AlertSetupComponent,
    AddsetupComponent,
    FindqueryComponent,
    QueriesComponent,
    AddqueryComponent,
    
  ],
  imports: [
    CommonModule,
    SharedModule,
    AlertmanagementRoutingModule
  ]
})
export class AlertmanagementModule { }
