import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { WebsettingsComponent } from './websettings/websettings.component';
import { ProfileComponent } from './profile/profile.component';
import { UserAccessSettingsComponent } from './user-access-settings/user-access-settings.component';
import { ColorSettingsComponent } from './color-settings/color-settings.component';
import { ChangepasswordComponent } from './changepassword/changepassword.component';
import { TableListComponent } from './table-list/table-list.component';
import { ExcelUploadComponent } from './excel-upload/excel-upload.component';
import { FaqComponent } from './faq/faq.component';

const routes: Routes = [
  { path: 'websettings', component: WebsettingsComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'user-access', component: UserAccessSettingsComponent },
  { path: 'colors', component: ColorSettingsComponent },
  { path: 'changepassword', component: ChangepasswordComponent },
  { path: 'table-list', component: TableListComponent },
  { path: 'excel-upload', component: ExcelUploadComponent },
  { path: 'faq', component: FaqComponent },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SettingsRoutingModule { }
