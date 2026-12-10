import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CampaignComponent } from './campaign/campaign.component';
import { AddCampaignComponent } from './campaign/add-campaign/add-campaign.component';
import { CrmActivityComponent } from './crm-activity/crm-activity.component';
import { AddCrmactivityComponent } from './crm-activity/add-crmactivity/add-crmactivity.component';
import { OpportunityComponent } from './opportunity/opportunity.component';
import { AddOpportunityComponent } from './opportunity/add-opportunity/add-opportunity.component';

const routes: Routes = [
  { path: 'campaign', component: CampaignComponent },
  { path: 'campaign/add', component: AddCampaignComponent },
  { path: 'campaign/edit', component: AddCampaignComponent },
  { path: 'crm-activity', component: CrmActivityComponent },
  { path: 'crm-activity/add', component: AddCrmactivityComponent },
  { path: 'crm-activity/edit', component: AddCrmactivityComponent },
  { path: 'opportunity', component: OpportunityComponent },
  { path: 'opportunity/add', component: AddOpportunityComponent },
  { path: 'opportunity/edit', component: AddOpportunityComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CrmRoutingModule { }
