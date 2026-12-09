import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StagesSetupComponent } from './stages-setup/stages-setup.component';
import { TemplatesSetupComponent } from './templates-setup/templates-setup.component';
import { AddstageComponent } from './stages-setup/addstage/addstage.component';
import { AddtemplateComponent } from './templates-setup/addtemplate/addtemplate.component';
import { InboxComponent } from './inbox/inbox.component';

const routes: Routes = [
  { path: 'stages', component: StagesSetupComponent },
  { path: 'stages/add', component: AddstageComponent },
  { path: 'stages/edit/:id', component: AddstageComponent },
  { path: 'templates', component: TemplatesSetupComponent},
  { path: 'templates/add', component: AddtemplateComponent},
  { path: 'templates/edit/:id', component: AddtemplateComponent},
  { path: 'inbox', component: InboxComponent},
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ApprovalRoutingModule { }
