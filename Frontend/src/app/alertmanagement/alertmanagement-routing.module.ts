import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AlertSetupComponent } from './alert-setup/alert-setup.component'
import { NotificationComponent } from './notification/notification.component';
import { InboxComponent } from './inbox/inbox.component';
const routes: Routes = [
  { path: 'alert-setup', component: AlertSetupComponent },
  { path: 'notification', component: NotificationComponent },
  { path: 'inbox', component: InboxComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AlertmanagementRoutingModule { }
